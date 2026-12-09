import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  CalendarCheck,
  MessageCircle,
  CheckCircle2,
  Mail,
  Search,
  CreditCard,
  Clock,
  AlertCircle,
} from 'lucide-react';
import {
  AC_TYPES,
  ANDHRA_CITIES,
  BOOKING_STATUS_COLORS,
  SUPPORTED_BRANDS,
  TIME_SLOTS,
  getWhatsAppUrl,
} from '../data/businessData';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { services, servicesLoaded, siteConfig } = useSiteConfig();
  const [activeTab, setActiveTab] = useState('new');

  const initialService = searchParams.get('service') || 'AC Repair';
  const todayStr = new Date().toLocaleDateString('en-CA');

  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    customer_type: 'Residential',
    service_type: initialService,
    custom_service_note: '',
    ac_type: 'Split AC',
    brand: 'All Brands',
    units_count: 1,
    city: 'Vijayawada',
    area: 'Patamata',
    address: '',
    preferred_date: todayStr,
    preferred_slot: TIME_SLOTS[0],
    payment_method: 'UPI',
    issue_description: '',
  });

  useEffect(() => {
    if (servicesLoaded && services.length > 0 && !services.some((s) => s.name === form.service_type)) {
      setForm((prev) => ({ ...prev, service_type: services[0].name }));
    }
  }, [servicesLoaded, services, form.service_type]);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        customer_name: prev.customer_name || user.name || '',
        customer_phone: prev.customer_phone || user.phone || '',
        customer_email: prev.customer_email || user.email || '',
        city: prev.city || user.city || 'Vijayawada',
        address: prev.address || user.address || '',
      }));
    }
  }, [user]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const [trackCode, setTrackCode] = useState('');
  const [trackPhone, setTrackPhone] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [trackError, setTrackError] = useState('');
  const [tracking, setTracking] = useState(false);

  const selectedServiceObj = services.find((s) => s.name === form.service_type) || services[0];
  const estimatedTotal = (selectedServiceObj?.startingPrice || 499) * Math.max(1, Number(form.units_count) || 1);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const combinedDescription = form.custom_service_note
        ? `[Custom Service: ${form.custom_service_note}] ${form.issue_description}`.trim()
        : form.issue_description;

      const res = await apiRequest('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          issue_description: combinedDescription,
        }),
      });
      setConfirmation(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsAppBooking = () => {
    const msg = `Hello ${siteConfig.business_name} (${siteConfig.owner_name}),\nI would like to book an AC service:\n• Service: ${form.service_type}${form.custom_service_note ? ` (${form.custom_service_note})` : ''}\n• AC: ${form.units_count}x ${form.brand} ${form.ac_type}\n• Customer: ${form.customer_name || 'Customer'} (${form.customer_type})\n• Phone: ${form.customer_phone || 'Not entered'}\n• Email: ${form.customer_email || 'Not entered'}\n• Location: ${form.address ? form.address + ', ' : ''}${form.area}, ${form.city}\n• Preferred: ${form.preferred_date} (${form.preferred_slot})\n• Payment: ${form.payment_method}\n• Notes: ${form.issue_description || 'N/A'}`;
    window.open(getWhatsAppUrl(msg, siteConfig.phone), '_blank', 'noopener,noreferrer');
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    setTrackError('');
    setTrackResult(null);
    setTracking(true);
    try {
      const res = await apiRequest(
        `/api/bookings/track?code=${encodeURIComponent(trackCode)}&phone=${encodeURIComponent(trackPhone)}`
      );
      setTrackResult(res.booking);
    } catch (err) {
      setTrackError(err.message);
    } finally {
      setTracking(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      <section className="bg-gradient-to-r from-brand-950 via-brand-900 to-brand-700 text-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-sky-200 border border-white/15">
              Website &amp; WhatsApp Booking • 24/7 Service
            </span>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold">Book Your AC Technician</h1>
            <p className="mt-2 text-sky-100 text-sm sm:text-base">
              Booking email alerts are automatically sent to both you and {siteConfig.owner_name} ({siteConfig.email}).
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-white/10 p-1 border border-white/15">
            <button
              onClick={() => setActiveTab('new')}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
                activeTab === 'new' ? 'bg-white text-brand-950' : 'text-sky-100 hover:text-white'
              }`}
            >
              New Booking
            </button>
            <button
              onClick={() => setActiveTab('track')}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
                activeTab === 'track' ? 'bg-white text-brand-950' : 'text-sky-100 hover:text-white'
              }`}
            >
              Track Booking
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8">
        {activeTab === 'track' ? (
          <div className="max-w-xl mx-auto rounded-2xl border border-sky-100 bg-white p-6 sm:p-8 shadow-sm">
            <h2 className="font-display text-2xl font-bold text-brand-950">Track Booking Status</h2>
            <p className="text-sm text-slate-600 mt-1">
              Enter your booking code (e.g., <span className="font-mono font-semibold">SCW-2026-1002</span>) and
              registered mobile number.
            </p>
            <form onSubmit={handleTrack} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Booking Code *</label>
                <input
                  required
                  type="text"
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  placeholder="SCW-2026-1002"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm uppercase focus:border-brand-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number *</label>
                <input
                  required
                  type="tel"
                  value={trackPhone}
                  onChange={(e) => setTrackPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                />
              </div>
              {trackError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                  {trackError}
                </div>
              )}
              <button
                type="submit"
                disabled={tracking}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-900 px-5 py-3 text-sm font-bold text-white hover:bg-brand-800 cursor-pointer"
              >
                <Search className="h-4 w-4" />
                {tracking ? 'Checking...' : 'Check Status'}
              </button>
            </form>

            {trackResult && (
              <div className="mt-6 rounded-2xl border border-sky-200 bg-brand-50/60 p-5 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-brand-950">{trackResult.booking_code}</span>
                  <span
                    className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                      BOOKING_STATUS_COLORS[trackResult.status] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {trackResult.status}
                  </span>
                </div>
                <div><strong>Service:</strong> {trackResult.service_type} ({trackResult.units_count}x {trackResult.brand} {trackResult.ac_type})</div>
                <div><strong>Schedule:</strong> {trackResult.preferred_date} • {trackResult.preferred_slot}</div>
                <div><strong>Location:</strong> {trackResult.area}, {trackResult.city}</div>
                <div><strong>Assigned Technician:</strong> {trackResult.assigned_technician || 'Assigning shortly'}</div>
                <div><strong>Payment:</strong> {trackResult.payment_method} ({trackResult.payment_status}) • Est. ₹{trackResult.estimated_amount}</div>
              </div>
            )}
          </div>
        ) : confirmation ? (
          <div className="max-w-2xl mx-auto rounded-3xl border border-sky-200 bg-white p-8 shadow-lg">
            <div className="flex items-center gap-3 text-emerald-700">
              <div className="rounded-full bg-emerald-100 p-2.5">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-600">Booking Confirmed</div>
                <h2 className="font-display text-2xl font-extrabold text-brand-950">
                  Reference: {confirmation.booking.booking_code}
                </h2>
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-brand-50/70 border border-sky-100 p-5 space-y-2.5 text-sm text-slate-700">
              <div className="grid sm:grid-cols-2 gap-2">
                <div><strong>Service:</strong> {confirmation.booking.service_type}</div>
                <div><strong>AC Unit(s):</strong> {confirmation.booking.units_count}x {confirmation.booking.brand} {confirmation.booking.ac_type}</div>
                <div><strong>Schedule:</strong> {confirmation.booking.preferred_date}</div>
                <div><strong>Time Slot:</strong> {confirmation.booking.preferred_slot}</div>
                <div><strong>Location:</strong> {confirmation.booking.area}, {confirmation.booking.city}</div>
                <div><strong>Payment:</strong> {confirmation.booking.payment_method} (Est. ₹{confirmation.booking.estimated_amount})</div>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-4 space-y-1.5 text-xs text-brand-900">
              <div className="flex items-center gap-2 font-bold">
                <Mail className="h-4 w-4 text-brand-600 shrink-0" />
                Dual Email Notifications Dispatched ({confirmation.notification?.smtpConfigured ? 'SMTP Live' : 'Logged & Ready'})
              </div>
              <div>
                • <strong>Admin Alert:</strong> {siteConfig.email} ({confirmation.notification?.ownerNotification?.status})
              </div>
              <div>
                • <strong>Customer Confirmation:</strong> {confirmation.booking.customer_email} ({confirmation.notification?.customerNotification?.status})
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {user ? (
                <Link
                  to="/bookings"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-900 px-5 py-2.5 text-sm font-bold text-white"
                >
                  View in Booking History
                </Link>
              ) : (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-900 px-5 py-2.5 text-sm font-bold text-white"
                >
                  Create Account to Track History
                </Link>
              )}
              <button
                onClick={handleWhatsAppBooking}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
              >
                <MessageCircle className="h-4 w-4" />
                Send Copy on WhatsApp
              </button>
              <button
                onClick={() => setConfirmation(null)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 cursor-pointer"
              >
                Book Another Service
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Booking Form */}
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-8 rounded-3xl border border-sky-100 bg-white p-6 sm:p-8 shadow-sm space-y-6"
            >
              <div>
                <h2 className="font-display text-xl font-bold text-brand-950">1. Service &amp; Equipment Details</h2>
                <div className="mt-4 grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Select Service *</label>
                    <select
                      value={form.service_type}
                      onChange={(e) => setForm({ ...form, service_type: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                    >
                      {services.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name} (From ₹{s.startingPrice})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Customer Category *</label>
                    <select
                      value={form.customer_type}
                      onChange={(e) => setForm({ ...form, customer_type: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                    >
                      <option value="Residential">Residential (Home / Apartment)</option>
                      <option value="Commercial">Commercial (Office / Shop / Clinic / Hotel)</option>
                    </select>
                  </div>

                  {form.service_type === 'Other AC Service' && (
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-brand-800 mb-1">
                        Specify Other AC Service Needed *
                      </label>
                      <input
                        required
                        type="text"
                        value={form.custom_service_note}
                        onChange={(e) => setForm({ ...form, custom_service_note: e.target.value })}
                        placeholder="e.g., Pre-purchase AC check, outdoor stand welding, duct cleaning..."
                        className="w-full rounded-xl border border-brand-300 bg-brand-50/40 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">AC Type</label>
                    <select
                      value={form.ac_type}
                      onChange={(e) => setForm({ ...form, ac_type: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                    >
                      {AC_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">AC Brand</label>
                      <select
                        value={form.brand}
                        onChange={(e) => setForm({ ...form, brand: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                      >
                        {SUPPORTED_BRANDS.map((b) => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Units</label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={form.units_count}
                        onChange={(e) => setForm({ ...form, units_count: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h2 className="font-display text-xl font-bold text-brand-950">2. Contact &amp; Location (Andhra Pradesh)</h2>
                <div className="mt-4 grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                    <input
                      required
                      type="text"
                      value={form.customer_name}
                      onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                      placeholder="Your name"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number *</label>
                    <input
                      required
                      type="tel"
                      value={form.customer_phone}
                      onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                      placeholder="10-digit phone"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Email (for Confirmation) *</label>
                    <input
                      required
                      type="email"
                      value={form.customer_email}
                      onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4 grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">City / Town *</label>
                    <select
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                    >
                      {ANDHRA_CITIES.map((c) => (
                        <option key={c.city} value={c.city}>{c.city} ({c.district})</option>
                      ))}
                      <option value="Other AP Location">Other Andhra Pradesh Location</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Area / Colony / Landmark *</label>
                    <input
                      required
                      type="text"
                      value={form.area}
                      onChange={(e) => setForm({ ...form, area: e.target.value })}
                      placeholder="e.g. Patamata, Brodipet, MVP Colony"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Door Address *</label>
                  <input
                    required
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="House/Flat No., Street, Landmark"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h2 className="font-display text-xl font-bold text-brand-950">3. Schedule &amp; Payment</h2>
                <div className="mt-4 grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Date *</label>
                    <input
                      required
                      min={todayStr}
                      type="date"
                      value={form.preferred_date}
                      onChange={(e) => setForm({ ...form, preferred_date: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Time Slot (24/7 Available) *</label>
                    <select
                      value={form.preferred_slot}
                      onChange={(e) => setForm({ ...form, preferred_slot: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>{slot}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-xs font-bold text-slate-700 mb-2">Preferred Payment Method *</label>
                  <div className="grid grid-cols-2 gap-3">
                    {['UPI', 'Cash'].map((method) => (
                      <button
                        type="button"
                        key={method}
                        onClick={() => setForm({ ...form, payment_method: method })}
                        className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                          form.payment_method === method
                            ? 'border-brand-700 bg-brand-50 ring-2 ring-brand-600/20'
                            : 'border-slate-200 bg-white hover:border-brand-300'
                        }`}
                      >
                        <div className="font-display text-sm font-bold text-brand-950">Pay via {method}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {method === 'UPI' ? `GPay / PhonePe / Paytm (${siteConfig.upi_id})` : 'Pay cash after service completion'}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Issue / Request Notes</label>
                  <textarea
                    rows={3}
                    value={form.issue_description}
                    onChange={(e) => setForm({ ...form, issue_description: e.target.value })}
                    placeholder="Describe cooling problem, error code on display, floor number, etc."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-center gap-2 text-sm text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {error}
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 min-w-[210px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-900 to-brand-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-sky-900/20 hover:brightness-110 disabled:opacity-60 cursor-pointer transition"
                >
                  <CalendarCheck className="h-4 w-4" />
                  {submitting ? 'Submitting Booking...' : 'Confirm Website Booking'}
                </button>
                <button
                  type="button"
                  onClick={handleWhatsAppBooking}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white hover:bg-emerald-500 cursor-pointer transition"
                >
                  <MessageCircle className="h-4 w-4" />
                  Book on WhatsApp
                </button>
              </div>
            </form>

            {/* Right Summary Card */}
            <aside className="lg:col-span-4 space-y-5">
              <div className="rounded-3xl border border-sky-100 bg-white p-6 shadow-sm sticky top-24 space-y-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Booking Summary</span>
                  <h3 className="font-display text-xl font-extrabold text-brand-950 mt-1">{form.service_type}</h3>
                  <p className="text-xs text-slate-500 mt-1">{selectedServiceObj?.shortDesc}</p>
                </div>

                <div className="rounded-2xl bg-brand-50 p-4 border border-sky-100 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Base Rate / Unit</span>
                    <span className="font-bold text-brand-950">₹{selectedServiceObj?.startingPrice || 499}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Units</span>
                    <span className="font-bold text-brand-950">{form.units_count}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-sky-200 text-base">
                    <span className="font-bold text-brand-950">Estimated Starting</span>
                    <span className="font-extrabold text-brand-700">₹{estimatedTotal}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 pt-1">
                    Final quote confirmed after on-site inspection. Pay via {form.payment_method} only after work.
                  </p>
                </div>

                <div className="space-y-3 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-brand-600 shrink-0" />
                    <span>24/7 Service Available Across Andhra Pradesh</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-brand-600 shrink-0" />
                    <span>Email Alerts Sent to Customer &amp; {siteConfig.owner_name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-brand-600 shrink-0" />
                    <span>Cash &amp; UPI ({siteConfig.upi_id}) Accepted</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
