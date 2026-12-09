import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { User, Save, CheckCircle2, History, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, loading, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    city: '',
    address: '',
    newPassword: '',
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        phone: user.phone || '',
        city: user.city || 'Vijayawada',
        address: user.address || '',
        newPassword: '',
      });
    }
  }, [user]);

  if (loading) {
    return <div className="p-12 text-center text-sm text-slate-500">Loading profile...</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedMsg('');
    try {
      await updateProfile(form);
      setSavedMsg('Profile updated successfully.');
      setForm((p) => ({ ...p, newPassword: '' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-[80vh] py-10">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-900 text-white">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-brand-950">Customer Profile</h1>
              <p className="text-xs text-slate-500">{user.email} • Role: {user.role}</p>
            </div>
          </div>
          <Link
            to="/bookings"
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-white px-4 py-2 text-xs font-bold text-brand-900 hover:bg-brand-50"
          >
            <History className="h-4 w-4 text-brand-600" />
            View Booking History
          </Link>
        </div>

        <div className="rounded-3xl border border-sky-100 bg-white p-6 sm:p-8 shadow-sm">
          {savedMsg && (
            <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> {savedMsg}
            </div>
          )}
          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-center gap-2 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4" /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  id="prof-name"
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prof-phone" className="block text-xs font-bold text-slate-700 mb-1">Phone Number *</label>
                <input
                  id="prof-phone"
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-email" className="block text-xs font-bold text-slate-700 mb-1">Email (Read Only)</label>
                <input
                  id="prof-email"
                  disabled
                  type="email"
                  value={user.email}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
                />
              </div>
              <div>
                <label htmlFor="prof-city" className="block text-xs font-bold text-slate-700 mb-1">City</label>
                <input
                  id="prof-city"
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-address" className="block text-xs font-bold text-slate-700 mb-1">Saved Service Address</label>
              <input
                id="prof-address"
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-password" className="block text-xs font-bold text-slate-700 mb-1">Change Password (Optional)</label>
              <input
                id="prof-password"
                type="password"
                minLength={6}
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                placeholder="Leave blank to keep current password"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-900 px-6 py-3 text-sm font-bold text-white hover:bg-brand-800 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
