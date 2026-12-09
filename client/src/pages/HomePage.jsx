import React from 'react';
import { Link } from 'react-router-dom';
import {
  PhoneCall,
  MessageCircle,
  CalendarCheck,
  Clock,
  ShieldCheck,
  Wrench,
  Sparkles,
  CheckCircle2,
  Building2,
  Home,
  CreditCard,
  ArrowRight,
  Cpu,
  Wind,
  Gauge,
  Hammer,
  Droplets,
  Truck,
  Cable,
  Settings,
  Thermometer,
  PlusCircle,
} from 'lucide-react';
import { getWhatsAppUrl } from '../data/businessData';
import { useSiteConfig } from '../context/SiteConfigContext';
import GallerySection from '../components/GallerySection';
import CoverageSection from '../components/CoverageSection';
import BrandLogosGrid from '../components/BrandLogosGrid';

const SERVICE_ICONS = {
  'ac-repair': Wrench,
  'ac-installation': Hammer,
  'ac-uninstallation': Truck,
  'ac-servicing': Wind,
  'gas-filling': Gauge,
  'board-repair': Cpu,
  'water-leakage': Droplets,
  'copper-piping': Cable,
  'compressor-overhaul': Settings,
  'thermostat-stabilizer': Thermometer,
  'commercial-amc': Building2,
  'other-service': PlusCircle,
};

