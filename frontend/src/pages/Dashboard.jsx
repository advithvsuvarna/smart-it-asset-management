import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import { PieChart, Pie, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { HardDrive, Package, Key, AlertTriangle, DollarSign, Plus, Activity, CheckCircle, XCircle, AlertCircle, Clock, ChevronRight, ShieldCheck, Ticket, Zap } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const COLORS = { IT: '#3b82f6', 'Non-IT': '#f59e0b', Maintenance: '#f59e0b', Retired: '#6b7280' }
const BAR_COLORS = ['#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#f43f5e', '#6b7280']

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [dismissAlerts, setDismissAlerts] = useState(false)
  const { isAdmin, isTechnician } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([
      axios.get('/api/dashboard/stats').then(r => setStats(r.data)),
      axios.get('/api/audit-logs/recent?limit=6').then(r => setActivities(r.data))
    ]).finally(() => setLoading(false))
  }, [])

  const compliancePct = (() => {
    if (!stats?.licenses?.total) return 0
    const c = stats.compliance?.find(c => c._id === 'Compliant')?.count || 0
    return Math.round((c / stats.licenses.total) * 100)
  })()

  const assetsByType     = stats?.assets?.byType?.map(i => ({ name: i._id, value: i.count })) || []
  const assetsByCategory = stats?.assets?.byCategory?.map(i => ({ name: i._id, value: i.count })) || []

  const activityIcon = (action) => {
    if (action?.includes('License'))  return <Key size={14} className="text-purple-500" />
    if (action?.includes('Asset'))    return <HardDrive size={14} className="text-blue-500" />
    if (action?.includes('Ticket'))   return <Ticket size={14} className="text-orange-500" />
    if (action?.includes('Software')) return <Package size={14} className="text-emerald-500" />
    return <Activity size={14} className="text-gray-400" />
  }

  const timeAgo = (ts) => {
    const s = Math.floor((Date.now() - new Date(ts)) / 1000)
    if (s < 60) return `${s}s ago`
    if (s < 3600) return `${Math.floor(s / 60)}m ago`
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`
    return `${Math.floor(s / 86400)}d ago`
  }

  if (loading) return (
    <div className="space-y-5 animate-pulse">
      <div className="h-48 bg-blue-50 dark:bg-gray-800 rounded-2xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-gray-100 dark:bg-gray-800 rounded-2xl" />)}
      </div>
    </div>
  )

  return (
    <div className="space-y-6 page-enter">

      {/* HERO */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 text-white shadow-lg">
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8 px-8 py-10">
          <div className="flex-1 max-w-xl">
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-full px-3 py-1 text-xs font-semibold mb-4">
              <Zap size={12} /> Enterprise IT Asset Management
            </div>
            <h1 className="text-3xl lg:text-4xl font-bold leading-tight">
              Smart IT Asset<br />Management
            </h1>
            <p className="text-blue-100 mt-3 text-sm leading-relaxed max-w-md">
              Track, manage, and optimize your assets and licenses in one place. Stay ahead of expiry dates and compliance issues.
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <Link to="/assets"
                className="inline-flex items-center gap-2 bg-white text-blue-700 font-semibold text-sm px-5 py-2.5 rounded-xl hover:bg-blue-50 transition-all shadow-sm">
                <HardDrive size={15} /> View Assets
              </Link>
              {(isAdmin || isTechnician) && (
                <button onClick={() => navigate('/assets')}
                  className="inline-flex items-center gap-2 bg-white/15 border border-white/30 text-white font-semibold text-sm px-5 py-2.5 rounded-xl hover:bg-white/25 transition-all">
                  <Plus size={15} /> Add Asset
                </button>
              )}
            </div>
          </div>
          <div className="hidden lg:block flex-shrink-0">
            <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-5 w-64 space-y-3">
              <p className="text-xs font-semibold text-blue-100 uppercase tracking-wider">System Overview</p>
              {[
                { label: 'Total Assets',    value: stats?.assets?.total || 0,      dot: 'bg-blue-400' },
                { label: 'Active Licenses', value: stats?.licenses?.active || 0,   dot: 'bg-emerald-400' },
                { label: 'Open Tickets',    value: stats?.tickets?.open || 0,      dot: 'bg-orange-400' },
                { label: 'Expiring Soon',   value: stats?.licenses?.expiring || 0, dot: 'bg-red-400' },
              ].map(s => (
                <div key={s.label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 ${s.dot} rounded-full`} />
                    <span className="text-sm text-white/80">{s.label}</span>
                  </div>
                  <span className="text-sm font-bold text-white">{s.value}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-white/20">
                <div className="flex items-center justify-between text-xs text-blue-200">
                  <span>Compliance</span>
                  <span className="font-bold text-white">{compliancePct}%</span>
                </div>
                <div className="mt-1.5 h-1.5 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-400 rounded-full transition-all duration-700"
                    style={{ width: `${compliancePct}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Assets',   value: stats?.assets?.total || 0,
            sub: `IT: ${stats?.assets?.itAssets || 0} / Non-IT: ${stats?.assets?.nonItAssets || 0}`,
            icon: HardDrive, iconBg: 'bg-blue-50 dark:bg-blue-900/20', iconColor: 'text-blue-600', accent: 'border-t-blue-500', path: '/assets' },
          { label: 'Total Licenses', value: stats?.licenses?.total || 0,
            sub: `${stats?.licenses?.active || 0} active`,
            icon: Key, iconBg: 'bg-purple-50 dark:bg-purple-900/20', iconColor: 'text-purple-600', accent: 'border-t-purple-500', path: '/licenses' },
          { label: 'Expiring Soon',  value: stats?.licenses?.expiring || 0,
            sub: 'Within 30 days',
            icon: AlertCircle, iconBg: 'bg-amber-50 dark:bg-amber-900/20', iconColor: 'text-amber-600', accent: 'border-t-amber-500', path: '/licenses' },
          { label: 'Issues',         value: (stats?.licenses?.expired || 0) + (stats?.tickets?.open || 0),
            sub: `${stats?.licenses?.expired || 0} expired / ${stats?.tickets?.open || 0} tickets`,
            icon: XCircle, iconBg: 'bg-red-50 dark:bg-red-900/20', iconColor: 'text-red-600', accent: 'border-t-red-500', path: '/tickets' },
        ].map(c => {
          const Icon = c.icon
          return (
            <button key={c.label} onClick={() => navigate(c.path)}
              className={`card text-left group hover:scale-[1.02] transition-all duration-200 border-t-2 ${c.accent} p-5`}>
              <div className="flex items-start justify-between mb-3">
                <div className={`w-9 h-9 ${c.iconBg} rounded-xl flex items-center justify-center`}>
                  <Icon size={17} className={c.iconColor} />
                </div>
                <ChevronRight size={14} className="text-gray-300 group-hover:text-gray-500 transition-colors mt-1" />
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white animate-number">{c.value}</p>
              <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 mt-0.5">{c.label}</p>
              <p className="text-xs text-gray-400 mt-0.5">{c.sub}</p>
            </button>
          )
        })}
      </div>

      {/* QUICK ACTIONS */}
      {(isAdmin || isTechnician) && (
        <div className="card p-4">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Quick Actions</p>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Add Asset',    icon: HardDrive,     path: '/assets',   bg: 'bg-blue-600 hover:bg-blue-700' },
              { label: 'Add Software', icon: Package,       path: '/software', bg: 'bg-emerald-600 hover:bg-emerald-700' },
              { label: 'Add License',  icon: Key,           path: '/licenses', bg: 'bg-purple-600 hover:bg-purple-700' },
              { label: 'Raise Ticket', icon: AlertTriangle, path: '/tickets',  bg: 'bg-orange-500 hover:bg-orange-600' },
            ].map(a => {
              const Icon = a.icon
              return (
                <button key={a.label} onClick={() => navigate(a.path)}
                  className={`${a.bg} text-white text-sm font-semibold px-4 py-2 rounded-xl flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] shadow-sm`}>
                  <Icon size={14} />{a.label}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* ALERTS */}
      {((stats?.licenses?.expired || 0) + (stats?.licenses?.expiring || 0)) > 0 && !dismissAlerts && (
        <div className="flex flex-wrap gap-3">
          {stats?.licenses?.expired > 0 && (
            <div className="flex-1 min-w-[200px] flex items-center gap-3 bg-red-50 dark:bg-red-900/15 border-l-4 border-red-400 rounded-xl px-4 py-3">
              <XCircle size={16} className="text-red-500 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-red-700 dark:text-red-400">{stats.licenses.expired} License{stats.licenses.expired !== 1 ? 's' : ''} Expired</p>
                <p className="text-xs text-red-500">Immediate renewal required</p>
              </div>
              <Link to="/licenses" className="text-xs font-semibold text-red-600 hover:underline whitespace-nowrap">View</Link>
            </div>
          )}
          {stats?.licenses?.expiring > 0 && (
            <div className="flex-1 min-w-[200px] flex items-center gap-3 bg-amber-50 dark:bg-amber-900/15 border-l-4 border-amber-400 rounded-xl px-4 py-3">
              <AlertCircle size={16} className="text-amber-500 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">{stats.licenses.expiring} License{stats.licenses.expiring !== 1 ? 's' : ''} Expiring Soon</p>
                <p className="text-xs text-amber-500">Within the next 30 days</p>
              </div>
              <Link to="/licenses" className="text-xs font-semibold text-amber-600 hover:underline whitespace-nowrap">View</Link>
            </div>
          )}
          <button onClick={() => setDismissAlerts(true)}
            className="self-center px-3 py-2 text-xs text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors">
            Dismiss
          </button>
        </div>
      )}

      {/* MAIN CONTENT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">

          {/* Asset Distribution */}
          <div className="card">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white">Asset Distribution</h3>
                <p className="text-xs text-gray-400 mt-0.5">IT vs Non-IT breakdown</p>
              </div>
              <div className="flex items-center gap-4">
                {[{ label: 'IT', color: 'bg-blue-500' }, { label: 'Non-IT', color: 'bg-amber-500' }].map(l => (
                  <div key={l.label} className="flex items-center gap-1.5">
                    <div className={`w-2.5 h-2.5 ${l.color} rounded-full`} />
                    <span className="text-xs text-gray-500">{l.label}</span>
                  </div>
                ))}
              </div>
            </div>
            {assetsByType.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={assetsByType} cx="50%" cy="50%" innerRadius={70} outerRadius={110}
                    paddingAngle={4} dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {assetsByType.map((e, i) => <Cell key={i} fill={COLORS[e.name] || '#6b7280'} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #e5e7eb', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center">
                <div className="text-center text-gray-400">
                  <HardDrive size={36} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No asset data yet</p>
                </div>
              </div>
            )}
          </div>

          {/* Assets by Category */}
          <div className="card">
            <div className="mb-5">
              <h3 className="font-bold text-gray-900 dark:text-white">Assets by Category</h3>
              <p className="text-xs text-gray-400 mt-0.5">Category-wise count</p>
            </div>
            {assetsByCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={assetsByCategory} barSize={28}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #e5e7eb', fontSize: 12 }} cursor={{ fill: '#f8fafc' }} />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {assetsByCategory.map((_, i) => <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center">
                <div className="text-center text-gray-400">
                  <Package size={36} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No category data yet</p>
                </div>
              </div>
            )}
          </div>

          {/* License Compliance */}
          <div className="card">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 bg-purple-50 dark:bg-purple-900/20 rounded-xl flex items-center justify-center">
                <ShieldCheck size={17} className="text-purple-600" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white">License Compliance</h3>
                <p className="text-xs text-gray-400">Real-time monitoring</p>
              </div>
              <div className="ml-auto">
                <span className={`badge ${compliancePct >= 80 ? 'badge-success' : compliancePct >= 60 ? 'badge-warning' : 'badge-danger'}`}>
                  {compliancePct >= 80 ? 'Healthy' : compliancePct >= 60 ? 'Warning' : 'Critical'}
                </span>
              </div>
            </div>
            <div className="flex items-end gap-3 mb-3">
              <span className="text-4xl font-bold text-gray-900 dark:text-white">{compliancePct}%</span>
              <span className="text-sm text-gray-400 mb-1">
                {stats?.compliance?.find(c => c._id === 'Compliant')?.count || 0} of {stats?.licenses?.total || 0} compliant
              </span>
            </div>
            <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2.5 mb-5">
              <div className={`h-2.5 rounded-full transition-all duration-700 ${
                compliancePct >= 80 ? 'bg-emerald-500' : compliancePct >= 60 ? 'bg-amber-500' : 'bg-red-500'
              }`} style={{ width: `${compliancePct}%` }} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'Compliant', label: 'Compliant', icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
                { id: 'Overused',  label: 'Overused',  icon: XCircle,     color: 'text-red-600',     bg: 'bg-red-50 dark:bg-red-900/20' },
                { id: 'Underused', label: 'Underused', icon: AlertCircle, color: 'text-amber-600',   bg: 'bg-amber-50 dark:bg-amber-900/20' },
              ].map(s => {
                const Icon = s.icon
                return (
                  <div key={s.id} className={`${s.bg} rounded-xl p-3 text-center`}>
                    <Icon size={16} className={`${s.color} mx-auto mb-1`} />
                    <p className={`text-xl font-bold ${s.color}`}>
                      {stats?.compliance?.find(c => c._id === s.id)?.count || 0}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Financial — Admin only */}
          {isAdmin && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { label: 'Asset Investment', value: stats?.assets?.totalCost || 0,   color: 'bg-blue-600' },
                { label: 'License Cost',     value: stats?.licenses?.totalCost || 0, color: 'bg-purple-600' },
                { label: 'Total Spend',      value: (stats?.assets?.totalCost || 0) + (stats?.licenses?.totalCost || 0), color: 'bg-gray-800 dark:bg-gray-700' },
              ].map(f => (
                <div key={f.label} className={`${f.color} text-white rounded-2xl p-5 shadow-sm`}>
                  <div className="flex items-center gap-2 mb-2">
                    <DollarSign size={15} className="opacity-70" />
                    <p className="text-xs font-semibold opacity-80">{f.label}</p>
                  </div>
                  <p className="text-2xl font-bold">${f.value.toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-900 dark:text-white">Recent Activity</h3>
              <span className="text-xs text-gray-400">Last 6</span>
            </div>
            {activities.length === 0 ? (
              <div className="text-center py-10">
                <CheckCircle size={32} className="mx-auto mb-2 text-emerald-400" />
                <p className="text-sm text-gray-500">All caught up!</p>
              </div>
            ) : (
              <div className="space-y-1">
                {activities.map((a, i) => (
                  <div key={a._id || i}
                    className="flex items-start gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                    <div className="w-7 h-7 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                      {activityIcon(a.action)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{a.action}</p>
                      <p className="text-xs text-gray-400 truncate">{a.entityName || 'System'}</p>
                    </div>
                    <span className="text-xs text-gray-400 flex-shrink-0 mt-0.5">{timeAgo(a.timestamp)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="font-bold text-gray-900 dark:text-white mb-4">System Alerts</h3>
            <div className="space-y-2">
              {[
                { label: 'Expired Licenses',  value: stats?.licenses?.expired || 0,    icon: XCircle,       color: 'text-red-500',    bg: 'bg-red-50 dark:bg-red-900/20' },
                { label: 'Expiring (30d)',     value: stats?.licenses?.expiring || 0,   icon: AlertCircle,   color: 'text-amber-500',  bg: 'bg-amber-50 dark:bg-amber-900/20' },
                { label: 'Warranty Expiring',  value: stats?.warranty?.expiring || 0,   icon: AlertTriangle, color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-900/20' },
                { label: 'Maintenance Due',    value: stats?.maintenance?.due || 0,     icon: Clock,         color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-900/20' },
                { label: 'Open Tickets',       value: stats?.tickets?.open || 0,        icon: Ticket,        color: 'text-blue-500',   bg: 'bg-blue-50 dark:bg-blue-900/20' },
              ].map(a => {
                const Icon = a.icon
                return (
                  <div key={a.label} className={`flex items-center gap-3 ${a.bg} rounded-xl px-3 py-2.5`}>
                    <Icon size={15} className={a.color} />
                    <span className="text-sm text-gray-700 dark:text-gray-300 flex-1">{a.label}</span>
                    <span className={`text-sm font-bold ${a.color}`}>{a.value}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
