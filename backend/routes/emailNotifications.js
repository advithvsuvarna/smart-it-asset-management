const express = require('express');
const router = express.Router();
const EmailLog = require('../models/EmailLog');
const licenseExpiryChecker = require('../services/licenseExpiryChecker');
const individualLicenseChecker = require('../services/individualLicenseChecker');
const cronJobs = require('../services/cronJobs');
const { protect, adminOnly } = require('../middleware/auth');

// Get all email logs
router.get('/logs', protect, async (req, res) => {
  try {
    const { limit = 50, type, status } = req.query;
    
    let query = {};
    if (type) query.type = type;
    if (status) query.status = status;
    
    const logs = await EmailLog.find(query)
      .sort('-createdAt')
      .limit(parseInt(limit));
    
    res.json({ logs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get email statistics
router.get('/stats', protect, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const stats = await EmailLog.aggregate([
      {
        $facet: {
          today: [
            { $match: { createdAt: { $gte: today } } },
            { $count: 'count' }
          ],
          byType: [
            { $group: { _id: '$type', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
          ],
          byStatus: [
            { $group: { _id: '$status', count: { $sum: 1 } } }
          ],
          recent: [
            { $sort: { createdAt: -1 } },
            { $limit: 10 }
          ]
        }
      }
    ]);
    
    res.json({
      totalToday: stats[0].today[0]?.count || 0,
      byType: stats[0].byType,
      byStatus: stats[0].byStatus,
      recentLogs: stats[0].recent
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Test mode — sends exactly 1 email without updating lastReminderSent
router.post('/test-email', protect, adminOnly, async (req, res) => {
  try {
    const result = await individualLicenseChecker.sendTestEmail();
    if (result.sent) {
      res.json({ message: `✅ Test email sent to ${result.to}`, ...result });
    } else {
      res.json({ message: `ℹ️ ${result.reason}`, sent: false });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Manually trigger comprehensive license expiry check
let lastCheckTime = 0;
const CHECK_COOLDOWN = 60000; // 60 seconds cooldown between manual triggers

router.post('/check-licenses', protect, adminOnly, async (req, res) => {
  try {
    const now = Date.now();
    if (now - lastCheckTime < CHECK_COOLDOWN) {
      const waitTime = Math.ceil((CHECK_COOLDOWN - (now - lastCheckTime)) / 1000);
      return res.status(429).json({ 
        message: `Please wait ${waitTime} seconds before triggering another check`,
        cooldownRemaining: waitTime
      });
    }
    
    lastCheckTime = now;
    console.log('🔍 Manual license expiry check triggered by:', req.user.name);
    
    const results = await individualLicenseChecker.checkAndNotifyIndividualUsers();
    
    const totalSent = (results.expired?.length || 0) + (results.urgent?.length || 0) + (results.critical?.length || 0);
    const totalSkipped = results.skipped || 0;
    
    res.json({
      message: totalSent > 0
        ? `✅ ${totalSent} email(s) sent successfully`
        : `✅ No emails needed — all users already notified today`,
      emailsSent: totalSent,
      skipped: totalSkipped,
      breakdown: {
        expired:  results.expired?.length  || 0,
        urgent:   results.urgent?.length   || 0,
        critical: results.critical?.length || 0,
        warning:  0
      }
    });
  } catch (error) {
    console.error('❌ Manual check failed:', error);
    res.status(500).json({ message: error.message });
  }
});

// Test email for specific license (general notification)
router.post('/test-license/:id', protect, adminOnly, async (req, res) => {
  try {
    const result = await licenseExpiryChecker.checkSingleLicense(req.params.id);
    res.json({
      message: 'Test email sent to admins and IT staff',
      result
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Test individual user notification for specific allocation
router.post('/test-allocation/:id', protect, adminOnly, async (req, res) => {
  try {
    const result = await individualLicenseChecker.testIndividualNotification(req.params.id);
    res.json({
      message: 'Test individual notification sent',
      result
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get cron job status
router.get('/cron-status', protect, async (req, res) => {
  try {
    const status = cronJobs.getStatus();
    res.json({
      enabled: process.env.EMAIL_ENABLED === 'true',
      schedule: process.env.CRON_SCHEDULE || '0 9 * * *',
      adminNotifications: process.env.ADMIN_EMAIL_NOTIFICATIONS === 'true',
      urgentDays: parseInt(process.env.REMINDER_DAYS_URGENT) || 1,
      criticalDays: parseInt(process.env.REMINDER_DAYS_CRITICAL) || 7,
      warningDays: parseInt(process.env.REMINDER_DAYS_WARNING) || 30,
      jobs: status
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update email notification settings for a license
router.put('/license/:id/settings', protect, adminOnly, async (req, res) => {
  try {
    const License = require('../models/License');
    const { emailNotificationsEnabled } = req.body;
    
    const license = await License.findByIdAndUpdate(
      req.params.id,
      { emailNotificationsEnabled },
      { new: true }
    );
    
    if (!license) {
      return res.status(404).json({ message: 'License not found' });
    }
    
    res.json({
      message: 'Email notification settings updated',
      license
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update email notification settings for a license allocation
router.put('/allocation/:id/settings', protect, adminOnly, async (req, res) => {
  try {
    const LicenseAllocation = require('../models/LicenseAllocation');
    const { emailNotificationsEnabled } = req.body;
    
    const allocation = await LicenseAllocation.findByIdAndUpdate(
      req.params.id,
      { emailNotificationsEnabled },
      { new: true }
    ).populate('license').populate('allocatedTo');
    
    if (!allocation) {
      return res.status(404).json({ message: 'License allocation not found' });
    }
    
    res.json({
      message: 'Individual email notification settings updated',
      allocation
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get license allocations for management
router.get('/allocations', protect, adminOnly, async (req, res) => {
  try {
    const LicenseAllocation = require('../models/LicenseAllocation');
    
    const allocations = await LicenseAllocation.find({ isActive: true })
      .populate('license', 'softwareName expiryDate emailNotificationsEnabled')
      .populate('allocatedTo', 'name email role')
      .sort('-createdAt');
    
    res.json({ allocations });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
