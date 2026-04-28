const express = require('express');
const router = express.Router();
const Vendor = require('../models/Vendor');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

// Get all vendors
router.get('/', protect, async (req, res) => {
  try {
    const vendors = await Vendor.find().sort('-createdAt');
    res.json(vendors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get vendor by ID
router.get('/:id', protect, async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }
    res.json(vendor);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create vendor
router.post('/', protect, authorize('Admin', 'IT Technician'), async (req, res) => {
  try {
    const vendor = await Vendor.create(req.body);
    res.status(201).json(vendor);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update vendor
router.put('/:id', protect, authorize('Admin', 'IT Technician'), async (req, res) => {
  try {
    const vendor = await Vendor.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }
    
    // Check contract expiry
    if (vendor.contracts && vendor.contracts.length > 0) {
      for (const contract of vendor.contracts) {
        if (contract.endDate) {
          const daysUntilExpiry = Math.ceil((contract.endDate - Date.now()) / (1000 * 60 * 60 * 24));
          if (daysUntilExpiry <= 30 && daysUntilExpiry > 0) {
            await Notification.create({
              type: 'Contract Renewal',
              title: `Contract Expiring: ${vendor.vendorName}`,
              message: `${contract.contractType} with ${vendor.vendorName} expires in ${daysUntilExpiry} days`,
              severity: 'Warning',
              relatedTo: { model: 'Vendor', id: vendor._id }
            });
          }
        }
      }
    }
    
    res.json(vendor);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete vendor
router.delete('/:id', protect, authorize('Admin'), async (req, res) => {
  try {
    const vendor = await Vendor.findByIdAndDelete(req.params.id);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }
    res.json({ message: 'Vendor deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
