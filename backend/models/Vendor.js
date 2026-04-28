const mongoose = require('mongoose');

const vendorSchema = new mongoose.Schema({
  vendorName: { type: String, required: true },
  contactPerson: String,
  email: String,
  phone: String,
  address: String,
  website: String,
  contracts: [{
    contractType: { type: String, enum: ['AMC', 'Purchase Order', 'License Agreement', 'Other'] },
    contractNumber: String,
    startDate: Date,
    endDate: Date,
    value: Number,
    status: { type: String, enum: ['Active', 'Expired', 'Pending'], default: 'Active' }
  }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Vendor', vendorSchema);
