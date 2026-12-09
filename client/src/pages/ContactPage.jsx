import React, { useState } from 'react';
import {
  PhoneCall,
  Mail,
  MapPin,
  Clock,
  MessageCircle,
  Send,
  CheckCircle2,
  UserCheck,
  CreditCard,
} from 'lucide-react';
import { BUSINESS_INFO, getWhatsAppUrl } from '../data/businessData';
import { apiRequest } from '../lib/api';
import { useSiteConfig } from '../context/SiteConfigContext';
import CoverageSection from '../components/CoverageSection';

export default function ContactPage() {
  const { siteConfig } = useSiteConfig();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    area: 'Patamata, Vijayawada',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setSubmitted(true);
      setForm({
        name: '',
        phone: '',
        email: '',
        area: 'Patamata, Vijayawada',
        subject: '',
        message: '',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50">
      <section className="bg-gradient-to-r from-brand-950 via-brand-900 to-brand-700 text-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-sky-200 border border-white/15">
            24/7 Support Desk
          </span>
          <h1 className="mt-3 font-display text-3xl sm:text-5xl font-extrabold">Contact {siteConfig.business_name}</h1>
          <p className="mt-3 max-w-2xl text-sky-100 text-sm sm:text-base">
            Speak directly with <strong>{siteConfig.owner_name}</strong> for urgent AC breakdowns, commercial AMC
            inquiries, or scheduled maintenance {siteConfig.coverage}.
          </p>
        </div>
      </section>

      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-xs space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="rounded-xl bg-brand-50 p-3 text-brand-700">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Business &amp; Owner</div>
                  <div className="font-display text-lg font-bold text-brand-950">{siteConfig.business_name}</div>
                  <div className="text-sm text-slate-600">Owner: {siteConfig.owner_name}</div>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="rounded-xl bg-brand-50 p-3 text-brand-700">
                  <PhoneCall className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">24/7 Phone &amp; WhatsApp</div>
                  <a
                    href={`tel:+91${siteConfig.phone}`}
                    className="font-display text-lg font-bold text-brand-700 hover:underline"
                  >
                    +91 {siteConfig.phone}
                  </a>
                  <div className="mt-1">
                    <a
                      href={getWhatsAppUrl(undefined, siteConfig.phone)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Chat on WhatsApp Now
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="rounded-xl bg-brand-50 p-3 text-brand-700">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Email</div>
                  <a
                    href={`mailto:${siteConfig.email}`}
                    className="text-sm font-bold text-brand-900 hover:underline break-all"
                  >
                    {siteConfig.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="rounded-xl bg-brand-50 p-3 text-brand-700">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Workshop Address</div>
                  <div className="text-sm font-semibold text-brand-950">{siteConfig.full_address}</div>
                  <div className="text-xs text-slate-500 mt-0.5">Coverage: {siteConfig.coverage}</div>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="rounded-xl bg-brand-50 p-3 text-brand-700">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Hours &amp; Payment</div>
                  <div className="text-sm font-semibold text-brand-950">Open 24 Hours / 7 Days</div>
                  <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 mt-0.5">
                    <CreditCard className="h-3.5 w-3.5 text-brand-600" />
                    {BUSINESS_INFO.payment} (UPI ID: {siteConfig.upi_id})
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-sky-100 bg-white p-6 sm:p-8 shadow-sm">
              <h2 className="font-display text-2xl font-extrabold text-brand-950">Send Us a Message</h2>
              <p className="mt-1 text-sm text-slate-600">
                Have a question about commercial AMC, multi-unit installation, or spare parts? Send a note below.
              </p>

              {submitted && (
                <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3 text-emerald-800">
                  <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <strong>Inquiry Received!</strong> {siteConfig.owner_name}’s team has logged your message and will
                    contact you shortly.
                  </div>
                </div>
              )}

              {error && (
                <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700" role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-bold text-slate-700 mb-1">
                      Your Name *
                    </label>
                    <input
                      id="contact-name"
                      required
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Full name"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-phone" className="block text-xs font-bold text-slate-700 mb-1">
                      Phone Number *
                    </label>
                    <input
                      id="contact-phone"
                      required
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="10-digit mobile number"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-bold text-slate-700 mb-1">
                      Email (Optional)
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-area" className="block text-xs font-bold text-slate-700 mb-1">
                      Area / City
                    </label>
                    <input
                      id="contact-area"
                      type="text"
                      value={form.area}
                      onChange={(e) => setForm({ ...form, area: e.target.value })}
                      placeholder="e.g. Patamata, Vijayawada"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-subject" className="block text-xs font-bold text-slate-700 mb-1">
                    Subject *
                  </label>
                  <input
                    id="contact-subject"
                    required
                    type="text"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="e.g. Commercial AMC for 10 Split ACs"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-bold text-slate-700 mb-1">
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Share your AC brand, problem, or requirement..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-900 to-brand-600 px-6 py-3 text-sm font-bold text-white shadow-md hover:brightness-110 disabled:opacity-60 cursor-pointer transition"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? 'Sending...' : 'Send Inquiry'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      <CoverageSection />
    </div>
  );
}
