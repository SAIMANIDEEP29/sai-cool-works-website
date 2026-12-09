import React from 'react';
import { Link } from 'react-router-dom';
import { PhoneCall, MessageCircle, CalendarCheck } from 'lucide-react';
import { getWhatsAppUrl } from '../data/businessData';
import { useSiteConfig } from '../context/SiteConfigContext';

export default function MobileActionBar() {
  const { siteConfig } = useSiteConfig();

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-sky-100 bg-white/95 backdrop-blur-md p-2 lg:hidden shadow-[0_-4px_20px_rgba(15,61,145,0.08)]">
      <div className="grid grid-cols-3 gap-2">
        <a
          href={`tel:+91${siteConfig.phone}`}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-50 py-2.5 text-xs font-bold text-brand-900 border border-brand-200"
        >
          <PhoneCall className="h-4 w-4 text-brand-600" />
          Call 24/7
        </a>
        <a
          href={getWhatsAppUrl(undefined, siteConfig.phone)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white"
        >
          <MessageCircle className="h-4 w-4" />
          WhatsApp
        </a>
        <Link
          to="/book"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-900 to-brand-600 py-2.5 text-xs font-bold text-white"
        >
          <CalendarCheck className="h-4 w-4" />
          Book Now
        </Link>
      </div>
    </div>
  );
}
