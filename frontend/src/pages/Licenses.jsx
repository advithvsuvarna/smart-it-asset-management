import { useEffect, useState } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, X, HardDrive, Key, AlertCircle, CheckCircle, XCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { format } from 'date-fns'

export default function Licenses() {
  const [licenses, setLicenses]   = useState([])
  const [assets, setAssets]       = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editingLicense, setEditingLicense] = useState(null)
  const { isAdmin, isTechnician } = useAuth()

  const emptyForm = {
    softwareName: '', licenseType: 'Per User', licenseKey: '',
    totalPurchased: '', cost: '', expiryDate: '', renewalDate: '',
    linkedAsset: ''
  }
  const [formData, setFormData] = useState(emptyForm)

  useEffect(() => {
    fetchLicenses()
    fetchAssets()
  }, [])

  const fetchLicenses = async () => {
    try {
      const { data } = await axios.get('/api/licenses')
      setLicenses(Array.isArray(data) ? data : [])
    } catch { toast.error('Failed to fetch licenses') }
  }

  const fetchAssets = async () => {
    try {
      const token = localStorage.getItem('token')
      const { data } = await axios.get('/api/assets', {
        headers: { Authorization: `Bearer ${token}` }
      })
      const list = Array.isArray(data) ? data : []
      console.log(`[Licenses] Loaded ${list.length} assets for dropdown`)
      setAssets(list)
    } catch (err) {
      console.error('[Licenses] Failed to load assets:', err.message)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const payload = { ...formData }
      if (!payload.linkedAsset) delete payload.linkedAsset
      if (editingLicense) {
        await axios.put(`/api/licenses/${editingLicense._id}`, payload)
        toast.success('License updated')
      } else {
        await axios.post('/api/licenses', payload)
        toast.success('License created')
      }
      setShowModal(false)
      resetForm()
      fetchLicenses()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this license?')) return
    try {
      await axios.delete(`/api/licenses/${id}`)
      toast.success('License deleted')
      fetchLicenses()
    } catch { toast.error('Failed to delete') }
  }

  const resetForm = () => { setFormData(emptyForm); setEditingLicense(null) }

  const openEditModal = (license) => {
    setEditingLicense(license)
    setFormData({
      softwareName:   license.softwareName,
      licenseType:    license.licenseType,
      licenseKey:     license.licenseKey,
      totalPurchased: license.totalPurchased,
      cost:           license.cost || '',
      expiryDate:     license.expiryDate ? license.expiryDate.split('T')[0] : '',
      renewalDate:    license.renewalDate ? license.renewalDate.split('T')[0] : '',
      linkedAsset:    license.linkedAsset?._id || license.linkedAsset || ''
    })
    setShowModal(true)
  }

  const complianceBadge = (status) => {
    const map = {
      Compliant: 'badge-success',
      Overused:  'badge-danger',
      Underused: 'badge-warning'
    }
    return map[status] || 'badge-gray'
  }

  const expiryInfo = (date) => {
    if (!date) return null
    const days = Math.ceil((new Date(date) - new Date()) / 86400000)
    if (days < 0)  return { label: `Expired ${Math.abs(days)}d ago`, cls: 'text-red-600 font-semibold' }
    if (days <= 7) return { label: `${days}d left`, cls: 'text-red-500 font-semibold' }
    if (days <= 30) return { label: `${days}d left`, cls: 'text-amber-600 font-semibold' }
    return { label: format(new Date(date), 'MMM dd, yyyy'), cls: 'text-gray-700 dark:text-gray-300' }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="section-title">License Management</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage software licenses and link them to IT assets</p>
        </div>
        {(isAdmin || isTechnician) && (
          <button onClick={() => setShowModal(true)} className="btn-primary">
            <Plus size={16} /> Add License
          </button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total',     value: licenses.length,                                                  color: 'text-gray-900 dark:text-white',  bg: 'bg-gray-50 dark:bg-gray-800' },
          { label: 'Compliant', value: licenses.filter(l => l.complianceStatus === 'Compliant').length,  color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
          { label: 'Overused',  value: licenses.filter(l => l.complianceStatus === 'Overused').length,   color: 'text-red-600',     bg: 'bg-red-50 dark:bg-red-900/20' },
          { label: 'Linked to Assets', value: licenses.filter(l => l.linkedAsset).length,               color: 'text-blue-600',    bg: 'bg-blue-50 dark:bg-blue-900/20' },
        ].map(s => (
          <div key={s.label} className={`card p-4 ${s.bg}`}>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{s.label}</p>
            <p className={`text-3xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead>
            <tr>
              <th className="table-header rounded-tl-2xl">Software</th>
              <th className="table-header">Type</th>
              <th className="table-header">Linked Asset</th>
              <th className="table-header">Total / Used</th>
              <th className="table-header">Compliance</th>
              <th className="table-header">Expiry</th>
              <th className="table-header">Cost</th>
              <th className="table-header rounded-tr-2xl">Actions</th>
            </tr>
          </thead>
          <tbody>
            {licenses.length === 0 ? (
              <tr><td colSpan={8} className="table-cell text-center py-12 text-gray-400">
                <Key size={36} className="mx-auto mb-2 opacity-30" />
                <p>No licenses yet</p>
              </td></tr>
            ) : licenses.map(license => {
              const exp = expiryInfo(license.expiryDate)
              return (
                <tr key={license._id} className="table-row">
                  <td className="table-cell font-semibold text-gray-900 dark:text-white">{license.softwareName}</td>
                  <td className="table-cell">
                    <span className="badge badge-info">{license.licenseType}</span>
                  </td>
                  <td className="table-cell">
                    {license.linkedAsset ? (
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center flex-shrink-0">
                          <HardDrive size={12} className="text-blue-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{license.linkedAsset.assetName}</p>
                          <p className="text-xs text-gray-400 font-mono">{license.linkedAsset.serialNumber}</p>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400 italic">Not linked</span>
                    )}
                  </td>
                  <td className="table-cell">
                    <span className="font-semibold">{license.assignedLicenses}</span>
                    <span className="text-gray-400"> / {license.totalPurchased}</span>
                  </td>
                  <td className="table-cell">
                    <span className={`badge ${complianceBadge(license.complianceStatus)}`}>
                      {license.complianceStatus}
                    </span>
                  </td>
                  <td className="table-cell">
                    {exp ? <span className={exp.cls}>{exp.label}</span> : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="table-cell">${license.cost || 0}</td>
                  <td className="table-cell">
                    <div className="flex gap-1">
                      {(isAdmin || isTechnician) && (
                        <button onClick={() => openEditModal(license)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors">
                          <Edit size={15} />
                        </button>
                      )}
                      {isAdmin && (
                        <button onClick={() => handleDelete(license._id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-2xl">
            <div className="modal-header">
              <h2 className="text-lg font-bold">{editingLicense ? 'Edit License' : 'Add New License'}</h2>
              <button onClick={() => { setShowModal(false); resetForm() }}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-colors">
                <X size={18} />
              </button>
            </div>
            <div className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Software Name *</label>
                    <input type="text" value={formData.softwareName}
                      onChange={e => setFormData({ ...formData, softwareName: e.target.value })}
                      className="input" required />
                  </div>
                  <div>
                    <label className="label">License Type *</label>
                    <select value={formData.licenseType}
                      onChange={e => setFormData({ ...formData, licenseType: e.target.value })}
                      className="input" required>
                      <option value="Per User">Per User</option>
                      <option value="Per Device">Per Device</option>
                      <option value="Subscription">Subscription</option>
                      <option value="Enterprise">Enterprise</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="label">License Key *</label>
                    <input type="text" value={formData.licenseKey}
                      onChange={e => setFormData({ ...formData, licenseKey: e.target.value })}
                      className="input font-mono" required />
                  </div>

                  {/* Asset linking — full width, visually prominent */}
                  <div className="md:col-span-2 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
                    <label className="label flex items-center gap-2 text-blue-700 dark:text-blue-300">
                      <HardDrive size={15} className="text-blue-500" />
                      Assign to Asset
                      <span className="text-xs text-blue-400 font-normal ml-1">(optional)</span>
                    </label>
                    <select
                      value={formData.linkedAsset}
                      onChange={e => setFormData({ ...formData, linkedAsset: e.target.value })}
                      className="input mt-1 bg-white dark:bg-gray-800"
                    >
                      <option value="">— Select an asset (optional) —</option>
                      {assets.map(a => (
                        <option key={a._id} value={a._id}>
                          [{a.assetType}] {a.assetName}{a.serialNumber ? ` — ${a.serialNumber}` : ''}
                        </option>
                      ))}
                    </select>
                    {assets.length === 0 ? (
                      <p className="text-xs text-amber-600 dark:text-amber-400 mt-1.5 flex items-center gap-1">
                        ⚠️ No assets found. Add assets first from the All Assets page.
                      </p>
                    ) : (
                      <p className="text-xs text-blue-500 dark:text-blue-400 mt-1.5">
                        {assets.length} asset{assets.length !== 1 ? 's' : ''} available
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="label">Total Purchased *</label>
                    <input type="number" value={formData.totalPurchased}
                      onChange={e => setFormData({ ...formData, totalPurchased: e.target.value })}
                      className="input" required min="1" />
                  </div>
                  <div>
                    <label className="label">Cost ($)</label>
                    <input type="number" value={formData.cost}
                      onChange={e => setFormData({ ...formData, cost: e.target.value })}
                      className="input" />
                  </div>
                  <div>
                    <label className="label">Expiry Date</label>
                    <input type="date" value={formData.expiryDate}
                      onChange={e => setFormData({ ...formData, expiryDate: e.target.value })}
                      className="input" />
                  </div>
                  <div>
                    <label className="label">Renewal Date</label>
                    <input type="date" value={formData.renewalDate}
                      onChange={e => setFormData({ ...formData, renewalDate: e.target.value })}
                      className="input" />
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-2">
                  <button type="button" onClick={() => { setShowModal(false); resetForm() }} className="btn-secondary">Cancel</button>
                  <button type="submit" className="btn-primary">{editingLicense ? 'Update' : 'Create'} License</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
