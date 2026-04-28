const express = require('express');
const router = express.Router();
const License = require('../models/License');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

// Get all licenses
router.get('/', protect, async (req, res) => {
  try {
    const licenses = await License.find()
      .populate('vendor')
      .populate('linkedAsset', 'assetName assetType serialNumber')
      .sort('-createdAt');
    res.json(licenses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get licenses linked to a specific asset
router.get('/by-asset/:assetId', protect, async (req, res) => {
  try {
    const licenses = await License.find({ linkedAsset: req.params.assetId })
      .populate('vendor', 'vendorName')
      .sort('-createdAt');
    res.json(licenses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get license by ID
router.get('/:id', protect, async (req, res) => {
  try {
    const license = await License.findById(req.params.id)
      .populate('vendor')
      .populate('linkedAsset', 'assetName assetType serialNumber')
      .populate('allocations.allocatedTo');
    if (!license) {
      return res.status(404).json({ message: 'License not found' });
    }
    res.json(license);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create license
router.post('/', protect, authorize('Admin', 'IT Technician'), async (req, res) => {
  try {
    const license = await License.create(req.body);
    
    // Check compliance
    await checkLicenseCompliance(license);
    
    res.status(201).json(license);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update license
router.put('/:id', protect, authorize('Admin', 'IT Technician'), async (req, res) => {
  try {
    const license = await License.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );
    
    if (!license) {
      return res.status(404).json({ message: 'License not found' });
    }
    
    await checkLicenseCompliance(license);
    res.json(license);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete license
router.delete('/:id', protect, authorize('Admin'), async (req, res) => {
  try {
    const license = await License.findByIdAndDelete(req.params.id);
    if (!license) {
      return res.status(404).json({ message: 'License not found' });
    }
    res.json({ message: 'License deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Allocate license
router.post('/:id/allocate', protect, authorize('Admin', 'IT Technician'), async (req, res) => {
  try {
    const { allocatedTo, allocationType } = req.body;
    const license = await License.findById(req.params.id);
    
    if (!license) {
      return res.status(404).json({ message: 'License not found' });
    }
    
    if (license.assignedLicenses >= license.totalPurchased) {
      return res.status(400).json({ message: 'No available licenses' });
    }
    
    license.allocations.push({ allocatedTo, allocationType, isActive: true });
    license.assignedLicenses += 1;
    
    await checkLicenseCompliance(license);
    await license.save();
    
    res.json(license);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Revoke license
router.post('/:id/revoke/:allocationId', protect, authorize('Admin', 'IT Technician'), async (req, res) => {
  try {
    const license = await License.findById(req.params.id);
    
    if (!license) {
      return res.status(404).json({ message: 'License not found' });
    }
    
    const allocation = license.allocations.id(req.params.allocationId);
    if (!allocation) {
      return res.status(404).json({ message: 'Allocation not found' });
    }
    
    allocation.isActive = false;
    allocation.revokedDate = Date.now();
    license.assignedLicenses -= 1;
    
    await checkLicenseCompliance(license);
    await license.save();
    
    res.json(license);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get compliance report
router.get('/reports/compliance', protect, async (req, res) => {
  try {
    const licenses = await License.find();
    
    const report = {
      compliant: licenses.filter(l => l.complianceStatus === 'Compliant').length,
      overused: licenses.filter(l => l.complianceStatus === 'Overused').length,
      underused: licenses.filter(l => l.complianceStatus === 'Underused').length,
      total: licenses.length,
      details: licenses.map(l => ({
        softwareName: l.softwareName,
        totalPurchased: l.totalPurchased,
        assignedLicenses: l.assignedLicenses,
        availableLicenses: l.availableLicenses,
        complianceStatus: l.complianceStatus,
        utilizationPercentage: ((l.assignedLicenses / l.totalPurchased) * 100).toFixed(2)
      }))
    };
    
    res.json(report);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Helper function to check compliance
async function checkLicenseCompliance(license) {
  const utilizationRate = license.assignedLicenses / license.totalPurchased;
  
  if (license.assignedLicenses > license.totalPurchased) {
    license.complianceStatus = 'Overused';
    await Notification.create({
      type: 'License Overuse',
      title: `License Overuse: ${license.softwareName}`,
      message: `${license.softwareName} has exceeded purchased licenses`,
      severity: 'Critical',
      relatedTo: { model: 'License', id: license._id }
    });
  } else if (utilizationRate < 0.5 && license.assignedLicenses > 0) {
    license.complianceStatus = 'Underused';
  } else {
    license.complianceStatus = 'Compliant';
  }
  
  // Check expiry
  if (license.expiryDate) {
    const daysUntilExpiry = Math.ceil((license.expiryDate - Date.now()) / (1000 * 60 * 60 * 24));
    if (daysUntilExpiry <= 30 && daysUntilExpiry > 0) {
      await Notification.create({
        type: 'License Expiry',
        title: `License Expiring Soon: ${license.softwareName}`,
        message: `${license.softwareName} license expires in ${daysUntilExpiry} days`,
        severity: 'Warning',
        relatedTo: { model: 'License', id: license._id }
      });
    }
  }
}

module.exports = router;
