const nodemailer = require('nodemailer');
const db = require('./db');
const { getAllSettings } = require('./db');

function getMailConfig() {
  const s = getAllSettings();
  const smtpHost = s.smtp_host || process.env.SMTP_HOST || 'smtp.gmail.com';
  const smtpPort = Number(s.smtp_port || process.env.SMTP_PORT || 587);
  const smtpUser = s.smtp_user || process.env.SMTP_USER || '';
  const smtpPass = s.smtp_pass || process.env.SMTP_PASS || '';
  const ownerEmail = s.email || process.env.OWNER_EMAIL || 'Pagadalasairam013@gmail.com';
  const businessName = s.business_name || 'Sai Cool Works';
  const ownerName = s.owner_name || 'Sai Ram';
  const businessPhone = s.phone || process.env.BUSINESS_PHONE || '9492085633';

  return {
    smtpHost,
    smtpPort,
    smtpUser,
    smtpPass,
    ownerEmail,
    businessName,
    ownerName,
    businessPhone,
    configured: Boolean(smtpUser && smtpPass),
  };
}

function isSmtpConfigured() {
  return getMailConfig().configured;
}

function getTransporter() {
  const cfg = getMailConfig();
  if (!cfg.configured) return null;
  return nodemailer.createTransport({
    host: cfg.smtpHost,
    port: cfg.smtpPort,
    secure: cfg.smtpPort === 465,
    auth: {
      user: cfg.smtpUser,
      pass: cfg.smtpPass,
    },
  });
}

