const express = require('express');
const router = express.Router();
const Asset = require('../models/Asset');
const { protect } = require('../middleware/auth');

// Get current user's assets
router.get('/', protect, async (req, res) => {
  try {
    const License = require('../models/License');
    const assets = await Asset.find({ 
      $or: [
        { assignedTo: req.user._id },
        { createdBy: req.user._id }
      ]
    })
    .populate('vendor')
    .populate('installedSoftware')
    .populate('assignedTo', 'name email')
    .sort('-createdAt');

    // Attach linked license to each asset
    const assetIds = assets.map(a => a._id);
    const licenses = await License.find({ linkedAsset: { $in: assetIds } })
      .select('softwareName licenseKey expiryDate licenseType linkedAsset');

    const licenseMap = {};
    licenses.forEach(l => { licenseMap[l.linkedAsset.toString()] = l; });

    const result = assets.map(a => ({
      ...a.toObject(),
      linkedLicense: licenseMap[a._id.toString()] || null
    }));

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single asset by ID (only if user owns it)
router.get('/:id', protect, async (req, res) => {
  try {
    const asset = await Asset.findOne({
      _id: req.params.id,
      $or: [
        { assignedTo: req.user._id },
        { createdBy: req.user._id }
      ]
    })
    .populate('vendor')
    .populate('installedSoftware')
    .populate('assignedTo', 'name email');
    
    if (!asset) {
      return res.status(404).json({ message: 'Asset not found or access denied' });
    }
    
    res.json(asset);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create new asset for current user
router.post('/', protect, async (req, res) => {
  try {
    const assetData = {
      ...req.body,
      createdBy: req.user._id,
      assignedTo: req.user._id,
      assignedDate: new Date(),
      status: 'Assigned'
    };
    
    const asset = await Asset.create(assetData);
    res.status(201).json(asset);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update user's own asset
router.put('/:id', protect, async (req, res) => {
  try {
    const asset = await Asset.findOne({
      _id: req.params.id,
      $or: [
        { assignedTo: req.user._id },
        { createdBy: req.user._id }
      ]
    });
    
    if (!asset) {
      return res.status(404).json({ message: 'Asset not found or access denied' });
    }
    
    const updatedAsset = await Asset.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );
    
    res.json(updatedAsset);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete user's own asset
router.delete('/:id', protect, async (req, res) => {
  try {
    const asset = await Asset.findOne({
      _id: req.params.id,
      createdBy: req.user._id
    });
    
    if (!asset) {
      return res.status(404).json({ message: 'Asset not found or access denied' });
    }
    
    await Asset.findByIdAndDelete(req.params.id);
    res.json({ message: 'Asset deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
