import React, { useEffect, useState, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import {
  ShieldCheck,
  CalendarClock,
  CheckCircle2,
  Mail,
  Users,
  MessageSquare,
  Image as ImageIcon,
  Search,
  RefreshCw,
  Trash2,
  Plus,
  AlertTriangle,
  IndianRupee,
  Wrench,
  Settings,
  Edit3,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { apiRequest } from '../lib/api';
import { BOOKING_STATUS_COLORS, GALLERY_CATEGORIES } from '../data/businessData';
import AdminSettingsTab from '../components/admin/AdminSettingsTab';
import {
  ConfirmDeleteModal,
  EditBookingModal,
  EditCustomerModal,
  EditGalleryModal,
  EditServiceModal,
} from '../components/admin/AdminModals';

const STATUS_OPTIONS = ['Pending', 'Confirmed', 'Technician Assigned', 'In Progress', 'Completed', 'Cancelled'];

export default function AdminDashboardPage() {
  const { user, loading } = useAuth();
  const { refreshSiteData } = useSiteConfig();

  const [tab, setTab] = useState('bookings');
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [servicesList, setServicesList] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [notifFilter, setNotifFilter] = useState('all');
  const [messages, setMessages] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [settingsForm, setSettingsForm] = useState(null);

  const [fetchError, setFetchError] = useState('');
  const [actionBanner, setActionBanner] = useState({ type: '', text: '' });
  const [pendingDelete, setPendingDelete] = useState(null);

  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [editingBooking, setEditingBooking] = useState(null);
  const [savingBooking, setSavingBooking] = useState(false);

  const [editingService, setEditingService] = useState(null);
  const [savingService, setSavingService] = useState(false);

  const [editingCustomer, setEditingCustomer] = useState(null);
  const [editingGallery, setEditingGallery] = useState(null);

  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');
  const [testCustomerEmail, setTestCustomerEmail] = useState('');
  const [testEmailStatus, setTestEmailStatus] = useState('');

  const [newGallery, setNewGallery] = useState({
    title: '',
    category: 'Repair',
    location: 'Patamata, Vijayawada',
    description: '',
    image_url: '/images/hero-ac.jpg',
  });

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const showBanner = (type, text) => {
    setActionBanner({ type, text });
  };

  const loadBookings = useCallback(async () => {
    try {
      const res = await apiRequest(
        `/api/admin/bookings?status=${encodeURIComponent(statusFilter)}&search=${encodeURIComponent(debouncedSearch)}`
      );
      setBookings(res.bookings || []);
    } catch (err) {
      showBanner('error', err.message || 'Failed to load bookings.');
    }
  }, [statusFilter, debouncedSearch]);

  const loadNotifications = useCallback(async () => {
    try {
      const notifQuery = notifFilter !== 'all' ? `?type=${notifFilter}` : '';
      const res = await apiRequest(`/api/admin/notifications${notifQuery}`);
      setNotifications(res.notifications || []);
    } catch (err) {
      showBanner('error', err.message || 'Failed to load email logs.');
    }
  }, [notifFilter]);

  const loadAll = useCallback(async () => {
    setFetchError('');
    const notifQuery = notifFilter !== 'all' ? `?type=${notifFilter}` : '';
    const results = await Promise.allSettled([
      apiRequest('/api/admin/overview'),
      apiRequest(
        `/api/admin/bookings?status=${encodeURIComponent(statusFilter)}&search=${encodeURIComponent(debouncedSearch)}`
      ),
      apiRequest('/api/admin/services'),
      apiRequest('/api/admin/customers'),
      apiRequest(`/api/admin/notifications${notifQuery}`),
      apiRequest('/api/admin/messages'),
      apiRequest('/api/gallery'),
      apiRequest('/api/admin/settings'),
    ]);

    const [ov, bk, sv, cu, nt, ms, gl, st] = results;
    if (ov.status === 'fulfilled') setStats(ov.value.stats);
    if (bk.status === 'fulfilled') setBookings(bk.value.bookings || []);
    if (sv.status === 'fulfilled') setServicesList(sv.value.services || []);
    if (cu.status === 'fulfilled') setCustomers(cu.value.customers || []);
    if (nt.status === 'fulfilled') setNotifications(nt.value.notifications || []);
    if (ms.status === 'fulfilled') setMessages(ms.value.messages || []);
    if (gl.status === 'fulfilled') setGallery(gl.value.items || []);
    if (st.status === 'fulfilled') setSettingsForm(st.value.settings);

    const failures = results.filter((r) => r.status === 'rejected');
    if (failures.length > 0) {
      setFetchError(
        `Some admin endpoints failed (${failures[0].reason?.message || 'error'}). If you recently updated the app, restart the server (Ctrl+C then npm start).`
      );
    }
  }, [statusFilter, debouncedSearch, notifFilter]);

  // Initial load & Refresh
  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Targeted refresh for booking search/filter
  useEffect(() => {
    if (user?.role === 'admin') {
      loadBookings();
    }
  }, [user, loadBookings]);

  // Targeted refresh for notification filter
  useEffect(() => {
    if (user?.role === 'admin') {
      loadNotifications();
    }
  }, [user, loadNotifications]);

  if (loading) {
    return <div className="p-12 text-center text-sm text-slate-500">Loading admin console...</div>;
  }
  if (!user || user.role !== 'admin') {
    return <Navigate to="/login" replace />;
  }

  const handleSaveBooking = async (e) => {
    e.preventDefault();
    if (!editingBooking) return;
    setSavingBooking(true);
    try {
      await apiRequest(`/api/admin/bookings/${editingBooking.id}`, {
        method: 'PATCH',
        body: JSON.stringify(editingBooking),
      });
      setEditingBooking(null);
      showBanner('success', 'Booking updated and email notifications dispatched.');
      await loadAll();
    } catch (err) {
      showBanner('error', err.message);
    } finally {
      setSavingBooking(false);
    }
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    if (!editingService) return;
    setSavingService(true);
    try {
      const payload = {
        name: editingService.name,
        shortDesc: editingService.shortDesc,
        startingPrice: Number(editingService.startingPrice),
        turnaround: editingService.turnaround,
        image: editingService.image,
        highlights: editingService.highlightsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        isActive: editingService.isActive,
      };
      if (editingService.isNew) {
        await apiRequest('/api/admin/services', { method: 'POST', body: JSON.stringify(payload) });
      } else {
        await apiRequest(`/api/admin/services/${editingService.dbId}`, { method: 'PUT', body: JSON.stringify(payload) });
      }
      setEditingService(null);
      showBanner('success', 'AC service saved and published live.');
      await loadAll();
      await refreshSiteData();
    } catch (err) {
      showBanner('error', err.message);
    } finally {
      setSavingService(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSavedMsg('');
    try {
      const res = await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsForm),
      });
      setSettingsForm(res.settings);
      setSettingsSavedMsg('Business & email settings saved and applied live!');
      await refreshSiteData();
      await loadAll();
    } catch (err) {
      showBanner('error', err.message);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSendTestEmail = async () => {
    setTestEmailStatus('Sending test alerts...');
    try {
      const res = await apiRequest('/api/admin/test-email', {
        method: 'POST',
        body: JSON.stringify({ testCustomerEmail: testCustomerEmail || user.email }),
      });
      setTestEmailStatus(`Admin Alert: ${res.adminTest?.status} | Customer Alert: ${res.custTest?.status || 'skipped'}`);
      await loadNotifications();
    } catch (err) {
      setTestEmailStatus(`Error: ${err.message}`);
    }
  };

  const handleSaveCustomer = async (e) => {
    e.preventDefault();
    if (!editingCustomer) return;
    try {
      await apiRequest(`/api/admin/customers/${editingCustomer.id}`, {
        method: 'PATCH',
        body: JSON.stringify(editingCustomer),
      });
      setEditingCustomer(null);
      showBanner('success', 'User account updated.');
      await loadAll();
    } catch (err) {
      showBanner('error', err.message);
    }
  };

  const handleAddGallery = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/gallery', {
        method: 'POST',
        body: JSON.stringify(newGallery),
      });
      setNewGallery({
        title: '',
        category: 'Repair',
        location: 'Patamata, Vijayawada',
        description: '',
        image_url: '/images/hero-ac.jpg',
      });
      showBanner('success', 'Gallery item published.');
      await loadAll();
    } catch (err) {
      showBanner('error', err.message);
    }
  };

  const handleSaveGalleryEdit = async (e) => {
    e.preventDefault();
    if (!editingGallery) return;
    try {
      await apiRequest(`/api/admin/gallery/${editingGallery.id}`, {
        method: 'PUT',
        body: JSON.stringify(editingGallery),
      });
      setEditingGallery(null);
      showBanner('success', 'Gallery item updated.');
      await loadAll();
    } catch (err) {
      showBanner('error', err.message);
    }
  };

  const handleMarkMessageReplied = async (id) => {
    try {
      await apiRequest(`/api/admin/messages/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Replied' }),
      });
      showBanner('success', 'Inquiry marked as replied.');
      await loadAll();
    } catch (err) {
      showBanner('error', err.message);
    }
  };

  const executePendingDelete = async () => {
    if (!pendingDelete) return;
    const { endpoint, successText, refreshSite } = pendingDelete;
    setPendingDelete(null);
    try {
      await apiRequest(endpoint, { method: 'DELETE' });
      showBanner('success', successText);
      await loadAll();
      if (refreshSite) await refreshSiteData();
    } catch (err) {
      showBanner('error', err.message);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-900 to-brand-600 text-white shadow-md">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-brand-950">
                Admin Full-Control Dashboard
              </h1>
              <p className="text-xs text-slate-500">
                Owner Console ({user.name} • {user.email}) — Modify bookings, services, site settings, gallery &amp; emails
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start">
            {stats && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${
                  stats.supabaseConnected
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    stats.supabaseConnected ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                {stats.supabaseConnected ? 'DB: Supabase Postgres' : 'DB: SQLite Fallback'}
              </span>
            )}
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Data
            </button>
          </div>
        </div>

        {fetchError && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs font-semibold text-amber-900 flex items-center gap-2.5" role="alert">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
            <span>{fetchError}</span>
          </div>
        )}

        {actionBanner.text && (
          <div
            role="status"
            className={`rounded-2xl border p-3.5 text-xs font-bold flex items-center justify-between gap-2 ${
              actionBanner.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            <span>{actionBanner.text}</span>
            <button
              type="button"
              onClick={() => setActionBanner({ type: '', text: '' })}
              className="underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="rounded-2xl border border-sky-100 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                Total Bookings <CalendarClock className="h-4 w-4 text-brand-600" />
              </div>
              <div className="mt-2 font-display text-2xl font-extrabold text-brand-950">{stats.totalBookings}</div>
            </div>
            <div className="rounded-2xl border border-sky-100 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                Active Queue <AlertTriangle className="h-4 w-4 text-amber-500" />
              </div>
              <div className="mt-2 font-display text-2xl font-extrabold text-amber-600">{stats.pendingBookings}</div>
            </div>
            <div className="rounded-2xl border border-sky-100 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                Completed <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 font-display text-2xl font-extrabold text-emerald-700">{stats.completedBookings}</div>
            </div>
            <div className="rounded-2xl border border-sky-100 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                Est. Revenue <IndianRupee className="h-4 w-4 text-brand-600" />
              </div>
              <div className="mt-2 font-display text-2xl font-extrabold text-brand-950">
                ₹{stats.estimatedRevenue.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="rounded-2xl border border-sky-100 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                Services Listed <Wrench className="h-4 w-4 text-brand-600" />
              </div>
              <div className="mt-2 font-display text-2xl font-extrabold text-brand-950">{stats.totalServices}</div>
            </div>
            <div className="rounded-2xl border border-sky-100 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                Email Alerts <Mail className="h-4 w-4 text-brand-600" />
              </div>
              <div className="mt-2 font-display text-2xl font-extrabold text-brand-950">{stats.totalEmails}</div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-b border-sky-100 pb-3">
          {[
            { id: 'bookings', label: `Bookings (${bookings.length})`, icon: CalendarClock },
            { id: 'services', label: `AC Services (${servicesList.length})`, icon: Wrench },
            { id: 'settings', label: 'Site & Email Settings', icon: Settings },
            { id: 'notifications', label: `Email Logs (${notifications.length})`, icon: Mail },
            { id: 'customers', label: `Users (${customers.length})`, icon: Users },
            { id: 'gallery', label: `Gallery (${gallery.length})`, icon: ImageIcon },
            { id: 'messages', label: `Inquiries (${messages.length})`, icon: MessageSquare },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                  tab === item.id
                    ? 'bg-brand-900 text-white shadow-sm'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-brand-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === 'bookings' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  aria-label="Search bookings"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search booking code, customer, phone, area..."
                  className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['All', ...STATUS_OPTIONS].map((s) => (
                  <button
                    type="button"
                    key={s}
                    onClick={() => setStatusFilter(s)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      statusFilter === s ? 'bg-brand-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-sky-100 bg-white shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-brand-50/80 text-brand-950 uppercase tracking-wider font-bold border-b border-sky-100">
                  <tr>
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Service &amp; AC</th>
                    <th className="px-4 py-3">Location &amp; Slot</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Status &amp; Tech</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((b) => (
                    <tr key={b.id} className="hover:bg-brand-50/30">
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-mono font-bold text-brand-950">{b.booking_code}</div>
                        <div className="text-[11px] text-slate-400">{b.customer_type}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-bold text-slate-900">{b.customer_name}</div>
                        <div className="text-slate-600">{b.customer_phone}</div>
                        <div className="text-[11px] text-slate-400">{b.customer_email}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-bold text-brand-900">{b.service_type}</div>
                        <div className="text-slate-600">
                          {b.units_count}x {b.brand} {b.ac_type}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-semibold text-slate-800">{b.area}, {b.city}</div>
                        <div className="text-[11px] text-slate-500">{b.preferred_date} • {b.preferred_slot}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-bold text-slate-900">₹{b.estimated_amount}</div>
                        <div className="text-[11px] text-slate-500">{b.payment_method} ({b.payment_status})</div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                            BOOKING_STATUS_COLORS[b.status] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {b.status}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-1">{b.assigned_technician || 'Unassigned'}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditingBooking({ ...b })}
                          className="rounded-lg bg-brand-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-brand-800 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete booking ${b.booking_code}`}
                          onClick={() =>
                            setPendingDelete({
                              endpoint: `/api/admin/bookings/${b.id}`,
                              message: `Permanently delete booking ${b.booking_code} for ${b.customer_name}?`,
                              successText: `Deleted booking ${b.booking_code}.`,
                            })
                          }
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {bookings.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        No bookings match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'services' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-brand-950">Manage AC Services &amp; Pricing</h2>
                <p className="text-xs text-slate-500">
                  Add new AC services, edit prices/descriptions, or toggle availability across Home, Services &amp; Booking pages.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditingService({
                    isNew: true,
                    name: '',
                    shortDesc: '',
                    startingPrice: 499,
                    turnaround: '24/7 Available',
                    image: '/images/hero-ac.jpg',
                    highlightsText: '',
                    isActive: true,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-800 cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Add New Service
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {servicesList.map((svc) => (
                <div
                  key={svc.dbId}
                  className={`rounded-2xl border p-5 bg-white shadow-2xs flex flex-col justify-between ${
                    svc.isActive ? 'border-sky-100' : 'border-slate-200 opacity-70'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-900 border border-brand-200">
                        ₹{svc.startingPrice}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          svc.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {svc.isActive ? 'Active' : 'Hidden'}
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-base font-bold text-brand-950">{svc.name}</h3>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2">{svc.shortDesc}</p>
                    <div className="mt-2 text-[11px] text-brand-700 font-semibold">{svc.turnaround}</div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingService({
                          ...svc,
                          isNew: false,
                          highlightsText: (svc.highlights || []).join('\n'),
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-900 hover:bg-brand-100 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete service ${svc.name}`}
                      onClick={() =>
                        setPendingDelete({
                          endpoint: `/api/admin/services/${svc.dbId}`,
                          message: `Delete AC service "${svc.name}" from the website?`,
                          successText: `Removed service "${svc.name}".`,
                          refreshSite: true,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <AdminSettingsTab
            settingsForm={settingsForm}
            setSettingsForm={setSettingsForm}
            savingSettings={savingSettings}
            settingsSavedMsg={settingsSavedMsg}
            onSaveSettings={handleSaveSettings}
            testCustomerEmail={testCustomerEmail}
            setTestCustomerEmail={setTestCustomerEmail}
            testEmailStatus={testEmailStatus}
            onSendTestEmail={handleSendTestEmail}
          />
        )}

        {tab === 'notifications' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-xs text-brand-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <strong>Email Delivery Mode:</strong>{' '}
                {stats?.smtpConfigured ? (
                  <span className="text-emerald-700 font-bold">SMTP Live Delivery Active (Admin + Customer)</span>
                ) : (
                  <span>
                    Simulated Queue Logged — configure Gmail App Password in{' '}
                    <button type="button" onClick={() => setTab('settings')} className="underline font-bold cursor-pointer">
                      Site &amp; Email Settings
                    </button>{' '}
                    to deliver real emails to both customers and <strong>Pagadalasairam013@gmail.com</strong>.
                  </span>
                )}
              </div>
              <div className="flex gap-1.5">
                {[
                  { id: 'all', label: 'All Emails' },
                  { id: 'admin', label: 'Admin Alerts' },
                  { id: 'customer', label: 'Customer Emails' },
                ].map((f) => (
                  <button
                    type="button"
                    key={f.id}
                    onClick={() => setNotifFilter(f.id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer ${
                      notifFilter === f.id ? 'bg-brand-900 text-white' : 'bg-white text-slate-600 border border-sky-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {notifications.map((n) => (
                <div key={n.id} className="rounded-2xl border border-sky-100 bg-white p-4 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          n.recipient_type === 'customer'
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-brand-100 text-brand-900'
                        }`}
                      >
                        {n.recipient_type || 'admin'}
                      </span>
                      <span className="font-display font-bold text-sm text-brand-950">{n.subject}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          n.status === 'sent'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : n.status === 'failed'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-sky-50 text-sky-700 border border-sky-200'
                        }`}
                      >
                        {n.status}
                      </span>
                      <span className="text-[11px] text-slate-400">{n.created_at}</span>
                    </div>
                  </div>
                  <div className="text-xs text-brand-700 font-semibold mt-1">To: {n.recipient_email}</div>
                  <p className="text-xs text-slate-600 mt-1.5">{n.body_preview}</p>
                  {n.error_message && <p className="text-xs text-rose-600 mt-1">Error: {n.error_message}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'customers' && (
          <div className="overflow-x-auto rounded-2xl border border-sky-100 bg-white shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-brand-50/80 text-brand-950 uppercase font-bold border-b border-sky-100">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">City &amp; Address</th>
                  <th className="px-4 py-3">Bookings</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-bold text-brand-950">{c.name}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          c.role === 'admin' ? 'bg-brand-900 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {c.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">{c.phone}</td>
                    <td className="px-4 py-3">{c.email}</td>
                    <td className="px-4 py-3">
                      {c.city} {c.address ? `• ${c.address}` : ''}
                    </td>
                    <td className="px-4 py-3 font-bold text-brand-700">{c.booking_count}</td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditingCustomer({ ...c })}
                        className="rounded-lg bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-900 hover:bg-brand-100 cursor-pointer"
                      >
                        Edit
                      </button>
                      {c.id !== user.id && (
                        <button
                          type="button"
                          aria-label={`Delete user ${c.email}`}
                          onClick={() =>
                            setPendingDelete({
                              endpoint: `/api/admin/customers/${c.id}`,
                              message: `Remove user account ${c.name} (${c.email})?`,
                              successText: `Removed user ${c.email}.`,
                            })
                          }
                          className="rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5 inline" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'gallery' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAddGallery}
              className="lg:col-span-4 rounded-2xl border border-sky-100 bg-white p-5 space-y-3 self-start"
            >
              <h3 className="font-display font-bold text-brand-950 flex items-center gap-1.5">
                <Plus className="h-4 w-4 text-brand-600" /> Add Gallery Showcase
              </h3>
              <input
                required
                type="text"
                aria-label="Gallery project title"
                value={newGallery.title}
                onChange={(e) => setNewGallery({ ...newGallery, title: e.target.value })}
                placeholder="Project Title"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <select
                aria-label="Gallery project category"
                value={newGallery.category}
                onChange={(e) => setNewGallery({ ...newGallery, category: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                {GALLERY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                required
                type="text"
                aria-label="Gallery project location"
                value={newGallery.location}
                onChange={(e) => setNewGallery({ ...newGallery, location: e.target.value })}
                placeholder="Location (e.g., Vijayawada)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <select
                aria-label="Gallery image"
                value={newGallery.image_url}
                onChange={(e) => setNewGallery({ ...newGallery, image_url: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="/images/hero-ac.jpg">AC Service &amp; Inspection Photo</option>
                <option value="/images/gallery-install.jpg">Split AC Installation Photo</option>
                <option value="/images/gallery-servicing.jpg">Foam-Jet Servicing Photo</option>
                <option value="/images/gallery-gas-pcb.jpg">Gas Filling &amp; PCB Repair Photo</option>
              </select>
              <textarea
                required
                rows={3}
                aria-label="Gallery project description"
                value={newGallery.description}
                onChange={(e) => setNewGallery({ ...newGallery, description: e.target.value })}
                placeholder="Brief work description..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-brand-900 py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                Publish to Gallery
              </button>
            </form>

            <div className="lg:col-span-8 grid sm:grid-cols-2 gap-4">
              {gallery.map((g) => (
                <div key={g.id} className="rounded-2xl border border-sky-100 bg-white overflow-hidden shadow-2xs">
                  <img src={g.image_url} alt={g.title} loading="lazy" className="h-36 w-full object-cover" />
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-800">
                        {g.category}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Edit gallery item ${g.title}`}
                          onClick={() => setEditingGallery({ ...g })}
                          className="text-brand-700 hover:text-brand-950 p-1 cursor-pointer"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete gallery item ${g.title}`}
                          onClick={() =>
                            setPendingDelete({
                              endpoint: `/api/admin/gallery/${g.id}`,
                              message: `Delete gallery item "${g.title}"?`,
                              successText: 'Gallery item removed.',
                            })
                          }
                          className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <h4 className="font-display font-bold text-sm text-brand-950 mt-2">{g.title}</h4>
                    <div className="text-[11px] text-brand-600 font-semibold">{g.location}</div>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{g.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'messages' && (
          <div className="space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-sky-100 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-brand-950">{m.subject}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        m.status === 'Unread'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    From <strong>{m.name}</strong> ({m.phone}) • {m.area} {m.email ? `• ${m.email}` : ''}
                  </div>
                  <p className="text-sm text-slate-700 mt-2">{m.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {m.status === 'Unread' && (
                    <button
                      type="button"
                      onClick={() => handleMarkMessageReplied(m.id)}
                      className="rounded-xl bg-brand-900 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      Mark Replied
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Delete message ${m.subject}`}
                    onClick={() =>
                      setPendingDelete({
                        endpoint: `/api/admin/messages/${m.id}`,
                        message: `Delete contact inquiry from ${m.name}?`,
                        successText: 'Contact inquiry deleted.',
                      })
                    }
                    className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <EditBookingModal
        booking={editingBooking}
        setBooking={setEditingBooking}
        servicesList={servicesList}
        saving={savingBooking}
        onSubmit={handleSaveBooking}
        onClose={() => setEditingBooking(null)}
      />

      <EditServiceModal
        service={editingService}
        setService={setEditingService}
        saving={savingService}
        onSubmit={handleSaveService}
        onClose={() => setEditingService(null)}
      />

      <EditCustomerModal
        customer={editingCustomer}
        setCustomer={setEditingCustomer}
        onSubmit={handleSaveCustomer}
        onClose={() => setEditingCustomer(null)}
      />

      <EditGalleryModal
        galleryItem={editingGallery}
        setGalleryItem={setEditingGallery}
        onSubmit={handleSaveGalleryEdit}
        onClose={() => setEditingGallery(null)}
      />

      <ConfirmDeleteModal
        pendingDelete={pendingDelete}
        onConfirm={executePendingDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
