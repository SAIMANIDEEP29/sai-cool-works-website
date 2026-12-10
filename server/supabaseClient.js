const crypto = require('node:crypto');

function getSupabaseEnv() {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ''
  ).trim();
  const publicKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim();

  return { url, serviceKey, publicKey };
}

function hasServiceRoleKey() {
  const { url, serviceKey } = getSupabaseEnv();
  return Boolean(url && serviceKey);
}

function hasPublicSupabaseKey() {
  const { url, publicKey } = getSupabaseEnv();
  return Boolean(url && publicKey);
}

function buildKeyHeaders(apiKey, extra = {}) {
  const headers = {
    apikey: apiKey,
    ...extra,
  };
  // Legacy JWT keys (eyJ...) require Bearer token; sb_publishable_ / sb_secret_ keys work with apikey alone
  if (apiKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  return headers;
}

function escapePostgrestIlike(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');
}

function sanitizePostgrestSearch(value) {
  return String(value || '')
    .replace(/[(),*\\]/g, ' ')
    .replace(/%/g, '')
    .trim()
    .slice(0, 80);
}

async function sbRest({
  method = 'GET',
  table,
  params = null,
  body = undefined,
  prefer = '',
  useServiceRole = true,
}) {
  const { url, serviceKey, publicKey } = getSupabaseEnv();
  const apiKey = useServiceRole ? serviceKey : publicKey;
  if (!url || !apiKey) {
    throw new Error('Supabase URL or API key is not configured.');
  }

  let queryStr = '';
  if (params) {
    if (typeof params === 'string') {
      queryStr = params.startsWith('?') ? params : `?${params}`;
    } else if (Array.isArray(params)) {
      const encoded = params
        .filter(([, v]) => v !== undefined && v !== null)
        .map(([k, v]) => `${k}=${v}`)
        .join('&');
      if (encoded) queryStr = `?${encoded}`;
    }
  }

  const endpoint = `${url}/rest/v1/${table}${queryStr}`;
  const headers = buildKeyHeaders(apiKey, {
    Accept: 'application/json',
  });
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (prefer) {
    headers.Prefer = prefer;
  }

  const res = await fetch(endpoint, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });

  if (res.status === 204) {
    return { data: null, count: parseContentRange(res.headers.get('content-range')) };
  }

  const text = await res.text();
  let parsed = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!res.ok) {
    const errMsg =
      (parsed && (parsed.message || parsed.error_description || parsed.error)) ||
      `Supabase REST error (${res.status})`;
    const err = new Error(errMsg);
    err.status = res.status;
    err.code = parsed?.code;
    throw err;
  }

  return {
    data: parsed,
    count: parseContentRange(res.headers.get('content-range')),
  };
}

function parseContentRange(header) {
  if (!header || !header.includes('/')) return null;
  const totalStr = header.split('/')[1];
  const n = Number(totalStr);
  return Number.isFinite(n) ? n : null;
}

async function sbCount(table, filterParams = []) {
  const { url, serviceKey } = getSupabaseEnv();
  if (!url || !serviceKey) {
    throw new Error('Supabase service role key is not configured.');
  }
  const encoded = [['select', '*'], ...filterParams]
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${k}=${v}`)
    .join('&');
  const endpoint = `${url}/rest/v1/${table}?${encoded}`;
  const res = await fetch(endpoint, {
    method: 'HEAD',
    headers: buildKeyHeaders(serviceKey, {
      Prefer: 'count=exact',
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    throw new Error(`Supabase count failed for ${table} (${res.status})`);
  }
  return parseContentRange(res.headers.get('content-range')) || 0;
}

async function uploadToStorage({ bucket = 'gallery-images', dataBuffer, mimeType, prefix = 'img' }) {
  const { url, serviceKey } = getSupabaseEnv();
  if (!url || !serviceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required to upload files to Supabase Storage.');
  }
  const extMap = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  const ext = extMap[mimeType] || 'jpg';
  const fileName = `${prefix}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const objectPath = `uploads/${fileName}`;

  const endpoint = `${url}/storage/v1/object/${bucket}/${objectPath}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: buildKeyHeaders(serviceKey, {
      'Content-Type': mimeType,
      'x-upsert': 'true',
    }),
    body: dataBuffer,
    signal: AbortSignal.timeout(20000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase Storage upload failed (${res.status}): ${errText}`);
  }

  return `${url}/storage/v1/object/public/${bucket}/${objectPath}`;
}

module.exports = {
  getSupabaseEnv,
  hasServiceRoleKey,
  hasPublicSupabaseKey,
  escapePostgrestIlike,
  sanitizePostgrestSearch,
  sbRest,
  sbCount,
  uploadToStorage,
};
