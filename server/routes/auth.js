const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { signToken, setAuthCookie, clearAuthCookie, getSafeUser, requireAuth } = require('../auth');
const { createRateLimiter } = require('../middleware/rateLimit');
const { isValidEmail, isValidPhone, clampText } = require('../lib/validation');

const router = express.Router();

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const { name, email, phone, password, address = '', city = 'Vijayawada' } = req.body || {};
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ error: 'Name, email, phone, and password are required.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }
    if (String(password).length < 6 || String(password).length > 128) {
      return res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await db.findUserByEmail(normalizedEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await db.createUser({
      name: clampText(name, 100),
      email: normalizedEmail,
      phone: clampText(phone, 25),
      address: clampText(address, 250),
      city: clampText(city, 80),
      password_hash: passwordHash,
      role: 'customer',
      token_version: 1,
    });

    const token = signToken(user);
    setAuthCookie(res, token);
    res.status(201).json({ token, user: getSafeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await db.findUserByEmail(normalizedEmail);
    const matches = user ? await bcrypt.compare(String(password), user.password_hash) : false;

    if (!user || !matches) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    setAuthCookie(res, token);
    res.json({ token, user: getSafeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const { name, phone, address, city, newPassword } = req.body || {};
    if (!name || !phone) {
      return res.status(400).json({ error: 'Name and phone are required.' });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }

    let passwordHash = null;
    const changingPassword = Boolean(newPassword && String(newPassword).length > 0);
    if (changingPassword) {
      if (String(newPassword).length < 6 || String(newPassword).length > 128) {
        return res.status(400).json({ error: 'New password must be between 6 and 128 characters.' });
      }
      passwordHash = await bcrypt.hash(String(newPassword), 10);
    }

    const updated = await db.updateUserProfile(req.user.id, {
      name: clampText(name, 100),
      phone: clampText(phone, 25),
      address: clampText(address || '', 250),
      city: clampText(city || 'Vijayawada', 80),
      password_hash: passwordHash,
      bumpTokenVersion: changingPassword,
    });

    if (!updated) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    if (changingPassword) {
      const freshToken = signToken(updated);
      setAuthCookie(res, freshToken);
      return res.json({ user: getSafeUser(updated), token: freshToken });
    }

    res.json({ user: getSafeUser(updated) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
