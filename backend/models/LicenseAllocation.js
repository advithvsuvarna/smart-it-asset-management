const mongoose = require('mongoose');

const licenseAllocationSchema = new mongoose.Schema({
  license: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'License', 
    required: true 
  },
  allocatedTo: { 
    type: mongoose.Schema.Types.ObjectId, 
    refPath: 'allocationType',
    required: true 
  },
  allocationType: { 
    type: String, 
    enum: ['User', 'Asset'], 
    required: true 
  },
  allocatedDate: { 
    type: Date, 
    default: Date.now 
  },
  revokedDate: Date,
  isActive: { 
    type: Boolean, 
    default: true 
  },
  // Email notification tracking
  lastReminderSent: Date,
  reminderCount: { 
    type: Number, 
    default: 0 
  },
  emailNotificationsEnabled: { 
    type: Boolean, 
    default: true 
  },
  customerExpiredNotifiedAt: Date,
  // Metadata
  notes: String,
  createdBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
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

// Update the updatedAt field before saving
licenseAllocationSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for efficient queries
licenseAllocationSchema.index({ license: 1, isActive: 1 });
licenseAllocationSchema.index({ allocatedTo: 1, allocationType: 1, isActive: 1 });
licenseAllocationSchema.index({ lastReminderSent: 1 });

// Virtual for days until license expiry
licenseAllocationSchema.virtual('daysUntilExpiry').get(function() {
  if (!this.license || !this.license.expiryDate) return null;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const expiryDate = new Date(this.license.expiryDate);
  expiryDate.setHours(0, 0, 0, 0);
  
  return Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
});

// Method to check if reminder should be sent
licenseAllocationSchema.methods.shouldSendReminder = function(daysRemaining) {
  if (!this.emailNotificationsEnabled) return false;

  // ── 1. Block if already sent today ──────────────────────────────────────
  if (this.lastReminderSent) {
    const lastSent = new Date(this.lastReminderSent);
    lastSent.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (lastSent.getTime() === today.getTime()) return false;
  }

  // ── 2. Expired: send only ONCE (tracked by customerExpiredNotifiedAt) ───
  if (daysRemaining <= 0) {
    return !this.customerExpiredNotifiedAt;
  }

  // ── 3. Send ONLY on exact threshold days: 7 and 1 ───────────────────────
  //    This prevents sending on day 6, 5, 4, 3, 2 etc.
  const EXACT_DAYS = [
    parseInt(process.env.REMINDER_DAYS_URGENT)   || 1,
    parseInt(process.env.REMINDER_DAYS_CRITICAL) || 7
  ];

  return EXACT_DAYS.includes(daysRemaining);
};

// Method to mark reminder as sent
licenseAllocationSchema.methods.markReminderSent = function(isExpired = false) {
  this.lastReminderSent = new Date();
  this.reminderCount = (this.reminderCount || 0) + 1;
  if (isExpired) this.customerExpiredNotifiedAt = new Date();
  return this.save();
};

licenseAllocationSchema.set('toJSON', { virtuals: true });
licenseAllocationSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('LicenseAllocation', licenseAllocationSchema);