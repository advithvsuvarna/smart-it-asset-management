const mongoose = require('mongoose');

const softwareSchema = new mongoose.Schema({
  softwareName: { type: String, required: true },
  version: String,
  vendor: String,
  category: { 
    type: String,
    enum: ['Operating System', 'Productivity', 'Security', 'Development', 'Database', 'Other']
  },
  installationCount: { type: Number, default: 0 },
  installedOn: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Asset' }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Software', softwareSchema);
