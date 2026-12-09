const express = require('express');
const db = require('../db');
const { optionalAuth, requireAuth } = require('../auth');
const { isSmtpConfigured, notifyNewBooking, notifyStatusChange } = require('../mailer');
const { createRateLimiter } = require('../middleware/rateLimit');
const { generateBookingCode } = require('../lib/crypto');
const { formatServiceRow, getPublicSiteConfig } = require('../lib/formatters');
const {
  CUSTOMER_TYPES,
  PAYMENT_METHODS,
  GALLERY_CATEGORIES,
  isValidEmail,
  isValidPhone,
  isValidDateStr,
  clampText,
} = require('../lib/validation');

const router = express.Router();

const bookingLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 30,
  message: 'Too many booking submissions from this IP. Please call or WhatsApp us directly.',
});

const trackLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many tracking requests. Please try again in a few minutes.',
});

const contactLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: 'Too many contact submissions. Please call or WhatsApp us directly.',
});

router.get('/health', (_req, res) => {
  const cfg = getPublicSiteConfig();
  res.json({
    ok: true,
    business: cfg.business_name,
    owner: cfg.owner_name,
    phone: cfg.phone,
    email: cfg.email,
    location: cfg.location,
    coverage: cfg.coverage,
    smtpConfigured: isSmtpConfigured(),
  });
});

router.get('/site-config', (_req, res) => {
  res.json({ config: getPublicSiteConfig() });
});

router.get('/services', (_req, res) => {
  const rows = db.prepare('SELECT * FROM services WHERE is_active = 1 ORDER BY sort_order ASC, id ASC').all();
  res.json({ services: rows.map(formatServiceRow) });
});

router.get('/gallery', (req, res) => {
  const { category } = req.query;
  let items;
  if (category && category !== 'All') {
    if (!GALLERY_CATEGORIES.includes(String(category))) {
      return res.json({ items: [] });
    }
    items = db.prepare('SELECT * FROM gallery_items WHERE category = ? ORDER BY id DESC').all(String(category));
  } else {
    items = db.prepare('SELECT * FROM gallery_items ORDER BY id DESC').all();
  }
  res.json({ items });
});

router.post('/bookings', bookingLimiter, optionalAuth, async (req, res, next) => {
  try {
    const {
      customer_name,
      customer_phone,
      customer_email,
      customer_type = 'Residential',
      service_type,
      ac_type = 'Split AC',
      brand = 'All Brands',
      units_count = 1,
      area,
      city = 'Vijayawada',
      address,
      preferred_date,
      preferred_slot,
      issue_description = '',
      payment_method = 'UPI',
    } = req.body || {};

    if (!customer_name || !customer_phone || !customer_email || !service_type || !area || !address || !preferred_date || !preferred_slot) {
      return res.status(400).json({
        error: 'Please fill in all required booking fields (name, phone, email, service, area, address, date, and slot).',
      });
    }
    if (!isValidEmail(customer_email)) {
      return res.status(400).json({ error: 'Please provide a valid email address for booking notifications.' });
    }
    if (!isValidPhone(customer_phone)) {
      return res.status(400).json({ error: 'Please provide a valid 10-digit mobile number.' });
    }
    if (!isValidDateStr(preferred_date)) {
      return res.status(400).json({ error: 'Please select a valid preferred date (YYYY-MM-DD).' });
    }
    if (!CUSTOMER_TYPES.includes(customer_type)) {
      return res.status(400).json({ error: 'Invalid customer category.' });
    }
    if (!PAYMENT_METHODS.includes(payment_method)) {
      return res.status(400).json({ error: 'Invalid payment method. Choose UPI or Cash.' });
    }

    const units = Math.max(1, Math.min(50, Math.round(Number(units_count) || 1)));
    const svcRow = db
      .prepare('SELECT name, starting_price FROM services WHERE LOWER(name) = LOWER(?) AND is_active = 1')
      .get(clampText(service_type, 100));

    const resolvedServiceName = svcRow ? svcRow.name : 'Other AC Service';
    const unitRate = svcRow ? Number(svcRow.starting_price) : 499;
    const estimatedAmount = unitRate * units;
    const userId = req.user ? req.user.id : null;

    const insertStmt = db.prepare(`
      INSERT INTO bookings (
        booking_code, user_id, customer_name, customer_phone, customer_email,
        customer_type, service_type, ac_type, brand, units_count,
        area, city, address, preferred_date, preferred_slot,
        issue_description, payment_method, payment_status, estimated_amount, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, 'Pending')
    `);

    let insertedId = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const bookingCode = generateBookingCode();
      try {
        const result = insertStmt.run(
          bookingCode,
          userId,
          clampText(customer_name, 100),
          clampText(customer_phone, 25),
          String(customer_email).trim().toLowerCase(),
          customer_type,
          resolvedServiceName,
          clampText(ac_type, 50),
          clampText(brand, 50),
          units,
          clampText(area, 120),
          clampText(city, 80),
          clampText(address, 250),
          preferred_date.trim(),
          clampText(preferred_slot, 80),
          clampText(issue_description, 1000),
          payment_method,
          estimatedAmount
        );
        insertedId = result.lastInsertRowid;
        break;
      } catch (err) {
        if (!String(err.message || '').includes('UNIQUE')) {
          throw err;
        }
      }
    }

    if (!insertedId) {
      throw new Error('Failed to generate a unique booking code.');
    }

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(insertedId);
    const notificationResult = await notifyNewBooking(booking);

    res.status(201).json({
      booking,
      notification: notificationResult,
    });
  } catch (err) {
    next(err);
  }
});

