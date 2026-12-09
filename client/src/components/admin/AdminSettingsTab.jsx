import React from 'react';
import { Send } from 'lucide-react';

export default function AdminSettingsTab({
  settingsForm,
  setSettingsForm,
  savingSettings,
  settingsSavedMsg,
  onSaveSettings,
  testCustomerEmail,
  setTestCustomerEmail,
  testEmailStatus,
  onSendTestEmail,
}) {
  if (!settingsForm) {
    return (
      <div className="rounded-2xl border border-sky-100 bg-white p-8 text-center text-sm text-slate-600">
        Loading site &amp; email settings... If this stays blank, please restart the backend server (
        <code className="bg-slate-100 px-1.5 py-0.5 rounded">npm start</code>) and click Refresh Data.
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form
        onSubmit={onSaveSettings}
        className="lg:col-span-8 rounded-2xl border border-sky-100 bg-white p-6 space-y-5 shadow-2xs"
      >
        <div>
          <h2 className="font-display text-lg font-bold text-brand-950">Business Profile &amp; Website Copy</h2>
          <p className="text-xs text-slate-500">
            Changes made here update the Home hero, Footer, Contact details, About page, and Email notifications live.
          </p>
        </div>

        {settingsSavedMsg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-700">
            {settingsSavedMsg}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-biz" className="block text-xs font-bold text-slate-700 mb-1">Business Name</label>
            <input
              id="set-biz"
              type="text"
              value={settingsForm.business_name}
              onChange={(e) => setSettingsForm({ ...settingsForm, business_name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-owner" className="block text-xs font-bold text-slate-700 mb-1">Owner Name</label>
            <input
              id="set-owner"
              type="text"
              value={settingsForm.owner_name}
              onChange={(e) => setSettingsForm({ ...settingsForm, owner_name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-phone" className="block text-xs font-bold text-slate-700 mb-1">Phone / WhatsApp</label>
            <input
              id="set-phone"
              type="text"
              value={settingsForm.phone}
              onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-email" className="block text-xs font-bold text-slate-700 mb-1">Admin Notification Email</label>
            <input
              id="set-email"
              type="email"
              value={settingsForm.email}
              onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-loc" className="block text-xs font-bold text-slate-700 mb-1">Short Location</label>
            <input
              id="set-loc"
              type="text"
              value={settingsForm.location}
              onChange={(e) => setSettingsForm({ ...settingsForm, location: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-upi" className="block text-xs font-bold text-slate-700 mb-1">UPI ID</label>
            <input
              id="set-upi"
              type="text"
              value={settingsForm.upi_id}
              onChange={(e) => setSettingsForm({ ...settingsForm, upi_id: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="set-hero-title" className="block text-xs font-bold text-slate-700 mb-1">Homepage Hero Title</label>
          <input
            id="set-hero-title"
            type="text"
            value={settingsForm.hero_title}
            onChange={(e) => setSettingsForm({ ...settingsForm, hero_title: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="set-hero-sub" className="block text-xs font-bold text-slate-700 mb-1">Homepage Hero Subtitle</label>
          <textarea
            id="set-hero-sub"
            rows={2}
            value={settingsForm.hero_subtitle}
            onChange={(e) => setSettingsForm({ ...settingsForm, hero_subtitle: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div className="pt-4 border-t border-slate-100 space-y-4">
          <div>
            <h3 className="font-display text-base font-bold text-brand-950">
              Live SMTP Email Configuration (Encrypted at Rest)
            </h3>
            <p className="text-xs text-slate-500">
              Enter your Gmail address &amp; 16-character Gmail App Password to send real emails to both customers and{' '}
              {settingsForm.email}.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-smtp-host" className="block text-xs font-bold text-slate-700 mb-1">SMTP Host</label>
              <input
                id="set-smtp-host"
                type="text"
                value={settingsForm.smtp_host}
                onChange={(e) => setSettingsForm({ ...settingsForm, smtp_host: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="set-smtp-port" className="block text-xs font-bold text-slate-700 mb-1">SMTP Port</label>
              <input
                id="set-smtp-port"
                type="text"
                value={settingsForm.smtp_port}
                onChange={(e) => setSettingsForm({ ...settingsForm, smtp_port: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="set-smtp-user" className="block text-xs font-bold text-slate-700 mb-1">SMTP Email (e.g. Gmail)</label>
              <input
                id="set-smtp-user"
                type="email"
                value={settingsForm.smtp_user}
                onChange={(e) => setSettingsForm({ ...settingsForm, smtp_user: e.target.value })}
                placeholder="Pagadalasairam013@gmail.com"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="set-smtp-pass" className="block text-xs font-bold text-slate-700 mb-1">SMTP App Password</label>
              <input
                id="set-smtp-pass"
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
            aria-label="Test customer email"
            value={testCustomerEmail}
            onChange={(e) => setTestCustomerEmail(e.target.value)}
            placeholder="Test customer email (optional)"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <button
            type="button"
            onClick={onSendTestEmail}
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
  );
}
