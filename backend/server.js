const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/assets', require('./routes/assets'));
app.use('/api/software', require('./routes/software'));
app.use('/api/licenses', require('./routes/licenses'));
app.use('/api/vendors', require('./routes/vendors'));
app.use('/api/tickets', require('./routes/tickets'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/push-notifications', require('./routes/pushNotifications'));
app.use('/api/audit-logs', require('./routes/auditLogs'));
app.use('/api/email-notifications', require('./routes/emailNotifications'));
// User-specific routes
app.use('/api/my-assets', require('./routes/myAssets'));
app.use('/api/my-licenses', require('./routes/myLicenses'));
// Chatbot
app.use('/api/chatbot', require('./routes/chatbot'));
// Backup
app.use('/api/backup', require('./routes/backup'));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('MongoDB Connected');
    
    // Start cron jobs after DB connection
    const cronJobs = require('./services/cronJobs');
    cronJobs.start();
  })
  .catch(err => console.error('MongoDB Connection Error:', err));

// Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!', error: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
