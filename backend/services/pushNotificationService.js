const admin = require('firebase-admin');

class PushNotificationService {
  constructor() {
    this.initialized = false;
    this.initializeFirebase();
  }

  initializeFirebase() {
    try {
      // Check if Firebase Admin is already initialized
      if (admin.apps.length === 0) {
        // Initialize Firebase Admin SDK
        const serviceAccount = {
          type: process.env.FIREBASE_TYPE || "service_account",
          project_id: process.env.FIREBASE_PROJECT_ID,
          private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
          private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
          client_email: process.env.FIREBASE_CLIENT_EMAIL,
          client_id: process.env.FIREBASE_CLIENT_ID,
          auth_uri: process.env.FIREBASE_AUTH_URI || "https://accounts.google.com/o/oauth2/auth",
          token_uri: process.env.FIREBASE_TOKEN_URI || "https://oauth2.googleapis.com/token",
          auth_provider_x509_cert_url: process.env.FIREBASE_AUTH_PROVIDER_X509_CERT_URL || "https://www.googleapis.com/oauth2/v1/certs",
          client_x509_cert_url: process.env.FIREBASE_CLIENT_X509_CERT_URL
        };

        // Validate required fields
        if (!serviceAccount.project_id || !serviceAccount.private_key || !serviceAccount.client_email) {
          console.log('⚠️  Firebase credentials not configured. Push notifications will be disabled.');
          console.log('   Add Firebase credentials to .env file to enable push notifications.');
          return;
        }

        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
          projectId: serviceAccount.project_id
        });

        this.initialized = true;
        console.log('✅ Firebase Admin SDK initialized successfully');
      } else {
        this.initialized = true;
        console.log('✅ Firebase Admin SDK already initialized');
      }
    } catch (error) {
      console.error('❌ Failed to initialize Firebase Admin SDK:', error.message);
      console.log('   Push notifications will be disabled.');
    }
  }

  async sendLoginNotification(deviceToken, user, loginDetails = {}) {
    if (!this.initialized) {
      console.log('⚠️  Firebase not initialized. Skipping push notification.');
      return { success: false, error: 'Firebase not initialized' };
    }

    if (!deviceToken) {
      console.log('⚠️  No device token provided. Skipping push notification.');
      return { success: false, error: 'No device token' };
    }

    try {
      const { ipAddress, userAgent, loginTime } = loginDetails;
      const formattedTime = loginTime || new Date().toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });

      const message = {
        token: deviceToken,
        notification: {
          title: '🔐 Login Successful',
          body: `Hello ${user.name}, you have successfully logged in at ${formattedTime}`
        },
        data: {
          type: 'login_notification',
          userId: user._id.toString(),
          userName: user.name,
          userEmail: user.email,
          userRole: user.role,
          loginTime: formattedTime,
          ipAddress: ipAddress || 'Unknown',
          timestamp: new Date().toISOString()
        },
        android: {
          notification: {
            icon: 'ic_notification',
            color: '#3B82F6',
            sound: 'default',
            channelId: 'login_notifications'
          },
          priority: 'high'
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1,
              category: 'LOGIN_NOTIFICATION'
            }
          }
        },
        webpush: {
          notification: {
            icon: '/favicon.ico',
            badge: '/badge-icon.png',
            tag: 'login-notification',
            requireInteraction: false,
            actions: [
              {
                action: 'view_dashboard',
                title: 'View Dashboard'
              }
            ]
          },
          fcmOptions: {
            link: process.env.FRONTEND_URL || 'http://localhost:5173'
          }
        }
      };

      const response = await admin.messaging().send(message);
      
      console.log(`📱 Push notification sent successfully to ${user.name}`);
      console.log(`   Message ID: ${response}`);
      
      // Log the notification
      await this.logNotification({
        userId: user._id,
        deviceToken,
        messageId: response,
        status: 'sent',
        type: 'login_notification',
        title: message.notification.title,
        body: message.notification.body,
        sentAt: new Date()
      });

      return { 
        success: true, 
        messageId: response,
        message: 'Push notification sent successfully'
      };

    } catch (error) {
      console.error(`❌ Failed to send push notification to ${user.name}:`, error.message);
      
      // Log the failed notification
      await this.logNotification({
        userId: user._id,
        deviceToken,
        status: 'failed',
        type: 'login_notification',
        error: error.message,
        sentAt: new Date()
      });

      // Handle specific FCM errors
      if (error.code === 'messaging/registration-token-not-registered') {
        return { 
          success: false, 
          error: 'Device token is no longer valid',
          shouldRemoveToken: true
        };
      }

      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  async sendCustomNotification(deviceToken, title, body, data = {}) {
    if (!this.initialized) {
      console.log('⚠️  Firebase not initialized. Skipping push notification.');
      return { success: false, error: 'Firebase not initialized' };
    }

    if (!deviceToken) {
      return { success: false, error: 'No device token provided' };
    }

    try {
      const message = {
        token: deviceToken,
        notification: { title, body },
        data: {
          type: 'custom_notification',
          timestamp: new Date().toISOString(),
          ...data
        },
        android: {
          notification: {
            icon: 'ic_notification',
            color: '#3B82F6',
            sound: 'default'
          }
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1
            }
          }
        }
      };

      const response = await admin.messaging().send(message);
      console.log(`📱 Custom notification sent successfully. Message ID: ${response}`);
      
      return { 
        success: true, 
        messageId: response 
      };

    } catch (error) {
      console.error('❌ Failed to send custom notification:', error.message);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  async sendBulkNotifications(tokens, title, body, data = {}) {
    if (!this.initialized) {
      return { success: false, error: 'Firebase not initialized' };
    }

    if (!tokens || tokens.length === 0) {
      return { success: false, error: 'No device tokens provided' };
    }

    try {
      const message = {
        notification: { title, body },
        data: {
          type: 'bulk_notification',
          timestamp: new Date().toISOString(),
          ...data
        },
        tokens: tokens.filter(token => token && token.trim() !== '')
      };

      const response = await admin.messaging().sendMulticast(message);
      
      console.log(`📱 Bulk notification sent to ${response.successCount}/${tokens.length} devices`);
      
      if (response.failureCount > 0) {
        console.log(`   ${response.failureCount} notifications failed`);
        response.responses.forEach((resp, idx) => {
          if (!resp.success) {
            console.log(`   Token ${idx}: ${resp.error?.message}`);
          }
        });
      }

      return { 
        success: true, 
        successCount: response.successCount,
        failureCount: response.failureCount,
        responses: response.responses
      };

    } catch (error) {
      console.error('❌ Failed to send bulk notifications:', error.message);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  async logNotification(notificationData) {
    try {
      const PushNotificationLog = require('../models/PushNotificationLog');
      await PushNotificationLog.create(notificationData);
    } catch (error) {
      console.error('❌ Failed to log push notification:', error.message);
    }
  }

  async validateToken(deviceToken) {
    if (!this.initialized || !deviceToken) {
      return false;
    }

    try {
      // Try to send a dry-run message to validate the token
      const message = {
        token: deviceToken,
        notification: {
          title: 'Test',
          body: 'Test'
        },
        dryRun: true
      };

      await admin.messaging().send(message);
      return true;
    } catch (error) {
      console.log(`❌ Invalid device token: ${error.message}`);
      return false;
    }
  }

  isInitialized() {
    return this.initialized;
  }
}

module.exports = new PushNotificationService();