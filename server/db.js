const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const {
  DEFAULT_SERVICES,
  DEFAULT_GALLERY,
  DEFAULT_SITE_SETTINGS,
} = require('./defaults');
const {
  getSupabaseEnv,
  hasServiceRoleKey,
  hasPublicSupabaseKey,
  escapePostgrestIlike,
  sanitizePostgrestSearch,
  sbRest,
  sbCount,
} = require('./supabaseClient');

let sqliteDb = null;
let initPromise = null;

function isUsingSupabase() {
  return hasServiceRoleKey();
}

function getDbStatus() {
  const { url } = getSupabaseEnv();
  return {
    provider: isUsingSupabase() ? 'supabase' : 'sqlite-fallback',
    supabaseUrl: url || null,
    hasPublicKey: hasPublicSupabaseKey(),
    hasServiceRoleKey: hasServiceRoleKey(),
  };
}

function getSqliteDb() {
  if (sqliteDb) return sqliteDb;

  const { DatabaseSync } = require('node:sqlite');
  const dataDir = path.join(__dirname, '..', 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const dbPath = path.join(dataDir, 'sai-cool-works.db');
  sqliteDb = new DatabaseSync(dbPath);
  sqliteDb.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      address TEXT DEFAULT '',
      city TEXT DEFAULT 'Vijayawada',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      token_version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT NOT NULL UNIQUE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_type TEXT NOT NULL DEFAULT 'Residential',
      service_type TEXT NOT NULL,
      ac_type TEXT NOT NULL DEFAULT 'Split AC',
      brand TEXT NOT NULL DEFAULT 'All Brands',
      units_count INTEGER NOT NULL DEFAULT 1,
      area TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT 'Vijayawada',
      address TEXT NOT NULL,
      preferred_date TEXT NOT NULL,
      preferred_slot TEXT NOT NULL,
      issue_description TEXT DEFAULT '',
      payment_method TEXT NOT NULL DEFAULT 'UPI',
      payment_status TEXT NOT NULL DEFAULT 'Pending',
      estimated_amount INTEGER NOT NULL DEFAULT 499,
      status TEXT NOT NULL DEFAULT 'Pending',
      assigned_technician TEXT DEFAULT '',
      admin_notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS email_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER REFERENCES bookings(id) ON DELETE CASCADE,
      recipient_email TEXT NOT NULL,
      recipient_type TEXT NOT NULL DEFAULT 'admin',
      subject TEXT NOT NULL,
      body_preview TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'simulated_logged',
      error_message TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      area TEXT DEFAULT 'Vijayawada',
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Unread',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS gallery_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      location TEXT NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT NOT NULL,
      is_featured INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      short_desc TEXT NOT NULL,
      starting_price INTEGER NOT NULL DEFAULT 499,
      turnaround TEXT NOT NULL DEFAULT '24/7 Available',
      image TEXT NOT NULL DEFAULT '/images/hero-ac.jpg',
      highlights_json TEXT NOT NULL DEFAULT '[]',
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_phone ON bookings(customer_phone);
    CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
    CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_notifications_booking_type ON email_notifications(booking_id, recipient_type);
  `);

  const notifCols = sqliteDb.prepare('PRAGMA table_info(email_notifications)').all();
  if (!notifCols.some((c) => c.name === 'recipient_type')) {
    sqliteDb.exec(`ALTER TABLE email_notifications ADD COLUMN recipient_type TEXT NOT NULL DEFAULT 'admin'`);
  }
  const userCols = sqliteDb.prepare('PRAGMA table_info(users)').all();
  if (!userCols.some((c) => c.name === 'token_version')) {
    sqliteDb.exec(`ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 1`);
  }

  return sqliteDb;
}

function runSqliteTransaction(fn) {
  const db = getSqliteDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn(db);
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function normalizeService(row) {
  if (!row) return null;
  return {
    ...row,
    is_active: Boolean(row.is_active),
  };
}

function normalizeGallery(row) {
  if (!row) return null;
  return {
    ...row,
    is_featured: Boolean(row.is_featured),
  };
}

function getSeedAdminPayload() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || crypto.randomBytes(16).toString('base64url');
  const passwordHash = bcrypt.hashSync(adminPassword, 10);
  const ownerEmail = (process.env.OWNER_EMAIL || 'Pagadalasairam013@gmail.com').trim().toLowerCase();
  const ownerName = process.env.OWNER_NAME || 'Sai Ram';
  const ownerPhone = process.env.BUSINESS_PHONE || '9492085633';
  return {
    name: ownerName,
    email: ownerEmail,
    phone: ownerPhone,
    address: 'Darsipeta, Patamata',
    city: 'Vijayawada',
    password_hash: passwordHash,
    role: 'admin',
    token_version: 1,
    usedRandomPassword: !process.env.SEED_ADMIN_PASSWORD,
  };
}

async function seedSupabaseIfNeeded() {
  const userCount = await sbCount('users');
  if (userCount === 0) {
    const admin = getSeedAdminPayload();
    const { usedRandomPassword, ...userInsert } = admin;
    await sbRest({
      method: 'POST',
      table: 'users',
      body: userInsert,
      prefer: 'return=minimal',
    });
    if (usedRandomPassword) {
      console.warn(
        `[Sai Cool Works] Seeded initial Supabase admin user (${admin.email}) with a generated random password. Set SEED_ADMIN_PASSWORD in .env when bootstrapping a fresh database.`
      );
    }
  }

  const svcCount = await sbCount('services');
  if (svcCount === 0) {
    await sbRest({
      method: 'POST',
      table: 'services',
      body: DEFAULT_SERVICES.map((s, idx) => ({
        slug: s.slug,
        name: s.name,
        short_desc: s.short_desc,
        starting_price: s.starting_price,
        turnaround: s.turnaround,
        image: s.image,
        highlights_json: JSON.stringify(s.highlights),
        is_active: true,
        sort_order: idx + 1,
      })),
      prefer: 'return=minimal,resolution=ignore-duplicates',
    });
  }

  const galleryCount = await sbCount('gallery_items');
  if (galleryCount === 0) {
    await sbRest({
      method: 'POST',
      table: 'gallery_items',
      body: DEFAULT_GALLERY,
      prefer: 'return=minimal',
    });
  }

  const settingsCount = await sbCount('site_settings');
  if (settingsCount === 0) {
    await sbRest({
      method: 'POST',
      table: 'site_settings',
      body: Object.entries(DEFAULT_SITE_SETTINGS).map(([key, value]) => ({
        key,
        value: String(value),
      })),
      prefer: 'return=minimal,resolution=ignore-duplicates',
    });
  }
}

function seedSqliteIfNeeded() {
  runSqliteTransaction((db) => {
    const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
    if (userCount === 0) {
      const admin = getSeedAdminPayload();
      db.prepare(`
        INSERT INTO users (name, email, phone, address, city, password_hash, role, token_version)
        VALUES (?, ?, ?, ?, ?, ?, 'admin', 1)
      `).run(admin.name, admin.email, admin.phone, admin.address, admin.city, admin.password_hash);

      if (admin.usedRandomPassword) {
        console.warn(
          `[Sai Cool Works] Seeded initial SQLite admin user (${admin.email}) with a generated random password. Set SEED_ADMIN_PASSWORD in .env if resetting a fresh DB.`
        );
      }
    }

    const galleryCount = db.prepare('SELECT COUNT(*) AS count FROM gallery_items').get().count;
    if (galleryCount === 0) {
      const insertGallery = db.prepare(`
        INSERT INTO gallery_items (title, category, location, description, image_url, is_featured)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      for (const g of DEFAULT_GALLERY) {
        insertGallery.run(g.title, g.category, g.location, g.description, g.image_url, g.is_featured ? 1 : 0);
      }
    }

    const serviceCount = db.prepare('SELECT COUNT(*) AS count FROM services').get().count;
    if (serviceCount === 0) {
      const insertService = db.prepare(`
        INSERT INTO services (slug, name, short_desc, starting_price, turnaround, image, highlights_json, is_active, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
      `);
      DEFAULT_SERVICES.forEach((s, idx) => {
        insertService.run(
          s.slug,
          s.name,
          s.short_desc,
          s.starting_price,
          s.turnaround,
          s.image,
          JSON.stringify(s.highlights),
          idx + 1
        );
      });
    }

    const insertSetting = db.prepare(`INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)`);
    for (const [k, v] of Object.entries(DEFAULT_SITE_SETTINGS)) {
      insertSetting.run(k, String(v));
    }
  });
}

