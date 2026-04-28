# 🧪 Quick Test Guide - Email Notifications

## Goal
Test the email notification system by creating a license that expires tomorrow and assigning it to a test user.

---

## Step 1: Sign Up with Your Real Email (2 minutes)

1. Open browser: `http://localhost:5173`
2. Click **"Sign Up"** (bottom of login form)
3. Fill in:
   - Full Name: `Test User`
   - Email: **YOUR REAL EMAIL** (e.g., `yourname@gmail.com`)
   - Password: `test123`
   - Department: `IT`
4. Click **"Create Account"**
5. You'll be redirected to login page

---

## Step 2: Login as Admin (1 minute)

1. Login with:
   - Email: `admin@example.com`
   - Password: `admin123`

---

## Step 3: Create License Expiring Tomorrow (2 minutes)

1. Click **"Licenses"** in sidebar
2. Click **"Add License"** button (top-right)
3. Fill in:
   - Software Name: `Test Software - Expiring Tomorrow`
   - License Type: `Per User`
   - License Key: `TEST-1234-5678-9012`
   - Total Purchased: `5`
   - Cost: `1000`
   - **Expiry Date: TOMORROW** (e.g., if today is Feb 1, enter Feb 2)
   - Renewal Date: (optional)
4. Click **"Save"** or **"Create License"**
5. **Copy the License ID** from the URL or table

---

## Step 4: Assign License to Test User (Using Browser Console)

Since the UI doesn't have an "Assign" button yet, we'll use the browser console:

### Method 1: Using Browser Console (Easiest)

1. **Stay logged in as Admin**
2. **Press F12** to open Developer Tools
3. Click **"Console"** tab
4. **Copy and paste this code:**

```javascript
// Step 1: Get all users to find your test user
fetch('http://localhost:5000/api/auth/me', {
  headers: {
    'Authorization': 'Bearer ' + localStorage.getItem('token')
  }
})
.then(r => r.json())
.then(data => console.log('Current user:', data));

// Step 2: Get all licenses to find the one you just created
fetch('http://localhost:5000/api/licenses', {
  headers: {
    'Authorization': 'Bearer ' + localStorage.getItem('token')
  }
})
.then(r => r.json())
.then(licenses => {
  console.log('All licenses:', licenses);
  // Find the license with "Test Software" in the name
  const testLicense = licenses.find(l => l.softwareName.includes('Test Software'));
  console.log('Test license:', testLicense);
  console.log('License ID:', testLicense._id);
});
```

5. **Note the License ID** from the console output

6. **Now assign the license** (replace `LICENSE_ID` and `USER_ID`):

