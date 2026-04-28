const XLSX = require('xlsx');
const path = require('path');
const fs   = require('fs');
const Asset = require('../models/Asset');
const LicenseAllocation = require('../models/LicenseAllocation');

// Ensure temp directory exists
const TEMP_DIR = path.join(__dirname, '../temp');
if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR, { recursive: true });

/**
 * Generate an Excel report for a specific user containing:
 *  - Sheet 1: Their assigned assets
 *  - Sheet 2: Their allocated licenses (with expiry info)
 *
 * Returns the file path. Caller is responsible for deleting it after use.
 */
async function generateUserReport(userId, userName) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // ── Fetch assets ────────────────────────────────────────────────────────────
  const assets = await Asset.find({
    $or: [{ assignedTo: userId }, { createdBy: userId }]
  }).select('assetName assetType category serialNumber status location department purchaseDate warrantyExpiry cost');

  const assetRows = assets.map(a => ({
    'Asset Name':    a.assetName,
    'Type':          a.assetType,
    'Category':      a.category || '',
    'Serial Number': a.serialNumber || '',
    'Status':        a.status,
    'Location':      a.location || '',
    'Department':    a.department || '',
    'Purchase Date': a.purchaseDate ? new Date(a.purchaseDate).toLocaleDateString() : '',
    'Warranty Expiry': a.warrantyExpiry ? new Date(a.warrantyExpiry).toLocaleDateString() : '',
    'Cost ($)':      a.cost || 0,
  }));

  // ── Fetch licenses ──────────────────────────────────────────────────────────
  const allocations = await LicenseAllocation.find({
    allocatedTo: userId,
    allocationType: 'User',
    isActive: true
  }).populate('license', 'softwareName licenseType expiryDate totalPurchased assignedLicenses cost complianceStatus');

  const licenseRows = allocations
    .filter(a => a.license)
    .map(a => {
      const lic = a.license;
      let daysLeft = '';
      let expiryStatus = 'No Expiry';
      if (lic.expiryDate) {
        const exp = new Date(lic.expiryDate);
        exp.setHours(0, 0, 0, 0);
        const days = Math.ceil((exp - today) / 86400000);
        daysLeft = days;
        expiryStatus = days < 0 ? 'Expired' : days === 0 ? 'Expires Today' : days <= 7 ? 'Critical' : days <= 30 ? 'Warning' : 'Active';
      }
      return {
        'Software Name':   lic.softwareName,
        'License Type':    lic.licenseType,
        'Expiry Date':     lic.expiryDate ? new Date(lic.expiryDate).toLocaleDateString() : 'No Expiry',
        'Days Remaining':  daysLeft,
        'Status':          expiryStatus,
        'Compliance':      lic.complianceStatus,
        'Total Purchased': lic.totalPurchased,
        'Assigned':        lic.assignedLicenses,
        'Cost ($)':        lic.cost || 0,
        'Allocated On':    new Date(a.allocatedDate).toLocaleDateString(),
      };
    });

  // ── Build workbook ──────────────────────────────────────────────────────────
  const wb = XLSX.utils.book_new();

  const wsAssets = XLSX.utils.json_to_sheet(assetRows.length ? assetRows : [{ Note: 'No assets assigned' }]);
  styleSheet(wsAssets, assetRows.length);
  XLSX.utils.book_append_sheet(wb, wsAssets, 'Assets');

  const wsLicenses = XLSX.utils.json_to_sheet(licenseRows.length ? licenseRows : [{ Note: 'No licenses allocated' }]);
  styleSheet(wsLicenses, licenseRows.length);
  XLSX.utils.book_append_sheet(wb, wsLicenses, 'Licenses');

  // ── Save file ───────────────────────────────────────────────────────────────
  const filename = `user-report-${userId}-${Date.now()}.xlsx`;
  const filePath = path.join(TEMP_DIR, filename);
  XLSX.writeFile(wb, filePath);

  console.log(`📊 Excel report generated: ${filename} (${assetRows.length} assets, ${licenseRows.length} licenses)`);
  return filePath;
}

// Auto-fit column widths
function styleSheet(ws, rowCount) {
  if (!ws['!ref']) return;
  const range = XLSX.utils.decode_range(ws['!ref']);
  const cols = [];
  for (let C = range.s.c; C <= range.e.c; C++) {
    let maxLen = 10;
    for (let R = range.s.r; R <= range.e.r; R++) {
      const cell = ws[XLSX.utils.encode_cell({ r: R, c: C })];
      if (cell && cell.v) maxLen = Math.max(maxLen, String(cell.v).length + 2);
    }
    cols.push({ wch: Math.min(maxLen, 40) });
  }
  ws['!cols'] = cols;
}

/**
 * Delete a temp file safely (call after email is sent).
 */
function cleanupReport(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`🗑️  Cleaned up temp file: ${path.basename(filePath)}`);
    }
  } catch (err) {
    console.error('Failed to delete temp file:', err.message);
  }
}

module.exports = { generateUserReport, cleanupReport };
