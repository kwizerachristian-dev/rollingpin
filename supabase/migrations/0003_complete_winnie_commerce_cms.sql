-- WINNIE AI, CATEGORIES, BANNERS, STORAGE & BACKEND-VALIDATED CHECKOUT MIGRATION
-- Safe & idempotent companion migration to 0001_reconcile_rolling_pin_remote.sql

-- 1. Include 0002 AI Provider Vault safely
CREATE TABLE IF NOT EXISTS public.ai_provider_configs (
  provider TEXT PRIMARY KEY CHECK (provider IN ('openrouter', 'openai', 'anthropic', 'gemini')),
  api_key TEXT NOT NULL DEFAULT '',
  model TEXT NOT NULL DEFAULT 'anthropic/claude-3.5-sonnet',
  temperature NUMERIC NOT NULL DEFAULT 0.4 CHECK (temperature >= 0 AND temperature <= 1.5),
  system_persona TEXT NOT NULL DEFAULT 'You are Winnie, the warm, elegant Pastry Concierge and Sales Assistant for The Rolling Pin Bakery in Kigali, Rwanda (KK 785 St, Gikondo, at Ecole Les Poussins, opposite Imvugo Niyo Ngiro Clinic).',
  auto_sync_catalog BOOLEAN NOT NULL DEFAULT true,
  active BOOLEAN NOT NULL DEFAULT false,
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
REVOKE ALL ON public.ai_provider_configs FROM public, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_provider_configs TO authenticated;
GRANT ALL ON public.ai_provider_configs TO service_role;
ALTER TABLE public.ai_provider_configs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Only admins manage AI provider configs" ON public.ai_provider_configs;
CREATE POLICY "Only admins manage AI provider configs"
ON public.ai_provider_configs FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

-- 2. Editable Storefront Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  image_key TEXT,
  subcategories JSONB NOT NULL DEFAULT '[]'::jsonb,
  visible BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public reads visible categories" ON public.categories;
CREATE POLICY "Public reads visible categories"
ON public.categories FOR SELECT TO anon USING (visible = true);

DROP POLICY IF EXISTS "Authenticated reads visible or admin reads all categories" ON public.categories;
CREATE POLICY "Authenticated reads visible or admin reads all categories"
ON public.categories FOR SELECT TO authenticated
USING (visible = true OR (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins manage categories" ON public.categories;
CREATE POLICY "Admins manage categories"
ON public.categories FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

-- Seed default 4 collections if empty
INSERT INTO public.categories (slug, name, description, image_key, subcategories, sort_order) VALUES
  ('cakes', 'Cakes', 'Elegant cakes for every occasion, made with passion and the finest ingredients.', 'collectionCakes', '["Wedding Cakes", "Birthday & Celebration Cakes", "Custom Cakes"]'::jsonb, 1),
  ('breads', 'Breads', 'Freshly baked breads, made with care for your daily delight.', 'collectionBreads', '["White Bread", "Brown Bread", "Whole Wheat Bread"]'::jsonb, 2),
  ('pastries-treats', 'Pastries & Treats', 'A delightful selection of sweet treats, perfect for every moment.', 'collectionPastries', '["Cupcakes", "Muffins", "Croissants", "Cookies", "Donuts"]'::jsonb, 3),
  ('snacks-savouries', 'Snacks & Savouries', 'Tasty bites, freshly made with love.', 'collectionSnacks', '["Samosas", "Sausage Rolls", "Meat Pies"]'::jsonb, 4)
ON CONFLICT (slug) DO NOTHING;

-- 3. Products Inventory Extensions (real stock & custom image_url)
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS stock_quantity INTEGER NOT NULL DEFAULT 25 CHECK (stock_quantity >= 0);
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS image_url TEXT;

-- 4. Banners & Promotional Placements
CREATE TABLE IF NOT EXISTS public.banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  placement TEXT NOT NULL DEFAULT 'homepage',
  image_url TEXT,
  image_key TEXT,
  cta_text TEXT NOT NULL DEFAULT 'Explore Now',
  cta_to TEXT NOT NULL DEFAULT '/menu',
  active BOOLEAN NOT NULL DEFAULT true,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.banners TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.banners TO authenticated;
GRANT ALL ON public.banners TO service_role;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone reads active banners" ON public.banners;
CREATE POLICY "Anyone reads active banners"
ON public.banners FOR SELECT TO anon, authenticated
USING (active = true OR (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins manage banners" ON public.banners;
CREATE POLICY "Admins manage banners"
ON public.banners FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

-- 5. Centralized Media Library
CREATE TABLE IF NOT EXISTS public.media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  alt TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'uploaded',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.media_assets TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.media_assets TO authenticated;
GRANT ALL ON public.media_assets TO service_role;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone views media assets" ON public.media_assets;
CREATE POLICY "Anyone views media assets"
ON public.media_assets FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins manage media assets" ON public.media_assets;
CREATE POLICY "Admins manage media assets"
ON public.media_assets FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

-- 6. Promotions Extended Scheduling & Metadata
ALTER TABLE public.promotions ADD COLUMN IF NOT EXISTS promotion_type TEXT NOT NULL DEFAULT 'product_discount';
ALTER TABLE public.promotions ADD COLUMN IF NOT EXISTS target_category TEXT;
ALTER TABLE public.promotions ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE public.promotions ADD COLUMN IF NOT EXISTS cta_text TEXT NOT NULL DEFAULT 'Order Now';
ALTER TABLE public.promotions ADD COLUMN IF NOT EXISTS cta_to TEXT NOT NULL DEFAULT '/menu';

-- 7. Complete Customer Ordering, Guest Checkout & Payment Tracking on public.orders
ALTER TABLE public.orders ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS order_reference TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_phone TEXT NOT NULL DEFAULT '';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_email TEXT NOT NULL DEFAULT '';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS fulfillment_type TEXT NOT NULL DEFAULT 'delivery';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS delivery_address TEXT NOT NULL DEFAULT '';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS gps_lat DOUBLE PRECISION;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS gps_lng DOUBLE PRECISION;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS subtotal_rwf INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS delivery_fee_rwf INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'MoMo Pay';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS order_channel TEXT NOT NULL DEFAULT 'online';

DO $$
DECLARE c_name TEXT;
BEGIN
  FOR c_name IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.orders'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) ILIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE public.orders DROP CONSTRAINT %I', c_name);
  END LOOP;
END $$;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending', 'confirmed', 'processing', 'ready_for_pickup', 'out_for_delivery', 'completed', 'cancelled'));

CREATE UNIQUE INDEX IF NOT EXISTS orders_reference_unique_idx ON public.orders (order_reference) WHERE order_reference IS NOT NULL;

-- Atomic server-verified order submission RPC (works for both signed-in and guest checkout)
CREATE OR REPLACE FUNCTION public.submit_storefront_order(
  p_items JSONB,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_customer_email TEXT DEFAULT '',
  p_fulfillment_type TEXT DEFAULT 'delivery',
  p_delivery_address TEXT DEFAULT '',
  p_gps_lat DOUBLE PRECISION DEFAULT NULL,
  p_gps_lng DOUBLE PRECISION DEFAULT NULL,
  p_payment_method TEXT DEFAULT 'MoMo Pay',
  p_promo_code TEXT DEFAULT '',
  p_note TEXT DEFAULT '',
  p_channel TEXT DEFAULT 'online',
  p_delivery_fee_rwf INTEGER DEFAULT 2500
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id UUID;
  v_ref TEXT;
  v_subtotal INTEGER := 0;
  v_discount INTEGER := 0;
  v_delivery_fee INTEGER := 0;
  v_total INTEGER := 0;
  v_expected INTEGER := 0;
  v_found INTEGER := 0;
  v_promo_pct INTEGER := 0;
  v_fulfillment TEXT := CASE WHEN lower(coalesce(p_fulfillment_type, 'delivery')) = 'pickup' THEN 'pickup' ELSE 'delivery' END;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) < 1 OR jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'An order must contain between 1 and 50 items';
  END IF;
  IF trim(coalesce(p_customer_name, '')) = '' OR trim(coalesce(p_customer_phone, '')) = '' THEN
    RAISE EXCEPTION 'Customer full name and phone number are required';
  END IF;
  IF v_fulfillment = 'delivery' AND trim(coalesce(p_delivery_address, '')) = '' AND p_gps_lat IS NULL THEN
    RAISE EXCEPTION 'A delivery address or GPS location is required for delivery orders';
  END IF;

  SELECT count(*) INTO v_expected FROM jsonb_array_elements(p_items);

  WITH requested AS (
    SELECT
      (value ->> 'product_id')::UUID AS product_id,
      greatest(1, least(20, (value ->> 'quantity')::INTEGER)) AS quantity
    FROM jsonb_array_elements(p_items)
  )
  SELECT count(*), coalesce(sum(p.price_rwf * requested.quantity), 0)
  INTO v_found, v_subtotal
  FROM requested
  JOIN public.products p ON p.id = requested.product_id
  WHERE p.available = true;

  IF v_found <> v_expected THEN
    RAISE EXCEPTION 'One or more selected products are unavailable or invalid';
  END IF;

  IF trim(coalesce(p_promo_code, '')) <> '' THEN
    SELECT coalesce(max(discount_percent), 0) INTO v_promo_pct
    FROM public.promotions
    WHERE active = true
      AND upper(coalesce(code, '')) = upper(trim(p_promo_code))
      AND (starts_at IS NULL OR starts_at <= now())
      AND (ends_at IS NULL OR ends_at >= now());
  END IF;

  v_discount := round((v_subtotal * v_promo_pct) / 100.0);
  v_delivery_fee := CASE WHEN v_fulfillment = 'pickup' THEN 0 ELSE greatest(0, coalesce(p_delivery_fee_rwf, 2500)) END;
  v_total := greatest(0, v_subtotal - v_discount) + v_delivery_fee;
  v_ref := 'RP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  INSERT INTO public.orders (
    user_id, order_reference, status, total_rwf, subtotal_rwf, delivery_fee_rwf,
    customer_name, customer_phone, customer_email, fulfillment_type, delivery_address,
    gps_lat, gps_lng, payment_method, payment_status, order_channel, customer_note
  )
  VALUES (
    auth.uid(), v_ref, 'pending', v_total, v_subtotal, v_delivery_fee,
    left(trim(p_customer_name), 100), left(trim(p_customer_phone), 40), left(trim(coalesce(p_customer_email, '')), 254),
    v_fulfillment, left(trim(coalesce(p_delivery_address, '')), 300),
    p_gps_lat, p_gps_lng, left(coalesce(p_payment_method, 'MoMo Pay'), 80), 'pending',
    left(coalesce(p_channel, 'online'), 40), left(coalesce(p_note, ''), 1000)
  )
  RETURNING id INTO v_order_id;

  WITH requested AS (
    SELECT
      (value ->> 'product_id')::UUID AS product_id,
      greatest(1, least(20, (value ->> 'quantity')::INTEGER)) AS quantity
    FROM jsonb_array_elements(p_items)
  )
  INSERT INTO public.order_items (
    order_id, product_id, product_name, unit_price_rwf, quantity, line_total_rwf
  )
  SELECT
    v_order_id, p.id, p.name, p.price_rwf, requested.quantity, p.price_rwf * requested.quantity
  FROM requested
  JOIN public.products p ON p.id = requested.product_id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_reference', v_ref,
    'subtotal_rwf', v_subtotal,
    'discount_rwf', v_discount,
    'delivery_fee_rwf', v_delivery_fee,
    'total_rwf', v_total,
    'payment_status', 'pending',
    'status', 'pending'
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.submit_storefront_order(JSONB, TEXT, TEXT, TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT, TEXT, TEXT, INTEGER) FROM public;
GRANT EXECUTE ON FUNCTION public.submit_storefront_order(JSONB, TEXT, TEXT, TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT, TEXT, TEXT, INTEGER) TO anon, authenticated, service_role;

-- 8. Storage Bucket for Bakery Media (Products, Categories, Banners, Blogs)
INSERT INTO storage.buckets (id, name, public)
VALUES ('bakery-media', 'bakery-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public reads bakery media" ON storage.objects;
CREATE POLICY "Public reads bakery media"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'bakery-media');

DROP POLICY IF EXISTS "Admins upload bakery media" ON storage.objects;
CREATE POLICY "Admins upload bakery media"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'bakery-media' AND (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins update bakery media" ON storage.objects;
CREATE POLICY "Admins update bakery media"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'bakery-media' AND (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins delete bakery media" ON storage.objects;
CREATE POLICY "Admins delete bakery media"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'bakery-media' AND (select public.has_role((select auth.uid()), 'admin')));
