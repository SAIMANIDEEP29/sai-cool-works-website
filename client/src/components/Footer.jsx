import React from 'react';
import { Link } from 'react-router-dom';
import { PhoneCall, Mail, MapPin, Clock, MessageCircle, CreditCard, ShieldCheck } from 'lucide-react';
import SaiCoolLogo from './SaiCoolLogo';
import { BUSINESS_INFO, getWhatsAppUrl } from '../data/businessData';
import { useSiteConfig } from '../context/SiteConfigContext';

export default function Footer() {
  const { services, siteConfig } = useSiteConfig();

  return (
    <footer className="bg-brand-950 text-slate-300 border-t border-brand-900 pb-20 lg:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <SaiCoolLogo variant="dark" businessName={siteConfig.business_name} />
            <p className="text-sm leading-relaxed text-slate-300">
              Trusted 24/7 AC repair, installation, foam-jet servicing, refrigerant gas filling, and inverter PCB board
              repairs for residential and commercial clients {siteConfig.coverage}.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-900/90 px-3 py-1.5 text-xs font-semibold text-sky-200 border border-brand-800">
              <ShieldCheck className="h-4 w-4 text-sky-400" />
              Owner: {siteConfig.owner_name} • All Brands
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-4">Quick Links</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/" className="hover:text-sky-300 transition">Home</Link></li>
              <li><Link to="/services" className="hover:text-sky-300 transition">AC Services &amp; Pricing</Link></li>
              <li><Link to="/about" className="hover:text-sky-300 transition">About {siteConfig.business_name}</Link></li>
              <li><Link to="/book" className="hover:text-sky-300 transition">Book a Technician</Link></li>
              <li><Link to="/contact" className="hover:text-sky-300 transition">Contact &amp; Coverage</Link></li>
              <li><Link to="/login" className="hover:text-sky-300 transition">Customer Login / History</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-4">Our Services</h3>
            <ul className="space-y-2.5 text-sm">
              {services.slice(0, 5).map((svc) => (
                <li key={svc.id}>
                  <Link to={`/book?service=${encodeURIComponent(svc.name)}`} className="hover:text-sky-300 transition">
                    {svc.name}
                  </Link>
                </li>
              ))}
              <li className="pt-1 flex items-center gap-2 text-xs text-sky-200">
                <CreditCard className="h-4 w-4 text-sky-400" />
                {BUSINESS_INFO.payment}
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-4">Contact &amp; Dispatch</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
                <span>{siteConfig.location}, Andhra Pradesh</span>
              </li>
              <li className="flex items-center gap-2.5">
                <PhoneCall className="h-4 w-4 text-sky-400 shrink-0" />
                <a href={`tel:+91${siteConfig.phone}`} className="font-semibold text-white hover:text-sky-300">
                  +91 {siteConfig.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-sky-400 shrink-0" />
                <a href={`mailto:${siteConfig.email}`} className="hover:text-sky-300 break-all">
                  {siteConfig.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-sky-400 shrink-0" />
                <span>Open 24 Hours / 7 Days</span>
              </li>
            </ul>
            <a
              href={getWhatsAppUrl(undefined, siteConfig.phone)}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition"
            >
              <MessageCircle className="h-4 w-4" />
              Book via WhatsApp
            </a>
          </div>
        </div>

        <div className="mt-12 border-t border-brand-900 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} {siteConfig.business_name}. Owned &amp; Managed by {siteConfig.owner_name}.</p>
          <p>Residential &amp; Commercial AC Care • {siteConfig.coverage}</p>
        </div>
      </div>
    </footer>
  );
}
