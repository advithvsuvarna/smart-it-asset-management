# Quick Email Setup Guide

## Your Email Notification System is Already Built! 🎉

All features are implemented and ready to use. You just need to configure Gmail.

## What's Already Working

✅ **Automated Daily Checks** - Runs every day at 9:00 AM
✅ **Individual User Notifications** - Each user gets personalized emails
✅ **Four Alert Levels**:
   - 🚨 Urgent: 1 day before expiry
   - ⚠️ Critical: 7 days before expiry
   - 📋 Warning: 30 days before expiry
   - ❌ Expired: After expiry date
✅ **Beautiful HTML Emails** - Mobile-friendly, triggers Gmail app notifications
✅ **Duplicate Prevention** - Only one email per day per user
✅ **Email Logging** - All emails tracked in database
✅ **Admin Dashboard** - View logs and statistics

## Setup in 3 Minutes

### Step 1: Enable Gmail App Password

1. Go to your Google Account: https://myaccount.google.com/
2. Click **Security** in the left sidebar
3. Enable **2-Step Verification** (if not already enabled)
4. After enabling 2FA, go back to Security
5. Click **App passwords** (search for it if you don't see it)
6. Select **Mail** and **Other (Custom name)**
7. Enter "Smart IT Asset Management"
8. Click **Generate**
9. **Copy the 16-character password** (looks like: `abcd efgh ijkl mnop`)

### Step 2: Update .env File

Open `backend/.env` and update these lines:

```env
EMAIL_USER=suvarnamanvith20@gmail.com
EMAIL_PASSWORD=abcd efgh ijkl mnop
EMAIL_FROM=Smart IT Asset Management <suvarnamanvith20@gmail.com>
```

Replace `abcd efgh ijkl mnop` with your actual app password.

### Step 3: Restart Backend Server

```bash
# Stop the current server (Ctrl+C in the terminal)
# Then restart:
cd backend
npm run dev
```

You should see:
```
✅ Email service initialized
✅ License expiry check scheduled: 0 9 * * *
```

## Test Your Email Setup

### Option 1: Test from Frontend (Easiest)

1. Login to the system
2. Go to **Email Notifications** page
3. Click **"Test Email System"** button
4. Check your Gmail inbox and mobile app

### Option 2: Test via API

```bash
# Get your JWT token from browser (login first)
# Then run:
curl -X POST http://localhost:5000/api/email-notifications/check-licenses \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Option 3: Manual Trigger in Code

The cron job runs automatically at 9:00 AM daily. To test immediately, set in `.env`:

```env
RUN_ON_STARTUP=true
```

Then restart the server. It will check and send emails immediately.

## How It Works

### When Assigning a License to a User:

1. Go to **Licenses** page
2. Click on a license
3. Click **"Assign to User"**
4. Select a user from the dropdown
5. The system automatically:
   - Creates a `LicenseAllocation` record
   - Links the user's email
   - Enables email notifications

### Automated Email Flow:

```
Every day at 9:00 AM:
├── System checks all active license allocations
├── Calculates days remaining until expiry
├── For each user with expiring license:
│   ├── Checks if email already sent today (prevents duplicates)
│   ├── Determines severity (Urgent/Critical/Warning/Expired)
│   ├── Sends personalized email to user's Gmail
│   ├── Logs email in database
│   └── Updates lastReminderSent timestamp
└── Sends summary report to all Admins
```

### Email Template Example:

**Subject:** 🚨 Critical: License Expiring Soon – Microsoft Office 365

**Body:**
```
Hello John Doe,

Your license for Microsoft Office 365 will expire in 7 days (March 8, 2026).

License Details:
• Software: Microsoft Office 365
• License Key: XXXXX-XXXXX-XXXXX
• Expiry Date: March 8, 2026
• Days Remaining: 7 days
• Vendor: Microsoft Corporation

Please contact your IT administrator to renew this license immediately.

[View License Details] [Contact Support]

Regards,
Smart IT Asset Management Team
```

## Email Notification Settings

All settings are in `backend/.env`:

```env
# Enable/disable email notifications
EMAIL_ENABLED=true

# Send email on user login
SEND_LOGIN_EMAIL=true

# Alert thresholds (days before expiry)
REMINDER_DAYS_WARNING=30
REMINDER_DAYS_CRITICAL=7
REMINDER_DAYS_URGENT=1

# Cron schedule (daily at 9 AM)
CRON_SCHEDULE=0 9 * * *

# Send daily summary to admins
ADMIN_EMAIL_NOTIFICATIONS=true
```

### Change Email Schedule:

```env
# Every day at 8 AM
CRON_SCHEDULE=0 8 * * *

# Every day at 8 AM and 5 PM
CRON_SCHEDULE=0 8,17 * * *

# Every Monday at 9 AM
CRON_SCHEDULE=0 9 * * 1

# Every 6 hours
CRON_SCHEDULE=0 */6 * * *
```

## View Email Logs

### From Frontend:
1. Login as Admin or IT Technician
2. Go to **Email Notifications** page
3. View:
   - Email logs with filters
   - Statistics (sent, failed, by type)
   - Manual test buttons
   - Cron job status

### From Database:
```javascript
// View recent emails
db.emaillogs.find().sort({ sentAt: -1 }).limit(10)

// Count emails sent today
db.emaillogs.countDocuments({
  sentAt: { $gte: new Date(new Date().setHours(0,0,0,0)) }
})

// Check failed emails
db.emaillogs.find({ status: 'Failed' })
```

## Troubleshooting

### ❌ "Invalid login: Username and Password not accepted"

**Solution:** You're using your regular Gmail password. You need an **App Password**:
1. Enable 2-Factor Authentication first
2. Generate App Password (see Step 1 above)
3. Use the 16-character app password, not your regular password

### ❌ Emails not sending

**Check 1:** Verify EMAIL_ENABLED=true in .env
**Check 2:** Check server console for "✅ Email service initialized"
**Check 3:** Test with manual trigger
**Check 4:** Check Gmail "Sent" folder

### ❌ Emails going to spam

**Solution 1:** Use your actual Gmail address in EMAIL_FROM
**Solution 2:** Ask recipients to mark as "Not Spam"
**Solution 3:** For production, use SendGrid or AWS SES

### ❌ Cron job not running

**Check 1:** Server must be running continuously
**Check 2:** Check timezone (cron uses server timezone)
**Check 3:** Verify CRON_SCHEDULE format

## Mobile Gmail Notifications

When emails are sent to Gmail:
1. ✅ Email appears in Gmail inbox
2. ✅ Gmail mobile app shows notification
3. ✅ Notification includes subject and preview
4. ✅ User can tap to open full email

**No additional setup needed!** Gmail automatically handles mobile notifications.

## Production Recommendations

### Use Professional Email Service:

**SendGrid** (99,000 free emails/month):
```env
EMAIL_HOST=smtp.sendgrid.net
EMAIL_PORT=587
EMAIL_USER=apikey
EMAIL_PASSWORD=your-sendgrid-api-key
```

**AWS SES** (62,000 free emails/month):
```env
EMAIL_HOST=email-smtp.us-east-1.amazonaws.com
EMAIL_PORT=587
EMAIL_USER=your-aws-access-key
EMAIL_PASSWORD=your-aws-secret-key
```

### Use Process Manager:
```bash
# Install PM2
npm install -g pm2

# Start server
cd backend
pm2 start server.js --name "asset-management"

# Enable auto-restart on system reboot
pm2 startup
pm2 save
```

## API Endpoints

All endpoints require authentication (JWT token).

### Get Email Logs
```http
GET /api/email-notifications/logs?limit=50&type=License%20Expiry%20Critical
Authorization: Bearer {token}
```

### Get Statistics
```http
GET /api/email-notifications/stats
Authorization: Bearer {token}
```

### Manual License Check
```http
POST /api/email-notifications/check-licenses
Authorization: Bearer {token}
```

### Test Single License
```http
POST /api/email-notifications/test-license/{licenseId}
Authorization: Bearer {token}
```

### Get Cron Status
```http
GET /api/email-notifications/cron-status
Authorization: Bearer {token}
```

## Database Models

### LicenseAllocation
```javascript
{
  license: ObjectId,              // Reference to License
  allocatedTo: ObjectId,          // Reference to User
  allocationType: 'User',         // User or Asset
  allocatedDate: Date,
  isActive: Boolean,
  
  // Email tracking
  lastReminderSent: Date,         // Last notification date
  reminderCount: Number,          // Total emails sent
  emailNotificationsEnabled: Boolean,
  
  notes: String,
  createdAt: Date,
  updatedAt: Date
}
```

### EmailLog
```javascript
{
  type: String,                   // 'License Expiry Warning', etc.
  recipient: {
    email: String,
    name: String,
    role: String
  },
  subject: String,
  body: String,
  relatedTo: {
    model: 'License',
    id: ObjectId,
    name: String
  },
  status: String,                 // 'Sent', 'Failed', 'Pending'
  error: String,
  sentAt: Date,
  createdAt: Date
}
```

## Summary

Your email notification system is **100% complete and ready to use**. Just:

1. ✅ Generate Gmail App Password (2 minutes)
2. ✅ Update EMAIL_USER and EMAIL_PASSWORD in .env
3. ✅ Restart backend server
4. ✅ Test from Email Notifications page

**That's it!** Emails will be sent automatically every day at 9:00 AM to all users with expiring licenses.

---

**Need Help?**
- Check `EMAIL_NOTIFICATION_SETUP.md` for detailed documentation
- View server console logs for email status
- Test emails from the Email Notifications page
- Check EmailLog collection in MongoDB

**Your system is production-ready!** 🚀
