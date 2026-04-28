// Firebase service worker for background notifications
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

// Firebase configuration (same as in main app)
const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "your-sender-id",
  appId: "your-app-id"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firebase Cloud Messaging
const messaging = firebase.messaging();

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('📱 Background message received:', payload);

  const { notification, data } = payload;
  
  const notificationTitle = notification?.title || 'Smart IT Asset Management';
  const notificationOptions = {
    body: notification?.body || 'You have a new notification',
    icon: '/favicon.ico',
    badge: '/badge-icon.png',
    tag: data?.type || 'general',
    data: data,
    requireInteraction: data?.type === 'login_notification' ? true : false,
    actions: [
      {
        action: 'view',
        title: 'View',
        icon: '/icons/view-icon.png'
      },
      {
        action: 'dismiss',
        title: 'Dismiss',
        icon: '/icons/dismiss-icon.png'
      }
    ]
  };

  // Show the notification
  self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handle notification click events
self.addEventListener('notificationclick', (event) => {
  console.log('📱 Notification clicked:', event);
  
  const { notification, action } = event;
  const data = notification.data;
  
  event.notification.close();

  if (action === 'dismiss') {
    return;
  }

  // Handle different actions and notification types
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Try to focus existing window
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.focus();
          
          // Send message to client about notification click
          client.postMessage({
            type: 'NOTIFICATION_CLICKED',
            data: data,
            action: action
          });
          
          return;
        }
      }
      
      // Open new window if no existing window found
      let targetUrl = self.location.origin;
      
      // Determine target URL based on notification type
      if (data?.type === 'license_expiry') {
        targetUrl += '/licenses';
      } else if (data?.type === 'system_alert') {
        targetUrl += '/dashboard';
      } else if (data?.type === 'login_notification') {
        targetUrl += '/dashboard';
      }
      
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

// Handle notification close events
self.addEventListener('notificationclose', (event) => {
  console.log('📱 Notification closed:', event);
  
  // Track notification dismissal if needed
  const data = event.notification.data;
  if (data?.notificationId) {
    // Could send analytics or tracking data here
    console.log('Notification dismissed:', data.notificationId);
  }
});

// Handle push events (for custom handling if needed)
self.addEventListener('push', (event) => {
  console.log('📱 Push event received:', event);
  
  // Firebase messaging handles this automatically, but you can add custom logic here
  if (event.data) {
    try {
      const payload = event.data.json();
      console.log('Push payload:', payload);
      
      // Custom handling for specific notification types
      if (payload.data?.type === 'urgent_alert') {
        // Handle urgent alerts differently
        console.log('Urgent alert received');
      }
    } catch (error) {
      console.error('Error parsing push payload:', error);
    }
  }
});

// Service worker installation
self.addEventListener('install', (event) => {
  console.log('📱 Firebase messaging service worker installed');
  self.skipWaiting();
});

// Service worker activation
self.addEventListener('activate', (event) => {
  console.log('📱 Firebase messaging service worker activated');
  event.waitUntil(self.clients.claim());
});

// Handle messages from main thread
self.addEventListener('message', (event) => {
  console.log('📱 Service worker received message:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});