async function initDatabase() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    if (process.env.REQUIRE_SUPABASE === 'true' && !isUsingSupabase()) {
      throw new Error(
        'FATAL: REQUIRE_SUPABASE=true requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.'
      );
    }
    if (isUsingSupabase()) {
      await seedSupabaseIfNeeded();
      console.log(`[Sai Cool Works] Connected to Supabase Postgres (${getSupabaseEnv().url})`);
    } else {
      seedSqliteIfNeeded();
      console.warn(
        '[Sai Cool Works] SUPABASE_SERVICE_ROLE_KEY is not set in .env; using local SQLite fallback for backend writes.'
      );
    }
  })().catch((err) => {
    initPromise = null;
    throw err;
  });
  return initPromise;
}

// ---------- Settings ----------
async function getAllSettings() {
  await initDatabase();
  const obj = { ...DEFAULT_SITE_SETTINGS };
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      table: 'site_settings',
      params: [['select', 'key,value']],
    });
    for (const row of data || []) {
      obj[row.key] = row.value;
    }
    return obj;
  }
  const rows = getSqliteDb().prepare('SELECT key, value FROM site_settings').all();
  for (const row of rows) {
    obj[row.key] = row.value;
  }
  return obj;
}

async function upsertSettings(entries) {
  await initDatabase();
  if (!entries || entries.length === 0) return getAllSettings();
  if (isUsingSupabase()) {
    const payload = entries.map(([key, value]) => ({ key, value: String(value) }));
    await sbRest({
      method: 'POST',
      table: 'site_settings',
      params: [['on_conflict', 'key']],
      body: payload,
      prefer: 'resolution=merge-duplicates,return=minimal',
    });
    return getAllSettings();
  }
  runSqliteTransaction((db) => {
    const stmt = db.prepare(`
      INSERT INTO site_settings (key, value, updated_at)
      VALUES (?, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
    `);
    for (const [key, value] of entries) {
      stmt.run(key, String(value));
    }
  });
  return getAllSettings();
}