```javascript
// First, let's get all users to find your test user
fetch('http://localhost:5000/api/users', {
  headers: {
    'Authorization': 'Bearer ' + localStorage.getItem('token')
  }
})
.then(r => r.json())
.then(users => {
  console.log('All users:', users);
  // Find your test user by email
  const testUser = users.find(u => u.email.includes('yourname')); // Change 'yourname' to match your email
  console.log('Test user:', testUser);
  
  // Now assign the license
  const licenseId = 'PASTE_LICENSE_ID_HERE'; // Replace with actual license ID
  
  fetch(`http://localhost:5000/api/licenses/${licenseId}/allocate`, {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + localStorage.getItem('token'),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      allocatedTo: testUser._id,
      allocationType: 'User'
    })
  })
  .then(r => r.json())
  .then(result => {
    console.log('✅ License assigned!', result);
    alert('License assigned successfully!');
  })
  .catch(err => console.error('Error:', err));
});
```

---

## Step 5: Trigger Email Notification (2 methods)

### Method A: Manual Trigger (Immediate)

1. Click **"Email Notifications"** in sidebar
2. Click **"Manual Check"** or **"Check Licenses Now"** button
3. Check the console for success message
4. **Check your email inbox!**

### Method B: Using Browser Console

```javascript
fetch('http://localhost:5000/api/email-notifications/check-licenses', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ' + localStorage.getItem('token')
  }
})
.then(r => r.json())
.then(result => {
  console.log('✅ Email check triggered!', result);
  alert('Email notification sent! Check your inbox.');
})
.catch(err => console.error('Error:', err));
```

---

## Step 6: Check Your Email

1. Open your email inbox (the one you used to sign up)
2. Look for email from: `Smart IT Asset Management <suvarnamanvith20@gmail.com>`
3. Subject: `🚨 Critical: License Expiring Soon – Test Software`
4. Check your mobile phone for Gmail notification!

---

## Alternative: Quick Test Script

If you want to do everything at once, use this complete script:

```javascript
// Complete test script - Run in browser console while logged in as Admin
async function testEmailNotification() {
  const token = localStorage.getItem('token');
  const headers = {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
  
  try {
    // 1. Get all users
    const usersRes = await fetch('http://localhost:5000/api/users', { headers });
    const users = await usersRes.json();
    console.log('📋 Users:', users);
    
    // Find test user (change email to match yours)
    const testUser = users.find(u => u.email.includes('test') || u.email.includes('yourname'));
    if (!testUser) {
      alert('❌ Test user not found! Please sign up first.');
      return;
    }
    console.log('✅ Found test user:', testUser);
    
    // 2. Get all licenses
    const licensesRes = await fetch('http://localhost:5000/api/licenses', { headers });
    const licenses = await licensesRes.json();
    console.log('📋 Licenses:', licenses);
    
    // Find test license
    const testLicense = licenses.find(l => l.softwareName.includes('Test Software'));
    if (!testLicense) {
      alert('❌ Test license not found! Please create one first.');
      return;
    }
    console.log('✅ Found test license:', testLicense);
    
    // 3. Assign license to user
    const allocateRes = await fetch(`http://localhost:5000/api/licenses/${testLicense._id}/allocate`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        allocatedTo: testUser._id,
        allocationType: 'User'
      })
    });
    const allocateResult = await allocateRes.json();
    console.log('✅ License assigned:', allocateResult);
    
    // 4. Trigger email notification
    const emailRes = await fetch('http://localhost:5000/api/email-notifications/check-licenses', {
      method: 'POST',
      headers
    });
    const emailResult = await emailRes.json();
    console.log('✅ Email notification triggered:', emailResult);
    
    alert('✅ Success! Check your email inbox now!');
  } catch (error) {
    console.error('❌ Error:', error);
    alert('❌ Error: ' + error.message);
  }
}

// Run the test
testEmailNotification();
```

---

## Troubleshooting

### No email received?

1. **Check spam folder**
2. **Check Email Logs:**
   - Go to Email Notifications page
   - Look for recent logs
   - Check status (Sent/Failed)
3. **Check console for errors**
4. **Verify email service is running:**
   - Backend console should show: `✅ Email service initialized`

### License not expiring?

- Make sure expiry date is set to **tomorrow's date**
- System checks for licenses expiring in 1, 7, or 30 days

### Can't find user/license?

- Use the browser console scripts above to list all users and licenses
- Copy the IDs from the console output

---

## Expected Result

You should receive an email like this:

```
FROM: Smart IT Asset Management <suvarnamanvith20@gmail.com>
TO: your-email@gmail.com
SUBJECT: 🚨 Critical: License Expiring Soon – Test Software

Hello Test User,

Your license for Test Software - Expiring Tomorrow will expire in 1 day.

LICENSE DETAILS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Software Name:    Test Software - Expiring Tomorrow
License Key:      TEST-1234-5678-9012
License Type:     Per User
Expiry Date:      [Tomorrow's Date]
Days Remaining:   1 day
Status:           🚨 URGENT

⚠️ ACTION REQUIRED
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Please contact your IT administrator immediately 
to renew this license and avoid service interruption.

[View License Details]  [Contact Support]

Regards,
Smart IT Asset Management Team
```

---

## Success! 🎉

If you received the email, your notification system is working perfectly!

The system will now automatically send emails every day at 9:00 AM for all expiring licenses.
