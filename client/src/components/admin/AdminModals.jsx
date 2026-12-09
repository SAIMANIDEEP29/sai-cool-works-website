import React, { useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import { AC_TYPES, GALLERY_CATEGORIES, SUPPORTED_BRANDS, TIME_SLOTS } from '../../data/businessData';

const STATUS_OPTIONS = ['Pending', 'Confirmed', 'Technician Assigned', 'In Progress', 'Completed', 'Cancelled'];

function ModalFrame({ title, subtitle, onClose, maxWidth = 'max-w-lg', children }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} rounded-3xl bg-white p-6 shadow-2xl space-y-4 border border-sky-100 my-8`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            {subtitle && <div className="font-mono text-xs font-bold text-brand-600">{subtitle}</div>}
            <h3 className="font-display text-lg font-extrabold text-brand-950">{title}</h3>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDeleteModal({ pendingDelete, onConfirm, onCancel }) {
  if (!pendingDelete) return null;
  return (
    <ModalFrame title="Confirm Removal" onClose={onCancel} maxWidth="max-w-md">
      <div className="flex items-start gap-3 text-sm text-slate-700">
        <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
        <p>{pendingDelete.message}</p>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
        >
          Delete
        </button>
      </div>
    </ModalFrame>
  );
}

export function EditBookingModal({ booking, setBooking, servicesList, saving, onSubmit, onClose }) {
  if (!booking) return null;
  return (
    <ModalFrame title="Edit Booking Details" subtitle={booking.booking_code} onClose={onClose} maxWidth="max-w-2xl">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="bk-name" className="block text-xs font-bold text-slate-700 mb-1">Customer Name</label>
            <input
              id="bk-name"
              type="text"
              value={booking.customer_name}
              onChange={(e) => setBooking({ ...booking, customer_name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor="bk-phone" className="block text-xs font-bold text-slate-700 mb-1">Phone</label>
            <input
              id="bk-phone"
              type="text"
              value={booking.customer_phone}
              onChange={(e) => setBooking({ ...booking, customer_phone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor="bk-email" className="block text-xs font-bold text-slate-700 mb-1">Customer Email</label>
            <input
              id="bk-email"
              type="email"
              value={booking.customer_email}
              onChange={(e) => setBooking({ ...booking, customer_email: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="bk-service" className="block text-xs font-bold text-slate-700 mb-1">Service Type</label>
            <select
              id="bk-service"
              value={booking.service_type}
              onChange={(e) => setBooking({ ...booking, service_type: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            >
              {servicesList.map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="bk-actype" className="block text-xs font-bold text-slate-700 mb-1">AC Type</label>
            <select
              id="bk-actype"
              value={booking.ac_type}
              onChange={(e) => setBooking({ ...booking, ac_type: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            >
              {AC_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="bk-brand" className="block text-xs font-bold text-slate-700 mb-1">Brand</label>
            <select
              id="bk-brand"
              value={booking.brand}
              onChange={(e) => setBooking({ ...booking, brand: e.target.value })}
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
            <label htmlFor="bk-date" className="block text-xs font-bold text-slate-700 mb-1">Preferred Date</label>
            <input
              id="bk-date"
              type="date"
              value={booking.preferred_date}
              onChange={(e) => setBooking({ ...booking, preferred_date: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor="bk-slot" className="block text-xs font-bold text-slate-700 mb-1">Time Slot</label>
            <select
              id="bk-slot"
              value={booking.preferred_slot}
              onChange={(e) => setBooking({ ...booking, preferred_slot: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>{slot}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="bk-amount" className="block text-xs font-bold text-slate-700 mb-1">Amount (₹)</label>
            <input
              id="bk-amount"
              type="number"
              min={0}
              value={booking.estimated_amount}
              onChange={(e) => setBooking({ ...booking, estimated_amount: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="bk-status" className="block text-xs font-bold text-slate-700 mb-1">Booking Status</label>
            <select
              id="bk-status"
              value={booking.status}
              onChange={(e) => setBooking({ ...booking, status: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="bk-pay-status" className="block text-xs font-bold text-slate-700 mb-1">Payment Status</label>
            <select
              id="bk-pay-status"
              value={booking.payment_status}
              onChange={(e) => setBooking({ ...booking, payment_status: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            >
              <option value="Pending">Pending</option>
              <option value="Paid">Paid</option>
            </select>
          </div>
          <div>
            <label htmlFor="bk-tech" className="block text-xs font-bold text-slate-700 mb-1">Assigned Technician</label>
            <input
              id="bk-tech"
              type="text"
              value={booking.assigned_technician || ''}
              onChange={(e) => setBooking({ ...booking, assigned_technician: e.target.value })}
              placeholder="e.g., Sai Ram / Mahesh"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div>
          <label htmlFor="bk-notes" className="block text-xs font-bold text-slate-700 mb-1">Admin / Technician Notes</label>
          <textarea
            id="bk-notes"
            rows={2}
            value={booking.admin_notes || ''}
            onChange={(e) => setBooking({ ...booking, admin_notes: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        <p className="text-[11px] text-slate-500">
          Updating status, technician, or schedule automatically notifies both the customer and admin by email.
        </p>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-brand-900 px-5 py-2 text-xs font-bold text-white cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save & Notify Both'}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

export function EditServiceModal({ service, setService, saving, onSubmit, onClose }) {
  if (!service) return null;
  return (
    <ModalFrame
      title={service.isNew ? 'Add New AC Service' : `Edit Service: ${service.name}`}
      onClose={onClose}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="svc-name" className="block text-xs font-bold text-slate-700 mb-1">Service Name *</label>
            <input
              id="svc-name"
              required
              type="text"
              value={service.name}
              onChange={(e) => setService({ ...service, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="svc-price" className="block text-xs font-bold text-slate-700 mb-1">Starting Price (₹) *</label>
            <input
              id="svc-price"
              required
              type="number"
              min={0}
              value={service.startingPrice}
              onChange={(e) => setService({ ...service, startingPrice: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="svc-turn" className="block text-xs font-bold text-slate-700 mb-1">Turnaround / Availability</label>
            <input
              id="svc-turn"
              type="text"
              value={service.turnaround}
              onChange={(e) => setService({ ...service, turnaround: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="svc-img" className="block text-xs font-bold text-slate-700 mb-1">Image</label>
            <select
              id="svc-img"
              value={service.image}
              onChange={(e) => setService({ ...service, image: e.target.value })}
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
          <label htmlFor="svc-desc" className="block text-xs font-bold text-slate-700 mb-1">Short Description *</label>
          <textarea
            id="svc-desc"
            required
            rows={2}
            value={service.shortDesc}
            onChange={(e) => setService({ ...service, shortDesc: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="svc-highlights" className="block text-xs font-bold text-slate-700 mb-1">Checklist Highlights (1 per line)</label>
          <textarea
            id="svc-highlights"
            rows={4}
            value={service.highlightsText}
            onChange={(e) => setService({ ...service, highlightsText: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
          <input
            type="checkbox"
            checked={service.isActive}
            onChange={(e) => setService({ ...service, isActive: e.target.checked })}
          />
          Visible to customers on website
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-brand-900 px-5 py-2 text-xs font-bold text-white cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Service'}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

export function EditCustomerModal({ customer, setCustomer, onSubmit, onClose }) {
  if (!customer) return null;
  return (
    <ModalFrame title="Edit User Account" onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={onSubmit} className="space-y-4">
        <input
          required
          type="text"
          aria-label="User name"
          value={customer.name}
          onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
          placeholder="Name"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
        <input
          required
          type="text"
          aria-label="User phone"
          value={customer.phone}
          onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
          placeholder="Phone"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
        <input
          type="text"
          aria-label="User city"
          value={customer.city}
          onChange={(e) => setCustomer({ ...customer, city: e.target.value })}
          placeholder="City"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
        <input
          type="text"
          aria-label="User address"
          value={customer.address}
          onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
          placeholder="Address"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
        <select
          aria-label="User role"
          value={customer.role}
          onChange={(e) => setCustomer({ ...customer, role: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        >
          <option value="customer">Customer</option>
          <option value="admin">Admin</option>
        </select>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
          <button type="submit" className="rounded-xl bg-brand-900 px-5 py-2 text-xs font-bold text-white cursor-pointer">
            Save User
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

export function EditGalleryModal({ galleryItem, setGalleryItem, onSubmit, onClose }) {
  if (!galleryItem) return null;
  return (
    <ModalFrame title="Edit Gallery Item" onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={onSubmit} className="space-y-4">
        <input
          required
          type="text"
          aria-label="Gallery title"
          value={galleryItem.title}
          onChange={(e) => setGalleryItem({ ...galleryItem, title: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
        <select
          aria-label="Gallery category"
          value={galleryItem.category}
          onChange={(e) => setGalleryItem({ ...galleryItem, category: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        >
          {GALLERY_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <input
          required
          type="text"
          aria-label="Gallery location"
          value={galleryItem.location}
          onChange={(e) => setGalleryItem({ ...galleryItem, location: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
        <textarea
          required
          rows={3}
          aria-label="Gallery description"
          value={galleryItem.description}
          onChange={(e) => setGalleryItem({ ...galleryItem, description: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
          <button type="submit" className="rounded-xl bg-brand-900 px-5 py-2 text-xs font-bold text-white cursor-pointer">
            Save Changes
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}
