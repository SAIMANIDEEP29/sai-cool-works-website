const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'saicoolworks.db');
const db = new DatabaseSync(dbPath);

db.exec(`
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
`);

// Safe column migration for existing DBs
const notifCols = db.prepare('PRAGMA table_info(email_notifications)').all();
if (!notifCols.some((c) => c.name === 'recipient_type')) {
  db.exec(`ALTER TABLE email_notifications ADD COLUMN recipient_type TEXT NOT NULL DEFAULT 'admin'`);
}

const DEFAULT_SERVICES = [
  {
    slug: 'ac-repair',
    name: 'AC Repair',
    short_desc: 'Fast 24/7 fault diagnosis for no-cooling, compressor tripping, fan & thermostat issues.',
    starting_price: 499,
    turnaround: '24/7 Emergency & Scheduled',
    image: '/images/hero-ac.jpg',
    highlights: [
      'Low / zero cooling troubleshooting & thermostat calibration',
      'Capacitor, fan motor, relay & temperature sensor replacement',
      'Abnormal noise, vibration & foul odor resolution',
      'Supports Split, Window, Cassette & Inverter ACs',
    ],
  },
  {
    slug: 'ac-installation',
    name: 'AC Installation',
    short_desc: 'Precision Split, Window, Cassette & Tower AC installation with heavy-duty mounting.',
    starting_price: 1499,
    turnaround: 'Same-day scheduled setup',
    image: '/images/gallery-install.jpg',
    highlights: [
      'Laser-leveled indoor unit mounting & outdoor bracket setup',
      'Insulated copper pipe flaring, brazing & electrical wiring',
      'Mandatory vacuum pump pressure testing before gas release',
      'Clean finish for homes, offices & commercial spaces',
    ],
  },
  {
    slug: 'ac-uninstallation',
    name: 'AC Uninstallation & Shifting',
    short_desc: 'Safe refrigerant pump-down, careful dismantling & complete AC relocation.',
    starting_price: 799,
    turnaround: 'Same-day shifting support',
    image: '/images/gallery-install.jpg',
    highlights: [
      'Refrigerant gas lock-in (pump-down) without gas loss',
      'Safe removal of indoor, outdoor unit & copper lines',
      'Careful packing & re-installation at your new location',
      'Full pressure and cooling check after shifting',
    ],
  },
  {
    slug: 'ac-servicing',
    name: 'AC Servicing',
    short_desc: '360° foam-jet deep wash for maximum cooling efficiency and lower electricity bills.',
    starting_price: 599,
    turnaround: '45 mins per unit',
    image: '/images/gallery-servicing.jpg',
    highlights: [
      'Mess-free waterproof wash jacket protection for walls',
      'High-pressure jet wash of evaporator coils & blower wheel',
      'Outdoor condenser fin wash & anti-bacterial filter sanitization',
      'Airflow, amp-draw & drain pipe pressure check included',
    ],
  },
  {
    slug: 'gas-filling',
    name: 'Gas Filling',
    short_desc: 'Complete leak detection, nitrogen pressure test, vacuuming & genuine refrigerant refill.',
    starting_price: 2499,
    turnaround: '60–90 mins complete job',
    image: '/images/gallery-gas-pcb.jpg',
    highlights: [
      'R32, R410A & R22 pure refrigerant top-up or full recharge',
      'Nitrogen leak testing & flare nut / copper joint sealing',
      'Digital manifold gauge pressure balancing & sub-cooling check',
      'Prevents compressor overheating & boosts cooling speed',
    ],
  },
  {
    slug: 'board-repair',
    name: 'Board Repair',
    short_desc: 'Expert Inverter & Non-Inverter AC PCB circuit board diagnostics & chip-level repair.',
    starting_price: 1499,
    turnaround: 'Same-day / 24h turnaround',
    image: '/images/gallery-gas-pcb.jpg',
    highlights: [
      'Indoor & outdoor inverter PCB component-level diagnostics',
      'Error code fixes (E1, E5, E6, U4, CH, F1 & communication faults)',
      'IPM module, SMPS IC, relay, capacitor & thermistor replacement',
      'Saves up to 65% compared to buying a brand-new OEM board',
    ],
  },
  {
    slug: 'water-leakage',
    name: 'Water Leakage & Drain Fix',
    short_desc: 'Complete indoor water dripping repair, drain tray cleaning & line unclogging.',
    starting_price: 499,
    turnaround: 'Quick 45-min fix',
    image: '/images/gallery-servicing.jpg',
    highlights: [
      'High-pressure drain line flushing & fungus/sludge removal',
      'Indoor unit tilt & spirit-level alignment check',
      'Damaged drain pipe, insulation & condensate pump repair',
      'Ice formation on coil & suction line troubleshooting',
    ],
  },
  {
    slug: 'copper-piping',
    name: 'Copper Piping & Cabling',
    short_desc: 'Concealed & open insulated copper piping, drain routing & power cabling.',
    starting_price: 1299,
    turnaround: 'Custom site measurement',
    image: '/images/gallery-install.jpg',
    highlights: [
      'Heavy-gauge pure copper tubing with nitrile foam insulation',
      'Concealed wall-chasing piping for new homes & renovations',
      'Communication & 3/4-core copper power cable laying',
      'Nitrogen pressure-hold testing prior to wall plastering',
    ],
  },
  {
    slug: 'compressor-overhaul',
    name: 'Compressor & Motor Service',
    short_desc: 'Rotary/Inverter compressor testing, fan motor replacement & system flushing.',
    starting_price: 1999,
    turnaround: 'Scheduled specialist job',
    image: '/images/gallery-gas-pcb.jpg',
    highlights: [
      'Winding resistance, amp draw & compression ratio testing',
      'Indoor blower motor & outdoor condenser fan motor replacement',
      'System nitrogen flushing, capillary cleaning & drier replacement',
      'Restores cooling on older Split, Window & Commercial units',
    ],
  },
  {
    slug: 'thermostat-stabilizer',
    name: 'Thermostat, Sensor & Stabilizer Setup',
    short_desc: 'AC voltage stabilizer installation, smart thermostat setup & coil sensor replacement.',
    starting_price: 499,
    turnaround: '45 mins per unit',
    image: '/images/hero-ac.jpg',
    highlights: [
      'Digital wall stabilizer mounting & MCB power point check',
      'Room & evaporator coil thermistor sensor calibration',
      'Swing louver motor & remote receiver sensor replacement',
      'Surge protection inspection for inverter AC units',
    ],
  },
  {
    slug: 'commercial-amc',
    name: 'Commercial AC & AMC Plans',
    short_desc: 'Preventative Annual Maintenance Contracts for offices, hotels, clinics & showrooms.',
    starting_price: 2999,
    turnaround: 'Priority 24/7 Commercial SLA',
    image: '/images/hero-ac.jpg',
    highlights: [
      'Quarterly foam-jet servicing & pre-summer health audits',
      'Cassette, Tower, Ductable & Multi-Split VRF/VRV support',
      'Priority 24/7 emergency breakdown attendance across AP',
      'Dedicated billing & service logs via Cash or UPI',
    ],
  },
  {
    slug: 'other-service',
    name: 'Other AC Service',
    short_desc: 'Custom AC inspection, multi-unit dismantling, noise insulation, or specialized requests.',
    starting_price: 499,
    turnaround: '24/7 Custom Support',
    image: '/images/hero-ac.jpg',
    highlights: [
      'Pre-purchase AC condition inspection & cooling audit',
      'Outdoor condenser stand reinforcement & relocation',
      'Duct cleaning, odor treatment & specialized HVAC tasks',
      'Tailored quote after on-site inspection',
    ],
  },
];

