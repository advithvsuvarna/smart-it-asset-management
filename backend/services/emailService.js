const nodemailer = require('nodemailer');
const EmailLog = require('../models/EmailLog');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  initializeTransporter() {
    if (process.env.EMAIL_ENABLED !== 'true') {
      console.log('📧 Email notifications are disabled');
      return;
    }

    try {
      // Check if nodemailer is properly loaded
      if (!nodemailer || typeof nodemailer.createTransport !== 'function') {
        console.log('⚠️  Nodemailer not properly loaded, email will be simulated');
        return;
      }

      this.transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: parseInt(process.env.EMAIL_PORT),
        secure: false, // true for 465, false for other ports
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD
        }
      });

      console.log('✅ Email service initialized');
    } catch (error) {
      console.error('❌ Email service initialization failed:', error.message);
    }
  }

  async sendEmail({ to, subject, html, type, relatedTo, attachments = [] }) {
    // Log email attempt
    const emailLog = await EmailLog.create({
      type,
      recipient: {
        email: to.email,
        name: to.name,
        role: to.role
      },
      subject,
      body: html,
      relatedTo,
      status: 'Pending'
    });

    // If email is disabled, just log it
    if (process.env.EMAIL_ENABLED !== 'true' || !this.transporter) {
      console.log(`📧 [SIMULATED] Email to ${to.email}: ${subject}`);
      emailLog.status = 'Sent';
      emailLog.sentAt = new Date();
      await emailLog.save();
      return { success: true, simulated: true };
    }

    try {
      const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: to.email,
        subject,
        html
      };

      // Attach files if provided
      if (attachments.length > 0) {
        mailOptions.attachments = attachments;
      }

      const info = await this.transporter.sendMail(mailOptions);

      emailLog.status = 'Sent';
      emailLog.sentAt = new Date();
      await emailLog.save();

      console.log(`✅ Email sent to ${to.email}: ${subject}`);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      emailLog.status = 'Failed';
      emailLog.error = error.message;
      await emailLog.save();

      console.error(`❌ Email failed to ${to.email}:`, error.message);
      return { success: false, error: error.message };
    }
  }

  generateLicenseExpiryEmail({ license, recipient, daysRemaining, severity }) {
    const severityConfig = {
      urgent: {
        color: '#dc2626',
        icon: '🚨',
        title: 'URGENT: License Expires Tomorrow',
        priority: 'HIGH'
      },
      warning: {
        color: '#f59e0b',
        icon: '⚠️',
        title: 'License Expiry Warning'
      },
      critical: {
        color: '#ef4444',
        icon: '🚨',
        title: 'Critical: License Expiring Soon'
      },
      expired: {
        color: '#dc2626',
        icon: '❌',
        title: 'License Expired'
      }
    };

    const config = severityConfig[severity];
    const expiryDate = new Date(license.expiryDate).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const subject = `${config.icon} ${config.title} – ${license.softwareName}`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f3f4f6;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, ${config.color} 0%, ${config.color}dd 100%); padding: 40px 30px; text-align: center;">
              ${config.priority === 'HIGH' ? `
              <div style="background: rgba(255,255,255,0.2); border: 2px solid rgba(255,255,255,0.3); border-radius: 8px; padding: 8px 16px; display: inline-block; margin-bottom: 15px;">
                <span style="color: #ffffff; font-size: 12px; font-weight: 700; letter-spacing: 1px;">HIGH PRIORITY</span>
              </div>
              ` : ''}
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">
                ${config.icon} ${config.title}
              </h1>
              ${severity === 'urgent' ? `
              <p style="margin: 10px 0 0; color: #ffffff; font-size: 18px; font-weight: 600;">
                Action Required Within 24 Hours
              </p>
              ` : ''}
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              <p style="margin: 0 0 20px; font-size: 16px; color: #374151; line-height: 1.6;">
                Dear <strong>${recipient.name}</strong>,
              </p>

              <div style="background-color: ${config.color}15; border-left: 4px solid ${config.color}; padding: 20px; margin: 20px 0; border-radius: 8px;">
                <p style="margin: 0; font-size: 16px; color: #1f2937; line-height: 1.6;">
                  ${severity === 'expired' 
                    ? `The license for <strong>${license.softwareName}</strong> has <strong>expired</strong>.`
                    : severity === 'urgent'
                    ? `The license for <strong>${license.softwareName}</strong> will expire <strong>tomorrow</strong>.`
                    : `The license for <strong>${license.softwareName}</strong> will expire in <strong>${daysRemaining} day${daysRemaining !== 1 ? 's' : ''}</strong>.`
                  }
                </p>
              </div>

              ${severity === 'urgent' ? `
              <div style="background-color: #fef3c7; border: 2px solid #f59e0b; padding: 20px; margin: 20px 0; border-radius: 8px;">
                <h3 style="margin: 0 0 10px; color: #92400e; font-size: 16px;">⚡ Immediate Action Required</h3>
                <p style="margin: 0; font-size: 14px; color: #92400e; line-height: 1.6;">
                  This license expires tomorrow. Please contact your IT administrator or vendor immediately to renew the license and avoid service interruption.
                </p>
              </div>
              ` : ''}

              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 30px 0;">
                <tr>
                  <td style="padding: 15px; background-color: #f9fafb; border-radius: 8px;">
                    <table width="100%" cellpadding="8" cellspacing="0">
                      <tr>
                        <td style="font-weight: 600; color: #6b7280; font-size: 14px;">Software:</td>
                        <td style="color: #1f2937; font-size: 14px; text-align: right;">${license.softwareName}</td>
                      </tr>
                      <tr>
                        <td style="font-weight: 600; color: #6b7280; font-size: 14px;">License Type:</td>
                        <td style="color: #1f2937; font-size: 14px; text-align: right;">${license.licenseType}</td>
                      </tr>
                      <tr>
                        <td style="font-weight: 600; color: #6b7280; font-size: 14px;">Expiry Date:</td>
                        <td style="color: ${config.color}; font-size: 14px; font-weight: 600; text-align: right;">${expiryDate}</td>
                      </tr>
                      ${severity !== 'expired' ? `
                      <tr>
                        <td style="font-weight: 600; color: #6b7280; font-size: 14px;">Days Remaining:</td>
                        <td style="color: ${config.color}; font-size: 18px; font-weight: 700; text-align: right;">${daysRemaining}</td>
                      </tr>
                      ` : ''}
                      <tr>
                        <td style="font-weight: 600; color: #6b7280; font-size: 14px;">Total Licenses:</td>
                        <td style="color: #1f2937; font-size: 14px; text-align: right;">${license.totalPurchased}</td>
                      </tr>
                      <tr>
                        <td style="font-weight: 600; color: #6b7280; font-size: 14px;">Assigned:</td>
                        <td style="color: #1f2937; font-size: 14px; text-align: right;">${license.assignedLicenses}</td>
                      </tr>
                      ${license.vendor ? `
                      <tr>
                        <td style="font-weight: 600; color: #6b7280; font-size: 14px;">Vendor:</td>
                        <td style="color: #1f2937; font-size: 14px; text-align: right;">${license.vendor.name}</td>
                      </tr>
                      ` : ''}
                    </table>
                  </td>
                </tr>
              </table>

              <p style="margin: 20px 0; font-size: 16px; color: #374151; line-height: 1.6;">
                ${severity === 'expired'
                  ? 'Please renew this license immediately to restore service access.'
                  : severity === 'urgent'
                  ? 'Please take immediate action to renew this license before it expires tomorrow.'
                  : 'Please take action to renew this license before it expires to avoid service interruption.'
                }
              </p>

              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/licenses" 
                   style="display: inline-block; background: linear-gradient(135deg, ${config.color} 0%, ${config.color}dd 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                  ${severity === 'urgent' ? 'Renew License Now' : 'View License Details'}
                </a>
              </div>

              ${recipient.role !== 'Admin' ? `
              <div style="background-color: #e0f2fe; border-left: 4px solid #0288d1; padding: 15px; margin: 20px 0; border-radius: 8px;">
                <p style="margin: 0; font-size: 14px; color: #01579b; line-height: 1.6;">
                  <strong>📞 Need Help?</strong> Contact your IT administrator or system admin for assistance with license renewal.
                </p>
              </div>
              ` : ''}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="margin: 0 0 10px; font-size: 14px; color: #6b7280;">
                This is an automated notification from
              </p>
              <p style="margin: 0; font-size: 16px; font-weight: 600; color: #1f2937;">
                Smart IT Asset Management System
              </p>
              <p style="margin: 15px 0 0; font-size: 12px; color: #9ca3af;">
                © ${new Date().getFullYear()} All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    return { subject, html };
  }

  async sendLicenseExpiryNotification({ license, recipients, daysRemaining, severity }) {
    const { generateUserReport, cleanupReport } = require('./reportGenerator');
    const results = [];

    for (const recipient of recipients) {
      const { subject, html } = this.generateLicenseExpiryEmail({
        license, recipient, daysRemaining, severity
      });

      // Generate user-specific Excel report
      let attachments = [];
      let reportPath = null;
      try {
        if (recipient._id || recipient.userId) {
          const userId = recipient._id || recipient.userId;
          reportPath = await generateUserReport(userId, recipient.name);
          attachments = [{
            filename: `Asset_License_Report_${recipient.name.replace(/\s+/g, '_')}.xlsx`,
            path: reportPath
          }];
        }
      } catch (err) {
        console.warn(`⚠️  Could not generate Excel report for ${recipient.name}:`, err.message);
      }

      const result = await this.sendEmail({
        to: recipient,
        subject,
        html,
        attachments,
        type: severity === 'expired' ? 'License Expired' :
              severity === 'urgent'  ? 'License Expiry Urgent' :
              severity === 'critical'? 'License Expiry Critical' :
              'License Expiry Warning',
        relatedTo: {
          model: 'License',
          id: license._id,
          name: license.softwareName
        }
      });

      // Clean up temp file after sending
      if (reportPath) cleanupReport(reportPath);

      results.push({ recipient: recipient.email, ...result });
    }

    return results;
  }

  generateWelcomeEmail({ user, loginTime, ipAddress, userAgent }) {
    const subject = `🎉 Welcome to Smart IT Asset Management - Login Successful`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f3f4f6;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">
                🎉 Welcome Back!
              </h1>
              <p style="margin: 10px 0 0; color: #e0e7ff; font-size: 16px;">
                You've successfully logged in
              </p>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              <p style="margin: 0 0 20px; font-size: 16px; color: #374151; line-height: 1.6;">
                Hello <strong>${user.name}</strong>,
              </p>

              <div style="background: linear-gradient(135deg, #667eea15 0%, #764ba215 100%); border-left: 4px solid #667eea; padding: 20px; margin: 20px 0; border-radius: 8px;">
                <p style="margin: 0; font-size: 16px; color: #1f2937; line-height: 1.6;">
                  You have successfully logged into your <strong>Smart IT Asset Management</strong> account.
                </p>
              </div>

              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 30px 0;">
                <tr>
                  <td style="padding: 20px; background-color: #f9fafb; border-radius: 8px;">
                    <h3 style="margin: 0 0 15px; color: #1f2937; font-size: 16px;">Login Details</h3>
                    <table width="100%" cellpadding="8" cellspacing="0">
                      <tr>
                        <td style="font-weight: 600; color: #6b7280; font-size: 14px;">User:</td>
                        <td style="color: #1f2937; font-size: 14px; text-align: right;">${user.name}</td>
                      </tr>
                      <tr>
                        <td style="font-weight: 600; color: #6b7280; font-size: 14px;">Email:</td>
                        <td style="color: #1f2937; font-size: 14px; text-align: right;">${user.email}</td>
                      </tr>
                      <tr>
                        <td style="font-weight: 600; color: #6b7280; font-size: 14px;">Role:</td>
                        <td style="color: #1f2937; font-size: 14px; text-align: right;">
                          <span style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600;">
                            ${user.role}
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td style="font-weight: 600; color: #6b7280; font-size: 14px;">Login Time:</td>
                        <td style="color: #667eea; font-size: 14px; font-weight: 600; text-align: right;">${loginTime}</td>
                      </tr>
                      ${ipAddress ? `
                      <tr>
                        <td style="font-weight: 600; color: #6b7280; font-size: 14px;">IP Address:</td>
                        <td style="color: #1f2937; font-size: 14px; text-align: right;">${ipAddress}</td>
                      </tr>
                      ` : ''}
                      ${userAgent ? `
                      <tr>
                        <td style="font-weight: 600; color: #6b7280; font-size: 14px;">Device:</td>
                        <td style="color: #1f2937; font-size: 12px; text-align: right;">${userAgent}</td>
                      </tr>
                      ` : ''}
                    </table>
                  </td>
                </tr>
              </table>

              <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 8px;">
                <p style="margin: 0; font-size: 14px; color: #92400e; line-height: 1.6;">
                  <strong>⚠️ Security Notice:</strong> If you did not perform this login, please contact your system administrator immediately and change your password.
                </p>
              </div>

              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}" 
                   style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                  Go to Dashboard
                </a>
              </div>

              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                <h3 style="margin: 0 0 15px; color: #1f2937; font-size: 16px;">Quick Access</h3>
                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="padding: 10px;">
                      <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/assets" style="color: #667eea; text-decoration: none; font-size: 14px;">📦 View Assets</a>
                    </td>
                    <td style="padding: 10px;">
                      <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/licenses" style="color: #667eea; text-decoration: none; font-size: 14px;">🔑 Manage Licenses</a>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 10px;">
                      <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/tickets" style="color: #667eea; text-decoration: none; font-size: 14px;">🎫 View Tickets</a>
                    </td>
                    <td style="padding: 10px;">
                      <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/reports" style="color: #667eea; text-decoration: none; font-size: 14px;">📊 View Reports</a>
                    </td>
                  </tr>
                </table>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="margin: 0 0 10px; font-size: 14px; color: #6b7280;">
                This is an automated notification from
              </p>
              <p style="margin: 0; font-size: 16px; font-weight: 600; color: #1f2937;">
                Smart IT Asset Management System
              </p>
              <p style="margin: 15px 0 0; font-size: 12px; color: #9ca3af;">
                © ${new Date().getFullYear()} All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    return { subject, html };
  }

  async sendWelcomeEmail({ user, loginTime, ipAddress, userAgent }) {
    const { subject, html } = this.generateWelcomeEmail({
      user,
      loginTime,
      ipAddress,
      userAgent
    });

    const result = await this.sendEmail({
      to: {
        email: user.email,
        name: user.name,
        role: user.role
      },
      subject,
      html,
      type: 'Login Notification',
      relatedTo: {
        model: 'User',
        id: user._id,
        name: user.name
      }
    });

    return result;
  }
}

module.exports = new EmailService();
