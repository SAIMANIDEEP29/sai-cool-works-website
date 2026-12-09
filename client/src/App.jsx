import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SiteConfigProvider } from './context/SiteConfigContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import MobileActionBar from './components/MobileActionBar';
import HomePage from './pages/HomePage';
import BookingPage from './pages/BookingPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';

const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const BookingHistoryPage = lazy(() => import('./pages/BookingHistoryPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PageLoader() {
  return <div className="py-16 text-center text-sm text-slate-500">Loading page...</div>;
}

export default function App() {
  return (
    <AuthProvider>
      <SiteConfigProvider>
        <BrowserRouter>
          <ScrollToTop />
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/services" element={<ServicesPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/book" element={<BookingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/bookings" element={<BookingHistoryPage />} />
                  <Route path="/admin" element={<AdminDashboardPage />} />
                </Routes>
              </Suspense>
            </main>
            <Footer />
            <MobileActionBar />
          </div>
        </BrowserRouter>
      </SiteConfigProvider>
    </AuthProvider>
  );
}
