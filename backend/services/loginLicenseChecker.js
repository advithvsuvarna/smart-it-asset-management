const LicenseAllocation = require('../models/LicenseAllocation');
const License = require('../models/License');
const Notification = require('../models/Notification');
const emailService = require('./emailService');

class LoginLicenseChecker {
  async checkUserLicensesOnLogin(userId) {
    console.log(`🔍 Checking licenses for user ${userId} on login...`);
    
    try {
      // Get all active license allocations for this user
      const allocations = await LicenseAllocation.find({
        allocatedTo: userId,
        allocationType: 'User',
        isActive: true
      }).populate({
        path: 'license',
        match: { expiryDate: { $exists: true } },
        populate: { path: 'vendor' }
      });

      // Filter out allocations where license is null (no expiry date)
      const validAllocations = allocations.filter(allocation => allocation.license);

      if (validAllocations.length === 0) {
        console.log(`   No licenses with expiry dates found for user ${userId}`);
        return [];
      }

      console.log(`   Found ${validAllocations.length} licenses to check for user ${userId}`);

      const notifications = [];
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      for (const allocation of validAllocations) {
        const license = allocation.license;
        const expiryDate = new Date(license.expiryDate);
        expiryDate.setHours(0, 0, 0, 0);
        
        const daysRemaining = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
        
        let notificationType = null;
        let severity = 'MEDIUM';
        let title = '';
        let message = '';
        let actionRequired = false;

        // Determine notification type based on days remaining
        if (daysRemaining < 0) {
          // Expired
          notificationType = 'LICENSE_EXPIRED';
          severity = 'CRITICAL';
          title = `License Expired: ${license.softwareName}`;
          message = `Your license for ${license.softwareName} expired ${Math.abs(daysRemaining)} day${Math.abs(daysRemaining) !== 1 ? 's' : ''} ago. Please contact your administrator immediately.`;
          actionRequired = true;
        } else if (daysRemaining <= 1) {
          // Critical (expires today or tomorrow)
          notificationType = 'LICENSE_CRITICAL';
          severity = 'CRITICAL';
          title = `Urgent: License Expires ${daysRemaining === 0 ? 'Today' : 'Tomorrow'}`;
          message = `Your license for ${license.softwareName} expires ${daysRemaining === 0 ? 'today' : 'tomorrow'}. Immediate action required to avoid service interruption.`;
          actionRequired = true;
        } else if (daysRemaining <= 3) {
          // Critical warning (3 days or less)
          notificationType = 'LICENSE_CRITICAL';
          severity = 'HIGH';
          title = `Critical: License Expires in ${daysRemaining} Days`;
          message = `Your license for ${license.softwareName} expires in ${daysRemaining} day${daysRemaining !== 1 ? 's' : ''}. Please renew soon.`;
          actionRequired = true;
        } else if (daysRemaining <= 7) {
          // Warning (7 days or less)
          notificationType = 'LICENSE_WARNING';
          severity = 'MEDIUM';
          title = `License Expires in ${daysRemaining} Days`;
          message = `Your license for ${license.softwareName} expires in ${daysRemaining} day${daysRemaining !== 1 ? 's' : ''}. Consider renewing soon.`;
          actionRequired = false;
        }

        // Create notification if needed
        if (notificationType) {
          const notificationData = {
            userId,
            type: notificationType,
            severity,
            title,
            message,
            relatedLicense: license._id,
            relatedAllocation: allocation._id,
            daysRemaining,
            actionRequired,
            actionUrl: '/licenses',
            metadata: {
              softwareName: license.softwareName,
              expiryDate: license.expiryDate,
              licenseType: license.licenseType,
              vendor: license.vendor?.name || 'Unknown'
            }
          };

          // Create unique notification (prevents duplicates)
          const notification = await Notification.createUniqueNotification(notificationData);
          notifications.push(notification);

          // Send immediate email for expired or critical licenses
          if (daysRemaining <= 1) {
            await this.sendImmediateEmail(userId, license, daysRemaining, severity);
          }

          console.log(`   Created ${notificationType} notification for ${license.softwareName} (${daysRemaining} days)`);
        }
      }

      console.log(`   Generated ${notifications.length} notifications for user ${userId}`);
      return notifications;

    } catch (error) {
      console.error(`❌ Error checking licenses for user ${userId}:`, error);
      return [];
    }
  }

  async sendImmediateEmail(userId, license, daysRemaining, severity) {
    // Login emails are disabled — only the daily cron sends expiry emails
    if (process.env.SEND_LOGIN_EMAIL !== 'true') return;

    try {
      const User = require('../models/User');
      const user = await User.findById(userId);
      if (!user) return;

      // Check if already sent today via the allocation's lastReminderSent guard
      const allocation = await LicenseAllocation.findOne({
        license: license._id,
        allocatedTo: userId,
        allocationType: 'User',
        isActive: true
      });

      if (allocation && !allocation.shouldSendReminder(daysRemaining)) {
        console.log(`   ⏭️  Skipping immediate email — already notified today for ${license.softwareName}`);
        return;
      }

      const emailSeverity = daysRemaining < 0 ? 'expired' : 'urgent';
      await emailService.sendLicenseExpiryNotification({
        license,
        recipients: [{ email: user.email, name: user.name, role: user.role }],
        daysRemaining: Math.abs(daysRemaining),
        severity: emailSeverity
      });

      if (allocation) await allocation.markReminderSent(daysRemaining <= 0);
      console.log(`   📧 Sent immediate ${emailSeverity} email to ${user.email} for ${license.softwareName}`);
    } catch (error) {
      console.error('❌ Error sending immediate email:', error);
    }
  }

  async getUserNotifications(userId, limit = 10, unreadOnly = false) {
    try {
      let query = { userId };
      if (unreadOnly) {
        query.isRead = false;
      }

      const notifications = await Notification.find(query)
        .populate('relatedLicense', 'softwareName licenseType expiryDate')
        .sort('-createdAt')
        .limit(limit);

      return notifications;
    } catch (error) {
      console.error('❌ Error fetching user notifications:', error);
      return [];
    }
  }

  async markNotificationsAsRead(userId, notificationIds) {
    try {
      await Notification.markAsRead(userId, notificationIds);
      console.log(`   ✅ Marked ${notificationIds.length} notifications as read for user ${userId}`);
    } catch (error) {
      console.error('❌ Error marking notifications as read:', error);
    }
  }

  async getUnreadCount(userId) {
    try {
      return await Notification.getUnreadCount(userId);
    } catch (error) {
      console.error('❌ Error getting unread count:', error);
      return 0;
    }
  }

  // Clean up old notifications (run periodically)
  async cleanupOldNotifications() {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const result = await Notification.deleteMany({
        createdAt: { $lt: thirtyDaysAgo },
        isRead: true
      });

      console.log(`🧹 Cleaned up ${result.deletedCount} old notifications`);
      return result.deletedCount;
    } catch (error) {
      console.error('❌ Error cleaning up notifications:', error);
      return 0;
    }
  }
}

module.exports = new LoginLicenseChecker();