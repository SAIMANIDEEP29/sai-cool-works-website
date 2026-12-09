import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { CalendarCheck, History, MapPin, Wrench, XCircle, RefreshCw, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { BOOKING_STATUS_COLORS } from '../data/businessData';

export default function BookingHistoryPage() {
  const { user, loading } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [actionError, setActionError] = useState('');
  const [filter, setFilter] = useState('All');

  const loadBookings = async () => {
    setFetching(true);
    setActionError('');
    try {
      const res = await apiRequest('/api/bookings/my');
      setBookings(res.bookings || []);
    } catch (err) {
      setActionError(err.message || 'Unable to load bookings.');
      setBookings([]);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    if (user) loadBookings();
  }, [user]);

  if (loading) {
    return <div className="p-12 text-center text-sm text-slate-500">Loading...</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleCancel = async (id) => {
    setActionError('');
    try {
      await apiRequest(`/api/bookings/${id}/cancel`, { method: 'PATCH' });
      loadBookings();
    } catch (err) {
      setActionError(err.message || 'Unable to cancel booking.');
    }
  };

  const filtered = filter === 'All' ? bookings : bookings.filter((b) => b.status === filter);

  return (
    <div className="bg-slate-50 min-h-[80vh] py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-900 text-white">
              <History className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-brand-950">My Booking History</h1>
              <p className="text-xs text-slate-500">Track active requests, assigned technicians, and past services.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadBookings}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
            <Link
              to="/book"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-900 px-4 py-2 text-xs font-bold text-white hover:bg-brand-800"
            >
              <CalendarCheck className="h-4 w-4" /> New Booking
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {['All', 'Pending', 'Confirmed', 'Technician Assigned', 'In Progress', 'Completed', 'Cancelled'].map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => setFilter(s)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                filter === s ? 'bg-brand-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {actionError && (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-center gap-2 text-xs text-rose-700" role="alert">
            <AlertCircle className="h-4 w-4 shrink-0" /> {actionError}
          </div>
        )}

        {fetching ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 border border-sky-100">
            Loading your bookings...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-white p-10 text-center border border-sky-100">
            <Wrench className="h-10 w-10 text-brand-300 mx-auto mb-3" />
            <h2 className="font-display text-lg font-bold text-brand-950">No bookings found</h2>
            <p className="text-sm text-slate-500 mt-1">Ready for AC repair, servicing, or installation?</p>
            <Link
              to="/book"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-900 px-5 py-2.5 text-xs font-bold text-white"
            >
              Book AC Service
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl border border-sky-100 bg-white p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-bold rounded-lg bg-brand-50 px-2.5 py-1 text-brand-900 border border-brand-200">
                      {b.booking_code}
                    </span>
                    <span
                      className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                        BOOKING_STATUS_COLORS[b.status] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {b.status}
                    </span>
                    <span className="text-xs text-slate-500">
                      {b.preferred_date} • {b.preferred_slot}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-brand-950">
                    {b.service_type} — {b.units_count}x {b.brand} {b.ac_type}
                  </h3>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-brand-600" /> {b.address}, {b.area}, {b.city}
                    </span>
                    <span>
                      <strong>Technician:</strong> {b.assigned_technician || 'Assigning shortly'}
                    </span>
                    <span>
                      <strong>Payment:</strong> {b.payment_method} ({b.payment_status}) • ₹{b.estimated_amount}
                    </span>
                  </div>

                  {b.issue_description && (
                    <p className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                      {b.issue_description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap lg:flex-col items-end gap-2 shrink-0">
                  <Link
                    to={`/book?service=${encodeURIComponent(b.service_type)}`}
                    className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-2 text-xs font-bold text-brand-900 hover:bg-brand-100"
                  >
                    Book Again
                  </Link>
                  {['Pending', 'Confirmed'].includes(b.status) && (
                    <button
                      onClick={() => handleCancel(b.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
