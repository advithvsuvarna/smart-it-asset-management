import { useEffect, useState } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Plus, X, Key, Bell, BellOff, AlertTriangle } from 'lucide-react'
import { format } from 'date-fns'

export default function MyLicenses() {
  const [licenses, setLicenses] = useState([])
  const [stats, setStats] = useState({ total: 0, active: 0, expiringSoon: 0, expired: 0 })
  const [myAssets, setMyAssets] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({
    softwareName: '',
    licenseType: 'Per User',
    licenseKey: '',
    totalPurchased: '1',
    cost: '',
    expiryDate: '',
    renewalDate: '',
    linkedAsset: ''
  })

  useEffect(() => {
    fetchMyLicenses()
    fetchStats()
    fetchMyAssets()
  }, [])

  const fetchMyLicenses = async () => {
    try {
      const { data } = await axios.get('/api/my-licenses')
      setLicenses(data)
    } catch (error) {
      toast.error('Failed to fetch your licenses')
    }
  }

  const fetchStats = async () => {
    try {
      const { data } = await axios.get('/api/my-licenses/stats/summary')
      setStats(data)
    } catch (error) {
      console.error('Failed to fetch stats')
    }
  }

  const fetchMyAssets = async () => {
    try {
      const { data } = await axios.get('/api/my-licenses/assets/list')
      // Mark assets that already have a linked license
      const { data: existingLicenses } = await axios.get('/api/my-licenses')
      const linkedAssetIds = new Set(
        existingLicenses
          .filter(l => l.linkedAsset)
          .map(l => l.linkedAsset._id || l.linkedAsset)
      )
      setMyAssets(data.map(a => ({ ...a, alreadyLinked: linkedAssetIds.has(a._id) })))
    } catch (error) {
      console.error('Failed to fetch assets for linking')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        ...formData,
        linkedAsset: formData.linkedAsset || null  // send null, not empty string
      }
      await axios.post('/api/my-licenses', payload)
      toast.success('License added successfully! You will receive email notifications before it expires.')
      setShowModal(false)
      resetForm()
      fetchMyLicenses()
      fetchStats()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed')
    }
  }

  const toggleNotifications = async (license) => {
    try {
      await axios.put(`/api/my-licenses/${license.allocationId}/notifications`, {
        emailNotificationsEnabled: !license.emailNotificationsEnabled
      })
      toast.success(
        license.emailNotificationsEnabled 
          ? 'Email notifications disabled' 
          : 'Email notifications enabled'
      )
      fetchMyLicenses()
    } catch (error) {
      toast.error('Failed to update notification settings')
    }
  }

  const resetForm = () => {
    setFormData({
      softwareName: '',
      licenseType: 'Per User',
      licenseKey: '',
      totalPurchased: '1',
      cost: '',
      expiryDate: '',
      renewalDate: '',
      linkedAsset: ''
    })
  }

  const getDaysRemaining = (expiryDate) => {
    if (!expiryDate) return null
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const expiry = new Date(expiryDate)
    expiry.setHours(0, 0, 0, 0)
    return Math.ceil((expiry - today) / (1000 * 60 * 60 * 24))
  }

  const getExpiryStatus = (expiryDate) => {
    const days = getDaysRemaining(expiryDate)
    if (days === null) return { text: 'No expiry', color: 'text-gray-600' }
    if (days < 0) return { text: 'Expired', color: 'text-red-600 font-bold' }
    if (days === 0) return { text: 'Expires today', color: 'text-red-600 font-bold' }
    if (days === 1) return { text: '1 day left', color: 'text-red-600 font-bold' }
    if (days <= 7) return { text: `${days} days left`, color: 'text-orange-600 font-semibold' }
    if (days <= 30) return { text: `${days} days left`, color: 'text-yellow-600 font-semibold' }
    return { text: `${days} days left`, color: 'text-green-600' }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">My Licenses</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage your software licenses and receive expiry notifications
          </p>
        </div>
        <button 
          onClick={() => setShowModal(true)} 
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={20} /> Add My License
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100">Total Licenses</p>
              <p className="text-3xl font-bold mt-1">{stats.total}</p>
            </div>
            <Key size={40} className="opacity-50" />
          </div>
        </div>
        <div className="card bg-gradient-to-br from-green-500 to-green-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100">Active</p>
              <p className="text-3xl font-bold mt-1">{stats.active}</p>
            </div>
            <Key size={40} className="opacity-50" />
          </div>
        </div>
        <div className="card bg-gradient-to-br from-yellow-500 to-yellow-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100">Expiring Soon</p>
              <p className="text-3xl font-bold mt-1">{stats.expiringSoon}</p>
            </div>
            <AlertTriangle size={40} className="opacity-50" />
          </div>
        </div>
        <div className="card bg-gradient-to-br from-red-500 to-red-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-100">Expired</p>
              <p className="text-3xl font-bold mt-1">{stats.expired}</p>
            </div>
            <AlertTriangle size={40} className="opacity-50" />
          </div>
        </div>
      </div>

      {/* Licenses Table */}
      <div className="card overflow-x-auto">
        {licenses.length === 0 ? (
          <div className="text-center py-12">
            <Key size={48} className="mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              You don't have any licenses yet
            </p>
            <button 
              onClick={() => setShowModal(true)}
              className="btn-primary"
            >
              Add Your First License
            </button>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-3 px-4">Software</th>
                <th className="text-left py-3 px-4">Type</th>
                <th className="text-left py-3 px-4">License Key</th>
                <th className="text-left py-3 px-4">Linked Asset</th>
                <th className="text-left py-3 px-4">Expiry Date</th>
                <th className="text-left py-3 px-4">Status</th>
                <th className="text-left py-3 px-4">Notifications</th>
                <th className="text-left py-3 px-4">Allocated Date</th>
              </tr>
            </thead>
            <tbody>
              {licenses.map((license) => {
                const expiryStatus = getExpiryStatus(license.expiryDate)
                return (
                  <tr key={license._id} className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">
                    <td className="py-3 px-4 font-medium">{license.softwareName}</td>
                    <td className="py-3 px-4">
                      <span className="inline-block px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                        {license.licenseType}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-sm">{license.licenseKey}</td>
                    <td className="py-3 px-4">
                      {license.linkedAsset ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400">
                          📦 {license.linkedAsset.assetName}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {license.expiryDate ? format(new Date(license.expiryDate), 'MMM dd, yyyy') : 'N/A'}
                    </td>
                    <td className="py-3 px-4">
                      <span className={expiryStatus.color}>
                        {expiryStatus.text}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => toggleNotifications(license)}
                        className={`p-2 rounded-lg transition-colors ${
                          license.emailNotificationsEnabled
                            ? 'bg-green-100 text-green-600 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-gray-100 text-gray-400 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-500'
                        }`}
                        title={license.emailNotificationsEnabled ? 'Notifications enabled' : 'Notifications disabled'}
                      >
                        {license.emailNotificationsEnabled ? <Bell size={18} /> : <BellOff size={18} />}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      {license.allocatedDate ? format(new Date(license.allocatedDate), 'MMM dd, yyyy') : 'N/A'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">Add New License</h2>
                <button onClick={() => { setShowModal(false); resetForm(); }} className="text-gray-500 hover:text-gray-700">
                  <X size={24} />
                </button>
              </div>

              <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  <Bell size={16} className="inline mr-2" />
                  You will automatically receive email notifications when this license is about to expire (30, 7, and 1 day before expiry).
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Software Name *</label>
                    <input
                      type="text"
                      value={formData.softwareName}
                      onChange={(e) => setFormData({ ...formData, softwareName: e.target.value })}
                      className="input"
                      placeholder="e.g., Microsoft Office 365"
                      required
                    />
                  </div>

                  <div>
                    <label className="label">License Type *</label>
                    <select
                      value={formData.licenseType}
                      onChange={(e) => setFormData({ ...formData, licenseType: e.target.value })}
                      className="input"
                      required
                    >
                      <option value="Per User">Per User</option>
                      <option value="Per Device">Per Device</option>
                      <option value="Site License">Site License</option>
                      <option value="Subscription">Subscription</option>
                    </select>
                  </div>

                  <div className="col-span-2">
                    <label className="label">License Key *</label>
                    <input
                      type="text"
                      value={formData.licenseKey}
                      onChange={(e) => setFormData({ ...formData, licenseKey: e.target.value })}
                      className="input font-mono"
                      placeholder="XXXXX-XXXXX-XXXXX-XXXXX"
                      required
                    />
                  </div>

                  <div>
                    <label className="label">Expiry Date *</label>
                    <input
                      type="date"
                      value={formData.expiryDate}
                      onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                      className="input"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Set to tomorrow to test email notifications
                    </p>
                  </div>

                  <div>
                    <label className="label">Renewal Date</label>
                    <input
                      type="date"
                      value={formData.renewalDate}
                      onChange={(e) => setFormData({ ...formData, renewalDate: e.target.value })}
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">Cost</label>
                    <input
                      type="number"
                      value={formData.cost}
                      onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                      className="input"
                      placeholder="0.00"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="label">Link to Asset (optional)</label>
                    <select
                      value={formData.linkedAsset}
                      onChange={(e) => setFormData({ ...formData, linkedAsset: e.target.value })}
                      className="input"
                    >
                      <option value="">— No asset linked —</option>
                      {myAssets.map(asset => (
                        <option key={asset._id} value={asset._id} disabled={asset.alreadyLinked}>
                          {asset.assetName} {asset.category ? `(${asset.category})` : ''} {asset.serialNumber ? `· ${asset.serialNumber}` : ''}{asset.alreadyLinked ? ' — already linked' : ''}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-gray-500 mt-1">Associate this license with one of your assets</p>
                  </div>
                </div>

                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => { setShowModal(false); resetForm(); }}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    Add License
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