export default function HomePage() {
  const { services, siteConfig } = useSiteConfig();

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-700 text-white">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, #38bdf8 0%, transparent 45%), radial-gradient(circle at 80% 70%, #0ea5e9 0%, transparent 40%)',
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-sky-200 border border-white/15 backdrop-blur">
                <span className="h-2 w-2 rounded-full bg-emerald-400 motion-safe:animate-pulse" />
                24/7 Emergency &amp; Scheduled AC Service • {siteConfig.coverage}
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.08]">
                {siteConfig.hero_title}
              </h1>

              <p className="max-w-2xl text-base sm:text-lg text-sky-100/90 leading-relaxed">
                {siteConfig.hero_subtitle || (
                  <>
                    <strong>{siteConfig.business_name}</strong> (led by <strong>{siteConfig.owner_name}</strong> from{' '}
                    <strong>{siteConfig.location}</strong>) delivers expert AC repair, installation, foam-jet
                    servicing, gas filling, and inverter PCB board repairs for homes &amp; businesses across Andhra
                    Pradesh.
                  </>
                )}
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/book"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-extrabold text-brand-950 shadow-lg shadow-sky-950/30 hover:bg-sky-50 transition"
                >
                  <CalendarCheck className="h-4 w-4 text-brand-700" />
                  Book Service Online
                </Link>
                <a
                  href={getWhatsAppUrl(undefined, siteConfig.phone)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-950/25 hover:bg-emerald-400 transition"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp Booking
                </a>
                <a
                  href={`tel:+91${siteConfig.phone}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-bold text-white backdrop-blur hover:bg-white/20 transition"
                >
                  <PhoneCall className="h-4 w-4 text-sky-300" />
                  {siteConfig.phone}
                </a>
              </div>

              {/* Trust Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/15">
                <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs border border-white/10">
                  <div className="text-xs text-sky-200 font-semibold">Availability</div>
                  <div className="font-display text-sm font-bold text-white mt-0.5">24/7 Dispatch</div>
                </div>
                <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs border border-white/10">
                  <div className="text-xs text-sky-200 font-semibold">Brands</div>
                  <div className="font-display text-sm font-bold text-white mt-0.5">All AC Brands</div>
                </div>
                <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs border border-white/10">
                  <div className="text-xs text-sky-200 font-semibold">Clients</div>
                  <div className="font-display text-sm font-bold text-white mt-0.5">Home &amp; Commercial</div>
                </div>
                <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs border border-white/10">
                  <div className="text-xs text-sky-200 font-semibold">Payment</div>
                  <div className="font-display text-sm font-bold text-white mt-0.5">Cash &amp; UPI</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative rounded-3xl overflow-hidden border-4 border-white/20 shadow-2xl bg-brand-900">
                <img
                  src="/images/hero-ac.jpg"
                  alt="Sai Cool Works HVAC technician servicing split AC"
                  className="w-full aspect-[4/3] object-cover"
                />
                <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-white/95 backdrop-blur-md p-4 text-brand-950 shadow-xl border border-sky-100">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-brand-600">
                        Direct Owner Support
                      </div>
                      <div className="font-display text-base font-extrabold">
                        {siteConfig.owner_name} • {siteConfig.business_name}
                      </div>
                      <div className="text-xs text-slate-600">{siteConfig.location}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-800 border border-brand-200">
                        <Clock className="h-3.5 w-3.5 text-brand-600" /> 24/7 Service
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Complete Services Section */}
      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-700 border border-brand-100">
              <Sparkles className="h-3.5 w-3.5" /> Complete AC Solutions
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-brand-950 sm:text-4xl">
              Complete AC Services Under One Roof
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              AC repair, installation, uninstallation, foam-jet servicing, gas filling, water leakage fix, copper
              piping, compressor overhaul, PCB board repair &amp; custom AC services available 24/7.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => {
              const Icon = SERVICE_ICONS[service.id] || Wrench;
              return (
                <div
                  key={service.id}
                  className="flex flex-col justify-between rounded-2xl border border-sky-100 bg-gradient-to-b from-white to-brand-50/35 p-6 shadow-xs hover:shadow-xl hover:border-brand-300 transition-all"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand-900 to-brand-600 text-white shadow-md shadow-sky-900/15">
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-900 border border-brand-200">
                        From ₹{service.startingPrice}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-xl font-bold text-brand-950">{service.name}</h3>
                    <p className="mt-1.5 text-sm text-slate-600">{service.shortDesc}</p>

                    <ul className="mt-4 space-y-2">
                      {(service.highlights || []).slice(0, 3).map((point) => (
                        <li key={point} className="flex items-start gap-2 text-xs text-slate-700">
                          <CheckCircle2 className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 pt-4 border-t border-sky-100 flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-500">{service.turnaround}</span>
                    <Link
                      to={`/book?service=${encodeURIComponent(service.name)}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:text-brand-950"
                    >
                      Book Now <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}

            {/* Commercial & 24/7 CTA Card */}
            <div className="md:col-span-2 lg:col-span-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 rounded-2xl bg-gradient-to-br from-brand-900 to-brand-700 p-6 sm:p-8 text-white shadow-lg">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-200">
                  <Building2 className="h-4 w-4 text-sky-300" /> Residential, Commercial &amp; Custom AC Requests
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold">
                  Need another AC service, bulk office AMC, or immediate dispatch?
                </h3>
                <div className="flex flex-wrap gap-4 text-xs text-sky-100 pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Home className="h-4 w-4 text-sky-300" /> Split, Window, Cassette &amp; VRV ACs
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CreditCard className="h-4 w-4 text-sky-300" /> Cash &amp; UPI Accepted
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <Link
                  to="/services"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-5 py-3 text-xs font-bold text-brand-950 hover:bg-sky-50 transition"
                >
                  View All Services
                </Link>
                <Link
                  to="/book?service=Other+AC+Service"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-xs font-bold text-white hover:bg-white/20 transition"
                >
                  Book Other AC Service
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Brands with Logos */}
      <BrandLogosGrid title="We Service & Repair All AC Brands" />

      {/* Gallery */}
      <GallerySection compact />

      {/* Coverage */}
      <CoverageSection />

      {/* Final Dual Booking CTA */}
      <section className="py-16 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-br from-brand-950 via-brand-900 to-brand-700 p-8 sm:p-12 text-white shadow-2xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold text-sky-200 border border-white/15 mb-4">
              <ShieldCheck className="h-4 w-4 text-sky-300" /> Email Alerts Sent to Both You &amp; {siteConfig.owner_name}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold">
              Book Your AC Technician in 60 Seconds
            </h2>
            <p className="mt-3 max-w-2xl mx-auto text-sm sm:text-base text-sky-100">
              Schedule online through our website with instant booking tracking &amp; dual email notifications, or
              message {siteConfig.owner_name} directly on WhatsApp at <strong>+91 {siteConfig.phone}</strong>. Pay
              conveniently via <strong>Cash or UPI</strong>.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/book"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-extrabold text-brand-950 hover:bg-sky-50 transition"
              >
                <CalendarCheck className="h-4 w-4 text-brand-700" />
                Book on Website
              </Link>
              <a
                href={getWhatsAppUrl(undefined, siteConfig.phone)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-extrabold text-white hover:bg-emerald-400 transition"
              >
                <MessageCircle className="h-4 w-4" />
                Book via WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
