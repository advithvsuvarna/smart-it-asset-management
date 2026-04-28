# Email Notification System - Setup Guide

## Overview

Automated email notification system that sends license expiry reminders to admins, IT managers, and assigned users.

## Features Implemented

✅ **Automated Daily Checks** - Runs every day at 9 AM
✅ **Three Alert Levels**:
  - Warning: 30 days before expiry
  - Critical: 7 days before expiry
  - Expired: After expiry date
✅ **Smart Notifications** - Prevents duplicate emails (once per day)
✅ **Beautiful HTML Emails** - Professional, responsive design
✅ **Email Logging** - Tracks all sent emails
✅ **Manual Testing** - Test emails for specific licenses
✅ **Configurable** - Customize reminder days and schedule

## Setup Instructions

### Step 1: Install Dependencies

```bash
cd backend
npm install
```

This will install:
- `nodemailer` - Email sending
- `node-cron` - Scheduled tasks

### Step 2: Configure Email Settings

#### Option A: Using Gmail (Recommended for Testing)

1. **Enable 2-Factor Authentication** on your Gmail account
2. **Generate App Password**:
   - Go to Google Account → Security
   - Under "Signing in to Google", select "App passwords"
   - Generate a new app password for "Mail"
   - Copy the 16-character password

3. **Update `.env` file**:

```env
# Email Configuration (Gmail SMTP)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-16-char-app-password
EMAIL_FROM=Smart IT Asset Management <noreply@smartasset.com>

# Email Notification Settings
EMAIL_ENABLED=true
REMINDER_DAYS_WARNING=30
REMINDER_DAYS_CRITICAL=7
CRON_SCHEDULE=0 9 * * *
RUN_ON_STARTUP=false
```

#### Option B: Using Other Email Services

**SendGrid:**
```env
EMAIL_HOST=smtp.sendgrid.net
EMAIL_PORT=587
EMAIL_USER=apikey
EMAIL_PASSWORD=your-sendgrid-api-key
```

**Outlook/Office 365:**
```env
EMAIL_HOST=smtp.office365.com
EMAIL_PORT=587
EMAIL_USER=your-email@outlook.com
EMAIL_PASSWORD=your-password
```

**Custom SMTP:**
```env
EMAIL_HOST=smtp.yourserver.com
EMAIL_PORT=587
EMAIL_USER=your-username
EMAIL_PASSWORD=your-password
```

### Step 3: Test Email Configuration

#### Method 1: Using API Endpoint

```bash
# Start the server
npm run dev

# In another terminal, test a specific license
curl -X POST http://localhost:5000/api/email-notifications/test-license/LICENSE_ID_HERE \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Method 2: Manual Trigger

```bash
# Trigger immediate check for all licenses
curl -X POST http://localhost:5000/api/email-notifications/check-licenses \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Step 4: Verify Cron Job Status

```bash
# Check cron job status
curl http://localhost:5000/api/email-notifications/cron-status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

Response:
```json
{
  "enabled": true,
  "schedule": "0 9 * * *",
  "jobs": [
    {
      "name": "License Expiry Check",
      "schedule": "0 9 * * *",
      "nextRun": "Tomorrow at 9:00 AM",
      "status": "Running"
    }
  ]
}
```

## Configuration Options

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `EMAIL_ENABLED` | `true` | Enable/disable email notifications |
| `EMAIL_HOST` | - | SMTP server hostname |
| `EMAIL_PORT` | `587` | SMTP port (587 for TLS, 465 for SSL) |
| `EMAIL_USER` | - | SMTP username |
| `EMAIL_PASSWORD` | - | SMTP password |
| `EMAIL_FROM` | - | From address for emails |
| `REMINDER_DAYS_WARNING` | `30` | Days before expiry to send warning |
| `REMINDER_DAYS_CRITICAL` | `7` | Days before expiry to send critical alert |
| `CRON_SCHEDULE` | `0 9 * * *` | Cron schedule (daily at 9 AM) |
| `RUN_ON_STARTUP` | `false` | Run check immediately on server start |

### Cron Schedule Examples

```bash
# Every day at 9 AM
CRON_SCHEDULE=0 9 * * *

# Every day at 8 AM and 5 PM
CRON_SCHEDULE=0 8,17 * * *

# Every Monday at 9 AM
CRON_SCHEDULE=0 9 * * 1

# Every hour
CRON_SCHEDULE=0 * * * *

