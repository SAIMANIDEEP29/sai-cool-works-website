const express = require('express');
const db = require('../db');
const { getAllSettings, upsertSettings } = require('../db');
const { getSafeUser, requireAdmin } = require('../auth');
const { isSmtpConfigured, notifyStatusChange, sendTestEmails } = require('../mailer');
const { encryptSecret } = require('../lib/crypto');
const { formatServiceRow } = require('../lib/formatters');
const { uploadToStorage, hasServiceRoleKey } = require('../supabaseClient');
const {
  BOOKING_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  CUSTOMER_TYPES,
  USER_ROLES,
  GALLERY_CATEGORIES,
  isValidEmail,
  isValidPhone,
  isValidDateStr,
  isSafeImageUrl,
  isValidSmtpHost,
  parseNonNegativeInt,
  clampText,
} = require('../lib/validation');

const router = express.Router();
router.use(requireAdmin);

const ALLOWED_UPLOAD_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

router.get('/overview', async (_req, res, next) => {
  try {
    const [counts, smtpConfigured] = await Promise.all([
      db.getAdminOverviewCounts(),
      isSmtpConfigured(),
    ]);
    const dbStatus = db.getDbStatus();

    res.json({
      stats: {
        ...counts,
        smtpConfigured,
        dbProvider: dbStatus.provider,
        supabaseConnected: dbStatus.provider === 'supabase',
      },
    });
  } catch (err) {
    next(err);
  }
});

// Upload Image to Supabase Storage (gallery-images bucket)
router.post('/upload-image', express.json({ limit: '7mb' }), async (req, res, next) => {
  try {
    if (!hasServiceRoleKey()) {
      return res.status(503).json({
        error: 'Supabase Storage uploads require SUPABASE_SERVICE_ROLE_KEY to be configured in .env.',
      });
    }

    const { dataUrl, prefix = 'media' } = req.body || {};
    if (typeof dataUrl !== 'string') {
      return res.status(400).json({ error: 'Valid image dataUrl is required.' });
    }

    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
    if (!match) {
      return res.status(400).json({ error: 'Only JPEG, PNG, or WebP images are supported.' });
    }

    const mimeType = match[1];
    if (!ALLOWED_UPLOAD_MIME_TYPES.has(mimeType)) {
      return res.status(400).json({ error: 'Unsupported image format.' });
    }

    const dataBuffer = Buffer.from(match[2], 'base64');
    if (dataBuffer.length === 0 || dataBuffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({ error: 'Image size must be between 1 byte and 5 MB.' });
    }

    const safePrefix = String(prefix).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'media';
    const imageUrl = await uploadToStorage({
      bucket: 'gallery-images',
      dataBuffer,
      mimeType,
      prefix: safePrefix,
    });

    res.status(201).json({ image_url: imageUrl });
  } catch (err) {
    next(err);
  }
});

