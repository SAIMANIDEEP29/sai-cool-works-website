require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const db = require('./db');
const { getAllSettings } = require('./db');
const { signToken, getSafeUser, optionalAuth, requireAuth, requireAdmin } = require('./auth');
const { isSmtpConfigured, notifyNewBooking, notifyStatusChange, sendTestEmails } = require('./mailer');

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(cors());
app.use(express.json({ limit: '2mb' }));

function formatServiceRow(row) {
  let highlights = [];
  try {
    highlights = JSON.parse(row.highlights_json || '[]');
  } catch {
    highlights = [];
  }
  return {
    id: row.slug || String(row.id),
    dbId: row.id,
    slug: row.slug,
    name: row.name,
    shortDesc: row.short_desc,
    startingPrice: row.starting_price,
    turnaround: row.turnaround,
    image: row.image,
    highlights,
    isActive: Boolean(row.is_active),
    sortOrder: row.sort_order,
  };
}

function getPublicSiteConfig() {
  const s = getAllSettings();
  return {
    business_name: s.business_name,
    tagline: s.tagline,
    owner_name: s.owner_name,
    phone: s.phone,
    email: s.email,
    location: s.location,
    full_address: s.full_address,
    coverage: s.coverage,
    upi_id: s.upi_id,
    hero_title: s.hero_title,
    hero_subtitle: s.hero_subtitle,
  };
}

function generateBookingCode() {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `SCW-${year}-${rand}`;
}