// ---------- Users ----------
async function findUserById(id) {
  await initDatabase();
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return null;
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      table: 'users',
      params: [['select', '*'], ['id', `eq.${numId}`], ['limit', '1']],
    });
    return data?.[0] || null;
  }
  return getSqliteDb().prepare('SELECT * FROM users WHERE id = ?').get(numId) || null;
}

async function findUserByEmail(email) {
  await initDatabase();
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return null;
  if (isUsingSupabase()) {
    const pattern = escapePostgrestIlike(normalized);
    const { data } = await sbRest({
      table: 'users',
      params: [['select', '*'], ['email', `ilike.${encodeURIComponent(pattern)}`]],
    });
    return (data || []).find((u) => String(u.email).toLowerCase() === normalized) || null;
  }
  return getSqliteDb().prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(normalized) || null;
}

async function createUser({ name, email, phone, address = '', city = 'Vijayawada', password_hash, role = 'customer', token_version = 1 }) {
  await initDatabase();
  const normalized = String(email || '').trim().toLowerCase();
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      method: 'POST',
      table: 'users',
      body: { name, email: normalized, phone, address, city, password_hash, role, token_version },
      prefer: 'return=representation',
    });
    return data?.[0] || null;
  }
  const db = getSqliteDb();
  const res = db
    .prepare(
      `INSERT INTO users (name, email, phone, address, city, password_hash, role, token_version) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(name, normalized, phone, address, city, password_hash, role, token_version);
  return db.prepare('SELECT * FROM users WHERE id = ?').get(res.lastInsertRowid) || null;
}

async function updateUserProfile(id, { name, phone, address, city, password_hash, bumpTokenVersion = false }) {
  await initDatabase();
  const existing = await findUserById(id);
  if (!existing) return null;

  const nextTv = bumpTokenVersion ? Number(existing.token_version || 1) + 1 : Number(existing.token_version || 1);
  if (isUsingSupabase()) {
    const patch = { name, phone, address, city, token_version: nextTv };
    if (password_hash) patch.password_hash = password_hash;
    const { data } = await sbRest({
      method: 'PATCH',
      table: 'users',
      params: [['id', `eq.${existing.id}`]],
      body: patch,
      prefer: 'return=representation',
    });
    return data?.[0] || null;
  }
  const db = getSqliteDb();
  if (password_hash) {
    db.prepare(`UPDATE users SET name = ?, phone = ?, address = ?, city = ?, password_hash = ?, token_version = ? WHERE id = ?`).run(
      name,
      phone,
      address,
      city,
      password_hash,
      nextTv,
      existing.id
    );
  } else {
    db.prepare(`UPDATE users SET name = ?, phone = ?, address = ?, city = ? WHERE id = ?`).run(
      name,
      phone,
      address,
      city,
      existing.id
    );
  }
  return findUserById(existing.id);
}

async function listCustomersWithBookingCounts() {
  await initDatabase();
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      table: 'users',
      params: [
        ['select', 'id,name,email,phone,address,city,role,created_at,bookings(count)'],
        ['order', 'role.asc,created_at.desc'],
      ],
    });
    return (data || []).map((row) => {
      const { bookings, ...rest } = row;
      return {
        ...rest,
        booking_count: Number(bookings?.[0]?.count || 0),
      };
    });
  }
  return getSqliteDb()
    .prepare(`
      SELECT u.id, u.name, u.email, u.phone, u.address, u.city, u.role, u.created_at,
             COUNT(b.id) AS booking_count
      FROM users u
      LEFT JOIN bookings b ON b.user_id = u.id
      GROUP BY u.id
      ORDER BY u.role ASC, u.created_at DESC
    `)
    .all();
}

async function updateCustomerAdmin(id, { name, phone, address, city, role, roleChanged }) {
  await initDatabase();
  const existing = await findUserById(id);
  if (!existing) return null;
  const nextTv = roleChanged ? Number(existing.token_version || 1) + 1 : Number(existing.token_version || 1);
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      method: 'PATCH',
      table: 'users',
      params: [['id', `eq.${existing.id}`]],
      body: { name, phone, address, city, role, token_version: nextTv },
      prefer: 'return=representation',
    });
    return data?.[0] || null;
  }
  getSqliteDb()
    .prepare(`UPDATE users SET name = ?, phone = ?, address = ?, city = ?, role = ?, token_version = ? WHERE id = ?`)
    .run(name, phone, address, city, role, nextTv, existing.id);
  return findUserById(existing.id);
}

async function deleteUserById(id) {
  await initDatabase();
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return false;
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      method: 'DELETE',
      table: 'users',
      params: [['id', `eq.${numId}`]],
      prefer: 'return=representation',
    });
    return Boolean(data && data.length > 0);
  }
  const info = getSqliteDb().prepare('DELETE FROM users WHERE id = ?').run(numId);
  return info.changes > 0;
}

// ---------- Services ----------
async function listServices({ activeOnly = false } = {}) {
  await initDatabase();
  if (isUsingSupabase()) {
    const params = [['select', '*'], ['order', 'sort_order.asc,id.asc']];
    if (activeOnly) params.push(['is_active', 'eq.true']);
    const { data } = await sbRest({ table: 'services', params });
    return (data || []).map(normalizeService);
  }
  const sql = activeOnly
    ? 'SELECT * FROM services WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'
    : 'SELECT * FROM services ORDER BY sort_order ASC, id ASC';
  return getSqliteDb().prepare(sql).all().map(normalizeService);
}

async function findServiceById(id) {
  await initDatabase();
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return null;
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      table: 'services',
      params: [['select', '*'], ['id', `eq.${numId}`], ['limit', '1']],
    });
    return normalizeService(data?.[0]);
  }
  return normalizeService(getSqliteDb().prepare('SELECT * FROM services WHERE id = ?').get(numId));
}

async function findServiceBySlug(slug) {
  await initDatabase();
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      table: 'services',
      params: [['select', 'id'], ['slug', `eq.${encodeURIComponent(slug)}`], ['limit', '1']],
    });
    return data?.[0] || null;
  }
  return getSqliteDb().prepare('SELECT id FROM services WHERE slug = ?').get(slug) || null;
}

async function findActiveServiceByName(name) {
  await initDatabase();
  const target = String(name || '').trim().toLowerCase();
  if (!target) return null;
  if (isUsingSupabase()) {
    const pattern = escapePostgrestIlike(target);
    const { data } = await sbRest({
      table: 'services',
      params: [
        ['select', 'name,starting_price'],
        ['is_active', 'eq.true'],
        ['name', `ilike.${encodeURIComponent(pattern)}`],
      ],
    });
    return (data || []).find((s) => String(s.name).toLowerCase() === target) || null;
  }
  return (
    getSqliteDb()
      .prepare('SELECT name, starting_price FROM services WHERE LOWER(name) = LOWER(?) AND is_active = 1')
      .get(target) || null
  );
}

async function createService({ slug, name, short_desc, starting_price, turnaround, image, highlights_json, is_active }) {
  await initDatabase();
  if (isUsingSupabase()) {
    const { data: maxRows } = await sbRest({
      table: 'services',
      params: [['select', 'sort_order'], ['order', 'sort_order.desc'], ['limit', '1']],
    });
    const maxSort = Number(maxRows?.[0]?.sort_order || 0);
    const { data } = await sbRest({
      method: 'POST',
      table: 'services',
      body: {
        slug,
        name,
        short_desc,
        starting_price,
        turnaround,
        image,
        highlights_json,
        is_active: Boolean(is_active),
        sort_order: maxSort + 1,
      },
      prefer: 'return=representation',
    });
    return normalizeService(data?.[0]);
  }
  const db = getSqliteDb();
  const maxSort = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM services').get().m;
  const res = db
    .prepare(
      `INSERT INTO services (slug, name, short_desc, starting_price, turnaround, image, highlights_json, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(slug, name, short_desc, starting_price, turnaround, image, highlights_json, is_active ? 1 : 0, maxSort + 1);
  return findServiceById(res.lastInsertRowid);
}

async function updateService(id, fields) {
  await initDatabase();
  const existing = await findServiceById(id);
  if (!existing) return null;
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      method: 'PATCH',
      table: 'services',
      params: [['id', `eq.${existing.id}`]],
      body: {
        ...fields,
        is_active: Boolean(fields.is_active),
      },
      prefer: 'return=representation',
    });
    return normalizeService(data?.[0]);
  }
  getSqliteDb()
    .prepare(`
      UPDATE services
      SET name = ?, short_desc = ?, starting_price = ?, turnaround = ?, image = ?, highlights_json = ?, is_active = ?, sort_order = ?
      WHERE id = ?
    `)
    .run(
      fields.name,
      fields.short_desc,
      fields.starting_price,
      fields.turnaround,
      fields.image,
      fields.highlights_json,
      fields.is_active ? 1 : 0,
      fields.sort_order,
      existing.id
    );
  return findServiceById(existing.id);
}

