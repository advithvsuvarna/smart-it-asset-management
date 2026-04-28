const mongoose = require('mongoose');

const licenseSchema = new mongoose.Schema({
  softwareName: { type: String, required: true },
  licenseType: { 
    type: String, 
    required: true,
    enum: ['Per User', 'Per Device', 'Subscription', 'Enterprise']
  },
  licenseKey: { type: String, required: true },
  totalPurchased: { type: Number, required: true },
  assignedLicenses: { type: Number, default: 0 },
  expiryDate: Date,
  cost: Number,
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
  // ── Asset linking ──────────────────────────────────────────────────────────
  linkedAsset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', default: null },
  renewalDate: Date,
  allocations: [{
    allocatedTo: { type: mongoose.Schema.Types.ObjectId, refPath: 'allocations.allocationType' },
    allocationType: { type: String, enum: ['User', 'Asset'] },
    allocatedDate: { type: Date, default: Date.now },
    revokedDate: Date,
    isActive: { type: Boolean, default: true }
  }],
  complianceStatus: { 
    type: String, 
    enum: ['Compliant', 'Overused', 'Underused'],
    default: 'Compliant'
  },
  emailNotificationsEnabled: { type: Boolean, default: true },
  lastReminderSent: Date,
  reminderCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

licenseSchema.virtual('availableLicenses').get(function() {
  return this.totalPurchased - this.assignedLicenses;
});

licenseSchema.set('toJSON', { virtuals: true });
licenseSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('License', licenseSchema);
