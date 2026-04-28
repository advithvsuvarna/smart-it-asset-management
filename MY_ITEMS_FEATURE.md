# ✨ New Feature: My Assets & My Licenses

## 🎯 What's New

Users can now manage their own personal assets and licenses! Each user only sees their own items and receives automatic email notifications.

---

## 📋 Features

### 1. My Assets
- **Add your own assets** (laptops, phones, furniture, etc.)
- **View only YOUR assets** (not everyone's)
- **Edit and delete** your own assets
- **Track warranty expiry** dates
- **Automatic email notifications** for warranty expiry

### 2. My Licenses
- **Add your own software licenses**
- **View only YOUR licenses** (not everyone's)
- **Automatic email notifications** when licenses are about to expire
- **Toggle notifications** on/off for each license
- **See expiry status** (Active, Expiring Soon, Expired)

---

## 🚀 How to Use

### Step 1: Login
1. Go to `http://localhost:5173`
2. Login with your account (or sign up if you don't have one)

### Step 2: Add Your Assets
1. Click **"My Assets"** in the sidebar (top section: "MY ITEMS")
2. Click **"Add My Asset"** button
3. Fill in the form:
   - Asset Name: e.g., "My Laptop"
   - Asset Type: IT or Non-IT
   - Category: e.g., "Laptop", "Phone", "Furniture"
   - Serial Number: Unique identifier
   - Purchase Date: When you got it
   - Warranty Expiry: When warranty ends
   - Cost: How much it cost
4. Click **"Add Asset"**
5. Done! You'll see it in your list

### Step 3: Add Your Licenses
1. Click **"My Licenses"** in the sidebar (top section: "MY ITEMS")
2. Click **"Add My License"** button
3. Fill in the form:
   - Software Name: e.g., "Microsoft Office 365"
   - License Type: Per User, Per Device, etc.
   - License Key: Your license key
   - **Expiry Date: Set to TOMORROW to test email notifications**
   - Cost: How much you paid
4. Click **"Add License"**
5. Done! You'll automatically receive email notifications before it expires

---

## 📧 Email Notifications

### When You'll Receive Emails

**For Licenses:**
- 🚨 **1 day before expiry** - Urgent notification
- ⚠️ **7 days before expiry** - Critical notification
- 📋 **30 days before expiry** - Warning notification
- ❌ **After expiry** - Expired notification

**Emails are sent to:** Your registered email address (the one you used to sign up)

**Sent from:** `Smart IT Asset Management <suvarnamanvith20@gmail.com>`

### Toggle Notifications

You can turn email notifications on/off for each license:
1. Go to **"My Licenses"**
2. Click the **bell icon** in the "Notifications" column
3. Green bell = Notifications ON
4. Gray bell = Notifications OFF

---

## 🧪 Test Email Notifications

### Quick Test (5 minutes)

1. **Sign up with your real email:**
   - Click "Sign Up"
   - Use your actual email (e.g., `yourname@gmail.com`)
   - Create account

2. **Add a test license:**
   - Go to "My Licenses"
   - Click "Add My License"
   - Software Name: `Test Software`
   - License Key: `TEST-1234`
   - **Expiry Date: Tomorrow's date** (e.g., if today is Feb 1, enter Feb 2)
   - Click "Add License"

3. **Trigger email notification:**
   - Go to "Email Notifications" page
   - Click "Manual Check" or "Check Licenses Now"
   - Wait a few seconds

4. **Check your email:**
   - Open your email inbox
   - Look for email from "Smart IT Asset Management"
   - Check your phone for mobile notification!

---

## 🔐 Privacy & Security

### What You See
- **My Assets:** Only assets YOU created or assigned to YOU
- **My Licenses:** Only licenses assigned to YOU
- **All Assets:** Everyone's assets (Admin/IT Technician view)
- **All Licenses:** Everyone's licenses (Admin/IT Technician view)

### Who Can See What

| User Type | My Assets | My Licenses | All Assets | All Licenses |
|-----------|-----------|-------------|------------|--------------|
| Regular User | ✅ Own only | ✅ Own only | ✅ View all | ✅ View all |
| IT Technician | ✅ Own only | ✅ Own only | ✅ View/Edit all | ✅ View/Edit all |
| Admin | ✅ Own only | ✅ Own only | ✅ Full access | ✅ Full access |

---

## 📊 Dashboard

### My Assets Dashboard
- Total Assets count
- IT Assets count
- Non-IT Assets count
- List of all your assets with details

### My Licenses Dashboard
- Total Licenses count
- Active licenses
- Expiring Soon (within 30 days)
- Expired licenses
- Days remaining for each license

---

## 🎨 User Interface

### Sidebar Menu Structure

```
MY ITEMS (New!)
├── My Assets
└── My Licenses

ASSET MANAGEMENT
├── Dashboard
├── All Assets
├── Software
└── All Licenses

SERVICE MANAGEMENT
├── Vendors
├── Tickets
└── Discovery

SYSTEM
├── Reports
└── Email Notifications
```

---

## 💡 Use Cases

### Example 1: Employee with Company Laptop
```
User: John Doe (john@company.com)

My Assets:
- Dell Laptop XPS 15
  Serial: DL123456
  Warranty Expiry: Dec 31, 2026
  
My Licenses:
- Microsoft Office 365
  License Key: XXXXX-XXXXX-XXXXX
  Expiry: March 15, 2026
  Status: 23 days left
  Notifications: ON ✅
```

John will receive email notifications at:
- Feb 13, 2026 (30 days before)
- March 8, 2026 (7 days before)
- March 14, 2026 (1 day before)

### Example 2: Remote Worker
```
User: Sarah Johnson (sarah@company.com)

My Assets:
- MacBook Pro 16"
- iPhone 14 Pro
- Home Office Desk
- Ergonomic Chair

My Licenses:
- Adobe Creative Cloud
- Zoom Pro
- Slack Premium
```

Sarah manages all her work equipment and software licenses in one place and gets automatic reminders.

---

## 🔧 Technical Details

### Backend Routes
- `GET /api/my-assets` - Get user's assets
- `POST /api/my-assets` - Create new asset
- `PUT /api/my-assets/:id` - Update asset
- `DELETE /api/my-assets/:id` - Delete asset
- `GET /api/my-licenses` - Get user's licenses
- `POST /api/my-licenses` - Create new license (auto-assigned to user)
- `PUT /api/my-licenses/:id/notifications` - Toggle notifications
- `GET /api/my-licenses/stats/summary` - Get license statistics

### Frontend Pages
- `/my-assets` - MyAssets.jsx
- `/my-licenses` - MyLicenses.jsx

### Database
- Assets: Filtered by `assignedTo` or `createdBy` = current user
- Licenses: Filtered by `LicenseAllocation` where `allocatedTo` = current user

---

## 🎯 Benefits

### For Users
✅ Easy to manage personal assets and licenses
✅ Never miss license renewal deadlines
✅ Automatic email reminders
✅ Mobile notifications via Gmail app
✅ Privacy - only see your own items
✅ Simple, intuitive interface

### For IT Admins
✅ Users self-manage their items
✅ Reduced support tickets
✅ Better asset tracking
✅ Automatic compliance monitoring
✅ Email notification logs

---

## 📱 Mobile Experience

### Gmail Mobile Notifications
When you receive a license expiry email:
1. ✅ Gmail app shows push notification
2. ✅ Notification includes subject and preview
3. ✅ Tap to open full email
4. ✅ Email is mobile-responsive
5. ✅ Action buttons work on mobile

---

## 🚀 Getting Started

### For New Users
1. Sign up with your email
2. Add your first asset or license
3. Set expiry date to tomorrow (for testing)
4. Wait for email notification
5. Check your inbox and mobile phone!

### For Existing Users
1. Login to your account
2. Click "My Assets" or "My Licenses" in sidebar
3. Start adding your items
4. Enable email notifications
5. Done!

---

## ❓ FAQ

**Q: Can other users see my assets and licenses?**
A: No! In "My Assets" and "My Licenses" pages, you only see YOUR items. Other users cannot see them.

**Q: What's the difference between "My Licenses" and "All Licenses"?**
A: 
- "My Licenses" = Only YOUR licenses
- "All Licenses" = Everyone's licenses (for admins to manage)

**Q: How do I get email notifications?**
A: Just add a license with an expiry date. Notifications are automatic! You'll receive emails 30, 7, and 1 day before expiry.

**Q: Can I turn off email notifications?**
A: Yes! In "My Licenses", click the bell icon to toggle notifications on/off for each license.

**Q: What email address receives the notifications?**
A: The email you used to sign up/register your account.

**Q: Can I add assets for other users?**
A: No, in "My Assets" you can only add assets for yourself. Admins can use "All Assets" to manage everyone's assets.

**Q: What happens if my license expires?**
A: You'll receive an "Expired" notification email, and the license will show as "Expired" in your dashboard.

---

## 🎉 Summary

You now have a personal asset and license management system with automatic email notifications!

**Key Features:**
- ✅ Add your own assets and licenses
- ✅ View only YOUR items (privacy)
- ✅ Automatic email notifications
- ✅ Mobile Gmail notifications
- ✅ Toggle notifications on/off
- ✅ Track expiry dates
- ✅ Simple, beautiful interface

**Start using it now:**
1. Click "My Assets" or "My Licenses" in the sidebar
2. Add your first item
3. Set expiry to tomorrow (for testing)
4. Check your email!

Enjoy your new personal asset management system! 🚀