async function deleteService(id) {
  await initDatabase();
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return false;
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      method: 'DELETE',
      table: 'services',
      params: [['id', `eq.${numId}`]],
      prefer: 'return=representation',
    });
    return Boolean(data && data.length > 0);
  }
  return getSqliteDb().prepare('DELETE FROM services WHERE id = ?').run(numId).changes > 0;
}

// ---------- Gallery ----------
async function listGallery(category) {
  await initDatabase();
  if (isUsingSupabase()) {
    const params = [['select', '*'], ['order', 'id.desc']];
    if (category && category !== 'All') {
      params.push(['category', `eq.${encodeURIComponent(category)}`]);
    }
    const { data } = await sbRest({ table: 'gallery_items', params });
    return (data || []).map(normalizeGallery);
  }
  const db = getSqliteDb();
  const rows =
    category && category !== 'All'
      ? db.prepare('SELECT * FROM gallery_items WHERE category = ? ORDER BY id DESC').all(category)
      : db.prepare('SELECT * FROM gallery_items ORDER BY id DESC').all();
  return rows.map(normalizeGallery);
}

async function findGalleryById(id) {
  await initDatabase();
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return null;
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      table: 'gallery_items',
      params: [['select', '*'], ['id', `eq.${numId}`], ['limit', '1']],
    });
    return normalizeGallery(data?.[0]);
  }
  return normalizeGallery(getSqliteDb().prepare('SELECT * FROM gallery_items WHERE id = ?').get(numId));
}

