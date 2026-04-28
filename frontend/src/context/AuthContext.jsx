import { createContext, useContext, useState, useEffect } from 'react'
import axios from 'axios'
import pushNotificationService from '../services/pushNotificationService'

const AuthContext = createContext()

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notifications, setNotifications] = useState({
    unreadCount: 0,
    recent: [],
    licenseAlerts: []
  })
  const [pushNotificationStatus, setPushNotificationStatus] = useState({
    supported: false,
    permission: 'default',
    hasValidToken: false,
    enabled: false
  })

  useEffect(() => {
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')
    
    if (token && userData) {
      const parsedUser = JSON.parse(userData)
      setUser(parsedUser)
      
      // Set notifications if they exist in stored user data
      if (parsedUser.notifications) {
        setNotifications(parsedUser.notifications)
      }
      
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
      
      // Initialize push notifications after login
      initializePushNotifications()
    }
    setLoading(false)
  }, [])

  const initializePushNotifications = async () => {
    try {
      const initialized = await pushNotificationService.initialize()
      if (initialized) {
        const status = await pushNotificationService.checkStatus()
        setPushNotificationStatus(status)
        
        // Set up message listener for foreground notifications
        setupPushNotificationListener()
      }
    } catch (error) {
      console.error('Failed to initialize push notifications:', error)
    }
  }

  const setupPushNotificationListener = () => {
    // Listen for push notifications received while app is in foreground
    window.addEventListener('pushNotificationReceived', (event) => {
      const payload = event.detail
      console.log('Push notification received in AuthContext:', payload)
      
      // Update notification count or trigger UI updates
      refreshNotifications()
      
      // Show toast or update UI based on notification type
      if (payload.data?.type === 'license_expiry') {
        // Could trigger a license alert banner
        console.log('License expiry notification received')
      }
    })
  }

  const login = async (email, password) => {
    const { data } = await axios.post('/api/auth/login', { email, password })
    
    // Store user data and notifications
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data))
    
    // Set axios default header
    axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`
    
    // Update state
    setUser(data)
    
    // Update notifications from login response
    if (data.notifications) {
      setNotifications(data.notifications)
    }
    
    // Initialize push notifications after successful login
    await initializePushNotifications()
    
    // Request push notification permission if not already granted
    if (data.pushNotificationsEnabled && !data.hasDeviceToken) {
      setTimeout(() => {
        requestPushNotificationPermission()
      }, 2000) // Delay to avoid overwhelming the user
    }
    
    return data
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    delete axios.defaults.headers.common['Authorization']
    setUser(null)
    setNotifications({
      unreadCount: 0,
      recent: [],
      licenseAlerts: []
    })
    setPushNotificationStatus({
      supported: false,
      permission: 'default',
      hasValidToken: false,
      enabled: false
    })
  }

  const requestPushNotificationPermission = async () => {
    try {
      const token = await pushNotificationService.requestPermissionAndRegister()
      if (token) {
        const status = await pushNotificationService.checkStatus()
        setPushNotificationStatus(status)
        
        // Update user data to reflect that they now have a device token
        setUser(prev => ({
          ...prev,
          hasDeviceToken: true,
          pushNotificationsEnabled: true
        }))
        
        console.log('✅ Push notifications enabled successfully')
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to enable push notifications:', error)
      return false
    }
  }

  const updatePushNotificationSettings = async (settings) => {
    try {
      const result = await pushNotificationService.updatePushSettings(settings)
      
      // Update local state
      setUser(prev => ({
        ...prev,
        pushNotificationSettings: result.settings
      }))
      
      return result
    } catch (error) {
      console.error('Failed to update push notification settings:', error)
      throw error
    }
  }

  const sendTestPushNotification = async () => {
    try {
      return await pushNotificationService.sendTestNotification()
    } catch (error) {
      console.error('Failed to send test notification:', error)
      throw error
    }
  }

  const disablePushNotifications = async () => {
    try {
      await pushNotificationService.removeDeviceToken()
      
      const status = await pushNotificationService.checkStatus()
      setPushNotificationStatus(status)
      
      setUser(prev => ({
        ...prev,
        hasDeviceToken: false
      }))
      
      return true
    } catch (error) {
      console.error('Failed to disable push notifications:', error)
      return false
    }
  }

  const updateNotifications = (newNotifications) => {
    setNotifications(newNotifications)
  }

  const markNotificationsAsRead = async (notificationIds) => {
    try {
      const { data } = await axios.put('/api/notifications/mark-read', {
        notificationIds
      })
      
      // Update unread count
      setNotifications(prev => ({
        ...prev,
        unreadCount: data.unreadCount
      }))
      
      return data
    } catch (error) {
      console.error('Error marking notifications as read:', error)
      throw error
    }
  }

  const markAllNotificationsAsRead = async () => {
    try {
      const { data } = await axios.put('/api/notifications/mark-all-read')
      
      // Update notifications state
      setNotifications(prev => ({
        ...prev,
        unreadCount: 0,
        recent: prev.recent.map(n => ({ ...n, isRead: true }))
      }))
      
      return data
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
      throw error
    }
  }

  const refreshNotifications = async () => {
    try {
      const { data } = await axios.get('/api/notifications?limit=20')
      setNotifications(prev => ({
        ...prev,
        recent: data.notifications,
        unreadCount: data.unreadCount
      }))
      return data
    } catch (error) {
      console.error('Error refreshing notifications:', error)
      throw error
    }
  }

  const value = {
    user,
    login,
    logout,
    loading,
    notifications,
    updateNotifications,
    markNotificationsAsRead,
    markAllNotificationsAsRead,
    refreshNotifications,
    
    // Push notification methods
    pushNotificationStatus,
    requestPushNotificationPermission,
    updatePushNotificationSettings,
    sendTestPushNotification,
    disablePushNotifications,
    
    // Role checks
    isAdmin: user?.role === 'Admin',
    isTechnician: user?.role === 'IT Technician',
    isViewer: user?.role === 'Viewer'
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
