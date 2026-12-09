const express = require('express');
const db = require('../db');
const { getAllSettings, runInTransaction } = require('../db');
const { getSafeUser, requireAdmin } = require('../auth');
const { isSmtpConfigured, notifyStatusChange, sendTestEmails } = require('../mailer');
const { encryptSecret } = require('../lib/crypto');
const { formatServiceRow } = require('../lib/formatters');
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

router.get('/overview', (_req, res) => {
  const totalBookings = db.prepare('SELECT COUNT(*) AS count FROM bookings').get().count;
  const pendingBookings = db
    .prepare("SELECT COUNT(*) AS count FROM bookings WHERE status IN ('Pending', 'Confirmed', 'Technician Assigned', 'In Progress')")
    .get().count;
  const completedBookings = db.prepare("SELECT COUNT(*) AS count FROM bookings WHERE status = 'Completed'").get().count;
  const emergencyBookings = db
    .prepare("SELECT COUNT(*) AS count FROM bookings WHERE preferred_slot LIKE '%Emergency%' AND status != 'Completed' AND status != 'Cancelled'")
    .get().count;
  const totalCustomers = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'customer'").get().count;
  const totalEmails = db.prepare('SELECT COUNT(*) AS count FROM email_notifications').get().count;
  const unreadMessages = db.prepare("SELECT COUNT(*) AS count FROM contact_messages WHERE status = 'Unread'").get().count;
  const estimatedRevenue = db
    .prepare("SELECT COALESCE(SUM(estimated_amount), 0) AS total FROM bookings WHERE status != 'Cancelled'")
    .get().total;
  const totalServices = db.prepare('SELECT COUNT(*) AS count FROM services').get().count;

  res.json({
    stats: {
      totalBookings,
      pendingBookings,
      completedBookings,
      emergencyBookings,
      totalCustomers,
      totalEmails,
      unreadMessages,
      estimatedRevenue,
      totalServices,
      smtpConfigured: isSmtpConfigured(),
    },
  });
});

// Bookings CRUD
router.get('/bookings', (req, res) => {
  const { status, search } = req.query;
  let sql = 'SELECT * FROM bookings WHERE 1=1';
  const params = [];

  if (status && status !== 'All') {
    sql += ' AND status = ?';
    params.push(String(status));
  }
  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    sql += ' AND (booking_code LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ? OR area LIKE ? OR city LIKE ? OR service_type LIKE ?)';
    params.push(term, term, term, term, term, term);
  }
  sql += ' ORDER BY created_at DESC, id DESC';
  const bookings = db.prepare(sql).all(...params);
  res.json({ bookings });
});