async function createGalleryItem({ title, category, location, description, image_url }) {
  await initDatabase();
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      method: 'POST',
      table: 'gallery_items',
      body: { title, category, location, description, image_url, is_featured: true },
      prefer: 'return=representation',
    });
    return normalizeGallery(data?.[0]);
  }
  const db = getSqliteDb();
  const res = db
    .prepare(
      `INSERT INTO gallery_items (title, category, location, description, image_url, is_featured) VALUES (?, ?, ?, ?, ?, 1)`
    )
    .run(title, category, location, description, image_url);
  return findGalleryById(res.lastInsertRowid);
}

async function updateGalleryItem(id, { title, category, location, description, image_url }) {
  await initDatabase();
  const existing = await findGalleryById(id);
  if (!existing) return null;
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      method: 'PATCH',
      table: 'gallery_items',
      params: [['id', `eq.${existing.id}`]],
      body: { title, category, location, description, image_url },
      prefer: 'return=representation',
    });
    return normalizeGallery(data?.[0]);
  }
  getSqliteDb()
    .prepare(`UPDATE gallery_items SET title = ?, category = ?, location = ?, description = ?, image_url = ? WHERE id = ?`)
    .run(title, category, location, description, image_url, existing.id);
  return findGalleryById(existing.id);
}

