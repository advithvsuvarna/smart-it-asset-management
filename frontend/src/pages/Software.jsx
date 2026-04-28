import { useEffect, useState } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Software() {
  const [software, setSoftware] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editingSoftware, setEditingSoftware] = useState(null)
  const { isAdmin, isTechnician } = useAuth()

  const [formData, setFormData] = useState({
    softwareName: '', version: '', vendor: '', category: 'Other'
  })

  useEffect(() => {
    fetchSoftware()
  }, [])

  const fetchSoftware = async () => {
    try {
      const { data } = await axios.get('/api/software')
      setSoftware(data)
    } catch (error) {
      toast.error('Failed to fetch software')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingSoftware) {
        await axios.put(`/api/software/${editingSoftware._id}`, formData)
        toast.success('Software updated successfully')
      } else {
        await axios.post('/api/software', formData)
        toast.success('Software created successfully')
      }
      setShowModal(false)
      resetForm()
      fetchSoftware()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this software?')) return
    try {
      await axios.delete(`/api/software/${id}`)
      toast.success('Software deleted successfully')
      fetchSoftware()
    } catch (error) {
      toast.error('Failed to delete software')
    }
  }

  const resetForm = () => {
    setFormData({ softwareName: '', version: '', vendor: '', category: 'Other' })
    setEditingSoftware(null)
  }

  const openEditModal = (sw) => {
    setEditingSoftware(sw)
    setFormData({
      softwareName: sw.softwareName,
      version: sw.version || '',
      vendor: sw.vendor || '',
      category: sw.category
    })
    setShowModal(true)
  }

  const categories = ['Operating System', 'Productivity', 'Security', 'Development', 'Database', 'Other']

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Software Inventory</h1>
        {(isAdmin || isTechnician) && (
          <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
            <Plus size={20} /> Add Software
          </button>
        )}
      </div>

      {/* Software Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {software.map((sw) => (
          <div key={sw._id} className="card">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold">{sw.softwareName}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {sw.version ? `v${sw.version}` : 'No version'}
                </p>
              </div>
              {(isAdmin || isTechnician) && (
                <div className="flex gap-2">
                  <button
                    onClick={() => openEditModal(sw)}
                    className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                  >
                    <Edit size={18} />
                  </button>
                  {isAdmin && (
                    <button
                      onClick={() => handleDelete(sw._id)}
                      className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              )}
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Category:</span>
                <span className="font-medium">{sw.category}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Vendor:</span>
                <span className="font-medium">{sw.vendor || 'N/A'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Installations:</span>
                <span className="font-bold text-primary-600">{sw.installationCount}</span>
              </div>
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
                  {editingSoftware ? 'Edit Software' : 'Add New Software'}
                </h2>
                <button onClick={() => { setShowModal(false); resetForm(); }} className="text-gray-500 hover:text-gray-700">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label">Software Name *</label>
                  <input
                    type="text"
                    value={formData.softwareName}
                    onChange={(e) => setFormData({ ...formData, softwareName: e.target.value })}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">Version</label>
                  <input
                    type="text"
                    value={formData.version}
                    onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Vendor</label>
                  <input
                    type="text"
                    value={formData.vendor}
                    onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                    className="input"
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
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div className="flex gap-3 justify-end pt-4">
                  <button type="button" onClick={() => { setShowModal(false); resetForm(); }} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    {editingSoftware ? 'Update' : 'Create'} Software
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
