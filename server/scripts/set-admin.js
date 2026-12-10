require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../db');

async function main() {
  const newPassword = process.argv[2] || process.env.SEED_ADMIN_PASSWORD;
  if (!newPassword || String(newPassword).length < 6) {
    console.error('Usage: npm run admin:set-password -- <new-password-min-6-chars>');
    process.exit(1);
  }

  await db.initDatabase();
  const ownerEmail = (process.env.OWNER_EMAIL || 'Pagadalasairam013@gmail.com').trim().toLowerCase();
  const hash = await bcrypt.hash(String(newPassword), 10);

  const existing = await db.findUserByEmail(ownerEmail);
  if (existing) {
    await db.updateUserProfile(existing.id, {
      name: existing.name,
      phone: existing.phone,
      address: existing.address,
      city: existing.city,
      password_hash: hash,
      bumpTokenVersion: true,
    });
    if (existing.role !== 'admin') {
      await db.updateCustomerAdmin(existing.id, {
        name: existing.name,
        phone: existing.phone,
        address: existing.address,
        city: existing.city,
        role: 'admin',
        roleChanged: true,
      });
    }
    console.log(`Updated admin password for ${ownerEmail} in ${db.getDbStatus().provider}.`);
  } else {
    await db.createUser({
      name: process.env.OWNER_NAME || 'Sai Ram',
      email: ownerEmail,
      phone: process.env.BUSINESS_PHONE || '9492085633',
      address: 'Darsipeta, Patamata',
      city: 'Vijayawada',
      password_hash: hash,
      role: 'admin',
      token_version: 1,
    });
    console.log(`Created admin user ${ownerEmail} in ${db.getDbStatus().provider}.`);
  }
}

main().catch((err) => {
  console.error('Failed to update admin password:', err);
  process.exit(1);
});
