const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  action: { 
    type: String, 
    required: true,
    enum: [
      'License Assigned', 'License Revoked', 'License Expired', 'License Created', 'License Updated',
      'Asset Created', 'Asset Updated', 'Asset Deleted', 'Asset Assigned', 'Asset Unassigned',
      'Software Installed', 'Software Uninstalled', 'Software Created',
      'Ticket Created', 'Ticket Updated', 'Ticket Closed',
      'User Login', 'User Logout', 'User Created',
      'Vendor Created', 'Vendor Updated'
    ]
  },
  entityType: { 
    type: String, 
    enum: ['License', 'Asset', 'Software', 'Ticket', 'User', 'Vendor'],
    required: true
  },
  entityId: mongoose.Schema.Types.ObjectId,
  entityName: String,
  performedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User',
    required: true
  },
  details: String,
  metadata: mongoose.Schema.Types.Mixed,
  ipAddress: String,
  timestamp: { type: Date, default: Date.now }
});

// Index for faster queries
auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ performedBy: 1 });
auditLogSchema.index({ entityType: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
