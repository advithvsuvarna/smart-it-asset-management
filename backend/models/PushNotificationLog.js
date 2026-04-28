const mongoose = require('mongoose');

const pushNotificationLogSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  deviceToken: { 
    type: String, 
    required: true 
  },
  type: {
    type: String,
    enum: ['login_notification', 'license_expiry', 'system_alert', 'custom_notification', 'bulk_notification'],
    required: true
  },
  title: { 
    type: String, 
    required: true 
  },
  body: { 
    type: String, 
    required: true 
  },
  status: {
    type: String,
    enum: ['sent', 'failed', 'pending'],
    default: 'pending'
  },
  messageId: String, // FCM message ID
  error: String,
  metadata: {
    ipAddress: String,
    userAgent: String,
    platform: String, // 'web', 'android', 'ios'
    appVersion: String
  },
  sentAt: { 
    type: Date, 
    default: Date.now 
  },
  deliveredAt: Date,
  clickedAt: Date,
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Indexes for performance
pushNotificationLogSchema.index({ userId: 1, createdAt: -1 });
pushNotificationLogSchema.index({ status: 1, createdAt: -1 });
pushNotificationLogSchema.index({ type: 1, createdAt: -1 });
pushNotificationLogSchema.index({ deviceToken: 1 });

// Static method to get user's notification history
pushNotificationLogSchema.statics.getUserHistory = async function(userId, limit = 50) {
  return await this.find({ userId })
    .sort('-createdAt')
    .limit(limit)
    .populate('userId', 'name email role');
};

// Static method to get notification statistics
pushNotificationLogSchema.statics.getStats = async function(dateRange = {}) {
  const { startDate, endDate } = dateRange;
  let matchQuery = {};
  
  if (startDate && endDate) {
    matchQuery.createdAt = { 
      $gte: new Date(startDate), 
      $lte: new Date(endDate) 
    };
  }

  return await this.aggregate([
    { $match: matchQuery },
    {
      $facet: {
        byStatus: [
          { $group: { _id: '$status', count: { $sum: 1 } } }
        ],
        byType: [
          { $group: { _id: '$type', count: { $sum: 1 } } }
        ],
        byDay: [
          {
            $group: {
              _id: { 
                $dateToString: { 
                  format: '%Y-%m-%d', 
                  date: '$createdAt' 
                } 
              },
              count: { $sum: 1 }
            }
          },
          { $sort: { '_id': 1 } }
        ],
        total: [
          { $count: 'total' }
        ]
      }
    }
  ]);
};

// Method to mark as delivered
pushNotificationLogSchema.methods.markDelivered = function() {
  this.deliveredAt = new Date();
  return this.save();
};

// Method to mark as clicked
pushNotificationLogSchema.methods.markClicked = function() {
  this.clickedAt = new Date();
  return this.save();
};

module.exports = mongoose.model('PushNotificationLog', pushNotificationLogSchema);