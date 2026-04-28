import { useEffect, useState } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, X, Package } from 'lucide-react'
import { format } from 'date-fns'

export default function MyAssets() {
  const [assets, setAssets] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editingAsset, setEditingAsset] = useState(null)
  const [formData, setFormData] = useState({
    assetName: '',
    assetType: 'IT',
    category: '',
    location: '',
    department: '',
    purchaseDate: '',
    warrantyExpiry: '',
    cost: '',
    notes: '',
    // IT-specific fields
    ipAddress: '',
    macAddress: ''
  })

  useEffect(() => {
    fetchMyAssets()
  }, [])

  const fetchMyAssets = async () => {
    try {
      const { data } = await axios.get('/api/my-assets')
      setAssets(data)
    } catch (error) {
      toast.error('Failed to fetch your assets')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingAsset) {
        await axios.put(`/api/my-assets/${editingAsset._id}`, formData)
        toast.success('Asset updated successfully')
      } else {
        await axios.post('/api/my-assets', formData)
        toast.success('Asset added successfully! You will receive email notifications for warranty expiry.')
      }
      setShowModal(false)
      resetForm()
      fetchMyAssets()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this asset?')) return
    try {
      await axios.delete(`/api/my-assets/${id}`)
      toast.success('Asset deleted successfully')
      fetchMyAssets()
    } catch (error) {
      toast.error('Failed to delete asset')
    }
  }

  const resetForm = () => {
    setFormData({
      assetName: '',
      assetType: 'IT',
      category: '',
      location: '',
      department: '',
      purchaseDate: '',
      warrantyExpiry: '',
      cost: '',
      notes: '',
      ipAddress: '',
      macAddress: ''
    })
    setEditingAsset(null)
  }

  const openEditModal = (asset) => {
    setEditingAsset(asset)
    setFormData({
      assetName: asset.assetName,
      assetType: asset.assetType,
      category: asset.category,
      location: asset.location || '',
      department: asset.department || '',
      purchaseDate: asset.purchaseDate ? asset.purchaseDate.split('T')[0] : '',
      warrantyExpiry: asset.warrantyExpiry ? asset.warrantyExpiry.split('T')[0] : '',
      cost: asset.cost || '',
      notes: asset.notes || '',
      ipAddress: asset.ipAddress || '',
      macAddress: asset.macAddress || ''
    })
    setShowModal(true)
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'Available': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
      case 'Assigned': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
      case 'Maintenance': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
      case 'Retired': return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">My Assets</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage your personal assets and receive email notifications
          </p>
        </div>
        <button 
          onClick={() => setShowModal(true)} 
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={20} /> Add My Asset
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100">Total Assets</p>
              <p className="text-3xl font-bold mt-1">{assets.length}</p>
            </div>
            <Package size={40} className="opacity-50" />
          </div>
        </div>
        <div className="card bg-gradient-to-br from-green-500 to-green-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100">IT Assets</p>
              <p className="text-3xl font-bold mt-1">
                {assets.filter(a => a.assetType === 'IT').length}
              </p>
            </div>
            <Package size={40} className="opacity-50" />
          </div>
        </div>
        <div className="card bg-gradient-to-br from-orange-500 to-orange-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100">Non-IT Assets</p>
              <p className="text-3xl font-bold mt-1">
                {assets.filter(a => a.assetType === 'Non-IT').length}
              </p>
            </div>
            <Package size={40} className="opacity-50" />
          </div>
        </div>
      </div>

      {/* Assets Table */}
      <div className="card overflow-x-auto">
        {assets.length === 0 ? (
          <div className="text-center py-12">
            <Package size={48} className="mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              You don't have any assets yet
            </p>
            <button 
              onClick={() => setShowModal(true)}
              className="btn-primary"
            >
              Add Your First Asset
            </button>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-3 px-4">Asset Name</th>
                <th className="text-left py-3 px-4">Type</th>
                <th className="text-left py-3 px-4">Category</th>
                <th className="text-left py-3 px-4">Serial Number</th>
                <th className="text-left py-3 px-4">Linked License</th>
                <th className="text-left py-3 px-4">Status</th>
                <th className="text-left py-3 px-4">Purchase Date</th>
                <th className="text-left py-3 px-4">Warranty Expiry</th>
                <th className="text-left py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((asset) => (
                <tr key={asset._id} className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">
                  <td className="py-3 px-4 font-medium">{asset.assetName}</td>
                  <td className="py-3 px-4">
                    <span className={`inline-block px-2 py-1 rounded-full text-xs ${
                      asset.assetType === 'IT' 
                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
                        : 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
                    }`}>
                      {asset.assetType}
                    </span>
                  </td>
                  <td className="py-3 px-4">{asset.category}</td>
                  <td className="py-3 px-4 font-mono text-sm">{asset.serialNumber}</td>
                  <td className="py-3 px-4">
                    {asset.linkedLicense ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                        🔑 {asset.linkedLicense.softwareName}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-xs">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-block px-2 py-1 rounded-full text-xs ${getStatusColor(asset.status)}`}>
                      {asset.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {asset.purchaseDate ? format(new Date(asset.purchaseDate), 'MMM dd, yyyy') : 'N/A'}
                  </td>
                  <td className="py-3 px-4">
                    {asset.warrantyExpiry ? format(new Date(asset.warrantyExpiry), 'MMM dd, yyyy') : 'N/A'}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => openEditModal(asset)}
                        className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(asset._id)}
                        className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">
                  {editingAsset ? 'Edit Asset' : 'Add New Asset'}
                </h2>
                <button onClick={() => { setShowModal(false); resetForm(); }} className="text-gray-500 hover:text-gray-700">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <p className="text-sm text-blue-800 dark:text-blue-300">
                    ℹ️ Serial number will be auto-generated (IT-0001, NIT-0001, etc.)
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Asset Name *</label>
                    <input
                      type="text"
                      value={formData.assetName}
                      onChange={(e) => setFormData({ ...formData, assetName: e.target.value })}
                      className="input"
                      required
                    />
                  </div>

                  <div>
                    <label className="label">Asset Type *</label>
                    <select
                      value={formData.assetType}
                      onChange={(e) => setFormData({ ...formData, assetType: e.target.value })}
                      className="input"
                      required
                    >
                      <option value="IT">IT</option>
                      <option value="Non-IT">Non-IT</option>
                    </select>
                  </div>

                  <div>
                    <label className="label">Category *</label>
                    <input
                      type="text"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="input"
                      placeholder="e.g., Laptop, Furniture"
                      required
                    />
                  </div>

                  {/* IT-specific fields */}
                  {formData.assetType === 'IT' && (
                    <>
                      <div>
                        <label className="label">IP Address</label>
                        <input
                          type="text"
                          value={formData.ipAddress}
                          onChange={(e) => setFormData({ ...formData, ipAddress: e.target.value })}
                          className="input"
                          placeholder="e.g., 192.168.1.100"
                        />
                      </div>

                      <div>
                        <label className="label">MAC Address</label>
                        <input
                          type="text"
                          value={formData.macAddress}
                          onChange={(e) => setFormData({ ...formData, macAddress: e.target.value })}
                          className="input"
                          placeholder="e.g., 00:1B:44:11:3A:B7"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="label">Location</label>
                    <input
                      type="text"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">Department</label>
                    <input
                      type="text"
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">Purchase Date</label>
                    <input
                      type="date"
                      value={formData.purchaseDate}
                      onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">Warranty Expiry</label>
                    <input
                      type="date"
                      value={formData.warrantyExpiry}
                      onChange={(e) => setFormData({ ...formData, warrantyExpiry: e.target.value })}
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
                </div>

                <div>
                  <label className="label">Notes</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="input"
                    rows="3"
                  />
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
                    {editingAsset ? 'Update Asset' : 'Add Asset'}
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
