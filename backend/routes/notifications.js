const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const loginLicenseChecker = require('../services/loginLicenseChecker');
const { protect } = require('../middleware/auth');

// Get user's notifications
router.get('/', protect, async (req, res) => {
  try {
    const { limit = 20, unreadOnly = false, type } = req.query;
    
    let query = { userId: req.user._id };
    
    if (unreadOnly === 'true') {
      query.isRead = false;
    }
    
    if (type) {
      query.type = type;
    }

    const notifications = await Notification.find(query)
      .populate('relatedLicense', 'softwareName licenseType expiryDate')
      .sort('-createdAt')
      .limit(parseInt(limit));

    const unreadCount = await Notification.getUnreadCount(req.user._id);

    res.json({
      notifications,
      unreadCount,
      total: notifications.length
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get unread notification count
router.get('/count', protect, async (req, res) => {
  try {
    const unreadCount = await Notification.getUnreadCount(req.user._id);
    res.json({ unreadCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Mark notifications as read
router.put('/mark-read', protect, async (req, res) => {
  try {
    const { notificationIds } = req.body;
    
    if (!notificationIds || !Array.isArray(notificationIds)) {
      return res.status(400).json({ message: 'notificationIds array is required' });
    }

    await loginLicenseChecker.markNotificationsAsRead(req.user._id, notificationIds);
    
    const unreadCount = await Notification.getUnreadCount(req.user._id);
    
    res.json({ 
      message: 'Notifications marked as read',
      unreadCount
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Mark all notifications as read
router.put('/mark-all-read', protect, async (req, res) => {
  try {
    await Notification.updateMany(
      { userId: req.user._id, isRead: false },
      { isRead: true, readAt: new Date() }
    );
    
    res.json({ 
      message: 'All notifications marked as read',
      unreadCount: 0
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete a notification
router.delete('/:id', protect, async (req, res) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    const unreadCount = await Notification.getUnreadCount(req.user._id);

    res.json({ 
      message: 'Notification deleted',
      unreadCount
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get notification statistics
router.get('/stats', protect, async (req, res) => {
  try {
    const stats = await Notification.aggregate([
      { $match: { userId: req.user._id } },
      {
        $facet: {
          byType: [
            { $group: { _id: '$type', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
          ],
          bySeverity: [
            { $group: { _id: '$severity', count: { $sum: 1 } } }
          ],
          byReadStatus: [
            { $group: { _id: '$isRead', count: { $sum: 1 } } }
          ],
          recent: [
            { $sort: { createdAt: -1 } },
            { $limit: 5 }
          ]
        }
      }
    ]);

    res.json({
      byType: stats[0].byType,
      bySeverity: stats[0].bySeverity,
      byReadStatus: stats[0].byReadStatus,
      recentNotifications: stats[0].recent
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Manually trigger license check for current user
router.post('/check-licenses', protect, async (req, res) => {
  try {
    const notifications = await loginLicenseChecker.checkUserLicensesOnLogin(req.user._id);
    const unreadCount = await Notification.getUnreadCount(req.user._id);
    
    res.json({
      message: 'License check completed',
      newNotifications: notifications.length,
      unreadCount,
      notifications
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get license-specific notifications
router.get('/license/:licenseId', protect, async (req, res) => {
  try {
    const notifications = await Notification.find({
      userId: req.user._id,
      relatedLicense: req.params.licenseId
    })
    .populate('relatedLicense', 'softwareName licenseType expiryDate')
    .sort('-createdAt');

    res.json({ notifications });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;