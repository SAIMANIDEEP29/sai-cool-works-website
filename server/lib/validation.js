const net = require('node:net');

const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Technician Assigned', 'In Progress', 'Completed', 'Cancelled'];
const PAYMENT_METHODS = ['UPI', 'Cash'];
const PAYMENT_STATUSES = ['Pending', 'Paid'];
const CUSTOMER_TYPES = ['Residential', 'Commercial'];
const USER_ROLES = ['customer', 'admin'];
const GALLERY_CATEGORIES = ['Installation', 'Servicing', 'Gas Filling', 'Board Repair', 'Repair'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[0-9+\-\s()]{7,18}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidEmail(val) {
  return typeof val === 'string' && EMAIL_RE.test(val.trim()) && val.trim().length <= 160;
}

function isValidPhone(val) {
  if (typeof val !== 'string') return false;
  const digits = val.replace(/\D/g, '');
  return PHONE_RE.test(val.trim()) && digits.length >= 10 && digits.length <= 15;
}

function isValidDateStr(val) {
  if (typeof val !== 'string' || !DATE_RE.test(val.trim())) return false;
  const d = new Date(`${val.trim()}T00:00:00Z`);
  return !Number.isNaN(d.getTime());
}

function isSafeImageUrl(val) {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (trimmed.startsWith('/images/') && !trimmed.includes('..')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isPrivateOrLoopbackHost(hostname) {
  const host = String(hostname || '').trim().toLowerCase();
  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return true;
  const ipType = net.isIP(host);
  if (ipType === 4) {
    const [a, b] = host.split('.').map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  if (ipType === 6) {
    if (host === '::1' || host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')) return true;
  }
  return false;
}

function isValidSmtpHost(val) {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > 253) return false;
  if (isPrivateOrLoopbackHost(trimmed)) return false;
  return /^[a-zA-Z0-9.-]+$/.test(trimmed);
}

function parseNonNegativeInt(val, fallback) {
  if (val === undefined || val === null || val === '') return fallback;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num);
}

function clampText(val, maxLen = 500) {
  return String(val ?? '').trim().slice(0, maxLen);
}

module.exports = {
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
};
