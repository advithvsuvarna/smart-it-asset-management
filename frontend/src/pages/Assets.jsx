import { useEffect, useState } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, X, Search, ChevronLeft, ChevronRight, TrendingDown, Wrench, AlertCircle, Key } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Assets() {
  const [assets, setAssets] = useState([])
  const [filteredAssets, setFilteredAssets] = useState([])
  const [assetLicenses, setAssetLicenses] = useState({}) // { assetId: [licenses] }
  const [showModal, setShowModal] = useState(false)
  const [showDepreciationModal, setShowDepreciationModal] = useState(false)
  const [selectedAsset, setSelectedAsset] = useState(null)
  const [editingAsset, setEditingAsset] = useState(null)
  const [filter, setFilter] = useState({ status: '', category: '', assetType: '' })
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
  const { isAdmin, isTechnician } = useAuth()

  const [formData, setFormData] = useState({
    assetName: '', assetType: 'IT', category: 'Laptop', serialNumber: '', 
    ipAddress: '', macAddress: '', location: '', department: '', 
    purchaseDate: '', warrantyExpiry: '', cost: '', status: 'Available', 
    salvageValue: '', usefulLife: 5, maintenanceFrequency: 'None', 
    nextMaintenanceDate: ''
  })

  const itCategories = ['Laptop', 'Desktop', 'Server', 'Printer', 'Network Device', 'Mobile', 'Tablet', 'Other']
  const nonItCategories = ['Chair', 'Table', 'AC', 'Projector', 'Mouse', 'Keyboard', 'Whiteboard', 'Other']
  const statuses = ['Available', 'Assigned', 'Maintenance', 'Retired']
  const maintenanceFrequencies = ['None', 'Monthly', 'Quarterly', 'Yearly']

  useEffect(() => {
    fetchAssets()
  }, [filter])

  useEffect(() => {
    const timer = setTimeout(() => {
      handleSearch()
    }, 300)
    return () => clearTimeout(timer)
  }, [searchTerm, assets])

  const fetchAssets = async () => {
    try {
      const params = new URLSearchParams()
      if (filter.status) params.append('status', filter.status)
      if (filter.category) params.append('category', filter.category)
      
      const { data } = await axios.get(`/api/assets?${params}`)
      setAssets(data)
      setFilteredAssets(data)

      // Fetch licenses linked to each IT asset
      const itAssets = data.filter(a => a.assetType === 'IT')
      const licenseMap = {}
      await Promise.all(itAssets.map(async (asset) => {
        try {
          const { data: lics } = await axios.get(`/api/licenses/by-asset/${asset._id}`)
          if (Array.isArray(lics) && lics.length > 0) licenseMap[asset._id] = lics
        } catch { /* silent */ }
      }))
      setAssetLicenses(licenseMap)
    } catch (error) {
      toast.error('Failed to fetch assets')
    }
  }

  const handleSearch = () => {
    let filtered = assets

    if (searchTerm) {
      filtered = filtered.filter(asset =>
        asset.assetName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        asset.serialNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        asset.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        asset.department?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (filter.assetType) {
      filtered = filtered.filter(asset => asset.assetType === filter.assetType)
    }

    setFilteredAssets(filtered)
    setCurrentPage(1)
  }

  const handleSort = (key) => {
    let direction = 'asc'
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc'
    }
    setSortConfig({ key, direction })

    const sorted = [...filteredAssets].sort((a, b) => {
      if (a[key] < b[key]) return direction === 'asc' ? -1 : 1
      if (a[key] > b[key]) return direction === 'asc' ? 1 : -1
      return 0
    })
    setFilteredAssets(sorted)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      // Remove IT-specific fields if Non-IT asset
      const submitData = { ...formData }
      if (formData.assetType === 'Non-IT') {
        delete submitData.ipAddress
        delete submitData.macAddress
        delete submitData.warrantyExpiry
      } else {
        // Remove Non-IT specific fields if IT asset
        delete submitData.maintenanceFrequency
        delete submitData.nextMaintenanceDate
      }

      if (editingAsset) {
        await axios.put(`/api/assets/${editingAsset._id}`, submitData)
        toast.success('Asset updated successfully')
      } else {
        await axios.post('/api/assets', submitData)
        toast.success('Asset created successfully')
      }
      setShowModal(false)
      resetForm()
      fetchAssets()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this asset?')) return
    try {
      await axios.delete(`/api/assets/${id}`)
      toast.success('Asset deleted successfully')
      fetchAssets()
    } catch (error) {
      toast.error('Failed to delete asset')
    }
  }

  const resetForm = () => {
    setFormData({
      assetName: '', assetType: 'IT', category: 'Laptop', serialNumber: '', 
      ipAddress: '', macAddress: '', location: '', department: '', 
      purchaseDate: '', warrantyExpiry: '', cost: '', status: 'Available', 
      salvageValue: '', usefulLife: 5, maintenanceFrequency: 'None', 
      nextMaintenanceDate: ''
    })
    setEditingAsset(null)
  }

  const openEditModal = (asset) => {
    setEditingAsset(asset)
    setFormData({
      assetName: asset.assetName,
      assetType: asset.assetType || 'IT',
      category: asset.category,
      serialNumber: asset.serialNumber,
      ipAddress: asset.ipAddress || '',
      macAddress: asset.macAddress || '',
      location: asset.location || '',
      department: asset.department || '',
      purchaseDate: asset.purchaseDate ? asset.purchaseDate.split('T')[0] : '',
      warrantyExpiry: asset.warrantyExpiry ? asset.warrantyExpiry.split('T')[0] : '',
      cost: asset.cost || '',
      status: asset.status,
      salvageValue: asset.salvageValue || '',
      usefulLife: asset.usefulLife || 5,
      maintenanceFrequency: asset.maintenanceFrequency || 'None',
      nextMaintenanceDate: asset.nextMaintenanceDate ? asset.nextMaintenanceDate.split('T')[0] : ''
    })
    setShowModal(true)
  }

  const viewDepreciation = (asset) => {
    setSelectedAsset(asset)
    setShowDepreciationModal(true)
  }

  const calculateDepreciation = (asset) => {
    if (!asset.cost || !asset.purchaseDate) return null
    
    const cost = parseFloat(asset.cost)
    const salvageValue = parseFloat(asset.salvageValue) || 0
    const usefulLife = parseFloat(asset.usefulLife) || 5
    const purchaseDate = new Date(asset.purchaseDate)
    const ageInYears = (Date.now() - purchaseDate) / (1000 * 60 * 60 * 24 * 365)
    
    const annualDepreciation = (cost - salvageValue) / usefulLife
    const totalDepreciation = annualDepreciation * ageInYears
    const currentValue = Math.max(cost - totalDepreciation, salvageValue)
    
    return {
      purchaseCost: cost,
      currentValue: Math.round(currentValue * 100) / 100,
      totalDepreciation: Math.round(totalDepreciation * 100) / 100,
      annualDepreciation: Math.round(annualDepreciation * 100) / 100,
      ageInYears: Math.round(ageInYears * 10) / 10,
      depreciationRate: Math.round((totalDepreciation / cost) * 100)
    }
  }

  const isMaintenanceDue = (asset) => {
    if (asset.assetType !== 'Non-IT' || !asset.nextMaintenanceDate) return false
    const daysUntil = Math.ceil((new Date(asset.nextMaintenanceDate) - Date.now()) / (1000 * 60 * 60 * 24))
    return daysUntil <= 7 && daysUntil >= 0
  }

  const isMaintenanceOverdue = (asset) => {
    if (asset.assetType !== 'Non-IT' || !asset.nextMaintenanceDate) return false
    return new Date(asset.nextMaintenanceDate) < new Date()
  }

  // Pagination
  const indexOfLastItem = currentPage * itemsPerPage
  const indexOfFirstItem = indexOfLastItem - itemsPerPage
  const currentItems = filteredAssets.slice(indexOfFirstItem, indexOfLastItem)
  const totalPages = Math.ceil(filteredAssets.length / itemsPerPage)

  const getCurrentCategories = () => {
    return formData.assetType === 'IT' ? itCategories : nonItCategories
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Asset Management</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage IT and Non-IT assets
          </p>
        </div>
        {(isAdmin || isTechnician) && (
          <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2 shadow-lg hover:shadow-xl transition-all">
            <Plus size={20} /> Add Asset
          </button>
        )}
      </div>

      {/* Search and Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search assets..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
          <div>
            <select
              value={filter.assetType}
              onChange={(e) => setFilter({ ...filter, assetType: e.target.value })}
              className="input"
            >
              <option value="">All Asset Types</option>
              <option value="IT">IT Assets</option>
              <option value="Non-IT">Non-IT Assets</option>
            </select>
          </div>
          <div>
            <select
              value={filter.status}
              onChange={(e) => setFilter({ ...filter, status: e.target.value })}
              className="input"
            >
              <option value="">All Statuses</option>
              {statuses.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <select
              value={filter.category}
              onChange={(e) => setFilter({ ...filter, category: e.target.value })}
              className="input"
            >
              <option value="">All Categories</option>
              {[...itCategories, ...nonItCategories].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-4 text-sm text-gray-600 dark:text-gray-400">
          Showing {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, filteredAssets.length)} of {filteredAssets.length} assets
        </div>
      </div>

      {/* Assets Table */}
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50/80 dark:bg-gray-900/50">
              <th className="table-header">Type</th>
              <th className="table-header cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                onClick={() => handleSort('assetName')}>
                Asset Name {sortConfig.key === 'assetName' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </th>
              <th className="table-header">Category</th>
              <th className="table-header">Serial Number</th>
              <th className="table-header">Location</th>
              <th className="table-header">Status</th>
              <th className="table-header">Linked Licenses</th>
              <th className="table-header">Alerts</th>
              {isAdmin && <th className="table-header">Value</th>}
              <th className="table-header rounded-tr-xl">Actions</th>
            </tr>
          </thead>
          <tbody>
            {currentItems.map((asset) => {
              const depreciation = calculateDepreciation(asset)
              const maintenanceDue = isMaintenanceDue(asset)
              const maintenanceOverdue = isMaintenanceOverdue(asset)
              
              return (
                <tr key={asset._id} className="table-row">
                  <td className="table-cell">
                    <span className={`badge ${asset.assetType === 'IT' ? 'badge-info' : 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'}`}>
                      {asset.assetType || 'IT'}
                    </span>
                  </td>
                  <td className="table-cell font-semibold text-gray-900 dark:text-gray-100">{asset.assetName}</td>
                  <td className="table-cell">{asset.category}</td>
                  <td className="table-cell font-mono text-xs bg-gray-50 dark:bg-gray-800/50">{asset.serialNumber}</td>
                  <td className="table-cell text-gray-500">{asset.location || '—'}</td>
                  <td className="table-cell">
                    <span className={`badge ${
                      asset.status === 'Available'   ? 'badge-success' :
                      asset.status === 'Assigned'    ? 'badge-info' :
                      asset.status === 'Maintenance' ? 'badge-warning' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        asset.status === 'Available' ? 'bg-green-500' :
                        asset.status === 'Assigned'  ? 'bg-blue-500' :
                        asset.status === 'Maintenance' ? 'bg-yellow-500' : 'bg-gray-400'
                      }`} />
                      {asset.status}
                    </span>
                  </td>
                  <td className="table-cell">
                    {maintenanceOverdue && (
                      <span className="badge badge-danger"><AlertCircle size={12} />Overdue</span>
                    )}
                    {maintenanceDue && !maintenanceOverdue && (
                      <span className="badge badge-warning"><Wrench size={12} />Due Soon</span>
                    )}
                  </td>
                  {/* Linked Licenses */}
                  <td className="table-cell">
                    {asset.assetType === 'IT' ? (
                      assetLicenses[asset._id]?.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {assetLicenses[asset._id].map(lic => {
                            const expired = lic.expiryDate && new Date(lic.expiryDate) < new Date()
                            const expiring = lic.expiryDate && !expired && Math.ceil((new Date(lic.expiryDate) - new Date()) / 86400000) <= 30
                            return (
                              <span key={lic._id} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                                expired  ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                                expiring ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                                'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                              }`}>
                                <Key size={10} />
                                {lic.softwareName}
                              </span>
                            )
                          })}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )
                    ) : (
                      <span className="text-xs text-gray-300 italic">N/A</span>
                    )}
                  </td>                  {isAdmin && (
                    <td className="py-3 px-4">
                      {depreciation ? (
                        <button
                          onClick={() => viewDepreciation(asset)}
                          className="text-blue-600 hover:text-blue-800 flex items-center gap-1"
                        >
                          <TrendingDown size={16} />
                          ${depreciation.currentValue.toLocaleString()}
                        </button>
                      ) : (
                        <span className="text-gray-400">N/A</span>
                      )}
                    </td>
                  )}
                  <td className="py-3 px-4">
                    <div className="flex gap-2">
                      {(isAdmin || isTechnician) && (
                        <>
                          <button
                            onClick={() => openEditModal(asset)}
                            className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                          >
                            <Edit size={18} />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => handleDelete(asset._id)}
                              className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                            >
                              <Trash2 size={18} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <ChevronLeft size={20} />
              Previous
            </button>
            <div className="flex gap-2">
              {[...Array(totalPages)].map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentPage(i + 1)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    currentPage === i + 1
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              Next
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </div>

      {/* Asset Form Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-3xl">
            <div className="modal-header">
              <h2 className="text-xl font-bold">{editingAsset ? 'Edit Asset' : 'Add New Asset'}</h2>
              <button onClick={() => { setShowModal(false); resetForm(); }}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Asset Type Selection */}
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <label className="label">Asset Type *</label>
                  <div className="flex gap-4 mt-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        value="IT"
                        checked={formData.assetType === 'IT'}
                        onChange={(e) => {
                          setFormData({ 
                            ...formData, 
                            assetType: e.target.value,
                            category: 'Laptop' // Reset to IT category
                          })
                        }}
                        className="w-4 h-4"
                      />
                      <span className="px-3 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 rounded-full text-sm font-medium">
                        IT Asset
                      </span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        value="Non-IT"
                        checked={formData.assetType === 'Non-IT'}
                        onChange={(e) => {
                          setFormData({ 
                            ...formData, 
                            assetType: e.target.value,
                            category: 'Chair' // Reset to Non-IT category
                          })
                        }}
                        className="w-4 h-4"
                      />
                      <span className="px-3 py-1 bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400 rounded-full text-sm font-medium">
                        Non-IT Asset
                      </span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                    <label className="label">Category *</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="input"
                      required
                    >
                      {getCurrentCategories().map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Serial Number *</label>
                    <input
                      type="text"
                      value={formData.serialNumber}
                      onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
                      className="input"
                      required
                    />
                  </div>

                  {/* IT Asset Specific Fields */}
                  {formData.assetType === 'IT' && (
                    <>
                      <div>
                        <label className="label">IP Address</label>
                        <input
                          type="text"
                          value={formData.ipAddress}
                          onChange={(e) => setFormData({ ...formData, ipAddress: e.target.value })}
                          className="input"
                          placeholder="192.168.1.1"
                        />
                      </div>
                      <div>
                        <label className="label">MAC Address</label>
                        <input
                          type="text"
                          value={formData.macAddress}
                          onChange={(e) => setFormData({ ...formData, macAddress: e.target.value })}
                          className="input"
                          placeholder="00:1B:44:11:3A:B7"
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
                    </>
                  )}

                  {/* Non-IT Asset Specific Fields */}
                  {formData.assetType === 'Non-IT' && (
                    <>
                      <div>
                        <label className="label">Maintenance Frequency</label>
                        <select
                          value={formData.maintenanceFrequency}
                          onChange={(e) => setFormData({ ...formData, maintenanceFrequency: e.target.value })}
                          className="input"
                        >
                          {maintenanceFrequencies.map(f => <option key={f} value={f}>{f}</option>)}
                        </select>
                      </div>
                      {formData.maintenanceFrequency !== 'None' && (
                        <div>
                          <label className="label">Next Maintenance Date</label>
                          <input
                            type="date"
                            value={formData.nextMaintenanceDate}
                            onChange={(e) => setFormData({ ...formData, nextMaintenanceDate: e.target.value })}
                            className="input"
                          />
                        </div>
                      )}
                    </>
                  )}

                  {/* Common Fields */}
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
                    <label className="label">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="input"
                    >
                      {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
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
                    <label className="label">Cost</label>
                    <input
                      type="number"
                      value={formData.cost}
                      onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Salvage Value</label>
                    <input
                      type="number"
                      value={formData.salvageValue}
                      onChange={(e) => setFormData({ ...formData, salvageValue: e.target.value })}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Useful Life (years)</label>
                    <input
                      type="number"
                      value={formData.usefulLife}
                      onChange={(e) => setFormData({ ...formData, usefulLife: e.target.value })}
                      className="input"
                      min="1"
                    />
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-4">
                  <button type="button" onClick={() => { setShowModal(false); resetForm(); }} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    {editingAsset ? 'Update' : 'Create'} Asset
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Depreciation Modal */}
      {showDepreciationModal && selectedAsset && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Asset Depreciation</h2>
                <button onClick={() => setShowDepreciationModal(false)} className="text-gray-500 hover:text-gray-700">
                  <X size={24} />
                </button>
              </div>

              {(() => {
                const dep = calculateDepreciation(selectedAsset)
                if (!dep) return <p>No depreciation data available</p>
                
                return (
                  <div className="space-y-4">
                    <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <p className="text-sm text-gray-600 dark:text-gray-400">Current Value</p>
                      <p className="text-3xl font-bold text-blue-600">${dep.currentValue.toLocaleString()}</p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <span className="text-gray-600 dark:text-gray-400">Purchase Cost:</span>
                        <span className="font-semibold">${dep.purchaseCost.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <span className="text-gray-600 dark:text-gray-400">Total Depreciation:</span>
                        <span className="font-semibold text-red-600">${dep.totalDepreciation.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <span className="text-gray-600 dark:text-gray-400">Annual Depreciation:</span>
                        <span className="font-semibold">${dep.annualDepreciation.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <span className="text-gray-600 dark:text-gray-400">Asset Age:</span>
                        <span className="font-semibold">{dep.ageInYears} years</span>
                      </div>
                      <div className="flex justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <span className="text-gray-600 dark:text-gray-400">Depreciation Rate:</span>
                        <span className="font-semibold">{dep.depreciationRate}%</span>
                      </div>
                    </div>

                    <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        <strong>Method:</strong> Straight Line Depreciation<br/>
                        <strong>Formula:</strong> (Cost - Salvage Value) / Useful Life
                      </p>
                    </div>
                  </div>
                )
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
