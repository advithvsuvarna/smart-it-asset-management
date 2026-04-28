import { useState, useEffect } from 'react'
import { Mail, Clock, CheckCircle, XCircle, AlertCircle, Filter, Search, RefreshCw, TrendingUp, Send, FlaskConical } from 'lucide-react'
import axios from 'axios'

export default function EmailNotifications() {
  const [logs, setLogs] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [checking, setChecking] = useState(false)
  const [testing, setTesting] = useState(false)
  const [filterType, setFilterType] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [cronStatus, setCronStatus] = useState(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const headers = { Authorization: `Bearer ${token}` }

      const [logsRes, statsRes, cronRes] = await Promise.all([
        axios.get('/api/email-notifications/logs?limit=50', { headers }),
        axios.get('/api/email-notifications/stats', { headers }),
        axios.get('/api/email-notifications/cron-status', { headers })
      ])

      setLogs(logsRes.data.logs || [])
      setStats(statsRes.data)
      setCronStatus(cronRes.data)
    } catch (error) {
      console.error('Error fetching email data:', error)
    } finally {
      setLoading(false)
    }
  }

  const triggerManualCheck = async () => {
    if (checking) return
    setChecking(true)
    try {
      const token = localStorage.getItem('token')
      const response = await axios.post('/api/email-notifications/check-licenses', {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const { emailsSent, skipped, breakdown } = response.data
      const detail = emailsSent > 0
        ? `📧 ${emailsSent} email(s) sent:\n  🚨 Urgent: ${breakdown.urgent}\n  ⚠️ Critical: ${breakdown.critical}\n  ❌ Expired: ${breakdown.expired}\n\n⏭️ ${skipped} skipped (already notified today)`
        : `✅ No emails needed — all users already notified today.\n\n⏭️ ${skipped} allocation(s) skipped.`
      alert(detail)
      fetchData()
    } catch (error) {
      if (error.response?.status === 429) {
        alert(`⏳ Please wait ${error.response.data.cooldownRemaining}s before triggering again.`)
      } else {
        alert(`❌ Failed: ${error.response?.data?.message || error.message}`)
      }
    } finally {
      setTimeout(() => setChecking(false), 1000)
    }
  }

  const sendTestEmail = async () => {
    if (testing) return
    setTesting(true)
    try {
      const token = localStorage.getItem('token')
      const response = await axios.post('/api/email-notifications/test-email', {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const r = response.data
      if (r.sent) {
        alert(`🧪 Test email sent!\n\nTo: ${r.to}\nLicense: ${r.license}\nDays remaining: ${r.daysRemaining}\nSeverity: ${r.severity}\n\n${r.note}`)
      } else {
        alert(`ℹ️ ${r.message}`)
      }
      fetchData()
    } catch (error) {
      alert(`❌ Test failed: ${error.response?.data?.message || error.message}`)
    } finally {
      setTimeout(() => setTesting(false), 1000)
    }
  }

  const filteredLogs = logs.filter(log => {
    const matchesType = filterType === 'all' || log.type === filterType
    const matchesStatus = filterStatus === 'all' || log.status === filterStatus
    const matchesSearch = searchQuery === '' || 
      log.recipient.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.subject.toLowerCase().includes(searchQuery.toLowerCase())
    
    return matchesType && matchesStatus && matchesSearch
  })

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Sent':
        return <CheckCircle className="text-green-500" size={18} />
      case 'Failed':
        return <XCircle className="text-red-500" size={18} />
      default:
        return <Clock className="text-yellow-500" size={18} />
    }
  }

  const getTypeColor = (type) => {
    if (type.includes('Login')) return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
    if (type.includes('Urgent')) return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
    if (type.includes('Expired')) return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300'
    if (type.includes('Critical')) return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300'
    if (type.includes('Warning')) return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
    return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
            Email Notifications
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Automated license expiry email notifications and logs
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={sendTestEmail}
            disabled={testing}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-all duration-300 ${
              testing
                ? 'border-gray-300 text-gray-400 cursor-not-allowed'
                : 'border-primary-500 text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20'
            }`}
          >
            {testing ? <RefreshCw size={18} className="animate-spin" /> : <FlaskConical size={18} />}
            <span className="font-semibold">{testing ? 'Sending...' : 'Test Email (1 only)'}</span>
          </button>

          <button
            onClick={triggerManualCheck}
            disabled={checking}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all duration-300 ${
              checking
                ? 'bg-gray-400 cursor-not-allowed text-white'
                : 'bg-gradient-to-r from-primary-600 to-primary-700 text-white hover:shadow-lg hover:scale-105'
            }`}
          >
            {checking ? <RefreshCw size={18} className="animate-spin" /> : <Send size={18} />}
            <span className="font-semibold">{checking ? 'Checking...' : 'Trigger Check Now'}</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white shadow-xl hover:scale-105 transition-all duration-300">
          <div className="flex items-center justify-between mb-2">
            <Mail size={24} />
            <TrendingUp size={20} className="opacity-70" />
          </div>
          <p className="text-3xl font-bold">{stats?.totalToday || 0}</p>
          <p className="text-blue-100 text-sm mt-1">Emails Today</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-6 text-white shadow-xl hover:scale-105 transition-all duration-300">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle size={24} />
            <TrendingUp size={20} className="opacity-70" />
          </div>
          <p className="text-3xl font-bold">
            {stats?.byStatus?.find(s => s._id === 'Sent')?.count || 0}
          </p>
          <p className="text-green-100 text-sm mt-1">Successfully Sent</p>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-2xl p-6 text-white shadow-xl hover:scale-105 transition-all duration-300">
          <div className="flex items-center justify-between mb-2">
            <XCircle size={24} />
            <AlertCircle size={20} className="opacity-70" />
          </div>
          <p className="text-3xl font-bold">
            {stats?.byStatus?.find(s => s._id === 'Failed')?.count || 0}
          </p>
          <p className="text-red-100 text-sm mt-1">Failed</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-6 text-white shadow-xl hover:scale-105 transition-all duration-300">
          <div className="flex items-center justify-between mb-2">
            <Clock size={24} />
            <RefreshCw size={20} className="opacity-70" />
          </div>
          <p className="text-sm font-semibold mb-1">Next Check</p>
          <p className="text-purple-100 text-xs">
            {cronStatus?.jobs?.[0]?.nextRun || 'Not scheduled'}
          </p>
        </div>
      </div>

      {/* Cron Status */}
      {cronStatus && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl">
                <RefreshCw className="text-white" size={20} />
              </div>
              <div>
                <h3 className="font-bold text-lg">Automated Schedule</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Daily license expiry check at 9:00 AM
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${cronStatus.enabled ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
              <span className="text-sm font-semibold">
                {cronStatus.enabled ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 border border-gray-200 dark:border-gray-700">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by email or subject..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            />
          </div>

          {/* Type Filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="pl-10 pr-8 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all appearance-none cursor-pointer"
            >
              <option value="all">All Types</option>
              <option value="Login Notification">Login Notification</option>
              <option value="License Expiry Urgent">Urgent (1 day)</option>
              <option value="License Expiry Critical">Critical (≤7 days)</option>
              <option value="License Expiry Warning">Warning (≤30 days)</option>
              <option value="License Expired">Expired</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="pl-10 pr-8 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all appearance-none cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="Sent">Sent</option>
              <option value="Failed">Failed</option>
              <option value="Pending">Pending</option>
            </select>
          </div>

          {/* Refresh */}
          <button
            onClick={fetchData}
            className="px-4 py-2.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-xl transition-all flex items-center gap-2"
          >
            <RefreshCw size={18} />
            <span className="font-medium">Refresh</span>
          </button>
        </div>
      </div>

      {/* Email Logs Table */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold">Email Logs</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Showing {filteredLogs.length} of {logs.length} emails
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900/50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                  Recipient
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                  Subject
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                  Related To
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                  Date
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <Mail className="mx-auto mb-3 text-gray-400" size={48} />
                    <p className="text-gray-600 dark:text-gray-400 font-semibold">No email logs found</p>
                    <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                      Emails will appear here once sent
                    </p>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(log.status)}
                        <span className="text-sm font-medium">{log.status}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${getTypeColor(log.type)}`}>
                        {log.type}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-sm font-medium">{log.recipient.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{log.recipient.email}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-gray-900 dark:text-gray-100">{log.subject}</p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {log.relatedTo?.name || 'N/A'}
                      </p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                        <Clock size={12} />
                        <span>{new Date(log.createdAt).toLocaleDateString()}</span>
                        <span>{new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
