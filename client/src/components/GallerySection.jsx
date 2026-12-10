import React, { useEffect, useState } from 'react';
import { MapPin, Sparkles, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { hasSupabaseClientConfig, fetchPublicGalleryFromSupabase } from '../lib/supabase';
import { GALLERY_CATEGORIES } from '../data/businessData';

const CATEGORIES = ['All', ...GALLERY_CATEGORIES];

export default function GallerySection({ compact = false }) {
  const [items, setItems] = useState([]);
  const [activeCat, setActiveCat] = useState('All');
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    apiRequest('/api/gallery')
      .then((res) => setItems(res.items || []))
      .catch(async () => {
        if (hasSupabaseClientConfig()) {
          try {
            const sbItems = await fetchPublicGalleryFromSupabase();
            setItems(sbItems || []);
            return;
          } catch {
            // ignore fallback failure
          }
        }
        setItems([]);
      });
  }, []);

  useEffect(() => {
    if (!selectedItem) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem]);

  const filtered = activeCat === 'All' ? items : items.filter((i) => i.category === activeCat);
  const displayItems = compact ? filtered.slice(0, 6) : filtered;

  return (
    <section id="gallery" className="py-16 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-700 border border-brand-100">
              <Sparkles className="h-3.5 w-3.5" /> Service Gallery
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-brand-950 sm:text-4xl">
              Recent Work Across Vijayawada &amp; AP
            </h2>
            <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate-600">
              Clean installations, foam-jet servicing, precision refrigerant charging, and inverter PCB board repairs.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => setActiveCat(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  activeCat === cat
                    ? 'bg-brand-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-brand-50 hover:text-brand-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {displayItems.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setSelectedItem(item)}
              className="group text-left cursor-pointer overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm hover:shadow-xl hover:border-sky-200 transition-all duration-300"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                <img
                  src={item.image_url}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute left-3 top-3 rounded-full bg-brand-950/85 backdrop-blur px-3 py-1 text-[11px] font-bold text-white">
                  {item.category}
                </span>
              </div>
              <div className="p-5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-600 mb-1.5">
                  <MapPin className="h-3.5 w-3.5" />
                  {item.location}
                </div>
                <h3 className="font-display text-lg font-bold text-brand-950 group-hover:text-brand-700 transition">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 line-clamp-2">{item.description}</p>
              </div>
            </button>
          ))}
        </div>

        {selectedItem && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="gallery-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
            onClick={() => setSelectedItem(null)}
          >
            <div
              className="relative max-w-2xl w-full overflow-hidden rounded-2xl bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label="Close gallery preview"
                onClick={() => setSelectedItem(null)}
                className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 text-slate-800 shadow hover:bg-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <img
                src={selectedItem.image_url}
                alt={selectedItem.title}
                className="w-full max-h-[380px] object-cover"
              />
              <div className="p-6">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-900">
                    {selectedItem.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-brand-600" />
                    {selectedItem.location}
                  </span>
                </div>
                <h3 id="gallery-modal-title" className="font-display text-xl font-bold text-brand-950">
                  {selectedItem.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{selectedItem.description}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
