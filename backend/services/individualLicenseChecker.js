const LicenseAllocation = require('../models/LicenseAllocation');
const emailService = require('./emailService');

// Valid email regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(email) {
  return email && EMAIL_REGEX.test(email.trim());
}

function getSeverity(daysRemaining) {
  if (daysRemaining <= 0) return 'expired';
  if (daysRemaining <= (parseInt(process.env.REMINDER_DAYS_URGENT) || 1)) return 'urgent';
  return 'critical'; // 7-day threshold
}

class IndividualLicenseChecker {

  /**
   * Full check — runs daily via cron or manual trigger.
   * Sends max 1 email per allocation per day, only on exact threshold days (7, 1, expired).
   */
  async checkAndNotifyIndividualUsers() {
    console.log('\n🔍 Starting license expiry check...');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const urgentDays   = parseInt(process.env.REMINDER_DAYS_URGENT)   || 1;
    const criticalDays = parseInt(process.env.REMINDER_DAYS_CRITICAL) || 7;

    try {
      const allocations = await LicenseAllocation.find({
        isActive: true,
        allocationType: 'User',
        emailNotificationsEnabled: true
      })
      .populate({ path: 'license', match: { expiryDate: { $exists: true } }, populate: { path: 'vendor' } })
      .populate('allocatedTo');

      const valid = allocations.filter(a => a.license && a.allocatedTo);
      console.log(`📋 ${valid.length} active allocations found`);

      const results = { expired: [], urgent: [], critical: [], skipped: 0, invalidEmail: 0 };

      for (const allocation of valid) {
        const { license, allocatedTo: user } = allocation;

        // ── Validate email ──────────────────────────────────────────────────
        if (!isValidEmail(user.email)) {
          console.warn(`⚠️  Invalid email skipped: "${user.email}" (${user.name})`);
          results.invalidEmail++;
          continue;
        }

        const expiryDate = new Date(license.expiryDate);
        expiryDate.setHours(0, 0, 0, 0);
        const daysRemaining = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));

        // ── Only check on exact threshold days: 7, 1, or expired ───────────
        const isExactDay = daysRemaining <= 0 ||
                           daysRemaining === urgentDays ||
                           daysRemaining === criticalDays;

        if (!isExactDay) {
          results.skipped++;
          continue;
        }

        // ── Skip if already sent today ──────────────────────────────────────
        if (!allocation.shouldSendReminder(daysRemaining)) {
          results.skipped++;
          console.log(`⏭️  Already notified today: ${user.name} → ${license.softwareName}`);
          continue;
        }

        const severity = getSeverity(daysRemaining);

        try {
          await emailService.sendLicenseExpiryNotification({
            license,
            recipients: [{ _id: user._id, email: user.email, name: user.name, role: user.role }],
            daysRemaining: Math.abs(daysRemaining),
            severity
          });

          await allocation.markReminderSent(daysRemaining <= 0);

          results[severity === 'urgent' ? 'urgent' : severity === 'expired' ? 'expired' : 'critical']
            .push({ user: user.name, email: user.email, license: license.softwareName, daysRemaining });

          console.log(`✅ [${severity.toUpperCase()}] ${user.name} → ${license.softwareName} (${daysRemaining} days)`);
        } catch (err) {
          console.error(`❌ Send failed for ${user.name}:`, err.message);
        }
      }

      const total = results.expired.length + results.urgent.length + results.critical.length;
      console.log(`\n📊 Done: ${total} sent | ${results.skipped} skipped | ${results.invalidEmail} invalid emails\n`);
      return results;

    } catch (error) {
      console.error('❌ License check error:', error);
      throw error;
    }
  }

  /**
   * Test mode — sends exactly 1 email to the first eligible allocation.
   * Does NOT update lastReminderSent (safe for testing).
   */
  async sendTestEmail() {
    console.log('\n🧪 Test mode: sending 1 email only...');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const allocations = await LicenseAllocation.find({
      isActive: true,
      allocationType: 'User',
      emailNotificationsEnabled: true
    })
    .populate({ path: 'license', match: { expiryDate: { $exists: true } }, populate: { path: 'vendor' } })
    .populate('allocatedTo');

    const valid = allocations.filter(a => a.license && a.allocatedTo && isValidEmail(a.allocatedTo.email));

    if (valid.length === 0) {
      return { sent: false, reason: 'No valid allocations found' };
    }

    // Pick the most urgent one
    const sorted = valid
      .map(a => {
        const exp = new Date(a.license.expiryDate);
        exp.setHours(0, 0, 0, 0);
        return { allocation: a, daysRemaining: Math.ceil((exp - today) / 86400000) };
      })
      .sort((a, b) => a.daysRemaining - b.daysRemaining);

    const { allocation, daysRemaining } = sorted[0];
    const { license, allocatedTo: user } = allocation;
    const severity = getSeverity(daysRemaining);

    await emailService.sendLicenseExpiryNotification({
      license,
      recipients: [{ _id: user._id, email: user.email, name: user.name, role: user.role }],
      daysRemaining: Math.abs(daysRemaining),
      severity
    });

    console.log(`🧪 Test email sent to ${user.email} for ${license.softwareName}`);

    return {
      sent: true,
      to: user.email,
      license: license.softwareName,
      daysRemaining,
      severity,
      note: 'Test mode — lastReminderSent NOT updated'
    };
  }
}

module.exports = new IndividualLicenseChecker();
