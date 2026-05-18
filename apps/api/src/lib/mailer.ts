import nodemailer from 'nodemailer';
import { logger } from './logger.js';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(options: EmailOptions): Promise<boolean> {
  try {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      logger.warn('SMTP not configured, skipping email');
      return false;
    }

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'Odernix OS <noreply@odernix.com>',
      to: Array.isArray(options.to) ? options.to.join(', ') : options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });

    logger.info('Email sent', { to: options.to, subject: options.subject });
    return true;
  } catch (error) {
    logger.error('Failed to send email', { error, to: options.to });
    return false;
  }
}

export async function sendWeeklyDigest(
  recipients: string[],
  data: {
    weekLabel: string;
    submittedCount: number;
    missingCount: number;
    totalBlocks: number;
    avgCostPerBlock: number;
    openActions: number;
    criticalActions: number;
  }
): Promise<boolean> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: 'IBM Plex Sans', Arial, sans-serif; background: #0a0f1e; color: #e2e8f0; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #111827; padding: 20px; border-radius: 8px 8px 0 0; }
        .content { background: #1c2438; padding: 20px; border-radius: 0 0 8px 8px; }
        .stat-row { display: flex; justify-content: space-between; margin: 10px 0; padding: 10px; background: #111827; border-radius: 4px; }
        .stat-label { color: #94a3b8; }
        .stat-value { font-family: 'IBM Plex Mono', monospace; color: #f59e0b; font-weight: bold; }
        .warning { background: #451a03; border-left: 4px solid #f97316; padding: 10px; margin: 15px 0; }
        h1 { color: #f59e0b; margin: 0; }
        h2 { color: #e2e8f0; margin-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Odernix OS Weekly Digest</h1>
          <p style="color: #94a3b8; margin: 5px 0 0 0;">${data.weekLabel}</p>
        </div>
        <div class="content">
          <h2>Reports Summary</h2>
          <div class="stat-row">
            <span class="stat-label">Submitted Reports</span>
            <span class="stat-value">${data.submittedCount}</span>
          </div>
          ${data.missingCount > 0 ? `
          <div class="warning">
            ⚠️ ${data.missingCount} team member(s) have not submitted their weekly report.
          </div>
          ` : ''}

          <h2>Block Production</h2>
          <div class="stat-row">
            <span class="stat-label">Total Blocks</span>
            <span class="stat-value">${data.totalBlocks.toLocaleString()}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Avg Cost/Block</span>
            <span class="stat-value">₦${data.avgCostPerBlock.toFixed(2)}</span>
          </div>

          <h2>Action Items</h2>
          <div class="stat-row">
            <span class="stat-label">Open Items</span>
            <span class="stat-value">${data.openActions}</span>
          </div>
          ${data.criticalActions > 0 ? `
          <div class="warning">
            🔴 ${data.criticalActions} critical action(s) require immediate attention.
          </div>
          ` : ''}
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to: recipients,
    subject: `Odernix OS Weekly Digest - ${data.weekLabel}`,
    html,
  });
}
