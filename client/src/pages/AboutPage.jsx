import React from 'react';
import { Link } from 'react-router-dom';
import { Award, Clock, MapPin, ShieldCheck, Users, Wrench, CalendarCheck, PhoneCall } from 'lucide-react';
import { BUSINESS_INFO } from '../data/businessData';
import GallerySection from '../components/GallerySection';

export default function AboutPage() {
  return (
    <div className="bg-white">
      {/* Header */}
      <section className="bg-gradient-to-r from-brand-950 via-brand-900 to-brand-700 text-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-sky-200 border border-white/15">
            About Sai Cool Works
          </span>
          <h1 className="mt-3 font-display text-3xl sm:text-5xl font-extrabold">
            Built on Honest Diagnostics &amp; 24/7 Reliability
          </h1>
          <p className="mt-3 max-w-2xl text-sky-100 text-sm sm:text-base">
            Founded and led by <strong>{BUSINESS_INFO.owner}</strong> in{' '}
            <strong>{BUSINESS_INFO.location}</strong>, Sai Cool Works keeps homes and businesses cool across{' '}
            {BUSINESS_INFO.coverage}.
          </p>
        </div>
      </section>

      {/* Story */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-sky-100 shadow-xl">
              <img
                src="/images/gallery-servicing.jpg"
                alt="Sai Cool Works deep AC servicing"
                className="w-full aspect-[4/3] object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <h2 className="font-display text-3xl font-extrabold text-brand-950">
              Your Neighborhood HVAC Specialist in Patamata, Vijayawada
            </h2>
            <p className="text-slate-600 leading-relaxed">
              In Andhra Pradesh’s intense summer heat, an AC breakdown can’t wait until morning. That’s why{' '}
              <strong>Sai Cool Works</strong> operates <strong>24 hours a day, 7 days a week</strong> from our
              workshop in <strong>Darsipeta, Patamata, Vijayawada</strong>.
            </p>
            <p className="text-slate-600 leading-relaxed">
              Whether it’s an emergency midnight compressor trip, precision new split AC installation, foam-jet deep
              cleaning, refrigerant leak detection &amp; gas filling, or specialized inverter PCB board repair,{' '}
              <strong>Sai Ram</strong> and our trained technicians fix it right the first time — for{' '}
              <strong>all AC brands</strong>.
            </p>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="rounded-2xl bg-brand-50 p-4 border border-sky-100">
                <Clock className="h-6 w-6 text-brand-700 mb-2" />
                <div className="font-display font-bold text-brand-950">24/7 Emergency Team</div>
                <div className="text-xs text-slate-600 mt-0.5">Day, night, weekends &amp; holidays</div>
              </div>
              <div className="rounded-2xl bg-brand-50 p-4 border border-sky-100">
                <ShieldCheck className="h-6 w-6 text-brand-700 mb-2" />
                <div className="font-display font-bold text-brand-950">All Brands &amp; Types</div>
                <div className="text-xs text-slate-600 mt-0.5">Split, Window, Cassette &amp; Inverter</div>
              </div>
              <div className="rounded-2xl bg-brand-50 p-4 border border-sky-100">
                <Users className="h-6 w-6 text-brand-700 mb-2" />
                <div className="font-display font-bold text-brand-950">Home &amp; Commercial</div>
                <div className="text-xs text-slate-600 mt-0.5">Apartments, clinics, offices &amp; shops</div>
              </div>
              <div className="rounded-2xl bg-brand-50 p-4 border border-sky-100">
                <Award className="h-6 w-6 text-brand-700 mb-2" />
                <div className="font-display font-bold text-brand-950">Upfront Pricing</div>
                <div className="text-xs text-slate-600 mt-0.5">Pay easily via Cash or UPI</div>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/book"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-900 px-5 py-3 text-sm font-bold text-white hover:bg-brand-800 transition"
              >
                <CalendarCheck className="h-4 w-4" />
                Book a Service
              </Link>
              <a
                href={`tel:+91${BUSINESS_INFO.phone}`}
                className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-5 py-3 text-sm font-bold text-brand-900 hover:bg-brand-100 transition"
              >
                <PhoneCall className="h-4 w-4" />
                Call {BUSINESS_INFO.owner}: {BUSINESS_INFO.phone}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Standards Banner */}
      <section className="py-12 bg-brand-50 border-y border-sky-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-6 md:grid-cols-3 text-center">
          <div className="bg-white rounded-2xl p-6 border border-sky-100 shadow-2xs">
            <Wrench className="h-8 w-8 text-brand-700 mx-auto mb-3" />
            <h3 className="font-display font-bold text-brand-950">Component-Level PCB Lab</h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
              Instead of forcing expensive full board replacements, we repair inverter PCBs at component level whenever
              possible.
            </p>
          </div>
          <div className="bg-white rounded-2xl p-6 border border-sky-100 shadow-2xs">
            <MapPin className="h-8 w-8 text-brand-700 mx-auto mb-3" />
            <h3 className="font-display font-bold text-brand-950">Darsipeta, Patamata HQ</h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
              Centrally positioned in Vijayawada to reach Patamata, Benz Circle, Governorpet, Auto Nagar, and Guntur
              fast.
            </p>
          </div>
          <div className="bg-white rounded-2xl p-6 border border-sky-100 shadow-2xs">
            <ShieldCheck className="h-8 w-8 text-brand-700 mx-auto mb-3" />
            <h3 className="font-display font-bold text-brand-950">Genuine Refrigerants &amp; Parts</h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
              Verified R32, R410A, R22 refrigerants and copper fittings tested with nitrogen &amp; digital vacuum gauges.
            </p>
          </div>
        </div>
      </section>

      {/* Gallery */}
      <GallerySection />
    </div>
  );
}
