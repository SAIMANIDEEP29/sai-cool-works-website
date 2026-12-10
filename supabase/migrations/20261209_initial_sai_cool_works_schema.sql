-- Sai Cool Works Supabase Postgres Schema & RLS Policies
-- Applied to Supabase project: itxfapqhoxhtjyfloofm

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.users (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone text NOT NULL,
  address text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT 'Vijayawada',
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  token_version integer NOT NULL DEFAULT 1 CHECK (token_version >= 1),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bookings (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_code text NOT NULL UNIQUE,
  user_id bigint REFERENCES public.users(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  customer_email text NOT NULL,
  customer_type text NOT NULL DEFAULT 'Residential',
  service_type text NOT NULL,
  ac_type text NOT NULL DEFAULT 'Split AC',
  brand text NOT NULL DEFAULT 'All Brands',
  units_count integer NOT NULL DEFAULT 1 CHECK (units_count > 0),
  area text NOT NULL,
  city text NOT NULL DEFAULT 'Vijayawada',
  address text NOT NULL,
  preferred_date text NOT NULL,
  preferred_slot text NOT NULL,
  issue_description text NOT NULL DEFAULT '',
  payment_method text NOT NULL DEFAULT 'UPI',
  payment_status text NOT NULL DEFAULT 'Pending',
  estimated_amount integer NOT NULL DEFAULT 499 CHECK (estimated_amount >= 0),
  status text NOT NULL DEFAULT 'Pending',
  assigned_technician text NOT NULL DEFAULT '',
  admin_notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.email_notifications (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id bigint REFERENCES public.bookings(id) ON DELETE CASCADE,
  recipient_email text NOT NULL,
  recipient_type text NOT NULL DEFAULT 'admin' CHECK (recipient_type IN ('admin', 'customer')),
  subject text NOT NULL,
  body_preview text NOT NULL,
  status text NOT NULL DEFAULT 'simulated_logged',
  error_message text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  phone text NOT NULL,
  email text NOT NULL DEFAULT '',
  area text NOT NULL DEFAULT 'Vijayawada',
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'Unread',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gallery_items (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL,
  category text NOT NULL,
  location text NOT NULL,
  description text NOT NULL,
  image_url text NOT NULL,
  is_featured boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.services (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  short_desc text NOT NULL,
  starting_price integer NOT NULL DEFAULT 499 CHECK (starting_price >= 0),
  turnaround text NOT NULL DEFAULT '24/7 Available',
  image text NOT NULL DEFAULT '/images/hero-ac.jpg',
  highlights_json text NOT NULL DEFAULT '[]',
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY,
  value text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON public.bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_phone ON public.bookings(customer_phone);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON public.bookings(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_booking_type ON public.email_notifications(booking_id, recipient_type);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.email_notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_services_active_sort ON public.services(is_active, sort_order, id);
CREATE INDEX IF NOT EXISTS idx_gallery_featured_created ON public.gallery_items(is_featured, created_at DESC);

-- Enable Row Level Security on all public tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Public read policies for catalog / storefront data only
CREATE POLICY "Public read active services"
  ON public.services
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "Public read gallery items"
  ON public.gallery_items
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public read non-secret site settings"
  ON public.site_settings
  FOR SELECT
  TO anon, authenticated
  USING (key NOT LIKE 'smtp_%');
