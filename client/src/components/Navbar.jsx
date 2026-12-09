import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  MessageCircle,
  User,
  ShieldCheck,
  LogOut,
  History,
  CalendarCheck,
} from 'lucide-react';
import SaiCoolLogo from './SaiCoolLogo';
import { getWhatsAppUrl } from '../data/businessData';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { siteConfig } = useSiteConfig();
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }) =>
    `whitespace-nowrap px-2.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-brand-50 text-brand-900'
        : 'text-slate-600 hover:text-brand-900 hover:bg-slate-100/80'
    }`;

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-sky-100 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
          <SaiCoolLogo businessName={siteConfig.business_name} />
        </Link>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Main Navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/services" className={navLinkClass}>
            Services
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            About
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            Contact
          </NavLink>
          <NavLink to="/book" className={navLinkClass}>
            Book Service
          </NavLink>
          {user && (
            <NavLink to="/bookings" className={navLinkClass}>
              My Bookings
            </NavLink>
          )}
        </nav>

        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <a
            href={getWhatsAppUrl(undefined, siteConfig.phone)}
            target="_blank"
            rel="noreferrer"
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            WhatsApp
          </a>

          {user ? (
            <div className="flex items-center gap-2">
              {user.role === 'admin' ? (
                <Link
                  to="/admin"
                  className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-900 hover:bg-brand-100 transition"
                >
                  <ShieldCheck className="h-4 w-4 text-brand-600 shrink-0" />
                  Admin Dashboard
                </Link>
              ) : (
                <Link
                  to="/profile"
                  className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <User className="h-4 w-4 text-brand-600 shrink-0" />
                  {user.name.split(' ')[0]}
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer shrink-0"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-brand-300 hover:text-brand-900 transition"
            >
              <User className="h-4 w-4 text-brand-600 shrink-0" />
              Login
            </Link>
          )}

          <Link
            to="/book"
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-900 to-brand-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-sky-900/20 hover:brightness-110 transition"
          >
            <CalendarCheck className="h-4 w-4 shrink-0" />
            Book Now
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle Menu"
          aria-expanded={mobileOpen}
          className="lg:hidden inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-sky-100 bg-white px-4 py-4 space-y-2 shadow-lg">
          <div className="grid gap-1">
            <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/services" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Services
            </NavLink>
            <NavLink to="/about" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              About
            </NavLink>
            <NavLink to="/contact" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Contact
            </NavLink>
            <NavLink to="/book" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Book Service
            </NavLink>
            {user && (
              <>
                <NavLink to="/bookings" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <span className="inline-flex items-center gap-1.5">
                    <History className="h-4 w-4" /> Booking History
                  </span>
                </NavLink>
                <NavLink to="/profile" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-4 w-4" /> My Profile
                  </span>
                </NavLink>
              </>
            )}
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <span className="inline-flex items-center gap-1.5 text-brand-700">
                  <ShieldCheck className="h-4 w-4" /> Admin Dashboard
                </span>
              </NavLink>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"
              >
                <LogOut className="h-4 w-4" />
                Sign Out ({user.name})
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center rounded-xl bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-900"
                >
                  Register
                </Link>
              </div>
            )}
            <Link
              to="/book"
              onClick={() => setMobileOpen(false)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-900 to-brand-600 px-4 py-2.5 text-sm font-bold text-white"
            >
              <CalendarCheck className="h-4 w-4" />
              Book AC Service Now
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
