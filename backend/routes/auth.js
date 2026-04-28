const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const emailService = require('../services/emailService');
const loginLicenseChecker = require('../services/loginLicenseChecker');
const pushNotificationService = require('../services/pushNotificationService');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE
  });
};

// Register User
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, department } = req.body;
    
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({ name, email, password, role, department });
    
    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Login User
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is deactivated' });
    }

    // Update last login information
    const ipAddress = req.ip || req.connection.remoteAddress || req.headers['x-forwarded-for'];
    const userAgent = req.get('user-agent');
    
    user.deviceInfo = {
      ...user.deviceInfo,
      lastLoginIP: ipAddress,
      lastLoginAt: new Date(),
      userAgent: userAgent
    };
    await user.save();

    // Check user's license allocations for expiry notifications
    const licenseNotifications = await loginLicenseChecker.checkUserLicensesOnLogin(user._id);
    
    // Get all unread notifications for this user
    const allNotifications = await loginLicenseChecker.getUserNotifications(user._id, 20, false);
    const unreadCount = await loginLicenseChecker.getUnreadCount(user._id);

    // Send push notification if user has device token and notifications enabled
    if (user.deviceToken && user.isPushNotificationEnabled('login')) {
      const loginTime = new Date().toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });

      pushNotificationService.sendLoginNotification(
        user.deviceToken,
        user,
        {
          ipAddress,
          userAgent,
          loginTime
        }
      ).catch(error => {
        console.error('Push notification failed:', error.message);
        
        // If token is invalid, remove it
        if (error.shouldRemoveToken) {
          user.deviceToken = null;
          user.save().catch(err => console.error('Failed to remove invalid token:', err));
        }
      });
    }

    // Send login notification to the logged-in user's own email — once per day only
    const notifyEmail = process.env.LOGIN_NOTIFY_EMAIL?.trim();
    if (notifyEmail) {
      const todayStr = new Date().toISOString().split('T')[0] // YYYY-MM-DD
      const lastSentStr = user.lastLoginEmailSent
        ? new Date(user.lastLoginEmailSent).toISOString().split('T')[0]
        : null

      if (lastSentStr !== todayStr) {
        const loginTime = new Date().toLocaleString('en-US', {
          year: 'numeric', month: 'long', day: 'numeric',
          hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true
        });
        emailService.sendWelcomeEmail({
          user: { _id: user._id, name: user.name, email: user.email, role: user.role },
          loginTime, ipAddress, userAgent
        }).catch(err => console.error('Failed to send login notification:', err.message));

        // Update lastLoginEmailSent without triggering full save hooks
        await user.updateOne({ lastLoginEmailSent: new Date() });
        console.log(`📧 Login notification sent to ${user.email}`);
      } else {
        console.log(`⏭️  Login email skipped for ${user.email} — already sent today`);
      }
    }

    // Prepare response with notifications
    const response = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      token: generateToken(user._id),
      pushNotificationsEnabled: user.isPushNotificationEnabled(),
      hasDeviceToken: !!user.deviceToken,
      notifications: {
        unreadCount,
        recent: allNotifications,
        licenseAlerts: licenseNotifications.filter(n => n.severity === 'CRITICAL' || n.actionRequired)
      }
    };

    // Log license notifications summary
    if (licenseNotifications.length > 0) {
      console.log(`🔔 User ${user.name} has ${licenseNotifications.length} license notifications on login`);
    }

    res.json(response);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get Current User
router.get('/me', protect, async (req, res) => {
  res.json(req.user);
});

// Seed Default Users
router.post('/seed', async (req, res) => {
  try {
    await User.deleteMany({});
    
    const users = await User.create([
      { name: 'Admin User', email: 'admin@example.com', password: 'admin123', role: 'Admin', department: 'IT' },
      { name: 'IT Technician', email: 'tech@example.com', password: 'tech123', role: 'IT Technician', department: 'IT' },
      { name: 'Viewer User', email: 'viewer@example.com', password: 'viewer123', role: 'Viewer', department: 'HR' }
    ]);

    res.json({ message: 'Users seeded successfully', users: users.map(u => ({ email: u.email, role: u.role })) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

// Update Device Token
router.post('/device-token', protect, async (req, res) => {
  try {
    const { deviceToken, platform, userAgent } = req.body;

    if (!deviceToken) {
      return res.status(400).json({ message: 'Device token is required' });
    }

    // Validate the token with Firebase
    const isValidToken = await pushNotificationService.validateToken(deviceToken);
    if (!isValidToken) {
      return res.status(400).json({ message: 'Invalid device token' });
    }

    // Update user's device token
    await req.user.updateDeviceToken(deviceToken, {
      platform: platform || 'web',
      userAgent: userAgent || req.get('user-agent')
    });

    console.log(`📱 Device token updated for user ${req.user.name}`);

    res.json({ 
      message: 'Device token updated successfully',
      pushNotificationsEnabled: req.user.isPushNotificationEnabled()
    });
  } catch (error) {
    console.error('Error updating device token:', error);
    res.status(500).json({ message: error.message });
  }
});

// Get Push Notification Settings
router.get('/push-settings', protect, async (req, res) => {
  try {
    res.json({
      settings: req.user.pushNotificationSettings,
      hasDeviceToken: !!req.user.deviceToken,
      deviceInfo: req.user.deviceInfo,
      firebaseInitialized: pushNotificationService.isInitialized()
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update Push Notification Settings
router.put('/push-settings', protect, async (req, res) => {
  try {
    const { settings } = req.body;

    if (!settings || typeof settings !== 'object') {
      return res.status(400).json({ message: 'Settings object is required' });
    }

    await req.user.updatePushSettings(settings);

    console.log(`⚙️  Push notification settings updated for user ${req.user.name}`);

    res.json({ 
      message: 'Push notification settings updated successfully',
      settings: req.user.pushNotificationSettings
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Test Push Notification
router.post('/test-push', protect, async (req, res) => {
  try {
    if (!req.user.deviceToken) {
      return res.status(400).json({ message: 'No device token registered' });
    }

    const result = await pushNotificationService.sendCustomNotification(
      req.user.deviceToken,
      '🧪 Test Notification',
      `Hello ${req.user.name}, this is a test push notification from Smart IT Asset Management!`,
      {
        userId: req.user._id.toString(),
        testMessage: true
      }
    );

    if (result.success) {
      res.json({ 
        message: 'Test notification sent successfully',
        messageId: result.messageId
      });
    } else {
      res.status(500).json({ 
        message: 'Failed to send test notification',
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Remove Device Token
router.delete('/device-token', protect, async (req, res) => {
  try {
    req.user.deviceToken = null;
    req.user.deviceInfo.tokenUpdatedAt = new Date();
    await req.user.save();

    console.log(`📱 Device token removed for user ${req.user.name}`);

    res.json({ message: 'Device token removed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});