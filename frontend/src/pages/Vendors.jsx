import { useEffect, useState } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Vendors() {
  const [vendors, setVendors] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editingVendor, setEditingVendor] = useState(null)
  const { isAdmin, isTechnician } = useAuth()

  const [formData, setFormData] = useState({
    vendorName: '', contactPerson: '', email: '', phone: '', address: '', website: ''
  })

  useEffect(() => {
    fetchVendors()
  }, [])

  const fetchVendors = async () => {
    try {
      const { data } = await axios.get('/api/vendors')
      setVendors(data)
    } catch (error) {
      toast.error('Failed to fetch vendors')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingVendor) {
        await axios.put(`/api/vendors/${editingVendor._id}`, formData)
        toast.success('Vendor updated successfully')
      } else {
        await axios.post('/api/vendors', formData)
        toast.success('Vendor created successfully')
      }
      setShowModal(false)
      resetForm()
      fetchVendors()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this vendor?')) return
    try {
      await axios.delete(`/api/vendors/${id}`)
      toast.success('Vendor deleted successfully')
      fetchVendors()
    } catch (error) {
      toast.error('Failed to delete vendor')
    }
  }

  const resetForm = () => {
    setFormData({ vendorName: '', contactPerson: '', email: '', phone: '', address: '', website: '' })
    setEditingVendor(null)
  }

  const openEditModal = (vendor) => {
    setEditingVendor(vendor)
    setFormData({
      vendorName: vendor.vendorName,
      contactPerson: vendor.contactPerson || '',
      email: vendor.email || '',
      phone: vendor.phone || '',
      address: vendor.address || '',
      website: vendor.website || ''
    })
    setShowModal(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Vendor Management</h1>
        {(isAdmin || isTechnician) && (
          <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
            <Plus size={20} /> Add Vendor
          </button>
        )}
      </div>

      {/* Vendors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {vendors.map((vendor) => (
          <div key={vendor._id} className="card">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-semibold">{vendor.vendorName}</h3>
              {(isAdmin || isTechnician) && (
                <div className="flex gap-2">
                  <button
                    onClick={() => openEditModal(vendor)}
                    className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                  >
                    <Edit size={18} />
                  </button>
                  {isAdmin && (
                    <button
                      onClick={() => handleDelete(vendor._id)}
                      className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              )}
            </div>
            
            <div className="space-y-2 text-sm">
              {vendor.contactPerson && (
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Contact: </span>
                  <span className="font-medium">{vendor.contactPerson}</span>
                </div>
              )}
              {vendor.email && (
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Email: </span>
                  <span className="font-medium">{vendor.email}</span>
                </div>
              )}
              {vendor.phone && (
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Phone: </span>
                  <span className="font-medium">{vendor.phone}</span>
                </div>
              )}
              {vendor.website && (
                <div>
                  <a href={vendor.website} target="_blank" rel="noopener noreferrer" 
                     className="text-primary-600 hover:underline">
                    Visit Website
                  </a>
                </div>
              )}
              {vendor.contracts && vendor.contracts.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                  <span className="text-gray-600 dark:text-gray-400">Contracts: </span>
                  <span className="font-bold">{vendor.contracts.length}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">
                  {editingVendor ? 'Edit Vendor' : 'Add New Vendor'}
                </h2>
                <button onClick={() => { setShowModal(false); resetForm(); }} className="text-gray-500 hover:text-gray-700">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label">Vendor Name *</label>
                  <input
                    type="text"
                    value={formData.vendorName}
                    onChange={(e) => setFormData({ ...formData, vendorName: e.target.value })}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">Contact Person</label>
                  <input
                    type="text"
                    value={formData.contactPerson}
                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Address</label>
                  <textarea
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="input"
                    rows="2"
                  />
                </div>
                <div>
                  <label className="label">Website</label>
                  <input
                    type="url"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    className="input"
                  />
                </div>

                <div className="flex gap-3 justify-end pt-4">
                  <button type="button" onClick={() => { setShowModal(false); resetForm(); }} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    {editingVendor ? 'Update' : 'Create'} Vendor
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