async function deleteGalleryItem(id) {
  await initDatabase();
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return false;
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      method: 'DELETE',
      table: 'gallery_items',
      params: [['id', `eq.${numId}`]],
      prefer: 'return=representation',
    });
    return Boolean(data && data.length > 0);
  }
  return getSqliteDb().prepare('DELETE FROM gallery_items WHERE id = ?').run(numId).changes > 0;
}

// ---------- Bookings ----------
async function createBooking(fields) {
  await initDatabase();
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      method: 'POST',
      table: 'bookings',
      body: fields,
      prefer: 'return=representation',
    });
    return data?.[0] || null;
  }
  const db = getSqliteDb();
  const res = db
    .prepare(`
      INSERT INTO bookings (
        booking_code, user_id, customer_name, customer_phone, customer_email,
        customer_type, service_type, ac_type, brand, units_count,
        area, city, address, preferred_date, preferred_slot,
        issue_description, payment_method, payment_status, estimated_amount, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      fields.booking_code,
      fields.user_id,
      fields.customer_name,
      fields.customer_phone,
      fields.customer_email,
      fields.customer_type,
      fields.service_type,
      fields.ac_type,
      fields.brand,
      fields.units_count,
      fields.area,
      fields.city,
      fields.address,
      fields.preferred_date,
      fields.preferred_slot,
      fields.issue_description,
      fields.payment_method,
      fields.payment_status,
      fields.estimated_amount,
      fields.status
    );
  return findBookingById(res.lastInsertRowid);
}

async function findBookingById(id) {
  await initDatabase();
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return null;
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      table: 'bookings',
      params: [['select', '*'], ['id', `eq.${numId}`], ['limit', '1']],
    });
    return data?.[0] || null;
  }
  return getSqliteDb().prepare('SELECT * FROM bookings WHERE id = ?').get(numId) || null;
}

async function listBookingsByUserId(userId) {
  await initDatabase();
  const numId = Number(userId);
  if (!Number.isInteger(numId) || numId <= 0) return [];
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      table: 'bookings',
      params: [
        ['select', '*'],
        ['user_id', `eq.${numId}`],
        ['order', 'created_at.desc,id.desc'],
      ],
    });
    return data || [];
  }
  return getSqliteDb()
    .prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC, id DESC')
    .all(numId);
}

async function findBookingByCodeAndPhone(code, phone) {
  await initDatabase();
  const normalizedCode = String(code || '').trim().toUpperCase();
  const normalizedPhone = String(phone || '').trim();
  if (!normalizedCode || !normalizedPhone) return null;
  const cols =
    'booking_code,customer_type,service_type,ac_type,brand,units_count,area,city,preferred_date,preferred_slot,payment_method,payment_status,estimated_amount,status,assigned_technician,created_at,updated_at';
  if (isUsingSupabase()) {
    const pattern = escapePostgrestIlike(normalizedCode);
    const { data } = await sbRest({
      table: 'bookings',
      params: [
        ['select', cols],
        ['booking_code', `ilike.${encodeURIComponent(pattern)}`],
        ['customer_phone', `eq.${encodeURIComponent(normalizedPhone)}`],
      ],
    });
    return (data || []).find((b) => String(b.booking_code).toUpperCase() === normalizedCode) || null;
  }
  return (
    getSqliteDb()
      .prepare(`
        SELECT booking_code, customer_type, service_type, ac_type, brand, units_count,
               area, city, preferred_date, preferred_slot, payment_method, payment_status,
               estimated_amount, status, assigned_technician, created_at, updated_at
        FROM bookings
        WHERE UPPER(booking_code) = ? AND customer_phone = ?
      `)
      .get(normalizedCode, normalizedPhone) || null
  );
}

async function listAdminBookings({ status, search }) {
  await initDatabase();
  if (isUsingSupabase()) {
    const params = [['select', '*'], ['order', 'created_at.desc,id.desc']];
    if (status && status !== 'All') {
      params.push(['status', `eq.${encodeURIComponent(String(status))}`]);
    }
    const cleanSearch = sanitizePostgrestSearch(search);
    if (cleanSearch) {
      const enc = encodeURIComponent(cleanSearch);
      params.push([
        'or',
        `(booking_code.ilike.*${enc}*,customer_name.ilike.*${enc}*,customer_phone.ilike.*${enc}*,area.ilike.*${enc}*,city.ilike.*${enc}*,service_type.ilike.*${enc}*)`,
      ]);
    }
    const { data } = await sbRest({ table: 'bookings', params });
    return data || [];
  }

  let sql = 'SELECT * FROM bookings WHERE 1=1';
  const sqlParams = [];
  if (status && status !== 'All') {
    sql += ' AND status = ?';
    sqlParams.push(String(status));
  }
  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    sql +=
      ' AND (booking_code LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ? OR area LIKE ? OR city LIKE ? OR service_type LIKE ?)';
    sqlParams.push(term, term, term, term, term, term);
  }
  sql += ' ORDER BY created_at DESC, id DESC';
  return getSqliteDb().prepare(sql).all(...sqlParams);
}

async function updateBooking(id, fields) {
  await initDatabase();
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return null;
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      method: 'PATCH',
      table: 'bookings',
      params: [['id', `eq.${numId}`]],
      body: fields,
      prefer: 'return=representation',
    });
    return data?.[0] || null;
  }
  const db = getSqliteDb();
  const keys = Object.keys(fields);
  const setSql = keys.map((k) => `${k} = ?`).join(', ');
  const values = keys.map((k) => fields[k]);
  db.prepare(`UPDATE bookings SET ${setSql}, updated_at = datetime('now') WHERE id = ?`).run(...values, numId);
  return findBookingById(numId);
}

async function deleteBookingById(id) {
  await initDatabase();
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return false;
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      method: 'DELETE',
      table: 'bookings',
      params: [['id', `eq.${numId}`]],
      prefer: 'return=representation',
    });
    return Boolean(data && data.length > 0);
  }
  return getSqliteDb().prepare('DELETE FROM bookings WHERE id = ?').run(numId).changes > 0;
}

// ---------- Email Notifications ----------
async function logEmailNotification({
  booking_id = null,
  recipient_email,
  recipient_type = 'admin',
  subject,
  body_preview,
  status = 'simulated_logged',
  error_message = '',
}) {
  await initDatabase();
  if (isUsingSupabase()) {
    await sbRest({
      method: 'POST',
      table: 'email_notifications',
      body: {
        booking_id: booking_id || null,
        recipient_email,
        recipient_type,
        subject,
        body_preview,
        status,
        error_message,
      },
      prefer: 'return=minimal',
    });
    return;
  }
  getSqliteDb()
    .prepare(`
      INSERT INTO email_notifications (booking_id, recipient_email, recipient_type, subject, body_preview, status, error_message)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(booking_id || null, recipient_email, recipient_type, subject, body_preview, status, error_message);
}