# Every 6 hours
CRON_SCHEDULE=0 */6 * * *
```

## Email Recipients

Emails are sent to:
1. **All Admins** - Users with Admin role
2. **IT Technicians** - Users with IT Technician role
3. **Assigned Users** - Users who have the license allocated to them

## Email Templates

### Warning Email (30 days)
- ⚠️ Yellow theme
- Subject: "⚠️ License Expiry Warning – [Software Name]"
- Sent when license expires in 30 days or less

### Critical Email (7 days)
- 🚨 Red theme
- Subject: "🚨 Critical: License Expiring Soon – [Software Name]"
- Sent when license expires in 7 days or less

### Expired Email
- ❌ Dark red theme
- Subject: "❌ License Expired – [Software Name]"
- Sent when license has already expired

## Database Models

### EmailLog Schema
```javascript
{
  type: String,              // 'License Expiry Warning', 'License Expiry Critical', 'License Expired'
  recipient: {
    email: String,
    name: String,
    role: String
  },
  subject: String,
  body: String,
  relatedTo: {
    model: String,           // 'License'
    id: ObjectId,
    name: String
  },
  status: String,            // 'Sent', 'Failed', 'Pending'
  error: String,
  sentAt: Date,
  createdAt: Date
}
```

### License Schema Updates
```javascript
{
  // ... existing fields
  emailNotificationsEnabled: Boolean,  // Enable/disable for this license
  lastReminderSent: Date,             // Last notification date
  reminderCount: Number               // Total notifications sent
}
```

## API Endpoints

### Get Email Logs
```http
GET /api/email-notifications/logs?limit=50&type=License%20Expiry%20Warning&status=Sent
Authorization: Bearer {token}
```

### Get Email Statistics
```http
GET /api/email-notifications/stats
Authorization: Bearer {token}
```

Response:
```json
{
  "totalToday": 15,
  "byType": [
    { "_id": "License Expiry Warning", "count": 10 },
    { "_id": "License Expiry Critical", "count": 5 }
  ],
  "byStatus": [
    { "_id": "Sent", "count": 14 },
    { "_id": "Failed", "count": 1 }
  ]
}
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

### Update License Email Settings
```http
PUT /api/email-notifications/license/{licenseId}/settings
Authorization: Bearer {token}
Content-Type: application/json

{
  "emailNotificationsEnabled": false
}
```

### Get Cron Status
```http
GET /api/email-notifications/cron-status
Authorization: Bearer {token}
```

## Troubleshooting

### Emails Not Sending

**Check 1: Email Enabled**
```bash
# In .env file
EMAIL_ENABLED=true
```

**Check 2: SMTP Credentials**
- Verify EMAIL_USER and EMAIL_PASSWORD are correct
- For Gmail, use App Password, not regular password
- Check if 2FA is enabled (required for Gmail)

**Check 3: Server Logs**
```bash
# Look for these messages in console:
✅ Email service initialized
✅ License expiry check scheduled: 0 9 * * *
```

**Check 4: Test Email**
```bash
# Send test email
curl -X POST http://localhost:5000/api/email-notifications/test-license/LICENSE_ID \
  -H "Authorization: Bearer TOKEN"
```

### Emails Going to Spam

1. **Use proper FROM address**
   ```env
   EMAIL_FROM=Smart IT Asset Management <noreply@yourdomain.com>
   ```

2. **Configure SPF/DKIM** records for your domain

3. **Use authenticated SMTP** (Gmail, SendGrid, etc.)

### Cron Job Not Running

**Check 1: Cron Schedule**
```bash
# Verify schedule format
CRON_SCHEDULE=0 9 * * *
```

**Check 2: Server Running**
- Cron jobs only run while server is running
- Use PM2 or similar for production

**Check 3: Timezone**
```javascript
// In cronJobs.js, update timezone:
timezone: "America/New_York"  // Change to your timezone
```

### No Recipients Found

**Check 1: Admin Users Exist**
```bash
# Verify admin users in database
db.users.find({ role: 'Admin' })
```

**Check 2: License Allocations**
```bash
# Check if license has allocations
db.licenses.findOne({ _id: LICENSE_ID })
```

## Testing Checklist

- [ ] Install dependencies (`npm install`)
- [ ] Configure `.env` with email settings
- [ ] Start server (`npm run dev`)
- [ ] Check console for "Email service initialized"
- [ ] Check console for "License expiry check scheduled"
- [ ] Test single license email
- [ ] Verify email received
- [ ] Check email logs in database
- [ ] Verify cron job status via API
- [ ] Wait for scheduled run (or set RUN_ON_STARTUP=true)

## Production Deployment

### Recommended Setup

1. **Use Professional Email Service**
   - SendGrid (99,000 free emails/month)
   - AWS SES (62,000 free emails/month)
   - Mailgun (5,000 free emails/month)

2. **Use Process Manager**
   ```bash
   # Install PM2
   npm install -g pm2
   
   # Start server with PM2
   pm2 start server.js --name "asset-management"
   
   # Enable startup script
   pm2 startup
   pm2 save
   ```

3. **Monitor Email Logs**
   - Set up alerts for failed emails
   - Review email statistics daily
   - Monitor SMTP quota usage

4. **Backup Strategy**
   - Backup EmailLog collection regularly
   - Keep email templates in version control
   - Document email configuration

## Advanced Features (Future)

- [ ] Custom email templates per organization
- [ ] Email scheduling preferences per user
- [ ] Escalation emails (if not renewed after X days)
- [ ] Asset maintenance reminder emails
- [ ] Ticket SLA breach notifications
- [ ] Weekly summary reports
- [ ] Email unsubscribe functionality
- [ ] Email open/click tracking

## Support

For issues or questions:
1. Check server console logs
2. Review email logs in database
3. Test with manual trigger
4. Verify SMTP credentials
5. Check firewall/network settings

## Security Notes

⚠️ **Never commit `.env` file to Git**
⚠️ **Use App Passwords for Gmail**
⚠️ **Rotate SMTP credentials regularly**
⚠️ **Monitor for suspicious email activity**
⚠️ **Implement rate limiting in production**

---

**Email Notification System is now ready!** 🎉

Start your server and emails will be sent automatically every day at 9 AM.