async function sendAndLogEmail({ bookingId, to, recipientType, subject, textPreview, html }) {
  const cfg = getMailConfig();
  const transporter = getTransporter();
  let status = 'simulated_logged';
  let errorMessage = '';

  if (transporter) {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || `"${cfg.businessName}" <${cfg.smtpUser}>`,
        to,
        subject,
        text: textPreview,
        html,
      });
      status = 'sent';
    } catch (err) {
      status = 'failed';
      errorMessage = err.message || 'SMTP delivery error';
    }
  }

  db.prepare(`
    INSERT INTO email_notifications (booking_id, recipient_email, recipient_type, subject, body_preview, status, error_message)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(bookingId || null, to, recipientType || 'admin', subject, textPreview, status, errorMessage);

  return { status, errorMessage, recipient: to, recipientType };
}

async function notifyNewBooking(booking) {
  const cfg = getMailConfig();
  const isEmergency = booking.preferred_slot.toLowerCase().includes('emergency');

  // 1. Admin / Owner Email Notification
  const ownerSubject = `${isEmergency ? '[24/7 EMERGENCY] ' : ''}[New Booking ${booking.booking_code}] ${booking.service_type} - ${booking.area}, ${booking.city}`;
  const ownerSummary = `Customer: ${booking.customer_name} (${booking.customer_phone}, ${booking.customer_email || 'no email'}) | Service: ${booking.service_type} (${booking.units_count}x ${booking.brand} ${booking.ac_type}) | Date/Slot: ${booking.preferred_date} • ${booking.preferred_slot} | Location: ${booking.address}, ${booking.area}, ${booking.city} | Payment: ${booking.payment_method} (Est. ₹${booking.estimated_amount})`;

  const ownerHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #dbeafe; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #0f3d91, #0284c7); color: #ffffff; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 20px;">${cfg.businessName} — New Service Booking</h2>
        <p style="margin: 4px 0 0; opacity: 0.9;">Booking ID: <strong>${booking.booking_code}</strong></p>
      </div>
      <div style="padding: 24px; background: #ffffff; color: #1e293b;">
        <p>Hello <strong>${cfg.ownerName}</strong>,</p>
        <p>A new AC service booking has been submitted on the website:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
          <tr><td style="padding: 6px 0; color: #64748b;">Customer</td><td style="padding: 6px 0; font-weight: 600;">${booking.customer_name} (${booking.customer_type})</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Phone</td><td style="padding: 6px 0; font-weight: 600;">${booking.customer_phone}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Customer Email</td><td style="padding: 6px 0;">${booking.customer_email || 'N/A'}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Service</td><td style="padding: 6px 0; font-weight: 600;">${booking.service_type} (${booking.units_count}x ${booking.brand} ${booking.ac_type})</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Schedule</td><td style="padding: 6px 0;">${booking.preferred_date} — ${booking.preferred_slot}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Address</td><td style="padding: 6px 0;">${booking.address}, ${booking.area}, ${booking.city}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Payment</td><td style="padding: 6px 0;">${booking.payment_method} (Est. ₹${booking.estimated_amount})</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Notes</td><td style="padding: 6px 0;">${booking.issue_description || 'N/A'}</td></tr>
        </table>
      </div>
    </div>
  `;

  const ownerResult = await sendAndLogEmail({
    bookingId: booking.id,
    to: cfg.ownerEmail,
    recipientType: 'admin',
    subject: ownerSubject,
    textPreview: ownerSummary,
    html: ownerHtml,
  });

  // 2. Customer Email Notification
  let customerResult = null;
  if (booking.customer_email) {
    const custSubject = `Booking Confirmed: ${booking.booking_code} | ${cfg.businessName} (24/7 AC Care)`;
    const custPreview = `Hi ${booking.customer_name}, your ${booking.service_type} booking (${booking.booking_code}) for ${booking.preferred_date} (${booking.preferred_slot}) is confirmed. Address: ${booking.address}, ${booking.area}, ${booking.city}. Need help? Call or WhatsApp +91 ${cfg.businessPhone}.`;
    const custHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #dbeafe; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #0f3d91, #0284c7); color: #ffffff; padding: 20px 24px;">
          <h2 style="margin: 0;">${cfg.businessName} — Booking Received</h2>
          <p style="margin: 4px 0 0; opacity: 0.9;">24/7 AC Repair &amp; Maintenance Services • Across Andhra Pradesh</p>
        </div>
        <div style="padding: 24px; background: #ffffff; color: #1e293b;">
          <p>Hi <strong>${booking.customer_name}</strong>,</p>
          <p>Thank you for booking with <strong>${cfg.businessName}</strong>! Our team led by ${cfg.ownerName} has received your request.</p>
          <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 14px; margin: 16px 0;">
            <div><strong>Booking Code:</strong> ${booking.booking_code}</div>
            <div><strong>Service:</strong> ${booking.service_type} (${booking.units_count}x ${booking.brand} ${booking.ac_type})</div>
            <div><strong>Preferred Schedule:</strong> ${booking.preferred_date} • ${booking.preferred_slot}</div>
            <div><strong>Address:</strong> ${booking.address}, ${booking.area}, ${booking.city}</div>
            <div><strong>Payment Option:</strong> ${booking.payment_method} (Est. ₹${booking.estimated_amount})</div>
          </div>
          <p>For immediate 24/7 support, call or WhatsApp us anytime at <strong>+91 ${cfg.businessPhone}</strong>.</p>
        </div>
      </div>
    `;
    customerResult = await sendAndLogEmail({
      bookingId: booking.id,
      to: booking.customer_email,
      recipientType: 'customer',
      subject: custSubject,
      textPreview: custPreview,
      html: custHtml,
    });
  }

  return {
    smtpConfigured: cfg.configured,
    ownerNotification: ownerResult,
    customerNotification: customerResult,
  };
}

async function notifyStatusChange(booking, reason = 'status_updated') {
  const cfg = getMailConfig();
  const statusSubject = `Booking Update (${booking.booking_code}): ${booking.status} | ${cfg.businessName}`;
  const statusPreview = `Booking ${booking.booking_code} (${booking.service_type} for ${booking.customer_name}) is now "${booking.status}".${booking.assigned_technician ? ` Assigned Technician: ${booking.assigned_technician}.` : ''}${booking.admin_notes ? ` Notes: ${booking.admin_notes}` : ''}`;

  // 1. Customer Notification
  let customerResult = null;
  if (booking.customer_email) {
    const custHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #dbeafe; border-radius: 12px; overflow: hidden;">
        <div style="background: #0f3d91; color: #ffffff; padding: 18px 24px;">
          <h2 style="margin: 0;">${cfg.businessName} — Booking Update</h2>
        </div>
        <div style="padding: 24px; color: #1e293b;">
          <p>Hi <strong>${booking.customer_name}</strong>,</p>
          <p>Your booking <strong>${booking.booking_code}</strong> for <strong>${booking.service_type}</strong> has been updated to:</p>
          <p style="font-size: 18px; font-weight: bold; color: #0284c7;">${booking.status}</p>
          ${booking.assigned_technician ? `<p><strong>Assigned Technician:</strong> ${booking.assigned_technician}</p>` : ''}
          <p><strong>Schedule:</strong> ${booking.preferred_date} • ${booking.preferred_slot}</p>
          <p><strong>Payment:</strong> ${booking.payment_method} (${booking.payment_status}) • ₹${booking.estimated_amount}</p>
          ${booking.admin_notes ? `<p><strong>Notes:</strong> ${booking.admin_notes}</p>` : ''}
          <p>Questions? Call or WhatsApp <strong>+91 ${cfg.businessPhone}</strong>.</p>
        </div>
      </div>
    `;
    customerResult = await sendAndLogEmail({
      bookingId: booking.id,
      to: booking.customer_email,
      recipientType: 'customer',
      subject: statusSubject,
      textPreview: statusPreview,
      html: custHtml,
    });
  }

  // 2. Admin Copy / Cancellation Notification
  const adminSubject =
    reason === 'customer_cancelled'
      ? `[CANCELLED BY CUSTOMER] ${booking.booking_code} — ${booking.customer_name}`
      : `[Status Updated: ${booking.status}] ${booking.booking_code} — ${booking.customer_name}`;

  const adminHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #dbeafe; border-radius: 12px; overflow: hidden;">
      <div style="background: #0f3d91; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0;">${cfg.businessName} — Admin Booking Log</h2>
      </div>
      <div style="padding: 24px; color: #1e293b;">
        <p>${statusPreview}</p>
        <p><strong>Customer Phone:</strong> ${booking.customer_phone} | <strong>Email:</strong> ${booking.customer_email || 'N/A'}</p>
      </div>
    </div>
  `;

  const adminResult = await sendAndLogEmail({
    bookingId: booking.id,
    to: cfg.ownerEmail,
    recipientType: 'admin',
    subject: adminSubject,
    textPreview: statusPreview,
    html: adminHtml,
  });

  return { customerResult, adminResult };
}

async function sendTestEmails(testCustomerEmail) {
  const cfg = getMailConfig();
  const adminTest = await sendAndLogEmail({
    bookingId: null,
    to: cfg.ownerEmail,
    recipientType: 'admin',
    subject: `[Test Alert] ${cfg.businessName} Email Notification Check`,
    textPreview: `Test email notification for Admin (${cfg.ownerName} <${cfg.ownerEmail}>) triggered from Admin Dashboard.`,
    html: `<p>Hello <strong>${cfg.ownerName}</strong>, your <strong>${cfg.businessName}</strong> admin email notification system is active.</p>`,
  });

  let custTest = null;
  if (testCustomerEmail) {
    custTest = await sendAndLogEmail({
      bookingId: null,
      to: testCustomerEmail,
      recipientType: 'customer',
      subject: `[Test Confirmation] ${cfg.businessName} Customer Email Check`,
      textPreview: `Test customer booking email notification sent to ${testCustomerEmail}.`,
      html: `<p>Hello! This is a test booking notification from <strong>${cfg.businessName}</strong> (+91 ${cfg.businessPhone}).</p>`,
    });
  }

  return { smtpConfigured: cfg.configured, adminTest, custTest };
}

module.exports = {
  isSmtpConfigured,
  getMailConfig,
  notifyNewBooking,
  notifyStatusChange,
  sendTestEmails,
};
