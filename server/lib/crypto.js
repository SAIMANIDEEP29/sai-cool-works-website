const crypto = require('node:crypto');

function getEncryptionKey() {
  const source = process.env.SETTINGS_ENCRYPTION_KEY || process.env.JWT_SECRET;
  if (!source || source.length < 32) {
    throw new Error('JWT_SECRET (or SETTINGS_ENCRYPTION_KEY) must be at least 32 characters.');
  }
  return crypto.scryptSync(source, 'sai-cool-works-settings-salt-v1', 32);
}

function encryptSecret(plaintext) {
  if (!plaintext) return '';
  if (String(plaintext).startsWith('enc:v1:')) return String(plaintext);
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptSecret(storedValue) {
  if (!storedValue) return '';
  const raw = String(storedValue);
  if (!raw.startsWith('enc:v1:')) {
    // Legacy plaintext value stored prior to encryption migration
    return raw;
  }
  try {
    const parts = raw.split(':');
    if (parts.length !== 5) return '';
    const [, , ivHex, tagHex, dataHex] = parts;
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}

function generateBookingCode() {
  const year = new Date().getFullYear();
  const token = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `SCW-${year}-${token}`;
}

module.exports = {
  encryptSecret,
  decryptSecret,
  generateBookingCode,
};
