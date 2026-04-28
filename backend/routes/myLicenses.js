const express = require('express');
const router = express.Router();
const License = require('../models/License');
const LicenseAllocation = require('../models/LicenseAllocation');
const { protect } = require('../middleware/auth');

// ── IMPORTANT: specific routes MUST come before /:id ──────────────────────────

// Get current user's assets (for linking dropdown in license form)
router.get('/assets/list', protect, async (req, res) => {
  try {
    const Asset = require('../models/Asset');
    const assets = await Asset.find({
      $or: [{ assignedTo: req.user._id }, { createdBy: req.user._id }]
    }).select('_id assetName category serialNumber').sort('assetName');
    res.json(assets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get license statistics for current user
router.get('/stats/summary', protect, async (req, res) => {
  try {
    const allocations = await LicenseAllocation.find({
      allocatedTo: req.user._id,
      allocationType: 'User',
      isActive: true
    }).populate('license');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const stats = { total: allocations.length, active: 0, expiringSoon: 0, expired: 0 };

    allocations.forEach(allocation => {
      if (!allocation.license || !allocation.license.expiryDate) { stats.active++; return; }
      const expiryDate = new Date(allocation.license.expiryDate);
      expiryDate.setHours(0, 0, 0, 0);
      const daysRemaining = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
      if (daysRemaining < 0) stats.expired++;
      else if (daysRemaining <= 30) stats.expiringSoon++;
      else stats.active++;
    });

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get current user's licenses
router.get('/', protect, async (req, res) => {
  try {
    const allocations = await LicenseAllocation.find({
      allocatedTo: req.user._id,
      allocationType: 'User',
      isActive: true
    })
    .populate({
      path: 'license',
      populate: [
        { path: 'vendor' },
        { path: 'linkedAsset', select: 'assetName category serialNumber' }
      ]
    })
    .sort('-allocatedDate');

    const licenses = allocations
      .filter(a => a.license)
      .map(a => ({
        ...a.license.toObject(),
        allocationId: a._id,
        allocatedDate: a.allocatedDate,
        daysUntilExpiry: a.daysUntilExpiry,
        emailNotificationsEnabled: a.emailNotificationsEnabled
      }));

    res.json(licenses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single license by ID (only if user has it allocated)
router.get('/:id', protect, async (req, res) => {
  try {
    const allocation = await LicenseAllocation.findOne({
      license: req.params.id,
      allocatedTo: req.user._id,
      allocationType: 'User',
      isActive: true
    })
    .populate({
      path: 'license',
      populate: [
        { path: 'vendor' },
        { path: 'linkedAsset', select: 'assetName category serialNumber' }
      ]
    });

    if (!allocation || !allocation.license) {
      return res.status(404).json({ message: 'License not found or access denied' });
    }

    res.json({
      ...allocation.license.toObject(),
      allocationId: allocation._id,
      allocatedDate: allocation.allocatedDate,
      daysUntilExpiry: allocation.daysUntilExpiry,
      emailNotificationsEnabled: allocation.emailNotificationsEnabled
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create new license and auto-assign to current user
router.post('/', protect, async (req, res) => {
  try {
    const linkedAsset = req.body.linkedAsset || null;

    // Validation: prevent linking multiple licenses to the same asset
    if (linkedAsset) {
      const existing = await License.findOne({ linkedAsset });
      if (existing) {
        return res.status(400).json({
          message: `Asset is already linked to license "${existing.softwareName}". Each asset can only have one linked license.`
        });
      }
    }

    const licenseData = {
      ...req.body,
      assignedLicenses: 1,
      createdBy: req.user._id,
      linkedAsset
    };

    const license = await License.create(licenseData);

    const allocation = await LicenseAllocation.create({
      license: license._id,
      allocatedTo: req.user._id,
      allocationType: 'User',
      allocatedDate: new Date(),
      isActive: true,
      emailNotificationsEnabled: true,
      createdBy: req.user._id
    });

    await license.populate({ path: 'linkedAsset', select: 'assetName category serialNumber' });

    res.status(201).json({
      ...license.toObject(),
      allocationId: allocation._id,
      allocatedDate: allocation.allocatedDate
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update email notification settings for user's license
router.put('/:allocationId/notifications', protect, async (req, res) => {
  try {
    const { emailNotificationsEnabled } = req.body;

    const allocation = await LicenseAllocation.findOne({
      _id: req.params.allocationId,
      allocatedTo: req.user._id
    });

    if (!allocation) {
      return res.status(404).json({ message: 'License allocation not found or access denied' });
    }

    allocation.emailNotificationsEnabled = emailNotificationsEnabled;
    await allocation.save();

    res.json({
      message: 'Notification settings updated',
      emailNotificationsEnabled: allocation.emailNotificationsEnabled
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
