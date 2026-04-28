const License = require('../models/License');
const User = require('../models/User');
const emailService = require('./emailService');

class LicenseExpiryChecker {
  async checkAndNotify() {
    console.log('\n🔍 Starting license expiry check...');
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const warningDays = parseInt(process.env.REMINDER_DAYS_WARNING) || 30;
    const criticalDays = parseInt(process.env.REMINDER_DAYS_CRITICAL) || 7;
    const urgentDays = parseInt(process.env.REMINDER_DAYS_URGENT) || 1;

    try {
      // Get all licenses with expiry dates
      const licenses = await License.find({
        expiryDate: { $exists: true },
        emailNotificationsEnabled: true
      }).populate('vendor');

      console.log(`📋 Found ${licenses.length} licenses to check`);

      const notifications = {
        expired: [],
        urgent: [],
        critical: [],
        warning: []
      };

      for (const license of licenses) {
        const expiryDate = new Date(license.expiryDate);
        expiryDate.setHours(0, 0, 0, 0);
        
        const daysRemaining = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));

        // Check if we should send notification
        const shouldNotify = await this.shouldSendNotification(license, daysRemaining);

        if (!shouldNotify) {
          continue;
        }

        if (daysRemaining < 0) {
          // Expired
          notifications.expired.push({ license, daysRemaining: Math.abs(daysRemaining) });
        } else if (daysRemaining <= urgentDays) {
          // Urgent (1 day or less)
          notifications.urgent.push({ license, daysRemaining });
        } else if (daysRemaining <= criticalDays) {
          // Critical (7 days or less)
          notifications.critical.push({ license, daysRemaining });
        } else if (daysRemaining <= warningDays) {
          // Warning (30 days or less)
          notifications.warning.push({ license, daysRemaining });
        }
      }

      // Send notifications
      const results = {
        expired: await this.sendNotifications(notifications.expired, 'expired'),
        urgent: await this.sendNotifications(notifications.urgent, 'urgent'),
        critical: await this.sendNotifications(notifications.critical, 'critical'),
        warning: await this.sendNotifications(notifications.warning, 'warning')
      };

      const totalSent = results.expired.length + results.urgent.length + results.critical.length + results.warning.length;
      
      console.log(`\n📊 License Expiry Check Summary:`);
      console.log(`   Expired: ${results.expired.length} notifications sent`);
      console.log(`   Urgent (1 day): ${results.urgent.length} notifications sent`);
      console.log(`   Critical (≤7 days): ${results.critical.length} notifications sent`);
      console.log(`   Warning (≤30 days): ${results.warning.length} notifications sent`);
      console.log(`   Total: ${totalSent} notifications sent\n`);

      return results;
    } catch (error) {
      console.error('❌ Error in license expiry check:', error);
      throw error;
    }
  }

  async shouldSendNotification(license, daysRemaining) {
    // Don't send if already sent today
    if (license.lastReminderSent) {
      const lastSent = new Date(license.lastReminderSent);
      lastSent.setHours(0, 0, 0, 0);
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (lastSent.getTime() === today.getTime()) {
        return false;
      }
    }

    // Send notification for expired, urgent (<=1 day), critical (<=7 days), or warning (<=30 days)
    const urgentDays = parseInt(process.env.REMINDER_DAYS_URGENT) || 1;
    const criticalDays = parseInt(process.env.REMINDER_DAYS_CRITICAL) || 7;
    const warningDays = parseInt(process.env.REMINDER_DAYS_WARNING) || 30;

    return daysRemaining < 0 || daysRemaining <= urgentDays || daysRemaining <= criticalDays || daysRemaining <= warningDays;
  }

  async sendNotifications(items, severity) {
    const results = [];

    for (const { license, daysRemaining } of items) {
      try {
        // Get recipients
        const recipients = await this.getRecipients(license);

        if (recipients.length === 0) {
          console.log(`⚠️  No recipients found for ${license.softwareName}`);
          continue;
        }

        // Send email
        const emailResults = await emailService.sendLicenseExpiryNotification({
          license,
          recipients,
          daysRemaining,
          severity
        });

        // Update license
        license.lastReminderSent = new Date();
        license.reminderCount = (license.reminderCount || 0) + 1;
        await license.save();

        results.push({
          license: license.softwareName,
          recipients: recipients.length,
          success: emailResults.every(r => r.success)
        });

        console.log(`✅ Sent ${severity} notification for ${license.softwareName} to ${recipients.length} recipient(s)`);
      } catch (error) {
        console.error(`❌ Failed to send notification for ${license.softwareName}:`, error.message);
        results.push({
          license: license.softwareName,
          error: error.message,
          success: false
        });
      }
    }

    return results;
  }

  async getRecipients(license) {
    const recipients = [];

    try {
      // Get all admins
      const admins = await User.find({ role: 'Admin' });
      admins.forEach(admin => {
        recipients.push({
          email: admin.email,
          name: admin.name,
          role: 'Admin'
        });
      });

      // Get IT Managers
      const itManagers = await User.find({ role: 'IT Technician' }); // You can add IT Manager role if needed
      itManagers.forEach(manager => {
        recipients.push({
          email: manager.email,
          name: manager.name,
          role: 'IT Technician'
        });
      });

      // Get assigned users (from allocations)
      if (license.allocations && license.allocations.length > 0) {
        const activeAllocations = license.allocations.filter(a => a.isActive && a.allocationType === 'User');
        
        for (const allocation of activeAllocations) {
          const user = await User.findById(allocation.allocatedTo);
          if (user && !recipients.find(r => r.email === user.email)) {
            recipients.push({
              email: user.email,
              name: user.name,
              role: user.role
            });
          }
        }
      }

      // Remove duplicates
      const uniqueRecipients = recipients.filter((recipient, index, self) =>
        index === self.findIndex(r => r.email === recipient.email)
      );

      return uniqueRecipients;
    } catch (error) {
      console.error('Error getting recipients:', error);
      return recipients;
    }
  }

  // Manual trigger for testing
  async checkSingleLicense(licenseId) {
    const license = await License.findById(licenseId).populate('vendor');
    
    if (!license || !license.expiryDate) {
      throw new Error('License not found or has no expiry date');
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const expiryDate = new Date(license.expiryDate);
    expiryDate.setHours(0, 0, 0, 0);
    
    const daysRemaining = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));

    let severity;
    if (daysRemaining < 0) {
      severity = 'expired';
    } else if (daysRemaining <= 1) {
      severity = 'urgent';
    } else if (daysRemaining <= 7) {
      severity = 'critical';
    } else {
      severity = 'warning';
    }

    const recipients = await this.getRecipients(license);
    
    const results = await emailService.sendLicenseExpiryNotification({
      license,
      recipients,
      daysRemaining: Math.abs(daysRemaining),
      severity
    });

    return {
      license: license.softwareName,
      daysRemaining,
      severity,
      recipients: recipients.length,
      results
    };
  }
}

module.exports = new LicenseExpiryChecker();
