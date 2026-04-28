const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['Admin', 'IT Technician', 'Viewer'], 
    default: 'Viewer' 
  },
  department: String,
  isActive: { type: Boolean, default: true },
  
  // Push notification settings
  deviceToken: String, // FCM device token
  pushNotificationSettings: {
    enabled: { type: Boolean, default: true },
    loginNotifications: { type: Boolean, default: true },
    licenseExpiryNotifications: { type: Boolean, default: true },
    systemAlerts: { type: Boolean, default: true },
    maintenanceNotifications: { type: Boolean, default: false }
  },
  
  // Device information
  deviceInfo: {
    platform: { type: String, enum: ['web', 'android', 'ios', 'unknown'], default: 'web' },
    userAgent: String,
    lastLoginIP: String,
    lastLoginAt: Date,
    tokenUpdatedAt: Date
  },
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  lastLoginEmailSent: { type: Date, default: null }
});

// Update the updatedAt field before saving
userSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to update device token
userSchema.methods.updateDeviceToken = function(token, deviceInfo = {}) {
  this.deviceToken = token;
  this.deviceInfo = {
    ...this.deviceInfo,
    ...deviceInfo,
    tokenUpdatedAt: new Date()
  };
  return this.save();
};

// Method to update push notification settings
userSchema.methods.updatePushSettings = function(settings) {
  this.pushNotificationSettings = {
    ...this.pushNotificationSettings,
    ...settings
  };
  return this.save();
};

// Method to check if push notifications are enabled for a specific type
userSchema.methods.isPushNotificationEnabled = function(type = 'general') {
  if (!this.pushNotificationSettings.enabled) return false;
  
  switch (type) {
    case 'login':
      return this.pushNotificationSettings.loginNotifications;
    case 'license_expiry':
      return this.pushNotificationSettings.licenseExpiryNotifications;
    case 'system_alert':
      return this.pushNotificationSettings.systemAlerts;
    case 'maintenance':
      return this.pushNotificationSettings.maintenanceNotifications;
    default:
      return this.pushNotificationSettings.enabled;
  }
};

module.exports = mongoose.model('User', userSchema);
