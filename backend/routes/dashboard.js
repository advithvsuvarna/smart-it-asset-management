const express = require('express');
const router = express.Router();
const Asset = require('../models/Asset');
const Software = require('../models/Software');
const License = require('../models/License');
const Ticket = require('../models/Ticket');
const { protect } = require('../middleware/auth');

// Get dashboard statistics
router.get('/stats', protect, async (req, res) => {
  try {
    // Hardware Assets
    const totalAssets = await Asset.countDocuments();
    const itAssets = await Asset.countDocuments({ assetType: 'IT' });
    const nonItAssets = await Asset.countDocuments({ assetType: 'Non-IT' });
    
    const assetsByStatus = await Asset.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    
    const assetsByCategory = await Asset.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    const assetsByType = await Asset.aggregate([
      { $group: { _id: '$assetType', count: { $sum: 1 } } }
    ]);

    // Maintenance alerts for Non-IT assets
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
    
    const maintenanceDue = await Asset.countDocuments({
      assetType: 'Non-IT',
      nextMaintenanceDate: {
        $gte: new Date(),
        $lte: sevenDaysFromNow
      }
    });

    const maintenanceOverdue = await Asset.countDocuments({
      assetType: 'Non-IT',
      nextMaintenanceDate: { $lt: new Date() }
    });
    
    // Software
    const totalSoftware = await Software.countDocuments();
    
    // Licenses
    const totalLicenses = await License.countDocuments();
    const activeLicenses = await License.countDocuments({ 
      expiryDate: { $gt: new Date() } 
    });
    
    const expiredLicenses = await License.countDocuments({ 
      expiryDate: { $lt: new Date() } 
    });
    
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    
    const expiringLicenses = await License.countDocuments({
      expiryDate: { 
        $gte: new Date(),
        $lte: thirtyDaysFromNow
      }
    });
    
    // Compliance
    const complianceStats = await License.aggregate([
      { $group: { _id: '$complianceStatus', count: { $sum: 1 } } }
    ]);
    
    // Warranty Expiry
    const warrantyExpiring = await Asset.countDocuments({
      warrantyExpiry: {
        $gte: new Date(),
        $lte: thirtyDaysFromNow
      }
    });
    
    // Tickets
    const openTickets = await Ticket.countDocuments({ status: 'Open' });
    const totalTickets = await Ticket.countDocuments();
    
    // Cost Analysis
    const totalAssetCost = await Asset.aggregate([
      { $group: { _id: null, total: { $sum: '$cost' } } }
    ]);
    
    const totalLicenseCost = await License.aggregate([
      { $group: { _id: null, total: { $sum: '$cost' } } }
    ]);
    
    res.json({
      assets: {
        total: totalAssets,
        itAssets,
        nonItAssets,
        byStatus: assetsByStatus,
        byCategory: assetsByCategory,
        byType: assetsByType,
        totalCost: totalAssetCost[0]?.total || 0
      },
      software: {
        total: totalSoftware
      },
      licenses: {
        total: totalLicenses,
        active: activeLicenses,
        expired: expiredLicenses,
        expiring: expiringLicenses,
        totalCost: totalLicenseCost[0]?.total || 0
      },
      compliance: complianceStats,
      warranty: {
        expiring: warrantyExpiring
      },
      maintenance: {
        due: maintenanceDue,
        overdue: maintenanceOverdue
      },
      tickets: {
        open: openTickets,
        total: totalTickets
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get recent activities
router.get('/activities', protect, async (req, res) => {
  try {
    const recentAssets = await Asset.find()
      .sort('-createdAt')
      .limit(5)
      .select('assetName category status createdAt');
    
    const recentTickets = await Ticket.find()
      .sort('-createdAt')
      .limit(5)
      .select('ticketNumber title status priority createdAt')
      .populate('asset', 'assetName');
    
    res.json({
      recentAssets,
      recentTickets
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
