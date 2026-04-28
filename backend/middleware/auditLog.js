const AuditLog = require('../models/AuditLog');

// Middleware to log actions
exports.logAction = (action, entityType) => {
  return async (req, res, next) => {
    // Store original send function
    const originalSend = res.send;
    
    res.send = function(data) {
      // Only log successful operations (2xx status codes)
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const logData = {
          action,
          entityType,
          performedBy: req.user?._id,
          ipAddress: req.ip || req.connection.remoteAddress,
          metadata: {
            method: req.method,
            path: req.path,
            body: req.body
          }
        };

        // Try to extract entity info from response or request
        try {
          const responseData = typeof data === 'string' ? JSON.parse(data) : data;
          if (responseData._id) {
            logData.entityId = responseData._id;
            logData.entityName = responseData.assetName || responseData.softwareName || 
                                 responseData.title || responseData.name || responseData.vendorName;
          }
        } catch (e) {
          // Ignore parsing errors
        }

        // Create audit log asynchronously (don't wait)
        AuditLog.create(logData).catch(err => 
          console.error('Audit log error:', err)
        );
      }
      
      // Call original send
      originalSend.call(this, data);
    };
    
    next();
  };
};

// Get recent activities
exports.getRecentActivities = async (req, res) => {
  try {
    const activities = await AuditLog.find()
      .populate('performedBy', 'name email')
      .sort('-timestamp')
      .limit(10);
    
    res.json(activities);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
