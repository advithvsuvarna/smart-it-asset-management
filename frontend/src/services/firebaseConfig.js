import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';

const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
};

let app = null;
let messaging = null;

// Only initialize if we have a real project ID (not placeholder / undefined)
const hasValidConfig = firebaseConfig.projectId &&
  firebaseConfig.projectId !== 'your-firebase-project-id' &&
  firebaseConfig.apiKey;

if (hasValidConfig) {
  try {
    app = initializeApp(firebaseConfig);
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      messaging = getMessaging(app);
    }
  } catch (error) {
    console.warn('Firebase init skipped:', error.message);
  }
} else {
  console.log('Firebase not configured — push notifications disabled.');
}

export { messaging };

// Request notification permission and get token
export const requestNotificationPermission = async () => {
  try {
    if (!messaging) {
      throw new Error('Firebase messaging not initialized');
    }

    // Check if permission is already granted
    if (Notification.permission === 'granted') {
      console.log('✅ Notification permission already granted');
      return await getDeviceToken();
    }

    // Request permission
    const permission = await Notification.requestPermission();
    
    if (permission === 'granted') {
      console.log('✅ Notification permission granted');
      return await getDeviceToken();
    } else {
      console.log('❌ Notification permission denied');
      return null;
    }
  } catch (error) {
    console.error('❌ Error requesting notification permission:', error);
    return null;
  }
};

// Get device token
export const getDeviceToken = async () => {
  try {
    if (!messaging) {
      throw new Error('Firebase messaging not initialized');
    }

    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
    
    const token = await getToken(messaging, {
      vapidKey: vapidKey
    });

    if (token) {
      console.log('✅ Device token retrieved:', token.substring(0, 20) + '...');
      return token;
    } else {
      console.log('❌ No registration token available');
      return null;
    }
  } catch (error) {
    console.error('❌ Error getting device token:', error);
    return null;
  }
};

// Listen for foreground messages
export const onMessageListener = () => {
  return new Promise((resolve) => {
    if (!messaging) {
      console.log('⚠️  Firebase messaging not initialized');
      return;
    }

    onMessage(messaging, (payload) => {
      console.log('📱 Foreground message received:', payload);
      resolve(payload);
    });
  });
};

// Check if notifications are supported
export const isNotificationSupported = () => {
  return 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
};

// Get current notification permission status
export const getNotificationPermission = () => {
  if (!('Notification' in window)) {
    return 'not-supported';
  }
  return Notification.permission;
};

// Show browser notification (fallback for when app is in foreground)
export const showNotification = (title, options = {}) => {
  if (Notification.permission === 'granted') {
    const notification = new Notification(title, {
      icon: '/favicon.ico',
      badge: '/badge-icon.png',
      tag: 'smart-asset-notification',
      requireInteraction: false,
      ...options
    });

    // Auto close after 5 seconds
    setTimeout(() => {
      notification.close();
    }, 5000);

    return notification;
  }
};

export default { 
  messaging, 
  requestNotificationPermission, 
  getDeviceToken, 
  onMessageListener,
  isNotificationSupported,
  getNotificationPermission,
  showNotification
};