const DEFAULT_SITE_SETTINGS = {
  business_name: 'Sai Cool Works',
  tagline: 'AC Repair & Maintenance Services',
  owner_name: 'Sai Ram',
  phone: '9492085633',
  email: 'Pagadalasairam013@gmail.com',
  location: 'Darsipeta, Patamata, Vijayawada',
  full_address: 'Darsipeta, Patamata, Vijayawada, Andhra Pradesh - 520010',
  coverage: 'Across Andhra Pradesh',
  upi_id: '9492085633@ybl',
  hero_title: 'Fast, Reliable AC Repair & Cooling Care Anytime, 24/7',
  hero_subtitle:
    'Sai Cool Works (led by Sai Ram from Darsipeta, Patamata, Vijayawada) delivers expert AC repair, installation, foam-jet servicing, gas filling, and inverter PCB board repairs for homes & businesses across Andhra Pradesh.',
  smtp_host: process.env.SMTP_HOST || 'smtp.gmail.com',
  smtp_port: process.env.SMTP_PORT || '587',
  smtp_user: process.env.SMTP_USER || '',
  smtp_pass: process.env.SMTP_PASS || '',
};

function seedInitialData() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount === 0) {
    const adminHash = bcrypt.hashSync('SaiCoolAdmin@2026', 10);
    const customerHash = bcrypt.hashSync('Customer@123', 10);

    const insertUser = db.prepare(`
      INSERT INTO users (name, email, phone, address, city, password_hash, role)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertUser.run(
      'Sai Ram',
      'Pagadalasairam013@gmail.com',
      '9492085633',
      'Darsipeta, Patamata',
      'Vijayawada',
      adminHash,
      'admin'
    );

    const cust1 = insertUser.run(
      'Ravi Kumar',
      'ravi.vja@example.com',
      '9848012345',
      'Door No 12-4-56, Patamata Lanka',
      'Vijayawada',
      customerHash,
      'customer'
    );

    const cust2 = insertUser.run(
      'Lakshmi Narayana',
      'lakshmi.gnt@example.com',
      '9849123456',
      'Brodipet 4th Lane, Near Park',
      'Guntur',
      customerHash,
      'customer'
    );

    const insertBooking = db.prepare(`
      INSERT INTO bookings (
        booking_code, user_id, customer_name, customer_phone, customer_email,
        customer_type, service_type, ac_type, brand, units_count,
        area, city, address, preferred_date, preferred_slot,
        issue_description, payment_method, payment_status, estimated_amount,
        status, assigned_technician, admin_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const b1 = insertBooking.run(
      'SCW-2026-1001',
      cust1.lastInsertRowid,
      'Ravi Kumar',
      '9848012345',
      'ravi.vja@example.com',
      'Residential',
      'AC Servicing',
      'Split AC',
      'Daikin',
      2,
      'Patamata',
      'Vijayawada',
      'Door No 12-4-56, Patamata Lanka, Vijayawada',
      '2026-12-10',
      'Morning (8 AM - 12 PM)',
      'Annual foam-jet deep cleaning for 2 bedroom split units before summer.',
      'UPI',
      'Paid',
      1198,
      'Completed',
      'Sai Ram & Team',
      'Both indoor and outdoor coils washed; cooling delta verified at 11°C.'
    );

    const b2 = insertBooking.run(
      'SCW-2026-1002',
      cust1.lastInsertRowid,
      'Ravi Kumar',
      '9848012345',
      'ravi.vja@example.com',
      'Residential',
      'Gas Filling',
      'Split AC',
      'LG',
      1,
      'Benz Circle',
      'Vijayawada',
      'Flat 302, Sai Residency, Benz Circle, Vijayawada',
      '2026-12-11',
      'Afternoon (12 PM - 4 PM)',
      'Low cooling and ice formation on suction line. Suspected R32 gas leak.',
      'Cash',
      'Pending',
      2499,
      'Technician Assigned',
      'Mahesh (Senior HVAC Tech)',
      'Carry nitrogen cylinder, flare nut kit, and R32 refrigerant.'
    );

    const b3 = insertBooking.run(
      'SCW-2026-1003',
      cust2.lastInsertRowid,
      'Lakshmi Narayana',
      '9849123456',
      'lakshmi.gnt@example.com',
      'Commercial',
      'Board Repair',
      'Cassette AC',
      'Blue Star',
      1,
      'Brodipet',
      'Guntur',
      'Sri Venkateswara Diagnostics, Brodipet 4th Lane, Guntur',
      '2026-12-09',
      'Immediate 24/7 Emergency',
      'Inverter outdoor PCB showing communication error E6; clinic reception AC down.',
      'UPI',
      'Pending',
      1899,
      'In Progress',
      'Sai Ram',
      'Inspecting IPM module and SMPS section on outdoor board.'
    );

    const b4 = insertBooking.run(
      'SCW-2026-1004',
      null,
      'Srinivas Rao',
      '9989054321',
      'srinivas.vizag@example.com',
      'Commercial',
      'AC Installation',
      'Split AC',
      'Voltas',
      4,
      'MVP Colony',
      'Visakhapatnam',
      'TechPark Floor 2, Sector 4, MVP Colony, Visakhapatnam',
      '2026-12-12',
      'Morning (8 AM - 12 PM)',
      'New office fit-out requiring 4 split AC installations with concealed copper piping.',
      'UPI',
      'Pending',
      5996,
      'Confirmed',
      'AP Commercial Crew',
      'Confirmed 18ft copper pipe per unit; vacuum pump test scheduled.'
    );

    const insertEmail = db.prepare(`
      INSERT INTO email_notifications (booking_id, recipient_email, recipient_type, subject, body_preview, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertEmail.run(
      b2.lastInsertRowid,
      'Pagadalasairam013@gmail.com',
      'admin',
      '[New Booking SCW-2026-1002] Gas Filling - Benz Circle, Vijayawada',
      'Customer: Ravi Kumar (9848012345) | Service: Gas Filling (LG Split AC) | Slot: Afternoon (12 PM - 4 PM) | Payment: Cash',
      'simulated_logged'
    );
    insertEmail.run(
      b2.lastInsertRowid,
      'ravi.vja@example.com',
      'customer',
      'Booking Confirmed: SCW-2026-1002 | Sai Cool Works',
      'Hi Ravi Kumar, your Gas Filling booking (SCW-2026-1002) is received.',
      'simulated_logged'
    );
    insertEmail.run(
      b3.lastInsertRowid,
      'Pagadalasairam013@gmail.com',
      'admin',
      '[24/7 EMERGENCY SCW-2026-1003] Board Repair - Brodipet, Guntur',
      'Customer: Lakshmi Narayana (9849123456) | Commercial Cassette AC (Blue Star) | Immediate 24/7 Dispatch',
      'simulated_logged'
    );
    insertEmail.run(
      b4.lastInsertRowid,
      'Pagadalasairam013@gmail.com',
      'admin',
      '[New Booking SCW-2026-1004] AC Installation - MVP Colony, Visakhapatnam',
      'Customer: Srinivas Rao (9989054321) | 4x Voltas Split AC Installation | Payment: UPI',
      'simulated_logged'
    );
  }

  const galleryCount = db.prepare('SELECT COUNT(*) AS count FROM gallery_items').get().count;
  if (galleryCount === 0) {
    const insertGallery = db.prepare(`
      INSERT INTO gallery_items (title, category, location, description, image_url, is_featured)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertGallery.run(
      'Precision Split AC Installation & Concealed Piping',
      'Installation',
      'Patamata, Vijayawada',
      'Zero-vibration wall mounting, level calibration, insulated copper line routing, and vacuum leak testing for a 1.5 Ton Inverter Split AC.',
      '/images/gallery-install.jpg',
      1
    );
    insertGallery.run(
      '360° Foam-Jet Deep AC Servicing',
      'Servicing',
      'Benz Circle, Vijayawada',
      'Mess-free waterproof wash jacket cleaning of evaporator coils, drain tray, blower wheel, and outdoor condenser fins.',
      '/images/gallery-servicing.jpg',
      1
    );
    insertGallery.run(
      'Refrigerant Gas Refilling & PCB Diagnostics',
      'Gas Filling',
      'Darsipeta, Vijayawada',
      'Digital manifold pressure balancing (R32 / R410A / R22) combined with inverter PCB board component-level fault testing.',
      '/images/gallery-gas-pcb.jpg',
      1
    );
    insertGallery.run(
      'Inverter AC PCB Board Component Repair',
      'Board Repair',
      'Auto Nagar, Vijayawada',
      'Complete chip-level diagnostics, relay replacement, surge protection repair, and sensor calibration for Daikin, LG, and Voltas boards.',
      '/images/gallery-gas-pcb.jpg',
      1
    );
    insertGallery.run(
      '24/7 Emergency Cooling Restoration',
      'Repair',
      'Guntur & Mangalagiri',
      'Rapid night-shift troubleshooting for compressor tripping, water leakage, and sudden cooling loss across residential and commercial sites.',
      '/images/hero-ac.jpg',
      1
    );
  }

  const msgCount = db.prepare('SELECT COUNT(*) AS count FROM contact_messages').get().count;
  if (msgCount === 0) {
    db.prepare(`
      INSERT INTO contact_messages (name, phone, email, area, subject, message, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      'Anand Babu',
      '9701122334',
      'anand.hotel@example.com',
      'Governorpet, Vijayawada',
      'Annual Maintenance Contract (AMC) for 12 Hotel ACs',
      'Looking for quarterly servicing & 24/7 priority breakdown support for 12 split ACs in our boutique hotel near Besant Road.',
      'Unread'
    );
  }

  const serviceCount = db.prepare('SELECT COUNT(*) AS count FROM services').get().count;
  if (serviceCount === 0) {
    const insertService = db.prepare(`
      INSERT INTO services (slug, name, short_desc, starting_price, turnaround, image, highlights_json, is_active, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    DEFAULT_SERVICES.forEach((s, idx) => {
      insertService.run(s.slug, s.name, s.short_desc, s.starting_price, s.turnaround, s.image, JSON.stringify(s.highlights), idx + 1);
    });
  }

  const insertSetting = db.prepare(`
    INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)
  `);
  for (const [k, v] of Object.entries(DEFAULT_SITE_SETTINGS)) {
    insertSetting.run(k, String(v));
  }
}

seedInitialData();

function getAllSettings() {
  const rows = db.prepare('SELECT key, value FROM site_settings').all();
  const obj = { ...DEFAULT_SITE_SETTINGS };
  for (const row of rows) {
    obj[row.key] = row.value;
  }
  return obj;
}

module.exports = db;
module.exports.getAllSettings = getAllSettings;
