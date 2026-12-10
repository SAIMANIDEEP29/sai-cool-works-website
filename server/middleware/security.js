function securityHeaders(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' https: data:",
      "connect-src 'self' https://*.supabase.co",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ')
  );
  next();
}

function getCorsOptions() {
  const raw = process.env.ALLOWED_ORIGIN || 'http://localhost:5000,http://localhost:5173';
  const allowed = raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  if (process.env.VERCEL_URL) {
    allowed.push(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    allowed.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }

  return function corsOptionsDelegate(req, callback) {
    const origin = req.headers.origin;
    const rawForwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
    const host = rawForwardedHost || req.headers.host;
    const isSameHost =
      Boolean(origin && host) &&
      (origin === `https://${host}` || origin === `http://${host}`);

    if (!origin || isSameHost || allowed.includes(origin)) {
      return callback(null, { origin: true, credentials: true });
    }
    return callback(new Error('CORS origin not allowed'));
  };
}

module.exports = {
  securityHeaders,
  getCorsOptions,
};
