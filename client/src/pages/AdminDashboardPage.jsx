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
  X,
  Wrench,
  Settings,
  Edit3,
  Send,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { apiRequest } from '../lib/api';
import { AC_TYPES, BOOKING_STATUS_COLORS, SUPPORTED_BRANDS, TIME_SLOTS } from '../data/businessData';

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

  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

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

  const loadAll = useCallback(async () => {
    setFetchError('');
    const notifQuery = notifFilter !== 'all' ? `?type=${notifFilter}` : '';
    const results = await Promise.allSettled([
      apiRequest('/api/admin/overview'),
      apiRequest(
        `/api/admin/bookings?status=${encodeURIComponent(statusFilter)}&search=${encodeURIComponent(searchQuery)}`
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
        `Some admin endpoints failed (${failures[0].reason?.message || 'error'}). If you recently updated the app, stop the running server (Ctrl+C) and run "npm start" again.`
      );
    }
  }, [statusFilter, searchQuery, notifFilter]);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    }
  }, [user, loadAll]);

  if (loading) {
    return <div className="p-12 text-center text-sm text-slate-500">Loading admin console...</div>;
  }
  if (!user || user.role !== 'admin') {
    return <Navigate to="/login" replace />;
  }

  // Booking Actions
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
      loadAll();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingBooking(false);
    }
  };

  const handleDeleteBooking = async (id) => {
    if (!window.confirm('Delete this booking permanently?')) return;
    await apiRequest(`/api/admin/bookings/${id}`, { method: 'DELETE' });
    loadAll();
  };

  // Service Actions
  const openNewServiceModal = () => {
    setEditingService({
      isNew: true,
      name: '',
      shortDesc: '',
      startingPrice: 499,
      turnaround: '24/7 Available',
      image: '/images/hero-ac.jpg',
      highlightsText: '',
      isActive: true,
    });
  };

  const openEditServiceModal = (svc) => {
    setEditingService({
      ...svc,
      isNew: false,
      highlightsText: (svc.highlights || []).join('\n'),
    });
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    if (!editingService) return;
    setSavingService(true);
    try {
      const payload = {
        name: editingService.name,
        shortDesc: editingService.shortDesc,
        startingPrice: Number(editingService.startingPrice) || 499,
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
      await loadAll();
      await refreshSiteData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingService(false);
    }
  };

  const handleDeleteService = async (dbId) => {
    if (!window.confirm('Delete this AC service from website?')) return;
    await apiRequest(`/api/admin/services/${dbId}`, { method: 'DELETE' });
    await loadAll();
    await refreshSiteData();
  };

  // Settings & SMTP Actions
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
      alert(err.message);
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
      setTestEmailStatus(
        `Admin Alert: ${res.adminTest?.status} | Customer Alert: ${res.custTest?.status || 'skipped'}`
      );
      loadAll();
    } catch (err) {
      setTestEmailStatus(`Error: ${err.message}`);
    }
  };

  // Customer Actions
  const handleSaveCustomer = async (e) => {
    e.preventDefault();
    if (!editingCustomer) return;
    await apiRequest(`/api/admin/customers/${editingCustomer.id}`, {
      method: 'PATCH',
      body: JSON.stringify(editingCustomer),
    });
    setEditingCustomer(null);
    loadAll();
  };

  const handleDeleteCustomer = async (id) => {
    if (!window.confirm('Remove this user account?')) return;
    try {
      await apiRequest(`/api/admin/customers/${id}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  // Gallery Actions
  const handleAddGallery = async (e) => {
    e.preventDefault();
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
    loadAll();
  };

  const handleSaveGalleryEdit = async (e) => {
    e.preventDefault();
    if (!editingGallery) return;
    await apiRequest(`/api/admin/gallery/${editingGallery.id}`, {
      method: 'PUT',
      body: JSON.stringify(editingGallery),
    });
    setEditingGallery(null);
    loadAll();
  };

  const handleDeleteGallery = async (id) => {
    await apiRequest(`/api/admin/gallery/${id}`, { method: 'DELETE' });
    loadAll();
  };

  // Messages Actions
  const handleMarkMessageReplied = async (id) => {
    await apiRequest(`/api/admin/messages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Replied' }),
    });
    loadAll();
  };

  const handleDeleteMessage = async (id) => {
    await apiRequest(`/api/admin/messages/${id}`, { method: 'DELETE' });
    loadAll();
  };

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Header */}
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

          <button
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer self-start"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh Data
          </button>
        </div>

        {fetchError && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs font-semibold text-amber-900 flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
            <span>{fetchError}</span>
          </div>
        )}

        {/* KPI Cards */}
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
              <div className="mt-2 font-display text-2xl font-extrabold text-emerald-700">
                {stats.completedBookings}
              </div>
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

        {/* Navigation Tabs */}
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

        {/* TAB 1: BOOKINGS */}
        {tab === 'bookings' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search booking code, customer, phone, area..."
                  className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['All', ...STATUS_OPTIONS].map((s) => (
                  <button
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
                        <div className="font-semibold text-slate-800">
                          {b.area}, {b.city}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {b.preferred_date} • {b.preferred_slot}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-bold text-slate-900">₹{b.estimated_amount}</div>
                        <div className="text-[11px] text-slate-500">
                          {b.payment_method} ({b.payment_status})
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                            BOOKING_STATUS_COLORS[b.status] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {b.status}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-1">
                          {b.assigned_technician || 'Unassigned'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => setEditingBooking({ ...b })}
                          className="rounded-lg bg-brand-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-brand-800 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteBooking(b.id)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                          title="Delete booking"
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

        {/* TAB 2: SERVICES CMS */}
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
                onClick={openNewServiceModal}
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
                      onClick={() => openEditServiceModal(svc)}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-900 hover:bg-brand-100 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => handleDeleteService(svc.dbId)}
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

        {/* TAB 3: SITE & EMAIL SETTINGS */}
        {tab === 'settings' && !settingsForm && (
          <div className="rounded-2xl border border-sky-100 bg-white p-8 text-center text-sm text-slate-600">
            Loading site &amp; email settings... If this stays blank, please restart the backend server (<code className="bg-slate-100 px-1.5 py-0.5 rounded">npm start</code>) and click Refresh Data.
          </div>
        )}
        {tab === 'settings' && settingsForm && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-8 rounded-2xl border border-sky-100 bg-white p-6 space-y-5 shadow-2xs"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-brand-950">Business Profile &amp; Website Copy</h2>
                <p className="text-xs text-slate-500">
                  Changes made here update the Home hero, Booking page, Contact details, and Email notifications live.
                </p>
              </div>

              {settingsSavedMsg && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-700">
                  {settingsSavedMsg}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Business Name</label>
                  <input
                    type="text"
                    value={settingsForm.business_name}
                    onChange={(e) => setSettingsForm({ ...settingsForm, business_name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Owner Name</label>
                  <input
                    type="text"
                    value={settingsForm.owner_name}
                    onChange={(e) => setSettingsForm({ ...settingsForm, owner_name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone / WhatsApp</label>
                  <input
                    type="text"
                    value={settingsForm.phone}
                    onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Admin Notification Email</label>
                  <input
                    type="email"
                    value={settingsForm.email}
                    onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Short Location</label>
                  <input
                    type="text"
                    value={settingsForm.location}
                    onChange={(e) => setSettingsForm({ ...settingsForm, location: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">UPI ID</label>
                  <input
                    type="text"
                    value={settingsForm.upi_id}
                    onChange={(e) => setSettingsForm({ ...settingsForm, upi_id: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Homepage Hero Title</label>
                <input
                  type="text"
                  value={settingsForm.hero_title}
                  onChange={(e) => setSettingsForm({ ...settingsForm, hero_title: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Homepage Hero Subtitle</label>
                <textarea
                  rows={2}
                  value={settingsForm.hero_subtitle}
                  onChange={(e) => setSettingsForm({ ...settingsForm, hero_subtitle: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-4">
                <div>
                  <h3 className="font-display text-base font-bold text-brand-950">
                    Live SMTP Email Configuration (For Both Admin &amp; Customer Emails)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Enter your Gmail address &amp; 16-character Gmail App Password to send real emails to both customers
                    and {settingsForm.email}.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">SMTP Host</label>
                    <input
                      type="text"
                      value={settingsForm.smtp_host}
                      onChange={(e) => setSettingsForm({ ...settingsForm, smtp_host: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">SMTP Port</label>
                    <input
                      type="text"
                      value={settingsForm.smtp_port}
                      onChange={(e) => setSettingsForm({ ...settingsForm, smtp_port: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">SMTP Email (e.g. Gmail)</label>
                    <input
                      type="email"
                      value={settingsForm.smtp_user}
                      onChange={(e) => setSettingsForm({ ...settingsForm, smtp_user: e.target.value })}
                      placeholder="Pagadalasairam013@gmail.com"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">SMTP App Password</label>
                    <input
                      type="password"
                      value={settingsForm.smtp_pass}
                      onChange={(e) => setSettingsForm({ ...settingsForm, smtp_pass: e.target.value })}
                      placeholder="16-char Gmail App Password"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="rounded-xl bg-brand-900 px-6 py-3 text-sm font-bold text-white hover:bg-brand-800 cursor-pointer"
              >
                {savingSettings ? 'Saving Settings...' : 'Save All Site & Email Settings'}
              </button>
            </form>

            <div className="lg:col-span-4 space-y-4">
              <div className="rounded-2xl border border-sky-100 bg-white p-5 space-y-4 shadow-2xs">
                <h3 className="font-display font-bold text-brand-950 flex items-center gap-2">
                  <Send className="h-4 w-4 text-brand-600" /> Test Dual Email Alerts
                </h3>
                <p className="text-xs text-slate-600">
                  Triggers a test booking confirmation to a customer email AND an admin alert to{' '}
                  <strong>{settingsForm.email}</strong>.
                </p>
                <input
                  type="email"
                  value={testCustomerEmail}
                  onChange={(e) => setTestCustomerEmail(e.target.value)}
                  placeholder="Test customer email (optional)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleSendTestEmail}
                  className="w-full rounded-xl bg-brand-700 py-2.5 text-xs font-bold text-white hover:bg-brand-800 cursor-pointer"
                >
                  Send Test Admin &amp; Customer Emails
                </button>
                {testEmailStatus && (
                  <div className="rounded-xl bg-brand-50 border border-sky-200 p-3 text-xs text-brand-900">
                    {testEmailStatus}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: EMAIL NOTIFICATIONS */}
        {tab === 'notifications' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-xs text-brand-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <strong>Email Delivery Mode:</strong>{' '}
                {stats?.smtpConfigured ? (
                  <span className="text-emerald-700 font-bold">SMTP Live Delivery Active (Admin + Customer)</span>
                ) : (
                  <span>
                    Simulated Queue Logged — configure Gmail App Password in the{' '}
                    <button onClick={() => setTab('settings')} className="underline font-bold cursor-pointer">
                      Site &amp; Email Settings
                    </button>{' '}
                    tab to deliver real emails to both customers and <strong>Pagadalasairam013@gmail.com</strong>.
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

        {/* TAB 5: CUSTOMERS & USERS */}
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
                        onClick={() => setEditingCustomer({ ...c })}
                        className="rounded-lg bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-900 hover:bg-brand-100 cursor-pointer"
                      >
                        Edit
                      </button>
                      {c.id !== user.id && (
                        <button
                          onClick={() => handleDeleteCustomer(c.id)}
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

        {/* TAB 6: GALLERY MANAGER */}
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
                value={newGallery.title}
                onChange={(e) => setNewGallery({ ...newGallery, title: e.target.value })}
                placeholder="Project Title"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <select
                value={newGallery.category}
                onChange={(e) => setNewGallery({ ...newGallery, category: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                {['Installation', 'Servicing', 'Gas Filling', 'Board Repair', 'Repair'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                required
                type="text"
                value={newGallery.location}
                onChange={(e) => setNewGallery({ ...newGallery, location: e.target.value })}
                placeholder="Location (e.g., Vijayawada)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <select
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
                  <img src={g.image_url} alt={g.title} className="h-36 w-full object-cover" />
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-800">
                        {g.category}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setEditingGallery({ ...g })}
                          className="text-brand-700 hover:text-brand-950 p-1 cursor-pointer"
                          title="Edit gallery item"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteGallery(g.id)}
                          className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                          title="Delete gallery item"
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

        {/* TAB 7: CONTACT INQUIRIES */}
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
                      onClick={() => handleMarkMessageReplied(m.id)}
                      className="rounded-xl bg-brand-900 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      Mark Replied
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteMessage(m.id)}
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

      {/* Modal: Full Edit Booking */}
      {editingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveBooking}
            className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl space-y-4 border border-sky-100 my-8"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="font-mono text-xs font-bold text-brand-600">{editingBooking.booking_code}</div>
                <h3 className="font-display text-lg font-extrabold text-brand-950">
                  Edit Booking Details
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Customer Name</label>
                <input
                  type="text"
                  value={editingBooking.customer_name}
                  onChange={(e) => setEditingBooking({ ...editingBooking, customer_name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={editingBooking.customer_phone}
                  onChange={(e) => setEditingBooking({ ...editingBooking, customer_phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Customer Email</label>
                <input
                  type="email"
                  value={editingBooking.customer_email}
                  onChange={(e) => setEditingBooking({ ...editingBooking, customer_email: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Service Type</label>
                <select
                  value={editingBooking.service_type}
                  onChange={(e) => setEditingBooking({ ...editingBooking, service_type: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  {servicesList.map((s) => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">AC Type</label>
                <select
                  value={editingBooking.ac_type}
                  onChange={(e) => setEditingBooking({ ...editingBooking, ac_type: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  {AC_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Brand</label>
                <select
                  value={editingBooking.brand}
                  onChange={(e) => setEditingBooking({ ...editingBooking, brand: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  {SUPPORTED_BRANDS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Date</label>
                <input
                  type="date"
                  value={editingBooking.preferred_date}
                  onChange={(e) => setEditingBooking({ ...editingBooking, preferred_date: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Time Slot</label>
                <select
                  value={editingBooking.preferred_slot}
                  onChange={(e) => setEditingBooking({ ...editingBooking, preferred_slot: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>{slot}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Amount (₹)</label>
                <input
                  type="number"
                  value={editingBooking.estimated_amount}
                  onChange={(e) => setEditingBooking({ ...editingBooking, estimated_amount: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Booking Status</label>
                <select
                  value={editingBooking.status}
                  onChange={(e) => setEditingBooking({ ...editingBooking, status: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Status</label>
                <select
                  value={editingBooking.payment_status}
                  onChange={(e) => setEditingBooking({ ...editingBooking, payment_status: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="Pending">Pending</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Assigned Technician</label>
                <input
                  type="text"
                  value={editingBooking.assigned_technician || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, assigned_technician: e.target.value })}
                  placeholder="e.g., Sai Ram / Mahesh"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Admin / Technician Notes</label>
              <textarea
                rows={2}
                value={editingBooking.admin_notes || ''}
                onChange={(e) => setEditingBooking({ ...editingBooking, admin_notes: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <p className="text-[11px] text-slate-500">
              Updating status, technician, or schedule automatically notifies both the customer and admin by email.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingBooking}
                className="rounded-xl bg-brand-900 px-5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                {savingBooking ? 'Saving...' : 'Save & Notify Both'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Add / Edit Service */}
      {editingService && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSaveService}
            className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4 border border-sky-100"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-lg font-extrabold text-brand-950">
                {editingService.isNew ? 'Add New AC Service' : `Edit Service: ${editingService.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingService(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Service Name *</label>
                <input
                  required
                  type="text"
                  value={editingService.name}
                  onChange={(e) => setEditingService({ ...editingService, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Starting Price (₹) *</label>
                <input
                  required
                  type="number"
                  value={editingService.startingPrice}
                  onChange={(e) => setEditingService({ ...editingService, startingPrice: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Turnaround / Availability</label>
                <input
                  type="text"
                  value={editingService.turnaround}
                  onChange={(e) => setEditingService({ ...editingService, turnaround: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Image</label>
                <select
                  value={editingService.image}
                  onChange={(e) => setEditingService({ ...editingService, image: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="/images/hero-ac.jpg">AC Service Photo</option>
                  <option value="/images/gallery-install.jpg">AC Installation Photo</option>
                  <option value="/images/gallery-servicing.jpg">Foam-Jet Servicing Photo</option>
                  <option value="/images/gallery-gas-pcb.jpg">Gas &amp; PCB Photo</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Short Description *</label>
              <textarea
                required
                rows={2}
                value={editingService.shortDesc}
                onChange={(e) => setEditingService({ ...editingService, shortDesc: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Checklist Highlights (1 per line)</label>
              <textarea
                rows={4}
                value={editingService.highlightsText}
                onChange={(e) => setEditingService({ ...editingService, highlightsText: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={editingService.isActive}
                onChange={(e) => setEditingService({ ...editingService, isActive: e.target.checked })}
              />
              Visible to customers on website
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingService(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingService}
                className="rounded-xl bg-brand-900 px-5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                {savingService ? 'Saving...' : 'Save Service'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Edit Customer */}
      {editingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSaveCustomer}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4 border border-sky-100"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-lg font-extrabold text-brand-950">Edit User Account</h3>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <input
              required
              type="text"
              value={editingCustomer.name}
              onChange={(e) => setEditingCustomer({ ...editingCustomer, name: e.target.value })}
              placeholder="Name"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              required
              type="text"
              value={editingCustomer.phone}
              onChange={(e) => setEditingCustomer({ ...editingCustomer, phone: e.target.value })}
              placeholder="Phone"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={editingCustomer.city}
              onChange={(e) => setEditingCustomer({ ...editingCustomer, city: e.target.value })}
              placeholder="City"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={editingCustomer.address}
              onChange={(e) => setEditingCustomer({ ...editingCustomer, address: e.target.value })}
              placeholder="Address"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={editingCustomer.role}
              onChange={(e) => setEditingCustomer({ ...editingCustomer, role: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="customer">Customer</option>
              <option value="admin">Admin</option>
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-brand-900 px-5 py-2 text-xs font-bold text-white cursor-pointer">
                Save User
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Edit Gallery */}
      {editingGallery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSaveGalleryEdit}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4 border border-sky-100"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-lg font-extrabold text-brand-950">Edit Gallery Item</h3>
              <button
                type="button"
                onClick={() => setEditingGallery(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <input
              required
              type="text"
              value={editingGallery.title}
              onChange={(e) => setEditingGallery({ ...editingGallery, title: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={editingGallery.category}
              onChange={(e) => setEditingGallery({ ...editingGallery, category: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {['Installation', 'Servicing', 'Gas Filling', 'Board Repair', 'Repair'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              required
              type="text"
              value={editingGallery.location}
              onChange={(e) => setEditingGallery({ ...editingGallery, location: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <textarea
              required
              rows={3}
              value={editingGallery.description}
              onChange={(e) => setEditingGallery({ ...editingGallery, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingGallery(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-brand-900 px-5 py-2 text-xs font-bold text-white cursor-pointer">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
