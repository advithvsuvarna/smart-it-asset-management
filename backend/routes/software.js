const express = require('express');
const router = express.Router();
const Software = require('../models/Software');
const Asset = require('../models/Asset');
const { protect, authorize } = require('../middleware/auth');

// Get all software
router.get('/', protect, async (req, res) => {
  try {
    const software = await Software.find().populate('installedOn').sort('-createdAt');
    res.json(software);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get software by ID
router.get('/:id', protect, async (req, res) => {
  try {
    const software = await Software.findById(req.params.id).populate('installedOn');
    if (!software) {
      return res.status(404).json({ message: 'Software not found' });
    }
    res.json(software);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create software
router.post('/', protect, authorize('Admin', 'IT Technician'), async (req, res) => {
  try {
    const software = await Software.create(req.body);
    res.status(201).json(software);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update software
router.put('/:id', protect, authorize('Admin', 'IT Technician'), async (req, res) => {
  try {
    const software = await Software.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!software) {
      return res.status(404).json({ message: 'Software not found' });
    }
    
    res.json(software);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete software
router.delete('/:id', protect, authorize('Admin'), async (req, res) => {
  try {
    const software = await Software.findByIdAndDelete(req.params.id);
    if (!software) {
      return res.status(404).json({ message: 'Software not found' });
    }
    res.json({ message: 'Software deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Install software on asset
router.post('/:id/install/:assetId', protect, authorize('Admin', 'IT Technician'), async (req, res) => {
  try {
    const software = await Software.findById(req.params.id);
    const asset = await Asset.findById(req.params.assetId);
    
    if (!software || !asset) {
      return res.status(404).json({ message: 'Software or Asset not found' });
    }
    
    if (!software.installedOn.includes(req.params.assetId)) {
      software.installedOn.push(req.params.assetId);
      software.installationCount += 1;
      await software.save();
    }
    
    if (!asset.installedSoftware.includes(req.params.id)) {
      asset.installedSoftware.push(req.params.id);
      await asset.save();
    }
    
    res.json({ software, asset });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Uninstall software from asset
router.delete('/:id/uninstall/:assetId', protect, authorize('Admin', 'IT Technician'), async (req, res) => {
  try {
    const software = await Software.findById(req.params.id);
    const asset = await Asset.findById(req.params.assetId);
    
    if (!software || !asset) {
      return res.status(404).json({ message: 'Software or Asset not found' });
    }
    
    software.installedOn = software.installedOn.filter(id => id.toString() !== req.params.assetId);
    software.installationCount = Math.max(0, software.installationCount - 1);
    await software.save();
    
    asset.installedSoftware = asset.installedSoftware.filter(id => id.toString() !== req.params.id);
    await asset.save();
    
    res.json({ software, asset });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
