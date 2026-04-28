const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const archiver = require('archiver');
const { protect, adminOnly } = require('../middleware/auth');
const Asset = require('../models/Asset');
const License = require('../models/License');
const User = require('../models/User');
const Ticket = require('../models/Ticket');
const Vendor = require('../models/Vendor');
const Software = require('../models/Software');

// ── Download full JSON backup ─────────────────────────────────────────────────
router.get('/download', protect, adminOnly, async (req, res) => {
  try {
    const [assets, licenses, users, tickets, vendors, software] = await Promise.all([
      Asset.find().populate('vendor assignedTo createdBy'),
      License.find().populate('vendor'),
      User.find().select('-password'),
      Ticket.find().populate('createdBy assignedTo'),
      Vendor.find(),
      Software.find()
    ]);

    const backup = {
      exportedAt: new Date().toISOString(),
      version: '1.0',
      collections: { assets, licenses, users, tickets, vendors, software }
    };

    const filename = `backup-${new Date().toISOString().split('T')[0]}.json`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/json');
    res.json(backup);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ── Backup stats (counts) ─────────────────────────────────────────────────────
router.get('/stats', protect, adminOnly, async (req, res) => {
  try {
    const [assets, licenses, users, tickets, vendors] = await Promise.all([
      Asset.countDocuments(),
      License.countDocuments(),
      User.countDocuments(),
      Ticket.countDocuments(),
      Vendor.countDocuments()
    ]);
    res.json({ assets, licenses, users, tickets, vendors, lastBackup: null });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