async function listNotifications(type, limit = 150) {
  await initDatabase();
  if (isUsingSupabase()) {
    const params = [
      ['select', '*,bookings(booking_code)'],
      ['order', 'created_at.desc,id.desc'],
      ['limit', String(limit)],
    ];
    if (type && ['admin', 'customer'].includes(String(type))) {
      params.push(['recipient_type', `eq.${String(type)}`]);
    }
    const { data } = await sbRest({ table: 'email_notifications', params });
    return (data || []).map((row) => {
      const { bookings, ...rest } = row;
      return {
        ...rest,
        booking_code: bookings?.booking_code || null,
      };
    });
  }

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
  sql += ` ORDER BY e.created_at DESC, e.id DESC LIMIT ${Number(limit) || 150}`;
  return getSqliteDb().prepare(sql).all(...params);
}

// ---------- Contact Messages ----------
async function createContactMessage({ name, phone, email = '', area = 'Vijayawada', subject, message }) {
  await initDatabase();
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      method: 'POST',
      table: 'contact_messages',
      body: { name, phone, email, area, subject, message, status: 'Unread' },
      prefer: 'return=representation',
    });
    return data?.[0] || null;
  }
  const db = getSqliteDb();
  const res = db
    .prepare(`INSERT INTO contact_messages (name, phone, email, area, subject, message, status) VALUES (?, ?, ?, ?, ?, ?, 'Unread')`)
    .run(name, phone, email, area, subject, message);
  return db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(res.lastInsertRowid) || null;
}

async function listContactMessages() {
  await initDatabase();
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      table: 'contact_messages',
      params: [['select', '*'], ['order', 'created_at.desc,id.desc']],
    });
    return data || [];
  }
  return getSqliteDb().prepare('SELECT * FROM contact_messages ORDER BY created_at DESC, id DESC').all();
}