router.patch('/bookings/:id', async (req, res, next) => {
  try {
    const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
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

    db.prepare(`
      UPDATE bookings
      SET customer_name = ?, customer_phone = ?, customer_email = ?, customer_type = ?,
          service_type = ?, ac_type = ?, brand = ?, units_count = ?,
          area = ?, city = ?, address = ?, preferred_date = ?, preferred_slot = ?,
          payment_method = ?, payment_status = ?, estimated_amount = ?,
          status = ?, assigned_technician = ?, admin_notes = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(
      clampText(customer_name, 100),
      clampText(customer_phone, 25),
      clampText(customer_email, 160),
      customer_type,
      clampText(service_type, 100),
      clampText(ac_type, 50),
      clampText(brand, 50),
      parsedUnits,
      clampText(area, 120),
      clampText(city, 80),
      clampText(address, 250),
      preferred_date,
      clampText(preferred_slot, 80),
      payment_method,
      payment_status,
      parsedAmount,
      status,
      clampText(assigned_technician, 100),
      clampText(admin_notes, 1000),
      existing.id
    );

    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(existing.id);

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

router.delete('/bookings/:id', (req, res) => {
  const info = db.prepare('DELETE FROM bookings WHERE id = ?').run(req.params.id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Booking not found.' });
  }
  res.json({ ok: true });
});

// Services CRUD
router.get('/services', (_req, res) => {
  const rows = db.prepare('SELECT * FROM services ORDER BY sort_order ASC, id ASC').all();
  res.json({ services: rows.map(formatServiceRow) });
});

router.post('/services', (req, res) => {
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
  if (db.prepare('SELECT id FROM services WHERE slug = ?').get(slug)) {
    slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
  }

  const maxSort = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM services').get().m;
  const highlightsArray = Array.isArray(highlights)
    ? highlights.map((s) => clampText(s, 200)).filter(Boolean)
    : String(highlights)
        .split('\n')
        .map((s) => clampText(s, 200))
        .filter(Boolean);

  const result = db.prepare(`
    INSERT INTO services (slug, name, short_desc, starting_price, turnaround, image, highlights_json, is_active, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    slug,
    clampText(name, 100),
    clampText(shortDesc, 300),
    parsedPrice,
    clampText(turnaround, 80),
    image.trim(),
    JSON.stringify(highlightsArray),
    isActive ? 1 : 0,
    maxSort + 1
  );

  const created = db.prepare('SELECT * FROM services WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ service: formatServiceRow(created) });
});

router.put('/services/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id);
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

  db.prepare(`
    UPDATE services
    SET name = ?, short_desc = ?, starting_price = ?, turnaround = ?, image = ?, highlights_json = ?, is_active = ?, sort_order = ?
    WHERE id = ?
  `).run(
    clampText(name, 100),
    clampText(shortDesc, 300),
    parsedPrice,
    clampText(turnaround, 80),
    image.trim(),
    highlightsJson,
    isActive === undefined ? existing.is_active : isActive ? 1 : 0,
    parsedSort,
    existing.id
  );

  const updated = db.prepare('SELECT * FROM services WHERE id = ?').get(existing.id);
  res.json({ service: formatServiceRow(updated) });
});

router.delete('/services/:id', (req, res) => {
  const info = db.prepare('DELETE FROM services WHERE id = ?').run(req.params.id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Service not found.' });
  }
  res.json({ ok: true });
});

// Site Settings & Encrypted SMTP Config
router.get('/settings', (_req, res) => {
  const settings = getAllSettings();
  res.json({
    settings: {
      ...settings,
      smtp_pass: settings.smtp_pass ? '********' : '',
      hasSmtpPass: Boolean(settings.smtp_pass),
    },
    smtpConfigured: isSmtpConfigured(),
  });
});

router.put('/settings', (req, res, next) => {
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

    runInTransaction(() => {
      const upsert = db.prepare(`
        INSERT INTO site_settings (key, value, updated_at)
        VALUES (?, ?, datetime('now'))
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
      `);

      for (const key of allowedKeys) {
        if (req.body && req.body[key] !== undefined) {
          if (key === 'smtp_pass') {
            if (req.body[key] === '********') continue;
            const trimmedPass = String(req.body[key]).trim();
            upsert.run(key, trimmedPass ? encryptSecret(trimmedPass) : '');
          } else {
            upsert.run(key, clampText(req.body[key], 500));
          }
        }
      }
    });

    const updated = getAllSettings();
    res.json({
      settings: {
        ...updated,
        smtp_pass: updated.smtp_pass ? '********' : '',
        hasSmtpPass: Boolean(updated.smtp_pass),
      },
      smtpConfigured: isSmtpConfigured(),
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
router.get('/customers', (_req, res) => {
  const customers = db.prepare(`
    SELECT u.id, u.name, u.email, u.phone, u.address, u.city, u.role, u.created_at,
           COUNT(b.id) AS booking_count
    FROM users u
    LEFT JOIN bookings b ON b.user_id = u.id
    GROUP BY u.id
    ORDER BY u.role ASC, u.created_at DESC
  `).all();
  res.json({ customers });
});

router.patch('/customers/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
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
  db.prepare(`
    UPDATE users
    SET name = ?, phone = ?, address = ?, city = ?, role = ?, token_version = token_version + ?
    WHERE id = ?
  `).run(
    clampText(name, 100),
    clampText(phone, 25),
    clampText(address, 250),
    clampText(city, 80),
    role,
    roleChanged ? 1 : 0,
    existing.id
  );

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(existing.id);
  res.json({ user: getSafeUser(updated) });
});

router.delete('/customers/:id', (req, res) => {
  if (Number(req.params.id) === req.user.id) {
    return res.status(400).json({ error: 'Cannot delete the currently signed-in admin account.' });
  }
  const info = db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'User not found.' });
  }
  res.json({ ok: true });
});

// Email Logs
router.get('/notifications', (req, res) => {
  const { type } = req.query;
  let sql = `
    SELECT e.*, b.booking_code
    FROM email_notifications e
    LEFT JOIN bookings b ON b.id = e.booking_id
  `;
  const params = [];
  if (type && ['admin', 'customer'].includes(String(type))) {
    sql += ' WHERE e.recipient_type = ?';
    params.push(String(type));
  }
  sql += ' ORDER BY e.created_at DESC, e.id DESC LIMIT 150';
  const notifications = db.prepare(sql).all(...params);
  res.json({ notifications, smtpConfigured: isSmtpConfigured() });
});

// Contact Messages
router.get('/messages', (_req, res) => {
  const messages = db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC, id DESC').all();
  res.json({ messages });
});

router.patch('/messages/:id', (req, res) => {
  const { status = 'Replied' } = req.body || {};
  if (!['Unread', 'Replied'].includes(status)) {
    return res.status(400).json({ error: 'Invalid message status.' });
  }
  const info = db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(status, req.params.id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Message not found.' });
  }
  const updated = db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(req.params.id);
  res.json({ message: updated });
});

router.delete('/messages/:id', (req, res) => {
  const info = db.prepare('DELETE FROM contact_messages WHERE id = ?').run(req.params.id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Message not found.' });
  }
  res.json({ ok: true });
});

// Gallery CRUD
router.post('/gallery', (req, res) => {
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
  const result = db.prepare(`
    INSERT INTO gallery_items (title, category, location, description, image_url, is_featured)
    VALUES (?, ?, ?, ?, ?, 1)
  `).run(
    clampText(title, 150),
    category,
    clampText(location, 120),
    clampText(description, 500),
    image_url.trim()
  );

  const item = db.prepare('SELECT * FROM gallery_items WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ item });
});

router.put('/gallery/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM gallery_items WHERE id = ?').get(req.params.id);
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

  db.prepare(`
    UPDATE gallery_items SET title = ?, category = ?, location = ?, description = ?, image_url = ? WHERE id = ?
  `).run(
    clampText(title, 150),
    category,
    clampText(location, 120),
    clampText(description, 500),
    image_url.trim(),
    existing.id
  );

  const updated = db.prepare('SELECT * FROM gallery_items WHERE id = ?').get(existing.id);
  res.json({ item: updated });
});

router.delete('/gallery/:id', (req, res) => {
  const info = db.prepare('DELETE FROM gallery_items WHERE id = ?').run(req.params.id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Gallery item not found.' });
  }
  res.json({ ok: true });
});

module.exports = router;
