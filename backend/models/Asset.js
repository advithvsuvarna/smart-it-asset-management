const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema({
  assetName: { type: String, required: true },
  customerEmail: {
    type: String,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Invalid customer email address']
  },
  assetType: {
    type: String,
    required: true,
    enum: ['IT', 'Non-IT'],
    default: 'IT'
  },
  category: { 
    type: String, 
    required: true
  },
  serialNumber: { type: String, unique: true },
  // IT Asset specific fields
  ipAddress: String,
  macAddress: String,
  installedSoftware: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Software' }],
  // Common fields
  location: String,
  department: String,
  purchaseDate: Date,
  warrantyExpiry: Date,
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
  cost: Number,
  status: { 
    type: String, 
    enum: ['Available', 'Assigned', 'Maintenance', 'Retired'],
    default: 'Available'
  },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignedDate: Date,
  // Non-IT Asset specific fields
  maintenanceFrequency: {
    type: String,
    enum: ['Monthly', 'Quarterly', 'Yearly', 'None'],
    default: 'None'
  },
  nextMaintenanceDate: Date,
  lastMaintenanceDate: Date,
  // Common fields
  documents: [{
    name: String,
    url: String,
    uploadDate: { type: Date, default: Date.now }
  }],
  notes: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  // Depreciation fields (applies to both)
  salvageValue: { type: Number, default: 0 },
  usefulLife: { type: Number, default: 5 } // in years
});

// Virtual for current value (depreciation calculation)
assetSchema.virtual('currentValue').get(function() {
  if (!this.cost || !this.purchaseDate) return this.cost || 0;
  
  const ageInYears = (Date.now() - new Date(this.purchaseDate)) / (1000 * 60 * 60 * 24 * 365);
  const annualDepreciation = (this.cost - this.salvageValue) / this.usefulLife;
  const totalDepreciation = annualDepreciation * ageInYears;
  const currentValue = Math.max(this.cost - totalDepreciation, this.salvageValue);
  
  return Math.round(currentValue * 100) / 100;
});

// Virtual for asset age
assetSchema.virtual('assetAge').get(function() {
  if (!this.purchaseDate) return 0;
  const ageInDays = Math.floor((Date.now() - new Date(this.purchaseDate)) / (1000 * 60 * 60 * 24));
  return ageInDays;
});

// Virtual for maintenance due status
assetSchema.virtual('isMaintenanceDue').get(function() {
  if (this.assetType !== 'Non-IT' || !this.nextMaintenanceDate) return false;
  const daysUntilMaintenance = Math.ceil((new Date(this.nextMaintenanceDate) - Date.now()) / (1000 * 60 * 60 * 24));
  return daysUntilMaintenance <= 7 && daysUntilMaintenance >= 0;
});

// Virtual for maintenance overdue
assetSchema.virtual('isMaintenanceOverdue').get(function() {
  if (this.assetType !== 'Non-IT' || !this.nextMaintenanceDate) return false;
  return new Date(this.nextMaintenanceDate) < new Date();
});

assetSchema.set('toJSON', { virtuals: true });
assetSchema.set('toObject', { virtuals: true });

// Pre-save hook to auto-generate serial number
assetSchema.pre('save', async function(next) {
  // Only generate if this is a new document and serialNumber is not provided
  if (this.isNew && !this.serialNumber) {
    try {
      const Asset = mongoose.model('Asset');
      
      // Determine prefix based on asset type
      const prefix = this.assetType === 'IT' ? 'IT' : 'NIT';
      
      // Count existing assets of this type
      const count = await Asset.countDocuments({ 
        serialNumber: new RegExp(`^${prefix}-`) 
      });
      
      // Generate sequential number with leading zeros (4 digits)
      const sequentialNumber = String(count + 1).padStart(4, '0');
      
      // Create serial number
      this.serialNumber = `${prefix}-${sequentialNumber}`;
      
      console.log(`✅ Auto-generated serial number: ${this.serialNumber}`);
    } catch (error) {
      console.error('❌ Error generating serial number:', error);
      return next(error);
    }
  }
  next();
});

// Validation: NON-IT assets cannot have installed software
assetSchema.pre('save', function(next) {
  if (this.assetType === 'Non-IT' && this.installedSoftware && this.installedSoftware.length > 0) {
    return next(new Error('Non-IT assets cannot have installed software'));
  }
  next();
});

module.exports = mongoose.model('Asset', assetSchema);
