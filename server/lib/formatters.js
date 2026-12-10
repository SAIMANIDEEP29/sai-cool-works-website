const { getAllSettings } = require('../db');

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

async function getPublicSiteConfig() {
  const s = await getAllSettings();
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

module.exports = {
  formatServiceRow,
  getPublicSiteConfig,
};
