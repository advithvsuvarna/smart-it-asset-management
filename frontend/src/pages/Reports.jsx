import { useEffect, useState } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import {
  Download, FileText, DollarSign, RefreshCw, Calendar,
  BarChart3, Database, Shield, TrendingUp, Package, Key,
  Ticket, AlertTriangle, CheckCircle, Clock, Filter
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const QUICK_RANGES = [
  { label: 'Today',   days: 1 },
  { label: '3 Days',  days: 3 },
  { label: '7 Days',  days: 7 },
  { label: '30 Days', days: 30 },
]

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className={`bg-gradient-to-br ${color} rounded-2xl p-5 text-white shadow-xl hover:scale-105 transition-all duration-300`}>
      <div className="flex items-center justify-between mb-2">
        <Icon size={22} />
        <TrendingUp size={16} className="opacity-60" />
      </div>
      <p className="text-3xl font-bold">{value ?? '—'}</p>
      <p className="text-sm opacity-80 mt-1">{label}</p>
    </div>
  )
}

export default function Reports() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'Admin' || user?.role === 'IT Technician'

  // Custom report state
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30)
    return d.toISOString().split('T')[0]
  })
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0])
  const [customReport, setCustomReport] = useState(null)
  const [reportLoading, setReportLoading] = useState(false)

  // Export state
  const [exportType, setExportType] = useState('assets')
  const [exportFormat, setExportFormat] = useState('excel')
  const [exportAssetType, setExportAssetType] = useState('all')
  const [exportStatus, setExportStatus] = useState('all')
  const [exporting, setExporting] = useState(false)

  // Cost & compliance
  const [costReport, setCostReport] = useState(null)
  const [expiryReport, setExpiryReport] = useState(null)
  const [complianceReport, setComplianceReport] = useState(null)

  // Backup state
  const [backupStats, setBackupStats] = useState(null)
  const [backingUp, setBackingUp] = useState(false)

  const token = localStorage.getItem('token')
  const headers = { Authorization: `Bearer ${token}` }

  useEffect(() => {
    fetchStaticReports()
    if (isAdmin) fetchBackupStats()
    generateCustomReport()
  }, [])

  const fetchStaticReports = async () => {
    try {
      const [cost, expiry, compliance] = await Promise.all([
        axios.get('/api/reports/cost-analysis', { headers }),
        axios.get('/api/reports/licenses/expiry', { headers }),
        axios.get('/api/licenses/reports/compliance', { headers }).catch(() => ({ data: null }))
      ])
      setCostReport(cost.data)
      setExpiryReport(expiry.data)
      setComplianceReport(compliance.data)
    } catch { /* silent */ }
  }

  const fetchBackupStats = async () => {
    try {
      const { data } = await axios.get('/api/backup/stats', { headers })
      setBackupStats(data)
    } catch { /* silent */ }
  }

  const generateCustomReport = async () => {
    setReportLoading(true)
    try {
      const { data } = await axios.get('/api/reports/custom', {
        headers, params: { startDate, endDate }
      })
      setCustomReport(data)
    } catch { toast.error('Failed to generate report') }
    finally { setReportLoading(false) }
  }

  const applyQuickRange = (days) => {
    const end = new Date()
    const start = new Date(); start.setDate(start.getDate() - days)
    setStartDate(start.toISOString().split('T')[0])
    setEndDate(end.toISOString().split('T')[0])
  }

  // ── Export ──────────────────────────────────────────────────────────────────
  const handleExport = async () => {
    setExporting(true)
    try {
      const endpoint = exportType === 'assets' ? '/api/reports/assets/export' : '/api/reports/licenses/export'
      const params = { startDate, endDate }
      if (exportType === 'assets') { params.assetType = exportAssetType; params.status = exportStatus }

      const { data } = await axios.get(endpoint, { headers, params })
      const rows = Array.isArray(data.rows) ? data.rows : []

      if (!rows.length) { toast.error('No data to export'); return }

      const filename = `${exportType}-report-${endDate}`

      if (exportFormat === 'csv') {
        const csvHeaders = Object.keys(rows[0]).join(',')
        const csvRows = rows.map(r => Object.values(r).map(v => `"${v}"`).join(','))
        const csv = [csvHeaders, ...csvRows].join('\n')
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
        saveAs(blob, `${filename}.csv`)
      } else {
        const ws = XLSX.utils.json_to_sheet(rows)
        const wb = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(wb, ws, exportType === 'assets' ? 'Assets' : 'Licenses')
        const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
        saveAs(new Blob([buf], { type: 'application/octet-stream' }), `${filename}.xlsx`)
      }

      toast.success(`✅ Exported ${rows.length} records as ${exportFormat.toUpperCase()}`)
    } catch { toast.error('Export failed') }
    finally { setExporting(false) }
  }

  // ── Backup ──────────────────────────────────────────────────────────────────
  const handleBackup = async () => {
    setBackingUp(true)
    try {
      const res = await fetch('/api/backup/download', { headers })
      if (!res.ok) throw new Error('Backup failed')
      const blob = await res.blob()
      saveAs(blob, `backup-${new Date().toISOString().split('T')[0]}.json`)
      toast.success('✅ Backup downloaded successfully')
    } catch { toast.error('Backup failed') }
    finally { setBackingUp(false) }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
            Reports & Analytics
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Export data, generate reports, and backup your system</p>
        </div>
        <button onClick={() => { fetchStaticReports(); generateCustomReport() }}
          className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-all">
          <RefreshCw size={16} /><span className="text-sm font-medium">Refresh</span>
        </button>
      </div>

      {/* ── SECTION 1: Custom Report ─────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl">
            <BarChart3 className="text-white" size={20} />
          </div>
          <div>
            <h2 className="text-xl font-bold">Custom Report</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Generate activity summary for any date range</p>
          </div>
        </div>

        {/* Quick ranges */}
        <div className="flex flex-wrap gap-2 mb-4">
          {QUICK_RANGES.map(r => (
            <button key={r.days} onClick={() => applyQuickRange(r.days)}
              className="px-3 py-1.5 text-xs font-semibold rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800 hover:bg-primary-100 transition-colors">
              Last {r.label}
            </button>
          ))}
        </div>

        {/* Date pickers */}
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-gray-400" />
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
              className="px-3 py-2 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none" />
          </div>
          <span className="self-center text-gray-400">to</span>
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-gray-400" />
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
              className="px-3 py-2 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none" />
          </div>
          <button onClick={generateCustomReport} disabled={reportLoading}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-xl hover:shadow-lg hover:scale-105 transition-all disabled:opacity-50 text-sm font-semibold">
            {reportLoading ? <RefreshCw size={15} className="animate-spin" /> : <BarChart3 size={15} />}
            Generate
          </button>
        </div>

        {/* Summary cards */}
        {customReport && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4">
            <StatCard icon={Package}    label="Assets Added"      value={customReport.summary.assetsAdded}      color="from-blue-500 to-blue-600" />
            <StatCard icon={Key}        label="Licenses Added"    value={customReport.summary.licensesAdded}    color="from-purple-500 to-purple-600" />
            <StatCard icon={Ticket}     label="Tickets Raised"    value={customReport.summary.ticketsRaised}    color="from-orange-500 to-orange-600" />
            <StatCard icon={AlertTriangle} label="Expired Licenses" value={customReport.summary.expiredLicenses} color="from-red-500 to-red-600" />
            <StatCard icon={Clock}      label="Expiring (30d)"    value={customReport.summary.expiringLicenses} color="from-yellow-500 to-yellow-600" />
          </div>
        )}

        {/* Recent assets table */}
        {customReport?.recentAssets?.length > 0 && (
          <div className="mt-6">
            <h3 className="font-semibold mb-3 text-sm text-gray-600 dark:text-gray-400 uppercase tracking-wider">Recent Assets in Period</h3>
            <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-700">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-900/50">
                  <tr>{['Asset','Type','Status','Serial','Assigned','Added'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">{h}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {customReport.recentAssets.map(a => (
                    <tr key={a._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <td className="px-4 py-3 font-medium">{a.assetName}</td>
                      <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${a.assetType === 'IT' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300'}`}>{a.assetType}</span></td>
                      <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${a.status === 'Available' ? 'bg-green-100 text-green-700' : a.status === 'Assigned' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}`}>{a.status}</span></td>
                      <td className="px-4 py-3 font-mono text-xs">{a.serialNumber}</td>
                      <td className="px-4 py-3">{a.assignedTo?.name || '—'}</td>
                      <td className="px-4 py-3 text-gray-500">{new Date(a.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ── SECTION 2: Export ────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
            <Download className="text-white" size={20} />
          </div>
          <div>
            <h2 className="text-xl font-bold">Export Data</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Download assets or licenses as Excel or CSV</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 items-end">
          {/* Data type */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase">Data</label>
            <select value={exportType} onChange={e => setExportType(e.target.value)}
              className="px-3 py-2 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none">
              <option value="assets">Assets</option>
              <option value="licenses">Licenses</option>
            </select>
          </div>

          {/* Format */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase">Format</label>
            <select value={exportFormat} onChange={e => setExportFormat(e.target.value)}
              className="px-3 py-2 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none">
              <option value="excel">Excel (.xlsx)</option>
              <option value="csv">CSV (.csv)</option>
            </select>
          </div>

          {/* Asset-specific filters */}
          {exportType === 'assets' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase">Type</label>
                <select value={exportAssetType} onChange={e => setExportAssetType(e.target.value)}
                  className="px-3 py-2 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none">
                  <option value="all">All Types</option>
                  <option value="IT">IT</option>
                  <option value="Non-IT">Non-IT</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase">Status</label>
                <select value={exportStatus} onChange={e => setExportStatus(e.target.value)}
                  className="px-3 py-2 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none">
                  <option value="all">All Status</option>
                  <option value="Available">Available</option>
                  <option value="Assigned">Assigned</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Retired">Retired</option>
                </select>
              </div>
            </>
          )}

          <button onClick={handleExport} disabled={exporting}
            className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl hover:shadow-lg hover:scale-105 transition-all disabled:opacity-50 font-semibold text-sm">
            {exporting ? <RefreshCw size={15} className="animate-spin" /> : <Download size={15} />}
            {exporting ? 'Exporting...' : `Export ${exportFormat.toUpperCase()}`}
          </button>
        </div>

        <p className="text-xs text-gray-400 mt-3">
          Date range filter ({startDate} → {endDate}) applies to export. Set range in Custom Report above.
        </p>
      </div>

      {/* ── SECTION 3: Backup (Admin only) ───────────────────────────────── */}
      {isAdmin && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl">
                <Database className="text-white" size={20} />
              </div>
              <div>
                <h2 className="text-xl font-bold">Data Backup</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">Download a full JSON backup of all collections</p>
              </div>
            </div>
            <button onClick={handleBackup} disabled={backingUp}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl hover:shadow-lg hover:scale-105 transition-all disabled:opacity-50 font-semibold">
              {backingUp ? <RefreshCw size={16} className="animate-spin" /> : <Database size={16} />}
              {backingUp ? 'Preparing...' : 'Download Backup'}
            </button>
          </div>

          {backupStats && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-5">
              {[
                { label: 'Assets',   value: backupStats.assets,   color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300' },
                { label: 'Licenses', value: backupStats.licenses, color: 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300' },
                { label: 'Users',    value: backupStats.users,    color: 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300' },
                { label: 'Tickets',  value: backupStats.tickets,  color: 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300' },
                { label: 'Vendors',  value: backupStats.vendors,  color: 'bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300' },
              ].map(s => (
                <div key={s.label} className={`${s.color} rounded-xl p-3 text-center`}>
                  <p className="text-2xl font-bold">{s.value}</p>
                  <p className="text-xs font-semibold mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── SECTION 4: Cost Analysis ─────────────────────────────────────── */}
      {costReport && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2.5 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl">
              <DollarSign className="text-white" size={20} />
            </div>
            <h2 className="text-xl font-bold">Cost Analysis</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {[
              { label: 'Total Asset Cost',   value: costReport.assets.total,   color: 'text-blue-600' },
              { label: 'Total License Cost', value: costReport.licenses.total, color: 'text-green-600' },
              { label: 'Grand Total',        value: costReport.grandTotal,     color: 'text-purple-600' },
            ].map(c => (
              <div key={c.label} className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-xl">
                <p className="text-sm text-gray-500 dark:text-gray-400">{c.label}</p>
                <p className={`text-2xl font-bold ${c.color}`}>${c.value.toLocaleString()}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold mb-3 text-sm text-gray-500 uppercase tracking-wider">By Asset Category</h3>
              <div className="space-y-2">
                {costReport.assets.byCategory.map(item => (
                  <div key={item._id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-xl">
                    <span className="text-sm font-medium">{item._id || 'Uncategorized'}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-500">{item.count} items</span>
                      <span className="font-bold text-blue-600">${item.totalCost.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="font-semibold mb-3 text-sm text-gray-500 uppercase tracking-wider">By License Type</h3>
              <div className="space-y-2">
                {costReport.licenses.byType.map(item => (
                  <div key={item._id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-xl">
                    <span className="text-sm font-medium">{item._id}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-500">{item.count} items</span>
                      <span className="font-bold text-green-600">${item.totalCost.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── SECTION 5: License Expiry ────────────────────────────────────── */}
      {expiryReport && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2.5 bg-gradient-to-br from-red-500 to-red-600 rounded-xl">
              <AlertTriangle className="text-white" size={20} />
            </div>
            <h2 className="text-xl font-bold">License Expiry Report</h2>
          </div>
          {[
            { title: 'Expiring Soon (30 days)', data: expiryReport.expiring || [], color: 'text-orange-600', badge: 'bg-orange-100 text-orange-700' },
            { title: 'Expired Licenses',        data: expiryReport.expired  || [], color: 'text-red-600',    badge: 'bg-red-100 text-red-700' },
          ].map(section => (
            <div key={section.title} className="mb-6">
              <h3 className={`font-semibold mb-3 ${section.color}`}>{section.title} ({section.data.length})</h3>
              {section.data.length === 0
                ? <p className="text-sm text-gray-400 italic">None found</p>
                : (
                  <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-700">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 dark:bg-gray-900/50">
                        <tr>{['Software','Type','Expiry Date','Vendor'].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">{h}</th>
                        ))}</tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                        {section.data.map(l => (
                          <tr key={l._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                            <td className="px-4 py-3 font-medium">{l.softwareName}</td>
                            <td className="px-4 py-3">{l.licenseType}</td>
                            <td className={`px-4 py-3 font-semibold ${section.color}`}>{new Date(l.expiryDate).toLocaleDateString()}</td>
                            <td className="px-4 py-3 text-gray-500">{l.vendor?.vendorName || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              }
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
