const mongoose = require('mongoose');

const emailLogSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['License Expiry Warning', 'License Expiry Critical', 'License Expired', 'License Expiry Urgent', 'Asset Maintenance', 'Ticket SLA Breach', 'Login Notification', 'Welcome Email'],
    required: true
  },
  recipient: {
    email: { type: String, required: true },
    name: String,
    role: String
  },
  subject: { type: String, required: true },
  body: String,
  relatedTo: {
    model: { type: String, enum: ['License', 'Asset', 'Ticket', 'User'] },
    id: mongoose.Schema.Types.ObjectId,
    name: String
  },
  status: {
    type: String,
    enum: ['Sent', 'Failed', 'Pending'],
    default: 'Pending'
  },
  error: String,
  sentAt: Date,
  createdAt: { type: Date, default: Date.now }
});

// Index for faster queries
emailLogSchema.index({ createdAt: -1 });
emailLogSchema.index({ 'relatedTo.id': 1, type: 1 });
emailLogSchema.index({ status: 1 });

module.exports = mongoose.model('EmailLog', emailLogSchema);
