import React from 'react';
import { Link } from 'react-router-dom';

const BRAND_LOGOS = [
  {
    name: 'Daikin',
    render: () => (
      <svg viewBox="0 0 150 40" className="h-7 w-auto" aria-label="Daikin">
        <polygon points="8,30 22,10 34,10 20,30" fill="#0097e0" />
        <polygon points="22,30 34,10 34,30" fill="#0f3d91" opacity="0.85" />
        <text x="42" y="27" fontFamily="Plus Jakarta Sans, Arial, sans-serif" fontWeight="800" fontSize="19" fill="#0077b6" letterSpacing="1">
          DAIKIN
        </text>
      </svg>
    ),
  },
  {
    name: 'LG',
    render: () => (
      <svg viewBox="0 0 120 40" className="h-7 w-auto" aria-label="LG">
        <circle cx="24" cy="20" r="14" fill="#a50034" />
        <path d="M24 11 A9 9 0 1 0 32.5 23 H24" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="20.5" cy="16.5" r="1.4" fill="#ffffff" />
        <text x="45" y="27" fontFamily="Plus Jakarta Sans, Arial, sans-serif" fontWeight="800" fontSize="21" fill="#4b5563" letterSpacing="1">
          LG
        </text>
      </svg>
    ),
  },
  {
    name: 'Voltas',
    render: () => (
      <svg viewBox="0 0 150 40" className="h-7 w-auto" aria-label="Voltas">
        <rect x="6" y="8" width="24" height="24" rx="6" fill="#005691" />
        <path d="M12 14 L18 26 L24 14" fill="none" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <text x="38" y="26" fontFamily="Plus Jakarta Sans, Arial, sans-serif" fontWeight="800" fontSize="18" fill="#005691" letterSpacing="1.2">
          VOLTAS
        </text>
      </svg>
    ),
  },
  {
    name: 'Blue Star',
    render: () => (
      <svg viewBox="0 0 165 40" className="h-7 w-auto" aria-label="Blue Star">
        <polygon
          points="20,6 23.8,14.5 33,15.5 26.2,21.8 28,31 20,26.3 12,31 13.8,21.8 7,15.5 16.2,14.5"
          fill="#0054a6"
        />
        <text x="39" y="26" fontFamily="Plus Jakarta Sans, Arial, sans-serif" fontWeight="800" fontSize="16" fill="#0054a6" letterSpacing="0.8">
          BLUE STAR
        </text>
      </svg>
    ),
  },
  {
    name: 'Carrier',
    render: () => (
      <svg viewBox="0 0 150 40" className="h-7 w-auto" aria-label="Carrier">
        <ellipse cx="75" cy="20" rx="66" ry="15" fill="#0b3c7d" />
        <text
          x="75"
          y="25.5"
          textAnchor="middle"
          fontFamily="Georgia, serif"
          fontStyle="italic"
          fontWeight="700"
          fontSize="19"
          fill="#ffffff"
        >
          Carrier
        </text>
      </svg>
    ),
  },
  {
    name: 'Hitachi',
    render: () => (
      <svg viewBox="0 0 150 40" className="h-7 w-auto" aria-label="Hitachi">
        <rect x="6" y="10" width="6" height="20" rx="2" fill="#e60012" />
        <text x="19" y="26" fontFamily="Plus Jakarta Sans, Arial, sans-serif" fontWeight="800" fontSize="18" fill="#1e293b" letterSpacing="1.5">
          HITACHI
        </text>
      </svg>
    ),
  },
  {
    name: 'Samsung',
    render: () => (
      <svg viewBox="0 0 155 40" className="h-7 w-auto" aria-label="Samsung">
        <ellipse cx="77" cy="20" rx="68" ry="14.5" fill="#1428a0" />
        <text
          x="77"
          y="25"
          textAnchor="middle"
          fontFamily="Plus Jakarta Sans, Arial, sans-serif"
          fontWeight="800"
          fontSize="15.5"
          fill="#ffffff"
          letterSpacing="1.8"
        >
          SAMSUNG
        </text>
      </svg>
    ),
  },
  {
    name: 'O General',
    render: () => (
      <svg viewBox="0 0 165 40" className="h-7 w-auto" aria-label="O General">
        <circle cx="20" cy="20" r="11" fill="none" stroke="#dc2626" strokeWidth="3.5" />
        <text x="38" y="26" fontFamily="Plus Jakarta Sans, Arial, sans-serif" fontWeight="800" fontSize="16.5" fill="#1e293b" letterSpacing="0.8">
          GENERAL
        </text>
      </svg>
    ),
  },
  {
    name: 'Panasonic',
    render: () => (
      <svg viewBox="0 0 165 40" className="h-7 w-auto" aria-label="Panasonic">
        <text
          x="82"
          y="26"
          textAnchor="middle"
          fontFamily="Plus Jakarta Sans, Arial, sans-serif"
          fontWeight="800"
          fontSize="18.5"
          fill="#004098"
          letterSpacing="0.5"
        >
          Panasonic
        </text>
      </svg>
    ),
  },
  {
    name: 'Lloyd',
    render: () => (
      <svg viewBox="0 0 140 40" className="h-7 w-auto" aria-label="Lloyd">
        <polygon points="10,28 20,10 30,28" fill="#008c45" />
        <text x="38" y="26" fontFamily="Plus Jakarta Sans, Arial, sans-serif" fontWeight="800" fontSize="19" fill="#0f3d91" letterSpacing="1.4">
          LLOYD
        </text>
      </svg>
    ),
  },
  {
    name: 'Whirlpool',
    render: () => (
      <svg viewBox="0 0 165 40" className="h-7 w-auto" aria-label="Whirlpool">
        <circle cx="20" cy="20" r="12" fill="none" stroke="#eab308" strokeWidth="3" />
        <text x="39" y="26" fontFamily="Plus Jakarta Sans, Arial, sans-serif" fontWeight="800" fontSize="17" fill="#0f3d91">
          Whirlpool
        </text>
      </svg>
    ),
  },
  {
    name: 'Godrej',
    render: () => (
      <svg viewBox="0 0 145 40" className="h-7 w-auto" aria-label="Godrej">
        <rect x="6" y="7" width="133" height="26" rx="13" fill="#f0f9ff" stroke="#bae6fd" />
        <text
          x="72"
          y="25.5"
          textAnchor="middle"
          fontFamily="Georgia, serif"
          fontStyle="italic"
          fontWeight="700"
          fontSize="19"
          fill="#0369a1"
        >
          Godrej
        </text>
      </svg>
    ),
  },
  {
    name: 'Haier',
    render: () => (
      <svg viewBox="0 0 130 40" className="h-7 w-auto" aria-label="Haier">
        <text
          x="65"
          y="27"
          textAnchor="middle"
          fontFamily="Plus Jakarta Sans, Arial, sans-serif"
          fontWeight="800"
          fontSize="22"
          fill="#005aab"
        >
          Haier
        </text>
      </svg>
    ),
  },
  {
    name: 'Toshiba',
    render: () => (
      <svg viewBox="0 0 150 40" className="h-7 w-auto" aria-label="Toshiba">
        <text
          x="75"
          y="26"
          textAnchor="middle"
          fontFamily="Plus Jakarta Sans, Arial, sans-serif"
          fontWeight="800"
          fontSize="18"
          fill="#e61e2a"
          letterSpacing="1.6"
        >
          TOSHIBA
        </text>
      </svg>
    ),
  },
  {
    name: 'Mitsubishi',
    render: () => (
      <svg viewBox="0 0 170 40" className="h-7 w-auto" aria-label="Mitsubishi Electric">
        <polygon points="22,8 28,18 22,26 16,18" fill="#e60012" />
        <polygon points="10,28 16,20 22,28 14,32" fill="#e60012" />
        <polygon points="34,28 28,20 22,28 30,32" fill="#e60012" />
        <text x="41" y="25" fontFamily="Plus Jakarta Sans, Arial, sans-serif" fontWeight="800" fontSize="14.5" fill="#1e293b" letterSpacing="0.7">
          MITSUBISHI
        </text>
      </svg>
    ),
  },
];

export default function BrandLogosGrid({ title = 'All AC Brands Supported' }) {
  return (
    <section className="py-12 bg-brand-50/75 border-y border-sky-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h2 className="font-display text-2xl font-extrabold text-brand-950">
            {title}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Split, Window, Inverter, Cassette &amp; Commercial AC systems serviced across every major manufacturer
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
          {BRAND_LOGOS.map((brand) => (
            <Link
              key={brand.name}
              to={`/book`}
              title={`Book service for ${brand.name} AC`}
              className="group flex flex-col items-center justify-center rounded-2xl border border-sky-100 bg-white px-4 py-4 shadow-2xs hover:border-brand-300 hover:shadow-md transition"
            >
              <div className="flex items-center justify-center group-hover:scale-105 transition-transform">
                {brand.render()}
              </div>
              <span className="mt-1.5 text-[11px] font-semibold text-slate-400 group-hover:text-brand-700 transition">
                {brand.name}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
