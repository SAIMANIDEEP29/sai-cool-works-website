import React from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  CalendarCheck,
  MessageCircle,
  Building2,
  Home,
  CreditCard,
} from 'lucide-react';
import { getWhatsAppUrl } from '../data/businessData';
import { useSiteConfig } from '../context/SiteConfigContext';
import BrandLogosGrid from '../components/BrandLogosGrid';

export default function ServicesPage() {
  const { services, siteConfig } = useSiteConfig();

  return (
    <div className="bg-slate-50">
      {/* Header */}
      <section className="bg-gradient-to-r from-brand-950 via-brand-900 to-brand-700 text-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-sky-200 border border-white/15">
            24/7 Residential &amp; Commercial AC Services
          </span>
          <h1 className="mt-3 font-display text-3xl sm:text-5xl font-extrabold">
            Expert AC Services for Every Brand
          </h1>
          <p className="mt-3 max-w-2xl text-sky-100 text-sm sm:text-base">
            Transparent starting prices, genuine spare parts, and flexible Cash or UPI payment across Andhra Pradesh.
          </p>
        </div>
      </section>

      {/* Detailed Service Cards */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          {services.map((service, idx) => (
            <div
              key={service.id}
              className="overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-sm grid lg:grid-cols-12"
            >
              <div className={`lg:col-span-5 relative min-h-[240px] ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                <img
                  src={service.image}
                  alt={service.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <div className="absolute left-4 top-4 rounded-full bg-brand-950/85 backdrop-blur px-3.5 py-1.5 text-xs font-bold text-white">
                  Starts at ₹{service.startingPrice}
                </div>
              </div>

              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-brand-700 mb-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 border border-brand-200">
                      <Clock className="h-3.5 w-3.5" /> {service.turnaround}
                    </span>
                  </div>

                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-brand-950">{service.name}</h2>
                  <p className="mt-2 text-slate-600 text-sm sm:text-base">{service.shortDesc}</p>

                  <div className="mt-5 grid sm:grid-cols-2 gap-3">
                    {(service.highlights || []).map((item) => (
                      <div key={item} className="flex items-start gap-2 rounded-xl bg-brand-50/60 p-3 border border-sky-100">
                        <CheckCircle2 className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
                        <span className="text-xs sm:text-sm text-slate-700">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-3">
                  <Link
                    to={`/book?service=${encodeURIComponent(service.name)}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-900 to-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:brightness-110 transition"
                  >
                    <CalendarCheck className="h-4 w-4" />
                    Book {service.name}
                  </Link>
                  <a
                    href={getWhatsAppUrl(`Hello ${siteConfig.business_name}, I need ${service.name}. Please share availability.`, siteConfig.phone)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-100 transition"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Ask on WhatsApp
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Residential, Commercial & Payment */}
      <section className="py-12 bg-white border-t border-sky-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-sky-100 bg-brand-50/50 p-6">
            <Home className="h-7 w-7 text-brand-700 mb-3" />
            <h3 className="font-display text-lg font-bold text-brand-950">Residential Homes &amp; Apartments</h3>
            <p className="mt-2 text-sm text-slate-600">
              Clean indoor work using waterproof service jackets, shoe covers, and floor protection across Andhra
              Pradesh.
            </p>
          </div>
          <div className="rounded-2xl border border-sky-100 bg-brand-50/50 p-6">
            <Building2 className="h-7 w-7 text-brand-700 mb-3" />
            <h3 className="font-display text-lg font-bold text-brand-950">Commercial &amp; Office AMC</h3>
            <p className="mt-2 text-sm text-slate-600">
              Cassette, Tower, Split, Ductable &amp; VRV servicing for hospitals, diagnostic centers, hotels, schools,
              and retail showrooms.
            </p>
          </div>
          <div className="rounded-2xl border border-sky-100 bg-brand-50/50 p-6">
            <CreditCard className="h-7 w-7 text-brand-700 mb-3" />
            <h3 className="font-display text-lg font-bold text-brand-950">Cash &amp; UPI Accepted</h3>
            <p className="mt-2 text-sm text-slate-600">
              Zero hidden fees. Upfront inspection quote before repair, and pay conveniently via Cash or any UPI app.
            </p>
          </div>
        </div>
      </section>

      <BrandLogosGrid title="All Major AC Brands Supported" />
    </div>
  );
}
