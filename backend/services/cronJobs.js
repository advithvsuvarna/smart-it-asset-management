const cron = require('node-cron');
const licenseExpiryChecker = require('./licenseExpiryChecker');
const individualLicenseChecker = require('./individualLicenseChecker');

class CronJobService {
  constructor() {
    this.jobs = [];
  }

  start() {
    console.log('\n⏰ Starting cron jobs...');

    // License expiry check - runs daily at 9 AM
    const schedule = process.env.CRON_SCHEDULE || '0 9 * * *';
    
    const licenseExpiryJob = cron.schedule(schedule, async () => {
      console.log(`\n⏰ [${new Date().toLocaleString()}] Running scheduled license expiry check...`);
      try {
        // Run general license check (for admins and IT staff)
        console.log('📋 Running general license expiry check...');
        const generalResults = await licenseExpiryChecker.checkAndNotify();
        
        // Run individual user notifications
        console.log('👤 Running individual user license notifications...');
        const individualResults = await individualLicenseChecker.checkAndNotifyIndividualUsers();
        
        // Send admin summary if enabled
        if (process.env.ADMIN_EMAIL_NOTIFICATIONS === 'true') {
          console.log('📊 Sending admin summary...');
          await individualLicenseChecker.sendAdminSummary(individualResults);
        }
        
        console.log('✅ All scheduled license checks completed successfully');
      } catch (error) {
        console.error('❌ Cron job error:', error);
      }
    }, {
      scheduled: true,
      timezone: "America/New_York" // Change to your timezone
    });

    this.jobs.push({
      name: 'License Expiry Check',
      schedule,
      job: licenseExpiryJob
    });

    console.log(`✅ License expiry check scheduled: ${schedule}`);
    console.log(`   Next run: ${this.getNextRunTime(schedule)}`);
    
    // Run immediately on startup (optional - for testing)
    if (process.env.RUN_ON_STARTUP === 'true') {
      console.log('\n🚀 Running initial license check...');
      setTimeout(async () => {
        try {
          await licenseExpiryChecker.checkAndNotify();
          await individualLicenseChecker.checkAndNotifyIndividualUsers();
        } catch (error) {
          console.error('❌ Initial check error:', error);
        }
      }, 5000); // Wait 5 seconds after startup
    }
  }

  stop() {
    console.log('\n⏸️  Stopping cron jobs...');
    this.jobs.forEach(({ name, job }) => {
      job.stop();
      console.log(`   Stopped: ${name}`);
    });
  }

  getNextRunTime(schedule) {
    // Simple next run time calculation
    const now = new Date();
    const [minute, hour] = schedule.split(' ');
    
    const next = new Date(now);
    next.setHours(parseInt(hour), parseInt(minute), 0, 0);
    
    if (next <= now) {
      next.setDate(next.getDate() + 1);
    }
    
    return next.toLocaleString();
  }

  getStatus() {
    return this.jobs.map(({ name, schedule }) => ({
      name,
      schedule,
      nextRun: this.getNextRunTime(schedule),
      status: 'Running'
    }));
  }

  // Manual trigger for testing
  async triggerManualCheck() {
    console.log('\n🔧 Manual license expiry check triggered...');
    try {
      // Run both checks
      const generalResults = await licenseExpiryChecker.checkAndNotify();
      const individualResults = await individualLicenseChecker.checkAndNotifyIndividualUsers();
      
      // Send admin summary
      if (process.env.ADMIN_EMAIL_NOTIFICATIONS === 'true') {
        await individualLicenseChecker.sendAdminSummary(individualResults);
      }
      
      return {
        general: generalResults,
        individual: individualResults,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Manual license expiry check failed:', error);
      throw error;
    }
  }
}

module.exports = new CronJobService();
