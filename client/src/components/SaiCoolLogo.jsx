import React from 'react';

export default function SaiCoolLogo({ variant = 'light', compact = false, businessName = 'Sai Cool Works' }) {
  const isDark = variant === 'dark';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 shadow-md shadow-sky-900/15 ring-1 ring-white/25">
        <svg
          viewBox="0 0 40 40"
          className="h-7 w-7 text-white"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <circle cx="20" cy="20" r="15.5" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" />
          <path
            d="M20 7V33M9.5 13.5L30.5 26.5M30.5 13.5L9.5 26.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M17.2 9.8L20 7L22.8 9.8M17.2 30.2L20 33L22.8 30.2"
            stroke="#bae6fd"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M10.5 16.5L9.5 13.5L12.6 12.8M29.5 23.5L30.5 26.5L27.4 27.2"
            stroke="#bae6fd"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M27.4 12.8L30.5 13.5L29.5 16.5M12.6 27.2L9.5 26.5L10.5 23.5"
            stroke="#bae6fd"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="20" r="3.4" fill="#0284c7" stroke="#ffffff" strokeWidth="1.8" />
        </svg>
        <span className="absolute -right-1 -top-1 flex h-3 w-3">
          <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-300 opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-sky-400 border border-white" />
        </span>
      </div>

      {!compact && (
        <div className="leading-tight">
          <div className={`font-display text-lg font-extrabold tracking-tight uppercase ${isDark ? 'text-white' : 'text-brand-950'}`}>
            {businessName === 'Sai Cool Works' ? (
              <>
                SAI <span className={isDark ? 'text-sky-300' : 'text-brand-600'}>COOL</span> WORKS
              </>
            ) : (
              businessName
            )}
          </div>
          <div className={`text-[11px] font-semibold uppercase tracking-wider ${isDark ? 'text-sky-200/90' : 'text-slate-500'}`}>
            24/7 AC Repair &amp; Care
          </div>
        </div>
      )}
    </div>
  );
}
