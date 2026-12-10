const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SUPABASE_KEY = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

export function hasSupabaseClientConfig() {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

async function supabasePublicGet(path) {
  if (!hasSupabaseClientConfig()) return null;
  const headers = {
    apikey: SUPABASE_KEY,
    Accept: 'application/json',
  };
  if (SUPABASE_KEY.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_KEY}`;
  }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers });
  if (!res.ok) {
    throw new Error(`Supabase query failed (${res.status})`);
  }
  return res.json();
}

export async function fetchPublicServicesFromSupabase() {
  const rows = await supabasePublicGet(
    'services?select=id,slug,name,short_desc,starting_price,turnaround,image,highlights_json,is_active,sort_order&is_active=eq.true&order=sort_order.asc,id.asc'
  );
  if (!Array.isArray(rows)) return null;
  return rows.map((row) => {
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
  });
}

export async function fetchPublicGalleryFromSupabase(category = '') {
  const filter =
    category && category !== 'All' ? `&category=eq.${encodeURIComponent(category)}` : '';
  return supabasePublicGet(
    `gallery_items?select=id,title,category,location,description,image_url,is_featured,created_at${filter}&order=id.desc`
  );
}

export async function fetchPublicSiteConfigFromSupabase() {
  const rows = await supabasePublicGet('site_settings?select=key,value');
  if (!Array.isArray(rows)) return null;
  const cfg = {};
  for (const row of rows) {
    if (!String(row.key).startsWith('smtp_')) {
      cfg[row.key] = row.value;
    }
  }
  return cfg;
}
