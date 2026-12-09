import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../lib/api';
import { BUSINESS_INFO, SERVICES_LIST } from '../data/businessData';

const SiteConfigContext = createContext(null);

const DEFAULT_CONFIG = {
  business_name: BUSINESS_INFO.name,
  tagline: BUSINESS_INFO.tagline,
  owner_name: BUSINESS_INFO.owner,
  phone: BUSINESS_INFO.phone,
  email: BUSINESS_INFO.email,
  location: BUSINESS_INFO.location,
  full_address: BUSINESS_INFO.fullAddress,
  coverage: BUSINESS_INFO.coverage,
  upi_id: BUSINESS_INFO.upiId,
  hero_title: 'Fast, Reliable AC Repair & Cooling Care Anytime, 24/7',
  hero_subtitle: '',
};

export function SiteConfigProvider({ children }) {
  const [services, setServices] = useState(SERVICES_LIST);
  const [servicesLoaded, setServicesLoaded] = useState(false);
  const [siteConfig, setSiteConfig] = useState(DEFAULT_CONFIG);

  const refreshSiteData = useCallback(async () => {
    try {
      const [svcRes, cfgRes] = await Promise.all([
        apiRequest('/api/services'),
        apiRequest('/api/site-config'),
      ]);
      if (Array.isArray(svcRes.services) && svcRes.services.length > 0) {
        setServices(svcRes.services);
      }
      if (cfgRes.config) {
        setSiteConfig((prev) => ({ ...prev, ...cfgRes.config }));
      }
    } catch {
      // Fall back silently to static defaults
    } finally {
      setServicesLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshSiteData();
  }, [refreshSiteData]);

  return (
    <SiteConfigContext.Provider value={{ services, servicesLoaded, siteConfig, refreshSiteData }}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  const ctx = useContext(SiteConfigContext);
  if (!ctx) throw new Error('useSiteConfig must be used inside SiteConfigProvider');
  return ctx;
}