// Strict ownership: only return bookings owned by authenticated user_id
router.get('/bookings/my', requireAuth, (req, res) => {
  const bookings = db.prepare(`
    SELECT * FROM bookings
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
  `).all(req.user.id);
  res.json({ bookings });
});

router.get('/bookings/track', trackLimiter, (req, res) => {
  const { code, phone } = req.query;
  if (!code || !phone) {
    return res.status(400).json({ error: 'Booking code and phone number are required.' });
  }
  const booking = db.prepare(`
    SELECT booking_code, customer_type, service_type, ac_type, brand, units_count,
           area, city, preferred_date, preferred_slot, payment_method, payment_status,
           estimated_amount, status, assigned_technician, created_at, updated_at
    FROM bookings
    WHERE UPPER(booking_code) = ? AND customer_phone = ?
  `).get(String(code).trim().toUpperCase(), String(phone).trim());

  if (!booking) {
    return res.status(404).json({ error: 'No booking found with that code and phone number.' });
  }
  res.json({ booking });
});

router.patch('/bookings/:id/cancel', requireAuth, async (req, res, next) => {
  try {
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    const ownsBooking = booking.user_id === req.user.id;
    if (!ownsBooking && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You cannot modify this booking.' });
    }
    if (!['Pending', 'Confirmed'].includes(booking.status)) {
      return res.status(400).json({ error: `Cannot cancel a booking that is already "${booking.status}".` });
    }

    db.prepare(`UPDATE bookings SET status = 'Cancelled', updated_at = datetime('now') WHERE id = ?`).run(booking.id);
    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(booking.id);
    await notifyStatusChange(updated, 'customer_cancelled');
    res.json({ booking: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/contact', contactLimiter, (req, res) => {
  const { name, phone, email = '', area = 'Vijayawada', subject, message } = req.body || {};
  if (!name || !phone || !subject || !message) {
    return res.status(400).json({ error: 'Name, phone, subject, and message are required.' });
  }
  if (!isValidPhone(phone)) {
    return res.status(400).json({ error: 'Please provide a valid 10-digit mobile number.' });
  }
  if (email && !isValidEmail(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  const result = db.prepare(`
    INSERT INTO contact_messages (name, phone, email, area, subject, message, status)
    VALUES (?, ?, ?, ?, ?, ?, 'Unread')
  `).run(
    clampText(name, 100),
    clampText(phone, 25),
    clampText(email, 160),
    clampText(area, 120),
    clampText(subject, 160),
    clampText(message, 2000)
  );

  const item = db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ contactMessage: item });
});

module.exports = router;
