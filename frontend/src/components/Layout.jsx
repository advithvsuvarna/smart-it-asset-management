import { Outlet, Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import Chatbot from './Chatbot'
import { 
  LayoutDashboard, HardDrive, Package, Key, Users, 
  Ticket, FileText, Moon, Sun, LogOut, Bell, 
  Search, Settings, ChevronDown, Activity, Clock, CheckCircle2, XCircle, AlertCircle, Mail
} from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import axios from 'axios'

export default function Layout() {
  const { user, logout, notifications: authNotifications, refreshNotifications } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const location = useLocation()
  const [notifications, setNotifications] = useState([])
  const [showNotifications, setShowNotifications] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [showLicenseAlert, setShowLicenseAlert] = useState(false)
  const [greeting, setGreeting] = useState('')
  const [lastLogin] = useState(new Date().toLocaleString())
  const notificationRef = useRef(null)
  const notificationButtonRef = useRef(null)
  const profileRef = useRef(null)
  const profileButtonRef = useRef(null)
  const [notificationPosition, setNotificationPosition] = useState({ top: 0, right: 0 })
  const [profilePosition, setProfilePosition] = useState({ top: 0, right: 0 })

  useEffect(() => {
    fetchNotifications()
    setGreetingMessage()
    
    // Check for critical license alerts on component mount
    if (authNotifications?.licenseAlerts && authNotifications.licenseAlerts.length > 0) {
      setShowLicenseAlert(true)
    }
    
    // Click outside handler
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target) &&
          notificationButtonRef.current && !notificationButtonRef.current.contains(event.target)) {
        setShowNotifications(false)
      }
      if (profileRef.current && !profileRef.current.contains(event.target) &&
          profileButtonRef.current && !profileButtonRef.current.contains(event.target)) {
        setShowProfile(false)
      }
    }
    
    // ESC key handler
    const handleEscKey = (event) => {
      if (event.key === 'Escape') {
        setShowNotifications(false)
        setShowProfile(false)
        setShowLicenseAlert(false)
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscKey)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscKey)
    }
  }, [authNotifications?.licenseAlerts])

  // Update notification position when button is clicked
  useEffect(() => {
    if (showNotifications && notificationButtonRef.current) {
      const rect = notificationButtonRef.current.getBoundingClientRect()
      setNotificationPosition({
        top: rect.bottom + 8,
        right: window.innerWidth - rect.right
      })
    }
  }, [showNotifications])

  // Update profile position when button is clicked
  useEffect(() => {
    if (showProfile && profileButtonRef.current) {
      const rect = profileButtonRef.current.getBoundingClientRect()
      setProfilePosition({
        top: rect.bottom + 8,
        right: window.innerWidth - rect.right
      })
    }
  }, [showProfile])

  const setGreetingMessage = () => {
    const hour = new Date().getHours()
    if (hour < 12) setGreeting('Good Morning')
    else if (hour < 18) setGreeting('Good Afternoon')
    else setGreeting('Good Evening')
  }

  const fetchNotifications = async () => {
    try {
      // Use notifications from auth context if available
      if (authNotifications?.recent) {
        setNotifications(authNotifications.recent)
        return
      }
      
      // Fallback to API call
      const token = localStorage.getItem('token')
      const { data } = await axios.get('/api/notifications?isRead=false', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setNotifications(data.notifications || [])
    } catch (error) {
      console.error('Error fetching notifications:', error)
      setNotifications([])
    }
  }

  const markAsRead = async (id) => {
    try {
      const token = localStorage.getItem('token')
      await axios.put(`/api/notifications/${id}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchNotifications()
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }

  const markAllAsRead = async () => {
    try {
      const token = localStorage.getItem('token')
      await axios.put('/api/notifications/read-all', {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchNotifications()
    } catch (error) {
      console.error('Error marking all as read:', error)
    }
  }

  const menuSections = [
    {
      title: 'MY ITEMS',
      items: [
        { path: '/my-assets', icon: HardDrive, label: 'My Assets' },
        { path: '/my-licenses', icon: Key, label: 'My Licenses' },
      ]
    },
    {
      title: 'ASSET MANAGEMENT',
      items: [
        { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
        { path: '/assets', icon: HardDrive, label: 'All Assets' },
        { path: '/software', icon: Package, label: 'Software' },
        { path: '/licenses', icon: Key, label: 'All Licenses' },
      ]
    },
    {
      title: 'SERVICE MANAGEMENT',
      items: [
        { path: '/vendors', icon: Users, label: 'Vendors' },
        { path: '/tickets', icon: Ticket, label: 'Tickets' },
      ]
    },
    {
      title: 'SYSTEM',
      items: [
        { path: '/reports', icon: FileText, label: 'Reports' },
        { path: '/email-notifications', icon: Mail, label: 'Email Notifications' },
      ]
    }
  ]

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      {/* Sidebar */}
      <aside className="w-64 bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800 flex flex-col flex-shrink-0">
        {/* Logo */}
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
          <img
            src="/photos/elogixa-logo.png.png"
            alt="Elogixa"
            className="h-12 w-auto object-contain"
          />
        </div>
        
        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto custom-scrollbar">
          {menuSections.map((section, idx) => (
            <div key={idx}>
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5 px-3">
                {section.title}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon
                  const isActive = location.pathname === item.path
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`sidebar-item ${isActive ? 'sidebar-item-active' : ''}`}
                    >
                      <Icon size={17} />
                      <span>{item.label}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* User Profile in Sidebar */}
        <div className="px-3 py-4 border-t border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800">
            <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              {user?.name?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate text-gray-900 dark:text-gray-100">{user?.name}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 truncate">{user?.role}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
        {/* Header */}
        <header className="glassmorphism shadow-sm">
          <div className="px-6 py-3.5">
            <div className="flex items-center justify-between">
              {/* Left: Greeting */}
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  {greeting}, {user?.name?.split(' ')[0]}
                </h2>
                <div className="flex items-center gap-3 mt-0.5">
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                    <span className="text-xs text-gray-500 dark:text-gray-400">System Online</span>
                  </div>
                  <span className="text-gray-300 dark:text-gray-700">·</span>
                  <div className="flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
                    <Clock size={11} />
                    <span>{lastLogin}</span>
                  </div>
                </div>
              </div>
              
              {/* Right: Actions */}
              <div className="flex items-center gap-2">
                {/* Search */}
                <div className="relative hidden md:block">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
                  <input
                    type="text"
                    placeholder="Search..."
                    className="pl-9 pr-4 py-2 w-52 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent focus:outline-none transition-all"
                  />
                </div>

                {/* Notifications */}
                <button
                  ref={notificationButtonRef}
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
                >
                  <Bell size={18} />
                  {(authNotifications?.unreadCount || notifications.length) > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white dark:ring-gray-900" />
                  )}
                </button>
              
                {/* Theme Toggle */}
                <button
                  onClick={toggleTheme}
                  className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
                >
                  {isDark ? <Sun size={18} /> : <Moon size={18} />}
                </button>

                {/* Profile */}
                <button
                  ref={profileButtonRef}
                  onClick={() => setShowProfile(!showProfile)}
                  className="flex items-center gap-2 pl-1 pr-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
                >
                  <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                    {user?.name?.charAt(0)}
                  </div>
                  <ChevronDown size={14} className="text-gray-400" />
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* License Alert Banner */}
        {showLicenseAlert && authNotifications?.licenseAlerts && authNotifications.licenseAlerts.length > 0 && (() => {
          const hasExpired = authNotifications.licenseAlerts.some(a => a.daysRemaining < 0)
          const alertColor = hasExpired
            ? { bg: 'bg-red-50 dark:bg-red-900/20', border: 'border-red-400 dark:border-red-600', icon: 'text-red-500', text: 'text-red-800 dark:text-red-300', sub: 'text-red-600 dark:text-red-400', btn: 'border-red-400 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40', tag: 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300' }
            : { bg: 'bg-yellow-50 dark:bg-yellow-900/20', border: 'border-yellow-400 dark:border-yellow-600', icon: 'text-yellow-500', text: 'text-yellow-800 dark:text-yellow-300', sub: 'text-yellow-600 dark:text-yellow-400', btn: 'border-yellow-400 text-yellow-700 dark:text-yellow-300 hover:bg-yellow-100 dark:hover:bg-yellow-900/40', tag: 'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-300' }

          return (
            <div
              className={`mx-6 mt-3 ${alertColor.bg} border-l-4 ${alertColor.border} rounded-xl shadow-sm px-5 py-3.5`}
              style={{ animation: 'fadeSlideDown 0.25s ease-out' }}
            >
              <div className="flex items-start justify-between gap-4">
                {/* Left: icon + message */}
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <AlertCircle className={`${alertColor.icon} flex-shrink-0 mt-0.5`} size={20} />
                  <div className="min-w-0">
                    <p className={`font-semibold text-sm ${alertColor.text}`}>
                      {authNotifications.licenseAlerts.length} License{authNotifications.licenseAlerts.length !== 1 ? 's' : ''} Need Attention
                    </p>
                    {/* Inline tags for up to 3 alerts */}
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {authNotifications.licenseAlerts.slice(0, 3).map((alert, i) => (
                        <span key={i} className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${alertColor.tag}`}>
                          {alert.daysRemaining < 0
                            ? `${alert.metadata?.softwareName} — expired ${Math.abs(alert.daysRemaining)}d ago`
                            : alert.daysRemaining === 0
                            ? `${alert.metadata?.softwareName} — expires today`
                            : `${alert.metadata?.softwareName} — ${alert.daysRemaining}d left`}
                        </span>
                      ))}
                      {authNotifications.licenseAlerts.length > 3 && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${alertColor.tag}`}>
                          +{authNotifications.licenseAlerts.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: action + dismiss */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Link
                    to="/licenses"
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors ${alertColor.btn}`}
                  >
                    View Licenses
                  </Link>
                  <button
                    onClick={() => setShowLicenseAlert(false)}
                    className={`p-1 rounded-lg ${alertColor.sub} hover:opacity-70 transition-opacity`}
                    title="Dismiss"
                  >
                    <XCircle size={16} />
                  </button>
                </div>
              </div>
            </div>
          )
        })()}

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="page-enter max-w-screen-2xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Notification Dropdown Portal - Always on top */}
      {showNotifications && createPortal(
        <div 
          ref={notificationRef}
          className="fixed w-96 bg-white/95 dark:bg-gray-800/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200"
          style={{ 
            top: `${notificationPosition.top}px`, 
            right: `${notificationPosition.right}px`,
            zIndex: 9999,
            maxHeight: '500px'
          }}
        >
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between bg-gradient-to-r from-primary-50 to-blue-50 dark:from-primary-900/20 dark:to-blue-900/20">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <Bell size={18} className="text-primary-600" />
              Notifications
            </h3>
            {notifications.length > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-xs text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 font-semibold px-3 py-1 rounded-lg hover:bg-primary-100 dark:hover:bg-primary-900/30 transition-all"
              >
                Mark all as read
              </button>
            )}
          </div>
          <div className="overflow-y-auto max-h-[420px] custom-scrollbar">
            {notifications.length === 0 ? (
              <div className="p-12 text-center">
                <CheckCircle2 className="mx-auto mb-3 text-green-500" size={48} />
                <p className="text-gray-700 dark:text-gray-300 font-semibold text-lg">All caught up!</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">No new notifications</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div 
                  key={notif._id} 
                  className="p-4 border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all cursor-pointer group"
                  onClick={() => markAsRead(notif._id)}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2.5 rounded-xl shadow-sm ${
                      notif.severity === 'Critical' ? 'bg-red-100 dark:bg-red-900/30 ring-2 ring-red-200 dark:ring-red-800' :
                      notif.severity === 'Warning' ? 'bg-yellow-100 dark:bg-yellow-900/30 ring-2 ring-yellow-200 dark:ring-yellow-800' :
                      'bg-blue-100 dark:bg-blue-900/30 ring-2 ring-blue-200 dark:ring-blue-800'
                    }`}>
                      {notif.severity === 'Critical' ? (
                        <XCircle className="text-red-600 dark:text-red-400" size={18} />
                      ) : notif.severity === 'Warning' ? (
                        <AlertCircle className="text-yellow-600 dark:text-yellow-400" size={18} />
                      ) : (
                        <CheckCircle2 className="text-blue-600 dark:text-blue-400" size={18} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <p className="font-semibold text-sm text-gray-900 dark:text-gray-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                          {notif.title}
                        </p>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-bold shadow-sm ${
                          notif.severity === 'Critical' ? 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300' :
                          notif.severity === 'Warning' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300' :
                          'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300'
                        }`}>
                          {notif.severity}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">{notif.message}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <Clock size={12} className="text-gray-400" />
                        <p className="text-xs text-gray-500 dark:text-gray-500">
                          {new Date(notif.createdAt).toLocaleDateString()} at {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Floating Chatbot */}
      <Chatbot />

      {/* Profile Dropdown Portal - Always on top */}
      {showProfile && createPortal(
        <div 
          ref={profileRef}
          className="fixed w-64 bg-white/95 dark:bg-gray-800/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200"
          style={{ 
            top: `${profilePosition.top}px`, 
            right: `${profilePosition.right}px`,
            zIndex: 9999
          }}
        >
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-primary-50 to-blue-50 dark:from-primary-900/20 dark:to-blue-900/20">
            <p className="font-semibold text-gray-900 dark:text-gray-100">{user?.name}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">{user?.email}</p>
            <span className="inline-block mt-2 px-3 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 rounded-full text-xs font-semibold">
              {user?.role}
            </span>
          </div>
          <div className="p-2">
            <button className="w-full flex items-center gap-2 px-4 py-2.5 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all">
              <Settings size={16} />
              <span className="font-medium">Settings</span>
            </button>
            <button className="w-full flex items-center gap-2 px-4 py-2.5 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all">
              <Activity size={16} />
              <span className="font-medium">Activity Log</span>
            </button>
            <button
              onClick={logout}
              className="w-full flex items-center gap-2 px-4 py-2.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all mt-1"
            >
              <LogOut size={16} />
              <span className="font-medium">Logout</span>
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
