const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  type: { 
    type: String, 
    enum: [
      'LICENSE_EXPIRED', 
      'LICENSE_CRITICAL', 
      'LICENSE_WARNING',
      'SYSTEM_ALERT',
      'MAINTENANCE',
      'SECURITY'
    ], 
    required: true 
  },
  severity: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    default: 'MEDIUM'
  },
  title: { 
    type: String, 
    required: true 
  },
  message: { 
    type: String, 
    required: true 
  },
  relatedLicense: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'License' 
  },
  relatedAllocation: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'LicenseAllocation' 
  },
  daysRemaining: Number,
  isRead: { 
    type: Boolean, 
    default: false 
  },
  readAt: Date,
  actionRequired: {
    type: Boolean,
    default: false
  },
  actionUrl: String,
  expiresAt: Date, // Auto-expire old notifications
  metadata: {
    softwareName: String,
    expiryDate: Date,
    licenseType: String,
    vendor: String
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Indexes for performance
notificationSchema.index({ userId: 1, isRead: 1 });
notificationSchema.index({ userId: 1, type: 1, createdAt: -1 });
notificationSchema.index({ relatedLicense: 1, type: 1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Update the updatedAt field before saving
notificationSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Static method to prevent duplicate notifications
notificationSchema.statics.createUniqueNotification = async function(notificationData) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  // Check if similar notification exists today
  const existingNotification = await this.findOne({
    userId: notificationData.userId,
    type: notificationData.type,
    relatedLicense: notificationData.relatedLicense,
    createdAt: { $gte: today, $lt: tomorrow }
  });
  
  if (existingNotification) {
    return existingNotification; // Return existing notification
  }
  
  // Create new notification
  return await this.create(notificationData);
};

// Static method to mark notifications as read
notificationSchema.statics.markAsRead = async function(userId, notificationIds) {
  return await this.updateMany(
    { 
      userId, 
      _id: { $in: notificationIds } 
    },
    { 
      isRead: true, 
      readAt: new Date() 
    }
  );
};

// Static method to get unread count
notificationSchema.statics.getUnreadCount = async function(userId) {
  return await this.countDocuments({ userId, isRead: false });
};

// Virtual for time ago
notificationSchema.virtual('timeAgo').get(function() {
  const now = new Date();
  const diff = now - this.createdAt;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  return 'Just now';
});

notificationSchema.set('toJSON', { virtuals: true });
notificationSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Notification', notificationSchema);