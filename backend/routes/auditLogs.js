const express = require('express');
const router = express.Router();
const AuditLog = require('../models/AuditLog');
const { protect } = require('../middleware/auth');

// Get recent activities
router.get('/recent', protect, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const activities = await AuditLog.find()
      .populate('performedBy', 'name email')
      .sort('-timestamp')
      .limit(limit);
    
    res.json(activities);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all audit logs with pagination
router.get('/', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const total = await AuditLog.countDocuments();
    const logs = await AuditLog.find()
      .populate('performedBy', 'name email')
      .sort('-timestamp')
      .skip(skip)
      .limit(limit);
    
    res.json({
      logs,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalLogs: total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
