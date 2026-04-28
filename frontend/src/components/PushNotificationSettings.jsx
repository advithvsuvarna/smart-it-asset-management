import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { 
  Bell, BellOff, Smartphone, Check, X, AlertCircle, 
  Settings, TestTube, Shield, Clock, Mail, Wrench
} from 'lucide-react'

export default function PushNotificationSettings() {
  const { 
    user, 
    pushNotificationStatus, 
    requestPushNotificationPermission,
    updatePushNotificationSettings,
    sendTestPushNotification,
    disablePushNotifications
  } = useAuth()
  
  const [settings, setSettings] = useState({
    enabled: true,
    loginNotifications: true,
    licenseExpiryNotifications: true,
    systemAlerts: true,
    maintenanceNotifications: false
  })
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('') // 'success', 'error', 'info'

  useEffect(() => {
    if (user?.pushNotificationSettings) {
      setSettings(user.pushNotificationSettings)
    }
  }, [user])

  const showMessage = (text, type = 'info') => {
    setMessage(text)
    setMessageType(type)
    setTimeout(() => {
      setMessage('')
      setMessageType('')
    }, 5000)
  }

  const handleEnablePushNotifications = async () => {
    setLoading(true)
    try {
      const success = await requestPushNotificationPermission()
      if (success) {
        showMessage('Push notifications enabled successfully!', 'success')
      } else {
        showMessage('Failed to enable push notifications. Please check your browser settings.', 'error')
      }
    } catch (error) {
      showMessage('Error enabling push notifications: ' + error.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleDisablePushNotifications = async () => {
    setLoading(true)
    try {
      const success = await disablePushNotifications()
      if (success) {
        showMessage('Push notifications disabled successfully.', 'success')
      } else {
        showMessage('Failed to disable push notifications.', 'error')
      }
    } catch (error) {
      showMessage('Error disabling push notifications: ' + error.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleSettingsUpdate = async (newSettings) => {
    setLoading(true)
    try {
      await updatePushNotificationSettings(newSettings)
      setSettings(newSettings)
      showMessage('Notification settings updated successfully!', 'success')
    } catch (error) {
      showMessage('Failed to update settings: ' + error.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleTestNotification = async () => {
    setLoading(true)
    try {
      await sendTestPushNotification()
      showMessage('Test notification sent! Check your device.', 'success')
    } catch (error) {
      showMessage('Failed to send test notification: ' + error.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const getPermissionStatusIcon = () => {
    switch (pushNotificationStatus.permission) {
      case 'granted':
        return <Check className="text-green-500" size={20} />
      case 'denied':
        return <X className="text-red-500" size={20} />
      default:
        return <AlertCircle className="text-yellow-500" size={20} />
    }
  }

  const getPermissionStatusText = () => {
    switch (pushNotificationStatus.permission) {
      case 'granted':
        return 'Granted'
      case 'denied':
        return 'Denied'
      default:
        return 'Not requested'
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
          <Bell className="text-white" size={24} />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Push Notifications
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Manage your mobile and browser notification preferences
          </p>
        </div>
      </div>

      {/* Status Message */}
      {message && (
        <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${
          messageType === 'success' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' :
          messageType === 'error' ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300' :
          'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300'
        }`}>
          {messageType === 'success' && <Check size={20} />}
          {messageType === 'error' && <X size={20} />}
          {messageType === 'info' && <AlertCircle size={20} />}
          <span className="font-medium">{message}</span>
        </div>
      )}

      {/* Browser Support Status */}
      <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
          <Smartphone size={18} />
          Browser Support Status
        </h3>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-gray-600 dark:text-gray-400">Browser Support:</span>
            <div className="flex items-center gap-2">
              {pushNotificationStatus.supported ? (
                <Check className="text-green-500" size={16} />
              ) : (
                <X className="text-red-500" size={16} />
              )}
              <span className="font-medium">
                {pushNotificationStatus.supported ? 'Supported' : 'Not Supported'}
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-600 dark:text-gray-400">Permission Status:</span>
            <div className="flex items-center gap-2">
              {getPermissionStatusIcon()}
              <span className="font-medium">{getPermissionStatusText()}</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-600 dark:text-gray-400">Device Token:</span>
            <div className="flex items-center gap-2">
              {pushNotificationStatus.hasValidToken ? (
                <Check className="text-green-500" size={16} />
              ) : (
                <X className="text-red-500" size={16} />
              )}
              <span className="font-medium">
                {pushNotificationStatus.hasValidToken ? 'Registered' : 'Not Registered'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Enable/Disable Push Notifications */}
      {!pushNotificationStatus.hasValidToken ? (
        <div className="mb-6 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-blue-500 rounded-xl">
              <Bell className="text-white" size={24} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white">
                Enable Push Notifications
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Get instant notifications for login alerts, license expiries, and system updates
              </p>
            </div>
          </div>
          <button
            onClick={handleEnablePushNotifications}
            disabled={loading || !pushNotificationStatus.supported}
            className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
          >
            {loading ? 'Enabling...' : 'Enable Push Notifications'}
          </button>
          {!pushNotificationStatus.supported && (
            <p className="text-sm text-red-600 dark:text-red-400 mt-2">
              Push notifications are not supported in your current browser.
            </p>
          )}
        </div>
      ) : (
        <>
          {/* Notification Settings */}
          <div className="mb-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Settings size={18} />
              Notification Preferences
            </h3>
            <div className="space-y-4">
              {/* Master Toggle */}
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <div className="flex items-center gap-3">
                  <Bell size={20} className="text-gray-600 dark:text-gray-400" />
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      Push Notifications
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Enable or disable all push notifications
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.enabled}
                    onChange={(e) => handleSettingsUpdate({ ...settings, enabled: e.target.checked })}
                    className="sr-only peer"
                    disabled={loading}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                </label>
              </div>

              {/* Individual Settings */}
              {settings.enabled && (
                <div className="space-y-3 ml-4">
                  <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <div className="flex items-center gap-3">
                      <Shield size={18} className="text-blue-500" />
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">Login Notifications</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Get notified when you log in</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.loginNotifications}
                        onChange={(e) => handleSettingsUpdate({ ...settings, loginNotifications: e.target.checked })}
                        className="sr-only peer"
                        disabled={loading}
                      />
                      <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <div className="flex items-center gap-3">
                      <Clock size={18} className="text-orange-500" />
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">License Expiry Alerts</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Alerts for expiring licenses</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.licenseExpiryNotifications}
                        onChange={(e) => handleSettingsUpdate({ ...settings, licenseExpiryNotifications: e.target.checked })}
                        className="sr-only peer"
                        disabled={loading}
                      />
                      <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <div className="flex items-center gap-3">
                      <AlertCircle size={18} className="text-red-500" />
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">System Alerts</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Important system notifications</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.systemAlerts}
                        onChange={(e) => handleSettingsUpdate({ ...settings, systemAlerts: e.target.checked })}
                        className="sr-only peer"
                        disabled={loading}
                      />
                      <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <div className="flex items-center gap-3">
                      <Wrench size={18} className="text-purple-500" />
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">Maintenance Notifications</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Asset maintenance reminders</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.maintenanceNotifications}
                        onChange={(e) => handleSettingsUpdate({ ...settings, maintenanceNotifications: e.target.checked })}
                        className="sr-only peer"
                        disabled={loading}
                      />
                      <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={handleTestNotification}
              disabled={loading || !settings.enabled}
              className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-green-600 hover:to-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
            >
              <TestTube size={18} />
              {loading ? 'Sending...' : 'Send Test Notification'}
            </button>
            
            <button
              onClick={handleDisablePushNotifications}
              disabled={loading}
              className="flex-1 bg-gradient-to-r from-red-500 to-red-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-red-600 hover:to-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
            >
              <BellOff size={18} />
              {loading ? 'Disabling...' : 'Disable Notifications'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}