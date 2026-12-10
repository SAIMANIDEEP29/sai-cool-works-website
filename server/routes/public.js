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

function isUniqueConstraintError(err) {
  const msg = String(err?.message || '').toLowerCase();
  return err?.code === '23505' || err?.status === 409 || msg.includes('unique') || msg.includes('duplicate');
}

router.get('/health', async (_req, res, next) => {
  try {
    const [cfg, smtpConfigured] = await Promise.all([getPublicSiteConfig(), isSmtpConfigured()]);
    const dbStatus = db.getDbStatus();
    res.json({
      ok: true,
      business: cfg.business_name,
      owner: cfg.owner_name,
      phone: cfg.phone,
      email: cfg.email,
      location: cfg.location,
      coverage: cfg.coverage,
      smtpConfigured,
      dbProvider: dbStatus.provider,
      supabaseConnected: dbStatus.provider === 'supabase',
    });
  } catch (err) {
    next(err);
  }
});

router.get('/site-config', async (_req, res, next) => {
  try {
    res.json({ config: await getPublicSiteConfig() });
  } catch (err) {
    next(err);
  }
});

router.get('/services', async (_req, res, next) => {
  try {
    const rows = await db.listServices({ activeOnly: true });
    res.json({ services: rows.map(formatServiceRow) });
  } catch (err) {
    next(err);
  }
});

router.get('/gallery', async (req, res, next) => {
  try {
    const { category } = req.query;
    if (category && category !== 'All' && !GALLERY_CATEGORIES.includes(String(category))) {
      return res.json({ items: [] });
    }
    const items = await db.listGallery(category);
    res.json({ items });
  } catch (err) {
    next(err);
  }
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
    const svcRow = await db.findActiveServiceByName(clampText(service_type, 100));

    const resolvedServiceName = svcRow ? svcRow.name : 'Other AC Service';
    const unitRate = svcRow ? Number(svcRow.starting_price) : 499;
    const estimatedAmount = unitRate * units;
    const userId = req.user ? req.user.id : null;

    let booking = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const bookingCode = generateBookingCode();
      try {
        booking = await db.createBooking({
          booking_code: bookingCode,
          user_id: userId,
          customer_name: clampText(customer_name, 100),
          customer_phone: clampText(customer_phone, 25),
          customer_email: String(customer_email).trim().toLowerCase(),
          customer_type,
          service_type: resolvedServiceName,
          ac_type: clampText(ac_type, 50),
          brand: clampText(brand, 50),
          units_count: units,
          area: clampText(area, 120),
          city: clampText(city, 80),
          address: clampText(address, 250),
          preferred_date: preferred_date.trim(),
          preferred_slot: clampText(preferred_slot, 80),
          issue_description: clampText(issue_description, 1000),
          payment_method,
          payment_status: 'Pending',
          estimated_amount: estimatedAmount,
          status: 'Pending',
        });
        if (booking) break;
      } catch (err) {
        if (!isUniqueConstraintError(err)) {
          throw err;
        }
      }
    }

    if (!booking) {
      throw new Error('Failed to generate a unique booking code.');
    }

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
router.get('/bookings/my', requireAuth, async (req, res, next) => {
  try {
    const bookings = await db.listBookingsByUserId(req.user.id);
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

router.get('/bookings/track', trackLimiter, async (req, res, next) => {
  try {
    const { code, phone } = req.query;
    if (!code || !phone) {
      return res.status(400).json({ error: 'Booking code and phone number are required.' });
    }
    const booking = await db.findBookingByCodeAndPhone(code, phone);
    if (!booking) {
      return res.status(404).json({ error: 'No booking found with that code and phone number.' });
    }
    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

router.patch('/bookings/:id/cancel', requireAuth, async (req, res, next) => {
  try {
    const booking = await db.findBookingById(req.params.id);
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

    const updated = await db.updateBooking(booking.id, { status: 'Cancelled' });
    await notifyStatusChange(updated, 'customer_cancelled');
    res.json({ booking: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/contact', contactLimiter, async (req, res, next) => {
  try {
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

    const item = await db.createContactMessage({
      name: clampText(name, 100),
      phone: clampText(phone, 25),
      email: clampText(email, 160),
      area: clampText(area, 120),
      subject: clampText(subject, 160),
      message: clampText(message, 2000),
    });

    res.status(201).json({ contactMessage: item });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
