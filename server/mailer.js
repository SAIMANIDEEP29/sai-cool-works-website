const nodemailer = require('nodemailer');
const db = require('./db');
const { getAllSettings } = require('./db');
const { decryptSecret } = require('./lib/crypto');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getMailConfig() {
  const s = getAllSettings();
  const smtpHost = s.smtp_host || process.env.SMTP_HOST || 'smtp.gmail.com';
  const smtpPort = Number(s.smtp_port || process.env.SMTP_PORT || 587);
  const smtpUser = s.smtp_user || process.env.SMTP_USER || '';
  const smtpPass = decryptSecret(s.smtp_pass) || process.env.SMTP_PASS || '';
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
        from: process.env.SMTP_FROM || `"${cfg.businessName.replace(/"/g, '')}" <${cfg.smtpUser}>`,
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
  const isEmergency = String(booking.preferred_slot || '').toLowerCase().includes('emergency');

  const safeBiz = escapeHtml(cfg.businessName);
  const safeOwner = escapeHtml(cfg.ownerName);
  const safePhone = escapeHtml(cfg.businessPhone);
  const safeCode = escapeHtml(booking.booking_code);
  const safeName = escapeHtml(booking.customer_name);
  const safeType = escapeHtml(booking.customer_type);
  const safeCustPhone = escapeHtml(booking.customer_phone);
  const safeCustEmail = escapeHtml(booking.customer_email || 'N/A');
  const safeService = escapeHtml(booking.service_type);
  const safeUnits = escapeHtml(booking.units_count);
  const safeBrand = escapeHtml(booking.brand);
  const safeAcType = escapeHtml(booking.ac_type);
  const safeDate = escapeHtml(booking.preferred_date);
  const safeSlot = escapeHtml(booking.preferred_slot);
  const safeAddress = escapeHtml(booking.address);
  const safeArea = escapeHtml(booking.area);
  const safeCity = escapeHtml(booking.city);
  const safePayment = escapeHtml(booking.payment_method);
  const safeAmount = escapeHtml(booking.estimated_amount);
  const safeIssue = escapeHtml(booking.issue_description || 'N/A');

  const ownerSubject = `${isEmergency ? '[24/7 EMERGENCY] ' : ''}[New Booking ${booking.booking_code}] ${booking.service_type} - ${booking.area}, ${booking.city}`;
  const ownerSummary = `Customer: ${booking.customer_name} (${booking.customer_phone}, ${booking.customer_email || 'no email'}) | Service: ${booking.service_type} (${booking.units_count}x ${booking.brand} ${booking.ac_type}) | Date/Slot: ${booking.preferred_date} • ${booking.preferred_slot} | Location: ${booking.address}, ${booking.area}, ${booking.city} | Payment: ${booking.payment_method} (Est. ₹${booking.estimated_amount})`;

  const ownerHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #dbeafe; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #0f3d91, #0284c7); color: #ffffff; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 20px;">${safeBiz} — New Service Booking</h2>
        <p style="margin: 4px 0 0; opacity: 0.9;">Booking ID: <strong>${safeCode}</strong></p>
      </div>
      <div style="padding: 24px; background: #ffffff; color: #1e293b;">
        <p>Hello <strong>${safeOwner}</strong>,</p>
        <p>A new AC service booking has been submitted on the website:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
          <tr><td style="padding: 6px 0; color: #64748b;">Customer</td><td style="padding: 6px 0; font-weight: 600;">${safeName} (${safeType})</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Phone</td><td style="padding: 6px 0; font-weight: 600;">${safeCustPhone}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Customer Email</td><td style="padding: 6px 0;">${safeCustEmail}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Service</td><td style="padding: 6px 0; font-weight: 600;">${safeService} (${safeUnits}x ${safeBrand} ${safeAcType})</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Schedule</td><td style="padding: 6px 0;">${safeDate} — ${safeSlot}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Address</td><td style="padding: 6px 0;">${safeAddress}, ${safeArea}, ${safeCity}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Payment</td><td style="padding: 6px 0;">${safePayment} (Est. ₹${safeAmount})</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Notes</td><td style="padding: 6px 0;">${safeIssue}</td></tr>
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

  let customerResult = null;
  if (booking.customer_email) {
    const custSubject = `Booking Confirmed: ${booking.booking_code} | ${cfg.businessName} (24/7 AC Care)`;
    const custPreview = `Hi ${booking.customer_name}, your ${booking.service_type} booking (${booking.booking_code}) for ${booking.preferred_date} (${booking.preferred_slot}) is confirmed. Address: ${booking.address}, ${booking.area}, ${booking.city}. Need help? Call or WhatsApp +91 ${cfg.businessPhone}.`;
    const custHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #dbeafe; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #0f3d91, #0284c7); color: #ffffff; padding: 20px 24px;">
          <h2 style="margin: 0;">${safeBiz} — Booking Received</h2>
          <p style="margin: 4px 0 0; opacity: 0.9;">24/7 AC Repair &amp; Maintenance Services • Across Andhra Pradesh</p>
        </div>
        <div style="padding: 24px; background: #ffffff; color: #1e293b;">
          <p>Hi <strong>${safeName}</strong>,</p>
          <p>Thank you for booking with <strong>${safeBiz}</strong>! Our team led by ${safeOwner} has received your request.</p>
          <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 14px; margin: 16px 0;">
            <div><strong>Booking Code:</strong> ${safeCode}</div>
            <div><strong>Service:</strong> ${safeService} (${safeUnits}x ${safeBrand} ${safeAcType})</div>
            <div><strong>Preferred Schedule:</strong> ${safeDate} • ${safeSlot}</div>
            <div><strong>Address:</strong> ${safeAddress}, ${safeArea}, ${safeCity}</div>
            <div><strong>Payment Option:</strong> ${safePayment} (Est. ₹${safeAmount})</div>
          </div>
          <p>For immediate 24/7 support, call or WhatsApp us anytime at <strong>+91 ${safePhone}</strong>.</p>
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
  const safeBiz = escapeHtml(cfg.businessName);
  const safePhone = escapeHtml(cfg.businessPhone);
  const safeCode = escapeHtml(booking.booking_code);
  const safeName = escapeHtml(booking.customer_name);
  const safeService = escapeHtml(booking.service_type);
  const safeStatus = escapeHtml(booking.status);
  const safeTech = escapeHtml(booking.assigned_technician);
  const safeDate = escapeHtml(booking.preferred_date);
  const safeSlot = escapeHtml(booking.preferred_slot);
  const safePayment = escapeHtml(booking.payment_method);
  const safePaymentStatus = escapeHtml(booking.payment_status);
  const safeAmount = escapeHtml(booking.estimated_amount);
  const safeNotes = escapeHtml(booking.admin_notes);
  const safeCustPhone = escapeHtml(booking.customer_phone);
  const safeCustEmail = escapeHtml(booking.customer_email || 'N/A');

  const statusSubject = `Booking Update (${booking.booking_code}): ${booking.status} | ${cfg.businessName}`;
  const statusPreview = `Booking ${booking.booking_code} (${booking.service_type} for ${booking.customer_name}) is now "${booking.status}".${booking.assigned_technician ? ` Assigned Technician: ${booking.assigned_technician}.` : ''}${booking.admin_notes ? ` Notes: ${booking.admin_notes}` : ''}`;

  let customerResult = null;
  if (booking.customer_email) {
    const custHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #dbeafe; border-radius: 12px; overflow: hidden;">
        <div style="background: #0f3d91; color: #ffffff; padding: 18px 24px;">
          <h2 style="margin: 0;">${safeBiz} — Booking Update</h2>
        </div>
        <div style="padding: 24px; color: #1e293b;">
          <p>Hi <strong>${safeName}</strong>,</p>
          <p>Your booking <strong>${safeCode}</strong> for <strong>${safeService}</strong> has been updated to:</p>
          <p style="font-size: 18px; font-weight: bold; color: #0284c7;">${safeStatus}</p>
          ${booking.assigned_technician ? `<p><strong>Assigned Technician:</strong> ${safeTech}</p>` : ''}
          <p><strong>Schedule:</strong> ${safeDate} • ${safeSlot}</p>
          <p><strong>Payment:</strong> ${safePayment} (${safePaymentStatus}) • ₹${safeAmount}</p>
          ${booking.admin_notes ? `<p><strong>Notes:</strong> ${safeNotes}</p>` : ''}
          <p>Questions? Call or WhatsApp <strong>+91 ${safePhone}</strong>.</p>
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

  const adminSubject =
    reason === 'customer_cancelled'
      ? `[CANCELLED BY CUSTOMER] ${booking.booking_code} — ${booking.customer_name}`
      : `[Status Updated: ${booking.status}] ${booking.booking_code} — ${booking.customer_name}`;

  const adminHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #dbeafe; border-radius: 12px; overflow: hidden;">
      <div style="background: #0f3d91; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0;">${safeBiz} — Admin Booking Log</h2>
      </div>
      <div style="padding: 24px; color: #1e293b;">
        <p>${escapeHtml(statusPreview)}</p>
        <p><strong>Customer Phone:</strong> ${safeCustPhone} | <strong>Email:</strong> ${safeCustEmail}</p>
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
  const safeBiz = escapeHtml(cfg.businessName);
  const safeOwner = escapeHtml(cfg.ownerName);
  const safePhone = escapeHtml(cfg.businessPhone);

  const adminTest = await sendAndLogEmail({
    bookingId: null,
    to: cfg.ownerEmail,
    recipientType: 'admin',
    subject: `[Test Alert] ${cfg.businessName} Email Notification Check`,
    textPreview: `Test email notification for Admin (${cfg.ownerName} <${cfg.ownerEmail}>) triggered from Admin Dashboard.`,
    html: `<p>Hello <strong>${safeOwner}</strong>, your <strong>${safeBiz}</strong> admin email notification system is active.</p>`,
  });

  let custTest = null;
  if (testCustomerEmail) {
    custTest = await sendAndLogEmail({
      bookingId: null,
      to: testCustomerEmail,
      recipientType: 'customer',
      subject: `[Test Confirmation] ${cfg.businessName} Customer Email Check`,
      textPreview: `Test customer booking email notification sent to ${testCustomerEmail}.`,
      html: `<p>Hello! This is a test booking notification from <strong>${safeBiz}</strong> (+91 ${safePhone}).</p>`,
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
