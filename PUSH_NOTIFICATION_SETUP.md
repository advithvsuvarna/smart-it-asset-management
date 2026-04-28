# Push Notification Setup Guide

## Overview
This guide explains how to set up Firebase Cloud Messaging (FCM) for real-time push notifications in the Smart IT Asset Management System.

## Features
- **Login Notifications**: Instant alerts when users log in
- **License Expiry Alerts**: Push notifications for expiring licenses
- **System Alerts**: Critical system notifications
- **Maintenance Reminders**: Asset maintenance notifications
- **Cross-Platform**: Works on web, mobile, and desktop browsers

## Firebase Setup

### Step 1: Create Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project"
3. Enter project name: `smart-it-asset-management`
4. Enable Google Analytics (optional)
5. Click "Create project"

### Step 2: Enable Cloud Messaging
1. In Firebase Console, go to "Project Settings" (gear icon)
2. Click on "Cloud Messaging" tab
3. Note down the "Server key" and "Sender ID"

### Step 3: Generate Web App Credentials
1. In Project Settings, click "Add app" → Web app
2. Register app with nickname: `smart-asset-web`
3. Copy the Firebase config object
4. Generate a new key pair for VAPID keys

### Step 4: Generate Service Account Key
1. Go to "Project Settings" → "Service accounts"
2. Click "Generate new private key"
3. Download the JSON file
4. Extract credentials for backend .env file

## Backend Configuration

### Environment Variables (.env)
```env
# Firebase Configuration
FIREBASE_TYPE=service_account
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_PRIVATE_KEY_ID=your-private-key-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nyour-private-key\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_CLIENT_ID=your-client-id
FIREBASE_CLIENT_X509_CERT_URL=https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-xxxxx%40your-project.iam.gserviceaccount.com
```

## Frontend Configuration

### Environment Variables (.env)
```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_FIREBASE_VAPID_KEY=your-vapid-key
```

## Testing

### 1. Start the Application
```bash
# Backend
cd backend && npm run dev

# Frontend  
cd frontend && npm run dev
```

### 2. Test Push Notifications
1. Login to the application
2. Allow notification permissions when prompted
3. Go to user settings → Push Notifications
4. Click "Send Test Notification"
5. Check your browser/device for the notification

## API Endpoints

### Device Token Management
- `POST /api/auth/device-token` - Register device token
- `DELETE /api/auth/device-token` - Remove device token
- `GET /api/auth/push-settings` - Get notification settings
- `PUT /api/auth/push-settings` - Update notification settings
- `POST /api/auth/test-push` - Send test notification

### Push Notification Management (Admin)
- `GET /api/push-notifications/history` - Get notification history
- `GET /api/push-notifications/stats` - Get notification statistics
- `POST /api/push-notifications/bulk` - Send bulk notifications
- `POST /api/push-notifications/send/:userId` - Send to specific user

## Security Considerations

1. **Environment Variables**: Never commit Firebase credentials to version control
2. **Token Validation**: Device tokens are validated before sending notifications
3. **User Permissions**: Users can enable/disable notifications per category
4. **Rate Limiting**: Implement rate limiting for notification endpoints
5. **Data Privacy**: Notification logs include minimal user data

## Troubleshooting

### Common Issues
1. **Notifications not received**: Check browser permissions and Firebase config
2. **Invalid token errors**: Token may have expired, re-register device
3. **Service worker issues**: Clear browser cache and re-register
4. **CORS errors**: Ensure Firebase domain is whitelisted

### Debug Mode
Enable debug logging by setting `NODE_ENV=development` in backend .env

## Browser Support
- Chrome 50+
- Firefox 44+
- Safari 16+ (macOS 13+)
- Edge 17+
- Mobile browsers with PWA support

## Production Deployment

1. Update Firebase security rules
2. Configure proper CORS settings
3. Set up monitoring and analytics
4. Implement notification delivery tracking
5. Set up backup notification methods (email/SMS)

For more information, see the [Firebase Cloud Messaging documentation](https://firebase.google.com/docs/cloud-messaging).