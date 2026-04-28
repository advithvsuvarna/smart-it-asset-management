import { useEffect, useState } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Plus, Edit, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { format } from 'date-fns'

export default function Tickets() {
  const [tickets, setTickets] = useState([])
  const [assets, setAssets] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editingTicket, setEditingTicket] = useState(null)
  const { isAdmin, isTechnician } = useAuth()

  const [formData, setFormData] = useState({
    title: '', description: '', asset: '', priority: 'Medium', status: 'Open'
  })

  useEffect(() => {
    fetchTickets()
    fetchAssets()
  }, [])

  const fetchTickets = async () => {
    try {
      const { data } = await axios.get('/api/tickets')
      setTickets(data)
    } catch (error) {
      toast.error('Failed to fetch tickets')
    }
  }

  const fetchAssets = async () => {
    try {
      const { data } = await axios.get('/api/assets')
      setAssets(data)
    } catch (error) {
      console.error('Failed to fetch assets')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingTicket) {
        await axios.put(`/api/tickets/${editingTicket._id}`, formData)
        toast.success('Ticket updated successfully')
      } else {
        await axios.post('/api/tickets', formData)
        toast.success('Ticket created successfully')
      }
      setShowModal(false)
      resetForm()
      fetchTickets()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed')
    }
  }

  const resetForm = () => {
    setFormData({ title: '', description: '', asset: '', priority: 'Medium', status: 'Open' })
    setEditingTicket(null)
  }

  const openEditModal = (ticket) => {
    setEditingTicket(ticket)
    setFormData({
      title: ticket.title,
      description: ticket.description || '',
      asset: ticket.asset?._id || '',
      priority: ticket.priority,
      status: ticket.status
    })
    setShowModal(true)
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'Critical': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
      case 'High': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
      case 'Medium': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
      case 'Low': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'Open': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
      case 'In Progress': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400'
      case 'Resolved': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
      case 'Closed': return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">IT Tickets</h1>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
          <Plus size={20} /> Create Ticket
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card">
          <p className="text-sm text-gray-600 dark:text-gray-400">Total Tickets</p>
          <p className="text-2xl font-bold">{tickets.length}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-600 dark:text-gray-400">Open</p>
          <p className="text-2xl font-bold text-blue-600">
            {tickets.filter(t => t.status === 'Open').length}
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-600 dark:text-gray-400">In Progress</p>
          <p className="text-2xl font-bold text-purple-600">
            {tickets.filter(t => t.status === 'In Progress').length}
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-600 dark:text-gray-400">Resolved</p>
          <p className="text-2xl font-bold text-green-600">
            {tickets.filter(t => t.status === 'Resolved').length}
          </p>
        </div>
      </div>

      {/* Tickets Table */}
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700">
              <th className="text-left py-3 px-4">Ticket #</th>
              <th className="text-left py-3 px-4">Title</th>
              <th className="text-left py-3 px-4">Asset</th>
              <th className="text-left py-3 px-4">Priority</th>
              <th className="text-left py-3 px-4">Status</th>
              <th className="text-left py-3 px-4">Created</th>
              <th className="text-left py-3 px-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((ticket) => (
              <tr key={ticket._id} className="border-b border-gray-200 dark:border-gray-700">
                <td className="py-3 px-4 font-mono text-sm">{ticket.ticketNumber}</td>
                <td className="py-3 px-4 font-medium">{ticket.title}</td>
                <td className="py-3 px-4">{ticket.asset?.assetName || 'N/A'}</td>
                <td className="py-3 px-4">
                  <span className={`inline-block px-2 py-1 rounded-full text-xs whitespace-nowrap ${getPriorityColor(ticket.priority)}`}>
                    {ticket.priority}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <span className={`inline-block px-2 py-1 rounded-full text-xs whitespace-nowrap ${getStatusColor(ticket.status)}`}>
                    {ticket.status}
                  </span>
                </td>
                <td className="py-3 px-4">
                  {format(new Date(ticket.createdAt), 'MMM dd, yyyy')}
                </td>
                <td className="py-3 px-4">
                  {(isAdmin || isTechnician) && (
                    <button
                      onClick={() => openEditModal(ticket)}
                      className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                    >
                      <Edit size={18} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">
                  {editingTicket ? 'Edit Ticket' : 'Create New Ticket'}
                </h2>
                <button onClick={() => { setShowModal(false); resetForm(); }} className="text-gray-500 hover:text-gray-700">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label">Title *</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="input"
                    rows="3"
                  />
                </div>
                <div>
                  <label className="label">Related Asset</label>
                  <select
                    value={formData.asset}
                    onChange={(e) => setFormData({ ...formData, asset: e.target.value })}
                    className="input"
                  >
                    <option value="">Select Asset (Optional)</option>
                    {assets.map(asset => (
                      <option key={asset._id} value={asset._id}>
                        {asset.assetName} - {asset.serialNumber}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Priority *</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="input"
                    required
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
                {editingTicket && (
                  <div>
                    <label className="label">Status *</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="input"
                      required
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>
                )}

                <div className="flex gap-3 justify-end pt-4">
                  <button type="button" onClick={() => { setShowModal(false); resetForm(); }} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    {editingTicket ? 'Update' : 'Create'} Ticket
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
