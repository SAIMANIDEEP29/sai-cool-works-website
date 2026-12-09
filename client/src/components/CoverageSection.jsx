import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, CheckCircle2, ArrowRight, Building2, Home } from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';

const AP_REGIONS = [
  'Vijayawada & NTR District',
  'Guntur & Capital Region',
  'Krishna & Eluru',
  'East & West Godavari',
  'Visakhapatnam & North Coastal AP',
  'Tirupati, Nellore & Rayalaseema',
];

export default function CoverageSection() {
  const { siteConfig } = useSiteConfig();

  return (
    <section id="coverage" className="py-16 bg-gradient-to-b from-brand-50/70 to-white border-y border-sky-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-sky-100 bg-white p-8 sm:p-10 shadow-sm">
          <div className="grid gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-700 border border-brand-200">
                <MapPin className="h-3.5 w-3.5" /> Andhra Pradesh Coverage
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-brand-950">
                Service is Available Across Andhra Pradesh
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                From our workshop at <strong>{siteConfig.location}</strong>, {siteConfig.business_name} provides 24/7
                residential and commercial AC repair, installation, servicing, gas filling, and PCB board repairs{' '}
                <strong>{siteConfig.coverage}</strong>.
              </p>

              <div className="grid sm:grid-cols-2 gap-3 pt-2">
                {AP_REGIONS.map((region) => (
                  <div key={region} className="flex items-center gap-2 rounded-xl bg-brand-50/60 px-3.5 py-2.5 border border-sky-100 text-xs sm:text-sm font-semibold text-brand-950">
                    <CheckCircle2 className="h-4 w-4 text-brand-600 shrink-0" />
                    <span>{region}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-gradient-to-br from-brand-900 to-brand-700 p-6 sm:p-7 text-white space-y-4 shadow-lg">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-200">
                  <Clock className="h-4 w-4 text-sky-300" /> 24/7 Service Available
                </div>
                <h3 className="font-display text-xl font-bold">
                  Residential &amp; Commercial AC Support Anywhere in AP
                </h3>
                <div className="space-y-2.5 text-xs sm:text-sm text-sky-100">
                  <div className="flex items-center gap-2">
                    <Home className="h-4 w-4 text-sky-300 shrink-0" />
                    <span>Homes, Villas &amp; Apartments</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-sky-300 shrink-0" />
                    <span>Offices, Clinics, Hotels &amp; Commercial Sites</span>
                  </div>
                </div>
                <Link
                  to="/book"
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-brand-950 hover:bg-sky-50 transition"
                >
                  Book Service Across AP <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