// Health & Business Metadata
app.get('/api/health', (_req, res) => {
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

// Public Site Config & Active Services
app.get('/api/site-config', (_req, res) => {
  res.json({ config: getPublicSiteConfig() });
});

app.get('/api/services', (_req, res) => {
  const rows = db.prepare('SELECT * FROM services WHERE is_active = 1 ORDER BY sort_order ASC, id ASC').all();
  res.json({ services: rows.map(formatServiceRow) });
});

// Auth: Register
app.post('/api/auth/register', (req, res) => {
  const { name, email, phone, password, address = '', city = 'Vijayawada' } = req.body || {};
  if (!name || !email || !phone || !password) {
    return res.status(400).json({ error: 'Name, email, phone, and password are required.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db.prepare(`
    INSERT INTO users (name, email, phone, address, city, password_hash, role)
    VALUES (?, ?, ?, ?, ?, ?, 'customer')
  `).run(String(name).trim(), normalizedEmail, String(phone).trim(), String(address).trim(), String(city).trim(), passwordHash);

  db.prepare(`
    UPDATE bookings SET user_id = ? WHERE user_id IS NULL AND (LOWER(customer_email) = ? OR customer_phone = ?)
  `).run(result.lastInsertRowid, normalizedEmail, String(phone).trim());

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  const token = signToken(user);
  res.status(201).json({ token, user: getSafeUser(user) });
});

// Auth: Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(normalizedEmail);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = signToken(user);
  res.json({ token, user: getSafeUser(user) });
});

// Auth: Current Profile
app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// Auth: Update Profile
app.put('/api/auth/profile', requireAuth, (req, res) => {
  const { name, phone, address, city, newPassword } = req.body || {};
  if (!name || !phone) {
    return res.status(400).json({ error: 'Name and phone are required.' });
  }

  if (newPassword && newPassword.length > 0) {
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }
    const hash = bcrypt.hashSync(newPassword, 10);
    db.prepare(`
      UPDATE users SET name = ?, phone = ?, address = ?, city = ?, password_hash = ? WHERE id = ?
    `).run(String(name).trim(), String(phone).trim(), String(address || '').trim(), String(city || 'Vijayawada').trim(), hash, req.user.id);
  } else {
    db.prepare(`
      UPDATE users SET name = ?, phone = ?, address = ?, city = ? WHERE id = ?
    `).run(String(name).trim(), String(phone).trim(), String(address || '').trim(), String(city || 'Vijayawada').trim(), req.user.id);
  }

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: getSafeUser(updated) });
});

// Public Gallery
app.get('/api/gallery', (req, res) => {
  const { category } = req.query;
  let items;
  if (category && category !== 'All') {
    items = db.prepare('SELECT * FROM gallery_items WHERE category = ? ORDER BY id DESC').all(category);
  } else {
    items = db.prepare('SELECT * FROM gallery_items ORDER BY id DESC').all();
  }
  res.json({ items });
});

// Bookings: Create (Guest or Authenticated Customer)
app.post('/api/bookings', optionalAuth, async (req, res) => {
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

    const units = Math.max(1, Math.min(50, Number(units_count) || 1));
    const svcRow = db.prepare('SELECT starting_price FROM services WHERE LOWER(name) = LOWER(?)').get(String(service_type).trim());
    const unitRate = svcRow ? Number(svcRow.starting_price) : 499;
    const estimatedAmount = unitRate * units;

    let bookingCode = generateBookingCode();
    while (db.prepare('SELECT id FROM bookings WHERE booking_code = ?').get(bookingCode)) {
      bookingCode = generateBookingCode();
    }

    const userId = req.user ? req.user.id : null;
    const result = db.prepare(`
      INSERT INTO bookings (
        booking_code, user_id, customer_name, customer_phone, customer_email,
        customer_type, service_type, ac_type, brand, units_count,
        area, city, address, preferred_date, preferred_slot,
        issue_description, payment_method, payment_status, estimated_amount, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, 'Pending')
    `).run(
      bookingCode,
      userId,
      String(customer_name).trim(),
      String(customer_phone).trim(),
      String(customer_email).trim(),
      customer_type,
      service_type,
      ac_type,
      brand,
      units,
      String(area).trim(),
      String(city).trim(),
      String(address).trim(),
      preferred_date,
      preferred_slot,
      String(issue_description).trim(),
      payment_method,
      estimatedAmount
    );

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(result.lastInsertRowid);
    const notificationResult = await notifyNewBooking(booking);

    res.status(201).json({
      booking,
      notification: notificationResult,
    });
  } catch (err) {
    console.error('Create booking error:', err);
    res.status(500).json({ error: 'Unable to create booking right now.' });
  }
});

// Bookings: My Booking History (Authenticated Customer)
app.get('/api/bookings/my', requireAuth, (req, res) => {
  const bookings = db.prepare(`
    SELECT * FROM bookings
    WHERE user_id = ? OR LOWER(customer_email) = ? OR customer_phone = ?
    ORDER BY created_at DESC, id DESC
  `).all(req.user.id, req.user.email.toLowerCase(), req.user.phone);
  res.json({ bookings });
});

// Bookings: Track by Code + Phone
app.get('/api/bookings/track', (req, res) => {
  const { code, phone } = req.query;
  if (!code || !phone) {
    return res.status(400).json({ error: 'Booking code and phone number are required.' });
  }
  const booking = db.prepare(`
    SELECT booking_code, customer_name, customer_type, service_type, ac_type, brand, units_count,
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

// Bookings: Customer Cancel Pending Booking (notifies both customer and admin)
app.patch('/api/bookings/:id/cancel', requireAuth, async (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found.' });
  }
  const ownsBooking =
    booking.user_id === req.user.id ||
    booking.customer_email.toLowerCase() === req.user.email.toLowerCase() ||
    booking.customer_phone === req.user.phone;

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
});

// Contact Form Submission
app.post('/api/contact', (req, res) => {
  const { name, phone, email = '', area = 'Vijayawada', subject, message } = req.body || {};
  if (!name || !phone || !subject || !message) {
    return res.status(400).json({ error: 'Name, phone, subject, and message are required.' });
  }
  const result = db.prepare(`
    INSERT INTO contact_messages (name, phone, email, area, subject, message, status)
    VALUES (?, ?, ?, ?, ?, ?, 'Unread')
  `).run(String(name).trim(), String(phone).trim(), String(email).trim(), String(area).trim(), String(subject).trim(), String(message).trim());

  const item = db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ contactMessage: item });
});

// ================= ADMIN ROUTES (Full Control) =================

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const totalBookings = db.prepare('SELECT COUNT(*) AS count FROM bookings').get().count;
  const pendingBookings = db.prepare("SELECT COUNT(*) AS count FROM bookings WHERE status IN ('Pending', 'Confirmed', 'Technician Assigned', 'In Progress')").get().count;
  const completedBookings = db.prepare("SELECT COUNT(*) AS count FROM bookings WHERE status = 'Completed'").get().count;
  const emergencyBookings = db.prepare("SELECT COUNT(*) AS count FROM bookings WHERE preferred_slot LIKE '%Emergency%' AND status != 'Completed' AND status != 'Cancelled'").get().count;
  const totalCustomers = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'customer'").get().count;
  const totalEmails = db.prepare('SELECT COUNT(*) AS count FROM email_notifications').get().count;
  const unreadMessages = db.prepare("SELECT COUNT(*) AS count FROM contact_messages WHERE status = 'Unread'").get().count;
  const estimatedRevenue = db.prepare("SELECT COALESCE(SUM(estimated_amount), 0) AS total FROM bookings WHERE status != 'Cancelled'").get().total;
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

// Admin Bookings: List, Full Edit & Delete
app.get('/api/admin/bookings', requireAdmin, (req, res) => {
  const { status, search } = req.query;
  let sql = 'SELECT * FROM bookings WHERE 1=1';
  const params = [];

  if (status && status !== 'All') {
    sql += ' AND status = ?';
    params.push(status);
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

app.patch('/api/admin/bookings/:id', requireAdmin, async (req, res) => {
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

  db.prepare(`
    UPDATE bookings
    SET customer_name = ?, customer_phone = ?, customer_email = ?, customer_type = ?,
        service_type = ?, ac_type = ?, brand = ?, units_count = ?,
        area = ?, city = ?, address = ?, preferred_date = ?, preferred_slot = ?,
        payment_method = ?, payment_status = ?, estimated_amount = ?,
        status = ?, assigned_technician = ?, admin_notes = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    customer_name,
    customer_phone,
    customer_email,
    customer_type,
    service_type,
    ac_type,
    brand,
    Number(units_count) || existing.units_count,
    area,
    city,
    address,
    preferred_date,
    preferred_slot,
    payment_method,
    payment_status,
    Number(estimated_amount) || existing.estimated_amount,
    status,
    assigned_technician,
    admin_notes,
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
});

app.delete('/api/admin/bookings/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM bookings WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Admin Services CRUD (Create, Read, Update, Delete)
app.get('/api/admin/services', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM services ORDER BY sort_order ASC, id ASC').all();
  res.json({ services: rows.map(formatServiceRow) });
});

app.post('/api/admin/services', requireAdmin, (req, res) => {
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

  const baseSlug = String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || `service-${Date.now()}`;
  let slug = baseSlug;
  if (db.prepare('SELECT id FROM services WHERE slug = ?').get(slug)) {
    slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
  }

  const maxSort = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM services').get().m;
  const highlightsArray = Array.isArray(highlights)
    ? highlights.filter(Boolean)
    : String(highlights).split('\n').map((s) => s.trim()).filter(Boolean);

  const result = db.prepare(`
    INSERT INTO services (slug, name, short_desc, starting_price, turnaround, image, highlights_json, is_active, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    slug,
    String(name).trim(),
    String(shortDesc).trim(),
    Number(startingPrice) || 499,
    String(turnaround).trim(),
    image,
    JSON.stringify(highlightsArray),
    isActive ? 1 : 0,
    maxSort + 1
  );

  const created = db.prepare('SELECT * FROM services WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ service: formatServiceRow(created) });
});

app.put('/api/admin/services/:id', requireAdmin, (req, res) => {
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

  let highlightsJson = existing.highlights_json;
  if (highlights !== undefined) {
    const arr = Array.isArray(highlights)
      ? highlights.filter(Boolean)
      : String(highlights).split('\n').map((s) => s.trim()).filter(Boolean);
    highlightsJson = JSON.stringify(arr);
  }

  db.prepare(`
    UPDATE services
    SET name = ?, short_desc = ?, starting_price = ?, turnaround = ?, image = ?, highlights_json = ?, is_active = ?, sort_order = ?
    WHERE id = ?
  `).run(
    String(name).trim(),
    String(shortDesc).trim(),
    Number(startingPrice) || existing.starting_price,
    String(turnaround).trim(),
    image,
    highlightsJson,
    isActive === undefined ? existing.is_active : isActive ? 1 : 0,
    Number(sortOrder) || existing.sort_order,
    existing.id
  );

  const updated = db.prepare('SELECT * FROM services WHERE id = ?').get(existing.id);
  res.json({ service: formatServiceRow(updated) });
});

app.delete('/api/admin/services/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM services WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Admin Site Settings & SMTP Config
app.get('/api/admin/settings', requireAdmin, (_req, res) => {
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

app.put('/api/admin/settings', requireAdmin, (req, res) => {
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

  const upsert = db.prepare(`
    INSERT INTO site_settings (key, value, updated_at)
    VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
  `);

  for (const key of allowedKeys) {
    if (req.body && req.body[key] !== undefined) {
      // Do not overwrite smtp_pass with masked placeholder
      if (key === 'smtp_pass' && req.body[key] === '********') continue;
      upsert.run(key, String(req.body[key]).trim());
    }
  }

  const updated = getAllSettings();
  res.json({
    settings: {
      ...updated,
      smtp_pass: updated.smtp_pass ? '********' : '',
      hasSmtpPass: Boolean(updated.smtp_pass),
    },
    smtpConfigured: isSmtpConfigured(),
  });
});

app.post('/api/admin/test-email', requireAdmin, async (req, res) => {
  const { testCustomerEmail } = req.body || {};
  const result = await sendTestEmails(testCustomerEmail || req.user.email);
  res.json(result);
});

// Admin Customers: List, Edit, Delete
app.get('/api/admin/customers', requireAdmin, (_req, res) => {
  const customers = db.prepare(`
    SELECT u.id, u.name, u.email, u.phone, u.address, u.city, u.role, u.created_at,
           COUNT(b.id) AS booking_count
    FROM users u
    LEFT JOIN bookings b ON b.user_id = u.id OR LOWER(b.customer_email) = LOWER(u.email)
    GROUP BY u.id
    ORDER BY u.role ASC, u.created_at DESC
  `).all();
  res.json({ customers });
});

app.patch('/api/admin/customers/:id', requireAdmin, (req, res) => {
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

  db.prepare(`
    UPDATE users SET name = ?, phone = ?, address = ?, city = ?, role = ? WHERE id = ?
  `).run(String(name).trim(), String(phone).trim(), String(address).trim(), String(city).trim(), role, existing.id);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(existing.id);
  res.json({ user: getSafeUser(updated) });
});

app.delete('/api/admin/customers/:id', requireAdmin, (req, res) => {
  if (Number(req.params.id) === req.user.id) {
    return res.status(400).json({ error: 'Cannot delete the currently signed-in admin account.' });
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Admin Notifications Log
app.get('/api/admin/notifications', requireAdmin, (req, res) => {
  const { type } = req.query;
  let sql = `
    SELECT e.*, b.booking_code
    FROM email_notifications e
    LEFT JOIN bookings b ON b.id = e.booking_id
  `;
  const params = [];
  if (type && ['admin', 'customer'].includes(type)) {
    sql += ' WHERE e.recipient_type = ?';
    params.push(type);
  }
  sql += ' ORDER BY e.created_at DESC, e.id DESC LIMIT 150';
  const notifications = db.prepare(sql).all(...params);
  res.json({ notifications, smtpConfigured: isSmtpConfigured() });
});

// Admin Contact Messages
app.get('/api/admin/messages', requireAdmin, (_req, res) => {
  const messages = db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC, id DESC').all();
  res.json({ messages });
});

app.patch('/api/admin/messages/:id', requireAdmin, (req, res) => {
  const { status = 'Replied' } = req.body || {};
  db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(status, req.params.id);
  const updated = db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(req.params.id);
  res.json({ message: updated });
});

app.delete('/api/admin/messages/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM contact_messages WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Admin Gallery CRUD
app.post('/api/admin/gallery', requireAdmin, (req, res) => {
  const { title, category, location, description, image_url = '/images/gallery-servicing.jpg' } = req.body || {};
  if (!title || !category || !location || !description) {
    return res.status(400).json({ error: 'All gallery fields are required.' });
  }
  const result = db.prepare(`
    INSERT INTO gallery_items (title, category, location, description, image_url, is_featured)
    VALUES (?, ?, ?, ?, ?, 1)
  `).run(title, category, location, description, image_url);

  const item = db.prepare('SELECT * FROM gallery_items WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ item });
});

app.put('/api/admin/gallery/:id', requireAdmin, (req, res) => {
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

  db.prepare(`
    UPDATE gallery_items SET title = ?, category = ?, location = ?, description = ?, image_url = ? WHERE id = ?
  `).run(title, category, location, description, image_url, existing.id);

  const updated = db.prepare('SELECT * FROM gallery_items WHERE id = ?').get(existing.id);
  res.json({ item: updated });
});

app.delete('/api/admin/gallery/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM gallery_items WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Serve built frontend in production
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Sai Cool Works server listening on http://localhost:${PORT}`);
});
