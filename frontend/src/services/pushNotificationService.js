import axios from 'axios';
import { 
  requestNotificationPermission, 
  getDeviceToken, 
  onMessageListener,
  isNotificationSupported,
  getNotificationPermission,
  showNotification
} from './firebaseConfig';

class PushNotificationService {
  constructor() {
    this.token = null;
    this.isInitialized = false;
    this.messageListener = null;
  }

  async initialize() {
    try {
      if (!isNotificationSupported()) {
        console.log('⚠️  Push notifications not supported in this browser');
        return false;
      }

      // Set up message listener for foreground messages
      this.setupMessageListener();
      
      this.isInitialized = true;
      console.log('✅ Push notification service initialized');
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize push notification service:', error);
      return false;
    }
  }

  async requestPermissionAndRegister() {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }

      const token = await requestNotificationPermission();
      
      if (token) {
        this.token = token;
        await this.registerDeviceToken(token);
        return token;
      }
      
      return null;
    } catch (error) {
      console.error('❌ Error requesting permission and registering:', error);
      return null;
    }
  }

  async registerDeviceToken(token, platform = 'web') {
    try {
      const response = await axios.post('/api/auth/device-token', {
        deviceToken: token,
        platform,
        userAgent: navigator.userAgent
      });

      console.log('✅ Device token registered successfully');
      return response.data;
    } catch (error) {
      console.error('❌ Failed to register device token:', error);
      throw error;
    }
  }

  async updatePushSettings(settings) {
    try {
      const response = await axios.put('/api/auth/push-settings', {
        settings
      });

      console.log('✅ Push notification settings updated');
      return response.data;
    } catch (error) {
      console.error('❌ Failed to update push settings:', error);
      throw error;
    }
  }

  async getPushSettings() {
    try {
      const response = await axios.get('/api/auth/push-settings');
      return response.data;
    } catch (error) {
      console.error('❌ Failed to get push settings:', error);
      throw error;
    }
  }

  async sendTestNotification() {
    try {
      const response = await axios.post('/api/auth/test-push');
      console.log('✅ Test notification sent');
      return response.data;
    } catch (error) {
      console.error('❌ Failed to send test notification:', error);
      throw error;
    }
  }

  async removeDeviceToken() {
    try {
      const response = await axios.delete('/api/auth/device-token');
      this.token = null;
      console.log('✅ Device token removed');
      return response.data;
    } catch (error) {
      console.error('❌ Failed to remove device token:', error);
      throw error;
    }
  }

  async getNotificationHistory(limit = 50, type = null) {
    try {
      const params = { limit };
      if (type) params.type = type;
      
      const response = await axios.get('/api/push-notifications/history', { params });
      return response.data;
    } catch (error) {
      console.error('❌ Failed to get notification history:', error);
      throw error;
    }
  }

  setupMessageListener() {
    if (this.messageListener) return;

    this.messageListener = onMessageListener().then((payload) => {
      console.log('📱 Received foreground message:', payload);
      
      // Show browser notification when app is in foreground
      const { notification, data } = payload;
      
      if (notification) {
        const notificationOptions = {
          body: notification.body,
          icon: notification.icon || '/favicon.ico',
          badge: '/badge-icon.png',
          tag: data?.type || 'general',
          data: data,
          actions: [
            {
              action: 'view',
              title: 'View'
            },
            {
              action: 'dismiss',
              title: 'Dismiss'
            }
          ]
        };

        const browserNotification = showNotification(notification.title, notificationOptions);
        
        // Handle notification click
        if (browserNotification) {
          browserNotification.onclick = () => {
            console.log('📱 Notification clicked');
            
            // Mark as clicked
            if (data?.notificationId) {
              this.markNotificationClicked(data.notificationId);
            }
            
            // Handle different notification types
            if (data?.type === 'login_notification') {
              // Could redirect to dashboard or show login details
              window.focus();
            } else if (data?.type === 'license_expiry') {
              // Redirect to licenses page
              window.location.href = '/licenses';
            }
            
            browserNotification.close();
          };
        }
      }

      // Trigger custom event for components to listen to
      window.dispatchEvent(new CustomEvent('pushNotificationReceived', {
        detail: payload
      }));
    }).catch(error => {
      console.error('❌ Error in message listener:', error);
    });
  }

  async markNotificationClicked(notificationId) {
    try {
      await axios.put(`/api/push-notifications/${notificationId}/clicked`);
    } catch (error) {
      console.error('❌ Failed to mark notification as clicked:', error);
    }
  }

  async markNotificationDelivered(notificationId) {
    try {
      await axios.put(`/api/push-notifications/${notificationId}/delivered`);
    } catch (error) {
      console.error('❌ Failed to mark notification as delivered:', error);
    }
  }

  getPermissionStatus() {
    return getNotificationPermission();
  }

  isSupported() {
    return isNotificationSupported();
  }

  hasToken() {
    return !!this.token;
  }

  getToken() {
    return this.token;
  }

  // Check if user has granted permission and has a token
  async checkStatus() {
    const permission = this.getPermissionStatus();
    const supported = this.isSupported();
    
    let hasValidToken = false;
    if (permission === 'granted' && supported) {
      try {
        const token = await getDeviceToken();
        if (token) {
          this.token = token;
          hasValidToken = true;
        }
      } catch (error) {
        console.error('❌ Error checking token status:', error);
      }
    }

    return {
      supported,
      permission,
      hasValidToken,
      token: this.token
    };
  }
}

export default new PushNotificationService();