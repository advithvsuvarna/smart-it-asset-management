const express = require('express');
const router = express.Router();
const PushNotificationLog = require('../models/PushNotificationLog');
const pushNotificationService = require('../services/pushNotificationService');
const { protect, adminOnly } = require('../middleware/auth');

// Get user's push notification history
router.get('/history', protect, async (req, res) => {
  try {
    const { limit = 50, type } = req.query;
    
    let query = { userId: req.user._id };
    if (type) {
      query.type = type;
    }

    const notifications = await PushNotificationLog.find(query)
      .sort('-createdAt')
      .limit(parseInt(limit));

    const stats = {
      total: notifications.length,
      sent: notifications.filter(n => n.status === 'sent').length,
      failed: notifications.filter(n => n.status === 'failed').length,
      clicked: notifications.filter(n => n.clickedAt).length
    };

    res.json({
      notifications,
      stats
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get push notification statistics (Admin only)
router.get('/stats', protect, adminOnly, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const stats = await PushNotificationLog.getStats({
      startDate,
      endDate
    });

    res.json(stats[0] || {});
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Send bulk notification (Admin only)
router.post('/bulk', protect, adminOnly, async (req, res) => {
  try {
    const { title, body, userIds, type = 'system_alert' } = req.body;

    if (!title || !body) {
      return res.status(400).json({ message: 'Title and body are required' });
    }

    // Get device tokens for specified users or all users
    const User = require('../models/User');
    let query = { deviceToken: { $exists: true, $ne: null } };
    
    if (userIds && userIds.length > 0) {
      query._id = { $in: userIds };
    }

    const users = await User.find(query, 'deviceToken name email pushNotificationSettings');
    
    // Filter users who have the notification type enabled
    const eligibleUsers = users.filter(user => {
      return user.isPushNotificationEnabled(type);
    });

    if (eligibleUsers.length === 0) {
      return res.status(400).json({ message: 'No eligible users found for notification' });
    }

    const tokens = eligibleUsers.map(user => user.deviceToken);
    
    const result = await pushNotificationService.sendBulkNotifications(
      tokens,
      title,
      body,
      {
        type,
        adminSent: true,
        sentBy: req.user._id.toString()
      }
    );

    // Log individual notifications
    const logPromises = eligibleUsers.map(user => {
      return PushNotificationLog.create({
        userId: user._id,
        deviceToken: user.deviceToken,
        type,
        title,
        body,
        status: 'sent', // We'll assume success for bulk operations
        metadata: {
          bulkNotification: true,
          sentBy: req.user._id
        }
      });
    });

    await Promise.all(logPromises);

    res.json({
      message: 'Bulk notification sent successfully',
      totalUsers: eligibleUsers.length,
      successCount: result.successCount,
      failureCount: result.failureCount
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Send notification to specific user (Admin only)
router.post('/send/:userId', protect, adminOnly, async (req, res) => {
  try {
    const { title, body, type = 'system_alert' } = req.body;
    const { userId } = req.params;

    if (!title || !body) {
      return res.status(400).json({ message: 'Title and body are required' });
    }

    const User = require('../models/User');
    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!targetUser.deviceToken) {
      return res.status(400).json({ message: 'User has no device token registered' });
    }

    if (!targetUser.isPushNotificationEnabled(type)) {
      return res.status(400).json({ message: 'User has disabled this type of notification' });
    }

    const result = await pushNotificationService.sendCustomNotification(
      targetUser.deviceToken,
      title,
      body,
      {
        type,
        adminSent: true,
        sentBy: req.user._id.toString(),
        targetUserId: userId
      }
    );

    if (result.success) {
      // Log the notification
      await PushNotificationLog.create({
        userId: targetUser._id,
        deviceToken: targetUser.deviceToken,
        type,
        title,
        body,
        status: 'sent',
        messageId: result.messageId,
        metadata: {
          adminSent: true,
          sentBy: req.user._id
        }
      });

      res.json({
        message: 'Notification sent successfully',
        messageId: result.messageId
      });
    } else {
      res.status(500).json({
        message: 'Failed to send notification',
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Mark notification as delivered
router.put('/:id/delivered', protect, async (req, res) => {
  try {
    const notification = await PushNotificationLog.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    await notification.markDelivered();

    res.json({ message: 'Notification marked as delivered' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Mark notification as clicked
router.put('/:id/clicked', protect, async (req, res) => {
  try {
    const notification = await PushNotificationLog.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    await notification.markClicked();

    res.json({ message: 'Notification marked as clicked' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all users with device tokens (Admin only)
router.get('/users', protect, adminOnly, async (req, res) => {
  try {
    const User = require('../models/User');
    const users = await User.find(
      { deviceToken: { $exists: true, $ne: null } },
      'name email role department deviceInfo pushNotificationSettings'
    ).sort('name');

    const stats = {
      totalUsersWithTokens: users.length,
      byPlatform: users.reduce((acc, user) => {
        const platform = user.deviceInfo?.platform || 'unknown';
        acc[platform] = (acc[platform] || 0) + 1;
        return acc;
      }, {}),
      notificationsEnabled: users.filter(u => u.pushNotificationSettings?.enabled).length
    };

    res.json({
      users,
      stats
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;