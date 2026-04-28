const express = require('express');
const router = express.Router();
const Asset = require('../models/Asset');
const License = require('../models/License');
const { protect, adminOnly } = require('../middleware/auth');

// ── Export assets CSV/Excel data ──────────────────────────────────────────────
router.get('/assets/export', protect, async (req, res) => {
  try {
    const { startDate, endDate, assetType, status } = req.query;
    const query = {};
    if (assetType && assetType !== 'all') query.assetType = assetType;
    if (status && status !== 'all') query.status = status;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) { const e = new Date(endDate); e.setHours(23,59,59,999); query.createdAt.$lte = e; }
    }

    const assets = await Asset.find(query)
      .populate('vendor', 'vendorName')
      .populate('assignedTo', 'name email');

    const rows = assets.map(a => ({
      'Asset Name': a.assetName,
      'Type': a.assetType,
      'Category': a.category || '',
      'Serial Number': a.serialNumber || '',
      'Status': a.status,
      'Assigned To': a.assignedTo?.name || 'Unassigned',
      'Department': a.department || '',
      'Location': a.location || '',
      'Vendor': a.vendor?.vendorName || '',
      'Cost ($)': a.cost || 0,
      'Purchase Date': a.purchaseDate ? new Date(a.purchaseDate).toLocaleDateString() : '',
      'Warranty Expiry': a.warrantyExpiry ? new Date(a.warrantyExpiry).toLocaleDateString() : '',
      'IP Address': a.ipAddress || '',
      'MAC Address': a.macAddress || ''
    }));

    res.json({ rows, total: rows.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ── Export licenses CSV/Excel data ────────────────────────────────────────────
router.get('/licenses/export', protect, async (req, res) => {
  try {
    const { startDate, endDate, status } = req.query;
    const query = {};
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) { const e = new Date(endDate); e.setHours(23,59,59,999); query.createdAt.$lte = e; }
    }

    const licenses = await License.find(query).populate('vendor', 'vendorName');
    const today = new Date(); today.setHours(0,0,0,0);

    const rows = licenses.map(l => {
      const days = l.expiryDate ? Math.ceil((new Date(l.expiryDate) - today) / 86400000) : null;
      let expiryStatus = 'No Expiry';
      if (days !== null) expiryStatus = days < 0 ? 'Expired' : days <= 7 ? 'Critical' : days <= 30 ? 'Warning' : 'Active';
      return {
        'Software Name': l.softwareName,
        'License Type': l.licenseType,
        'License Key': l.licenseKey,
        'Total Purchased': l.totalPurchased,
        'Assigned': l.assignedLicenses,
        'Available': l.availableLicenses,
        'Compliance': l.complianceStatus,
        'Expiry Status': expiryStatus,
        'Days Remaining': days ?? 'N/A',
        'Expiry Date': l.expiryDate ? new Date(l.expiryDate).toLocaleDateString() : '',
        'Vendor': l.vendor?.vendorName || '',
        'Cost ($)': l.cost || 0
      };
    });

    res.json({ rows, total: rows.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ── Custom date-range report ──────────────────────────────────────────────────
router.get('/custom', protect, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 86400000);
    const end   = endDate   ? new Date(endDate)   : new Date();
    end.setHours(23, 59, 59, 999);

    const dateFilter = { createdAt: { $gte: start, $lte: end } };

    const [assetsAdded, licensesAdded, ticketsRaised] = await Promise.all([
      Asset.countDocuments(dateFilter),
      License.countDocuments(dateFilter),
      require('../models/Ticket').countDocuments(dateFilter)
    ]);

    const today = new Date(); today.setHours(0,0,0,0);
    const expiredLicenses = await License.countDocuments({ expiryDate: { $lt: today } });
    const expiringLicenses = await License.countDocuments({
      expiryDate: { $gte: today, $lte: new Date(today.getTime() + 30 * 86400000) }
    });

    const assetsByType = await Asset.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$assetType', count: { $sum: 1 } } }
    ]);

    const assetsByStatus = await Asset.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const recentAssets = await Asset.find(dateFilter)
      .select('assetName assetType status serialNumber createdAt')
      .populate('assignedTo', 'name')
      .sort('-createdAt').limit(10);

    const recentLicenses = await License.find(dateFilter)
      .select('softwareName licenseType expiryDate complianceStatus createdAt')
      .sort('-createdAt').limit(10);

    res.json({
      period: { start, end },
      summary: { assetsAdded, licensesAdded, ticketsRaised, expiredLicenses, expiringLicenses },
      assetsByType,
      assetsByStatus,
      recentAssets,
      recentLicenses
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ── Keep existing routes ──────────────────────────────────────────────────────
router.get('/assets/csv', protect, async (req, res) => {
  try {
    const assets = await Asset.find().populate('vendor', 'vendorName').populate('assignedTo', 'name email');
    const csvData = assets.map(asset => ({
      'Asset Name': asset.assetName, 'Category': asset.category,
      'Serial Number': asset.serialNumber, 'Status': asset.status,
      'Assigned To': asset.assignedTo ? asset.assignedTo.name : 'Unassigned',
      'Cost': asset.cost || 0,
      'Purchase Date': asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString() : 'N/A'
    }));
    res.json(csvData);
  } catch (error) { res.status(500).json({ message: error.message }); }
});

router.get('/licenses/csv', protect, async (req, res) => {
  try {
    const licenses = await License.find().populate('vendor', 'vendorName');
    const csvData = licenses.map(l => ({
      'Software Name': l.softwareName, 'License Type': l.licenseType,
      'Total Purchased': l.totalPurchased, 'Assigned': l.assignedLicenses,
      'Compliance Status': l.complianceStatus,
      'Expiry Date': l.expiryDate ? new Date(l.expiryDate).toLocaleDateString() : 'N/A'
    }));
    res.json(csvData);
  } catch (error) { res.status(500).json({ message: error.message }); }
});

router.get('/licenses/expiry', protect, async (req, res) => {
  try {
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    const [expiring, expired] = await Promise.all([
      License.find({ expiryDate: { $gte: new Date(), $lte: thirtyDaysFromNow } }).populate('vendor', 'vendorName'),
      License.find({ expiryDate: { $lt: new Date() } }).populate('vendor', 'vendorName')
    ]);
    res.json({ expiring, expired });
  } catch (error) { res.status(500).json({ message: error.message }); }
});

router.get('/cost-analysis', protect, async (req, res) => {
  try {
    const [assetCostByCategory, assetCostByDepartment, licenseCostByType, totalAssetCost, totalLicenseCost] = await Promise.all([
      Asset.aggregate([{ $group: { _id: '$category', totalCost: { $sum: '$cost' }, count: { $sum: 1 } } }, { $sort: { totalCost: -1 } }]),
      Asset.aggregate([{ $group: { _id: '$department', totalCost: { $sum: '$cost' }, count: { $sum: 1 } } }, { $sort: { totalCost: -1 } }]),
      License.aggregate([{ $group: { _id: '$licenseType', totalCost: { $sum: '$cost' }, count: { $sum: 1 } } }, { $sort: { totalCost: -1 } }]),
      Asset.aggregate([{ $group: { _id: null, total: { $sum: '$cost' } } }]),
      License.aggregate([{ $group: { _id: null, total: { $sum: '$cost' } } }])
    ]);
    res.json({
      assets: { byCategory: assetCostByCategory, byDepartment: assetCostByDepartment, total: totalAssetCost[0]?.total || 0 },
      licenses: { byType: licenseCostByType, total: totalLicenseCost[0]?.total || 0 },
      grandTotal: (totalAssetCost[0]?.total || 0) + (totalLicenseCost[0]?.total || 0)
    });
  } catch (error) { res.status(500).json({ message: error.message }); }
});

module.exports = router;


// Export assets to CSV
router.get('/assets/csv', protect, async (req, res) => {
  try {
    const assets = await Asset.find()
      .populate('vendor', 'vendorName')
      .populate('assignedTo', 'name email');
    
    const csvData = assets.map(asset => ({
      'Asset Name': asset.assetName,
      'Category': asset.category,
      'Serial Number': asset.serialNumber,
      'IP Address': asset.ipAddress || 'N/A',
      'Location': asset.location || 'N/A',
      'Department': asset.department || 'N/A',
      'Status': asset.status,
      'Assigned To': asset.assignedTo ? asset.assignedTo.name : 'Unassigned',
      'Vendor': asset.vendor ? asset.vendor.vendorName : 'N/A',
      'Cost': asset.cost || 0,
      'Purchase Date': asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString() : 'N/A',
      'Warranty Expiry': asset.warrantyExpiry ? new Date(asset.warrantyExpiry).toLocaleDateString() : 'N/A'
    }));
    
    res.json(csvData);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Export licenses to CSV
router.get('/licenses/csv', protect, async (req, res) => {
  try {
    const licenses = await License.find().populate('vendor', 'vendorName');
    
    const csvData = licenses.map(license => ({
      'Software Name': license.softwareName,
      'License Type': license.licenseType,
      'License Key': license.licenseKey,
      'Total Purchased': license.totalPurchased,
      'Assigned': license.assignedLicenses,
      'Available': license.availableLicenses,
      'Compliance Status': license.complianceStatus,
      'Vendor': license.vendor ? license.vendor.vendorName : 'N/A',
      'Cost': license.cost || 0,
      'Expiry Date': license.expiryDate ? new Date(license.expiryDate).toLocaleDateString() : 'N/A',
      'Renewal Date': license.renewalDate ? new Date(license.renewalDate).toLocaleDateString() : 'N/A'
    }));
    
    res.json(csvData);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// License expiry report
router.get('/licenses/expiry', protect, async (req, res) => {
  try {
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    
    const expiringLicenses = await License.find({
      expiryDate: {
        $gte: new Date(),
        $lte: thirtyDaysFromNow
      }
    }).populate('vendor', 'vendorName');
    
    const expiredLicenses = await License.find({
      expiryDate: { $lt: new Date() }
    }).populate('vendor', 'vendorName');
    
    res.json({
      expiring: expiringLicenses,
      expired: expiredLicenses
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Cost report
router.get('/cost-analysis', protect, async (req, res) => {
  try {
    const assetCostByCategory = await Asset.aggregate([
      { $group: { _id: '$category', totalCost: { $sum: '$cost' }, count: { $sum: 1 } } },
      { $sort: { totalCost: -1 } }
    ]);
    
    const assetCostByDepartment = await Asset.aggregate([
      { $group: { _id: '$department', totalCost: { $sum: '$cost' }, count: { $sum: 1 } } },
      { $sort: { totalCost: -1 } }
    ]);
    
    const licenseCostByType = await License.aggregate([
      { $group: { _id: '$licenseType', totalCost: { $sum: '$cost' }, count: { $sum: 1 } } },
      { $sort: { totalCost: -1 } }
    ]);
    
    const totalAssetCost = await Asset.aggregate([
      { $group: { _id: null, total: { $sum: '$cost' } } }
    ]);
    
    const totalLicenseCost = await License.aggregate([
      { $group: { _id: null, total: { $sum: '$cost' } } }
    ]);
    
    res.json({
      assets: {
        byCategory: assetCostByCategory,
        byDepartment: assetCostByDepartment,
        total: totalAssetCost[0]?.total || 0
      },
      licenses: {
        byType: licenseCostByType,
        total: totalLicenseCost[0]?.total || 0
      },
      grandTotal: (totalAssetCost[0]?.total || 0) + (totalLicenseCost[0]?.total || 0)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
