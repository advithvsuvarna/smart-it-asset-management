const express = require('express');
const router = express.Router();
const Asset = require('../models/Asset');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

// Get all assets
router.get('/', protect, async (req, res) => {
  try {
    const { status, category, department } = req.query;
    let query = {};
    
    if (status) query.status = status;
    if (category) query.category = category;
    if (department) query.department = department;
    
    const assets = await Asset.find(query)
      .populate('vendor')
      .populate('assignedTo', 'name email department')
      .populate('installedSoftware')
      .sort('-createdAt');
    
    res.json(assets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get asset by ID
router.get('/:id', protect, async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id)
      .populate('vendor')
      .populate('assignedTo')
      .populate('installedSoftware');
    
    if (!asset) {
      return res.status(404).json({ message: 'Asset not found' });
    }
    
    res.json(asset);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create asset
router.post('/', protect, authorize('Admin', 'IT Technician'), async (req, res) => {
  try {
    const asset = await Asset.create({
      ...req.body,
      createdBy: req.user._id
    });
    
    await checkWarrantyExpiry(asset);
    res.status(201).json(asset);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update asset
router.put('/:id', protect, authorize('Admin', 'IT Technician'), async (req, res) => {
  try {
    const asset = await Asset.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );
    
    if (!asset) {
      return res.status(404).json({ message: 'Asset not found' });
    }
    
    await checkWarrantyExpiry(asset);
    res.json(asset);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete asset
router.delete('/:id', protect, authorize('Admin'), async (req, res) => {
  try {
    const asset = await Asset.findByIdAndDelete(req.params.id);
    if (!asset) {
      return res.status(404).json({ message: 'Asset not found' });
    }
    res.json({ message: 'Asset deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Assign asset to user
router.post('/:id/assign', protect, authorize('Admin', 'IT Technician'), async (req, res) => {
  try {
    const { userId } = req.body;
    const asset = await Asset.findByIdAndUpdate(
      req.params.id,
      { 
        assignedTo: userId, 
        assignedDate: Date.now(),
        status: 'Assigned',
        updatedAt: Date.now()
      },
      { new: true }
    ).populate('assignedTo');
    
    if (!asset) {
      return res.status(404).json({ message: 'Asset not found' });
    }
    
    res.json(asset);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Unassign asset
router.post('/:id/unassign', protect, authorize('Admin', 'IT Technician'), async (req, res) => {
  try {
    const asset = await Asset.findByIdAndUpdate(
      req.params.id,
      { 
        assignedTo: null, 
        assignedDate: null,
        status: 'Available',
        updatedAt: Date.now()
      },
      { new: true }
    );
    
    if (!asset) {
      return res.status(404).json({ message: 'Asset not found' });
    }
    
    res.json(asset);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Helper function
async function checkWarrantyExpiry(asset) {
  if (asset.warrantyExpiry) {
    const daysUntilExpiry = Math.ceil((asset.warrantyExpiry - Date.now()) / (1000 * 60 * 60 * 24));
    if (daysUntilExpiry <= 30 && daysUntilExpiry > 0) {
      await Notification.create({
        type: 'Warranty Expiry',
        title: `Warranty Expiring: ${asset.assetName}`,
        message: `Warranty for ${asset.assetName} expires in ${daysUntilExpiry} days`,
        severity: 'Warning',
        relatedTo: { model: 'Asset', id: asset._id }
      });
    }
  }
}

module.exports = router;