async function updateContactMessageStatus(id, status) {
  await initDatabase();
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return null;
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      method: 'PATCH',
      table: 'contact_messages',
      params: [['id', `eq.${numId}`]],
      body: { status },
      prefer: 'return=representation',
    });
    return data?.[0] || null;
  }
  const db = getSqliteDb();
  const info = db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(status, numId);
  if (info.changes === 0) return null;
  return db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(numId) || null;
}

async function deleteContactMessage(id) {
  await initDatabase();
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return false;
  if (isUsingSupabase()) {
    const { data } = await sbRest({
      method: 'DELETE',
      table: 'contact_messages',
      params: [['id', `eq.${numId}`]],
      prefer: 'return=representation',
    });
    return Boolean(data && data.length > 0);
  }
  return getSqliteDb().prepare('DELETE FROM contact_messages WHERE id = ?').run(numId).changes > 0;
}

// ---------- Overview Counts ----------
async function getAdminOverviewCounts() {
  await initDatabase();
  if (isUsingSupabase()) {
    const [
      totalBookings,
      pendingBookings,
      completedBookings,
      emergencyBookings,
      totalCustomers,
      totalEmails,
      unreadMessages,
      revenueRows,
      totalServices,
    ] = await Promise.all([
      sbCount('bookings'),
      sbCount('bookings', [
        ['status', `in.(${['Pending', 'Confirmed', 'Technician Assigned', 'In Progress'].map(encodeURIComponent).join(',')})`],
      ]),
      sbCount('bookings', [['status', 'eq.Completed']]),
      sbCount('bookings', [
        ['preferred_slot', 'ilike.*Emergency*'],
        ['status', 'not.in.(Completed,Cancelled)'],
      ]),
      sbCount('users', [['role', 'eq.customer']]),
      sbCount('email_notifications'),
      sbCount('contact_messages', [['status', 'eq.Unread']]),
      sbRest({
        table: 'bookings',
        params: [['select', 'estimated_amount'], ['status', 'neq.Cancelled']],
      }),
      sbCount('services'),
    ]);

    const estimatedRevenue = (revenueRows.data || []).reduce(
      (sum, row) => sum + Number(row.estimated_amount || 0),
      0
    );

    return {
      totalBookings,
      pendingBookings,
      completedBookings,
      emergencyBookings,
      totalCustomers,
      totalEmails,
      unreadMessages,
      estimatedRevenue,
      totalServices,
    };
  }

  const db = getSqliteDb();
  return {
    totalBookings: db.prepare('SELECT COUNT(*) AS count FROM bookings').get().count,
    pendingBookings: db
      .prepare("SELECT COUNT(*) AS count FROM bookings WHERE status IN ('Pending', 'Confirmed', 'Technician Assigned', 'In Progress')")
      .get().count,
    completedBookings: db.prepare("SELECT COUNT(*) AS count FROM bookings WHERE status = 'Completed'").get().count,
    emergencyBookings: db
      .prepare("SELECT COUNT(*) AS count FROM bookings WHERE preferred_slot LIKE '%Emergency%' AND status != 'Completed' AND status != 'Cancelled'")
      .get().count,
    totalCustomers: db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'customer'").get().count,
    totalEmails: db.prepare('SELECT COUNT(*) AS count FROM email_notifications').get().count,
    unreadMessages: db.prepare("SELECT COUNT(*) AS count FROM contact_messages WHERE status = 'Unread'").get().count,
    estimatedRevenue: db.prepare("SELECT COALESCE(SUM(estimated_amount), 0) AS total FROM bookings WHERE status != 'Cancelled'").get().total,
    totalServices: db.prepare('SELECT COUNT(*) AS count FROM services').get().count,
  };
}

module.exports = {
  initDatabase,
  isUsingSupabase,
  getDbStatus,
  getAllSettings,
  upsertSettings,
  findUserById,
  findUserByEmail,
  createUser,
  updateUserProfile,
  listCustomersWithBookingCounts,
  updateCustomerAdmin,
  deleteUserById,
  listServices,
  findServiceById,
  findServiceBySlug,
  findActiveServiceByName,
  createService,
  updateService,
  deleteService,
  listGallery,
  findGalleryById,
  createGalleryItem,
  updateGalleryItem,
  deleteGalleryItem,
  createBooking,
  findBookingById,
  listBookingsByUserId,
  findBookingByCodeAndPhone,
  listAdminBookings,
  updateBooking,
  deleteBookingById,
  logEmailNotification,
  listNotifications,
  createContactMessage,
  listContactMessages,
  updateContactMessageStatus,
  deleteContactMessage,
  getAdminOverviewCounts,
};