// Bookings CRUD
router.get('/bookings', async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const bookings = await db.listAdminBookings({ status, search });
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

router.patch('/bookings/:id', async (req, res, next) => {
  try {
    const existing = await db.findBookingById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    const {
      customer_name = existing.customer_name,
      customer_phone = existing.customer_phone,
      customer_email = existing.customer_email,
      customer_type = existing.customer_type,
      service_type = existing.service_type,
      ac_type = existing.ac_type,
      brand = existing.brand,
      units_count = existing.units_count,
      area = existing.area,
      city = existing.city,
      address = existing.address,
      preferred_date = existing.preferred_date,
      preferred_slot = existing.preferred_slot,
      payment_method = existing.payment_method,
      payment_status = existing.payment_status,
      estimated_amount = existing.estimated_amount,
      status = existing.status,
      assigned_technician = existing.assigned_technician,
      admin_notes = existing.admin_notes,
      notify_customer = true,
    } = req.body || {};

    if (!BOOKING_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid booking status.' });
    }
    if (!PAYMENT_METHODS.includes(payment_method) || !PAYMENT_STATUSES.includes(payment_status)) {
      return res.status(400).json({ error: 'Invalid payment method or status.' });
    }
    if (!CUSTOMER_TYPES.includes(customer_type)) {
      return res.status(400).json({ error: 'Invalid customer category.' });
    }
    if (customer_email && !isValidEmail(customer_email)) {
      return res.status(400).json({ error: 'Invalid customer email.' });
    }
    if (!isValidPhone(customer_phone)) {
      return res.status(400).json({ error: 'Invalid customer phone.' });
    }
    if (!isValidDateStr(preferred_date)) {
      return res.status(400).json({ error: 'Invalid preferred date.' });
    }

    const parsedUnits = parseNonNegativeInt(units_count, existing.units_count);
    const parsedAmount = parseNonNegativeInt(estimated_amount, existing.estimated_amount);
    if (parsedUnits === null || parsedUnits < 1 || parsedAmount === null) {
      return res.status(400).json({ error: 'Units (>= 1) and amount (>= 0) must be valid numbers.' });
    }

    const updated = await db.updateBooking(existing.id, {
      customer_name: clampText(customer_name, 100),
      customer_phone: clampText(customer_phone, 25),
      customer_email: clampText(customer_email, 160),
      customer_type,
      service_type: clampText(service_type, 100),
      ac_type: clampText(ac_type, 50),
      brand: clampText(brand, 50),
      units_count: parsedUnits,
      area: clampText(area, 120),
      city: clampText(city, 80),
      address: clampText(address, 250),
      preferred_date,
      preferred_slot: clampText(preferred_slot, 80),
      payment_method,
      payment_status,
      estimated_amount: parsedAmount,
      status,
      assigned_technician: clampText(assigned_technician, 100),
      admin_notes: clampText(admin_notes, 1000),
    });

    const changedImportant =
      status !== existing.status ||
      assigned_technician !== existing.assigned_technician ||
      preferred_date !== existing.preferred_date ||
      preferred_slot !== existing.preferred_slot;

    if (notify_customer && changedImportant) {
      await notifyStatusChange(updated);
    }

    res.json({ booking: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/bookings/:id', async (req, res, next) => {
  try {
    const deleted = await db.deleteBookingById(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Services CRUD
router.get('/services', async (_req, res, next) => {
  try {
    const rows = await db.listServices({ activeOnly: false });
    res.json({ services: rows.map(formatServiceRow) });
  } catch (err) {
    next(err);
  }
});

router.post('/services', async (req, res, next) => {
  try {
    const {
      name,
      shortDesc,
      startingPrice = 499,
      turnaround = '24/7 Available',
      image = '/images/hero-ac.jpg',
      highlights = [],
      isActive = true,
    } = req.body || {};

    if (!name || !shortDesc) {
      return res.status(400).json({ error: 'Service name and short description are required.' });
    }
    if (!isSafeImageUrl(image)) {
      return res.status(400).json({ error: 'Image URL must be a /images/... path or https:// URL.' });
    }
    const parsedPrice = parseNonNegativeInt(startingPrice, 499);
    if (parsedPrice === null) {
      return res.status(400).json({ error: 'Starting price must be a non-negative number.' });
    }

    const baseSlug =
      String(name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || `service-${Date.now()}`;
    let slug = baseSlug;
    if (await db.findServiceBySlug(slug)) {
      slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    }

    const highlightsArray = Array.isArray(highlights)
      ? highlights.map((s) => clampText(s, 200)).filter(Boolean)
      : String(highlights)
          .split('\n')
          .map((s) => clampText(s, 200))
          .filter(Boolean);

    const created = await db.createService({
      slug,
      name: clampText(name, 100),
      short_desc: clampText(shortDesc, 300),
      starting_price: parsedPrice,
      turnaround: clampText(turnaround, 80),
      image: image.trim(),
      highlights_json: JSON.stringify(highlightsArray),
      is_active: Boolean(isActive),
    });

    res.status(201).json({ service: formatServiceRow(created) });
  } catch (err) {
    next(err);
  }
});

router.put('/services/:id', async (req, res, next) => {
  try {
    const existing = await db.findServiceById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Service not found.' });
    }

    const {
      name = existing.name,
      shortDesc = existing.short_desc,
      startingPrice = existing.starting_price,
      turnaround = existing.turnaround,
      image = existing.image,
      highlights,
      isActive,
      sortOrder = existing.sort_order,
    } = req.body || {};

    if (!isSafeImageUrl(image)) {
      return res.status(400).json({ error: 'Image URL must be a /images/... path or https:// URL.' });
    }
    const parsedPrice = parseNonNegativeInt(startingPrice, existing.starting_price);
    const parsedSort = parseNonNegativeInt(sortOrder, existing.sort_order);
    if (parsedPrice === null || parsedSort === null) {
      return res.status(400).json({ error: 'Starting price and sort order must be non-negative numbers.' });
    }

    let highlightsJson = existing.highlights_json;
    if (highlights !== undefined) {
      const arr = Array.isArray(highlights)
        ? highlights.map((s) => clampText(s, 200)).filter(Boolean)
        : String(highlights)
            .split('\n')
            .map((s) => clampText(s, 200))
            .filter(Boolean);
      highlightsJson = JSON.stringify(arr);
    }

    const updated = await db.updateService(existing.id, {
      name: clampText(name, 100),
      short_desc: clampText(shortDesc, 300),
      starting_price: parsedPrice,
      turnaround: clampText(turnaround, 80),
      image: image.trim(),
      highlights_json: highlightsJson,
      is_active: isActive === undefined ? Boolean(existing.is_active) : Boolean(isActive),
      sort_order: parsedSort,
    });

    res.json({ service: formatServiceRow(updated) });
  } catch (err) {
    next(err);
  }
});

router.delete('/services/:id', async (req, res, next) => {
  try {
    const deleted = await db.deleteService(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Service not found.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Site Settings & Encrypted SMTP Config
router.get('/settings', async (_req, res, next) => {
  try {
    const [settings, smtpConfigured] = await Promise.all([
      getAllSettings(),
      isSmtpConfigured(),
    ]);
    res.json({
      settings: {
        ...settings,
        smtp_pass: settings.smtp_pass ? '********' : '',
        hasSmtpPass: Boolean(settings.smtp_pass),
      },
      smtpConfigured,
      dbProvider: db.getDbStatus().provider,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const allowedKeys = [
      'business_name',
      'tagline',
      'owner_name',
      'phone',
      'email',
      'location',
      'full_address',
      'coverage',
      'upi_id',
      'hero_title',
      'hero_subtitle',
      'smtp_host',
      'smtp_port',
      'smtp_user',
      'smtp_pass',
    ];

    if (req.body?.email && !isValidEmail(req.body.email)) {
      return res.status(400).json({ error: 'Invalid admin notification email address.' });
    }
    if (req.body?.smtp_host && !isValidSmtpHost(req.body.smtp_host)) {
      return res.status(400).json({ error: 'Invalid or disallowed SMTP host.' });
    }
    if (req.body?.smtp_port !== undefined && req.body.smtp_port !== '') {
      const portNum = Number(req.body.smtp_port);
      if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
        return res.status(400).json({ error: 'SMTP port must be between 1 and 65535.' });
      }
    }

    const entries = [];
    for (const key of allowedKeys) {
      if (req.body && req.body[key] !== undefined) {
        if (key === 'smtp_pass') {
          if (req.body[key] === '********') continue;
          const trimmedPass = String(req.body[key]).trim();
          entries.push([key, trimmedPass ? encryptSecret(trimmedPass) : '']);
        } else {
          entries.push([key, clampText(req.body[key], 500)]);
        }
      }
    }

    const [updated, smtpConfigured] = await Promise.all([
      upsertSettings(entries),
      isSmtpConfigured(),
    ]);

    res.json({
      settings: {
        ...updated,
        smtp_pass: updated.smtp_pass ? '********' : '',
        hasSmtpPass: Boolean(updated.smtp_pass),
      },
      smtpConfigured,
      dbProvider: db.getDbStatus().provider,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/test-email', async (req, res, next) => {
  try {
    const { testCustomerEmail } = req.body || {};
    if (testCustomerEmail && !isValidEmail(testCustomerEmail)) {
      return res.status(400).json({ error: 'Invalid test customer email address.' });
    }
    const result = await sendTestEmails(testCustomerEmail || req.user.email);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Customers CRUD
router.get('/customers', async (_req, res, next) => {
  try {
    const customers = await db.listCustomersWithBookingCounts();
    res.json({ customers });
  } catch (err) {
    next(err);
  }
});

router.patch('/customers/:id', async (req, res, next) => {
  try {
    const existing = await db.findUserById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const {
      name = existing.name,
      phone = existing.phone,
      address = existing.address,
      city = existing.city,
      role = existing.role,
    } = req.body || {};

    if (!USER_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Invalid user role.' });
    }
    if (Number(req.params.id) === req.user.id && role !== 'admin') {
      return res.status(400).json({ error: 'Cannot remove admin privileges from your own account.' });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ error: 'Invalid phone number.' });
    }

    const roleChanged = role !== existing.role;
    const updated = await db.updateCustomerAdmin(existing.id, {
      name: clampText(name, 100),
      phone: clampText(phone, 25),
      address: clampText(address, 250),
      city: clampText(city, 80),
      role,
      roleChanged,
    });
    res.json({ user: getSafeUser(updated) });
  } catch (err) {
    next(err);
  }
});

router.delete('/customers/:id', async (req, res, next) => {
  try {
    if (Number(req.params.id) === req.user.id) {
      return res.status(400).json({ error: 'Cannot delete the currently signed-in admin account.' });
    }
    const deleted = await db.deleteUserById(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Email Logs
router.get('/notifications', async (req, res, next) => {
  try {
    const { type } = req.query;
    const [notifications, smtpConfigured] = await Promise.all([
      db.listNotifications(type, 150),
      isSmtpConfigured(),
    ]);
    res.json({ notifications, smtpConfigured });
  } catch (err) {
    next(err);
  }
});

// Contact Messages
router.get('/messages', async (_req, res, next) => {
  try {
    const messages = await db.listContactMessages();
    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

router.patch('/messages/:id', async (req, res, next) => {
  try {
    const { status = 'Replied' } = req.body || {};
    if (!['Unread', 'Replied'].includes(status)) {
      return res.status(400).json({ error: 'Invalid message status.' });
    }
    const updated = await db.updateContactMessageStatus(req.params.id, status);
    if (!updated) {
      return res.status(404).json({ error: 'Message not found.' });
    }
    res.json({ message: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/messages/:id', async (req, res, next) => {
  try {
    const deleted = await db.deleteContactMessage(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Message not found.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Gallery CRUD
router.post('/gallery', async (req, res, next) => {
  try {
    const { title, category, location, description, image_url = '/images/gallery-servicing.jpg' } = req.body || {};
    if (!title || !category || !location || !description) {
      return res.status(400).json({ error: 'All gallery fields are required.' });
    }
    if (!GALLERY_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Invalid gallery category.' });
    }
    if (!isSafeImageUrl(image_url)) {
      return res.status(400).json({ error: 'Image URL must be a /images/... path or https:// URL.' });
    }
    const item = await db.createGalleryItem({
      title: clampText(title, 150),
      category,
      location: clampText(location, 120),
      description: clampText(description, 500),
      image_url: image_url.trim(),
    });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

router.put('/gallery/:id', async (req, res, next) => {
  try {
    const existing = await db.findGalleryById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Gallery item not found.' });
    }
    const {
      title = existing.title,
      category = existing.category,
      location = existing.location,
      description = existing.description,
      image_url = existing.image_url,
    } = req.body || {};

    if (!GALLERY_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Invalid gallery category.' });
    }
    if (!isSafeImageUrl(image_url)) {
      return res.status(400).json({ error: 'Image URL must be a /images/... path or https:// URL.' });
    }

    const updated = await db.updateGalleryItem(existing.id, {
      title: clampText(title, 150),
      category,
      location: clampText(location, 120),
      description: clampText(description, 500),
      image_url: image_url.trim(),
    });
    res.json({ item: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/gallery/:id', async (req, res, next) => {
  try {
    const deleted = await db.deleteGalleryItem(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Gallery item not found.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
