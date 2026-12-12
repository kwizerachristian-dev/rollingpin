-- NON-DESTRUCTIVE MIGRATION FOR EXISTING SUPABASE PROJECT `odictciupsuamwvomfmt`
-- Preserves all 44 `book_recipes` rows, existing `profiles`, `auth.users`, and legacy tables
-- while aligning & creating all 13 tables, functions, triggers, RLS policies, and canonical seed data.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
    CREATE TYPE public.app_role AS ENUM ('admin', 'customer');
  END IF;
END $$;

-- 1. Align existing `profiles` table while preserving existing columns (id, email, full_name, phone, role)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS display_name TEXT;
DO $$
DECLARE col TEXT;
BEGIN
  FOREACH col IN ARRAY ARRAY['email', 'full_name', 'phone', 'role'] LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = col
    ) THEN
      EXECUTE format('ALTER TABLE public.profiles ALTER COLUMN %I DROP NOT NULL', col);
    END IF;
  END LOOP;
END $$;

UPDATE public.profiles
SET display_name = COALESCE(NULLIF(trim(display_name), ''), NULLIF(trim(full_name), ''), split_part(coalesce(email, ''), '@', 1), 'Customer')
WHERE display_name IS NULL OR trim(display_name) = '';

ALTER TABLE public.profiles ALTER COLUMN display_name SET DEFAULT 'Customer';
ALTER TABLE public.profiles ALTER COLUMN display_name SET NOT NULL;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. User Roles table & helper function
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS user_roles_user_id_idx ON public.user_roles (user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated, service_role;

-- 3. Align existing `products` table (0 rows) safely without dropping FKs
DO $$
DECLARE col TEXT;
BEGIN
  FOREACH col IN ARRAY ARRAY['category_id', 'price', 'currency', 'sku', 'inventory_quantity', 'availability_status', 'status', 'is_featured', 'is_bestseller', 'is_new_arrival', 'is_seasonal', 'description'] LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'products' AND column_name = col
    ) THEN
      EXECUTE format('ALTER TABLE public.products ALTER COLUMN %I DROP NOT NULL', col);
    END IF;
  END LOOP;
END $$;

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'Celebration Cakes';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS price_rwf INTEGER NOT NULL DEFAULT 0 CHECK (price_rwf >= 0);
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS image_key TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS available BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;

GRANT SELECT ON public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS products_catalogue_idx ON public.products (available, category, sort_order);

-- 4. Restaurant / Cafe Menu Items
CREATE TABLE IF NOT EXISTS public.menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  price_rwf INTEGER NOT NULL CHECK (price_rwf >= 0),
  available BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.menu_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.menu_items TO authenticated;
GRANT ALL ON public.menu_items TO service_role;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS menu_items_menu_idx ON public.menu_items (available, category, sort_order);

-- 5. Contact Enquiries, Custom Cakes, Guest Orders & Newsletter Subscribers
CREATE TABLE IF NOT EXISTS public.contact_enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  email TEXT NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254),
  phone TEXT CHECK (phone IS NULL OR char_length(phone) <= 40),
  subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 120),
  message TEXT NOT NULL CHECK (char_length(message) BETWEEN 1 AND 3000),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT INSERT ON public.contact_enquiries TO anon;
GRANT SELECT, INSERT, UPDATE ON public.contact_enquiries TO authenticated;
GRANT ALL ON public.contact_enquiries TO service_role;
ALTER TABLE public.contact_enquiries ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS contact_enquiries_created_at_idx ON public.contact_enquiries (created_at DESC);

-- 6. Customer Orders & Line Items
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  total_rwf INTEGER NOT NULL CHECK (total_rwf >= 0),
  customer_note TEXT NOT NULL DEFAULT '' CHECK (char_length(customer_note) <= 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS orders_user_created_idx ON public.orders (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id),
  product_name TEXT NOT NULL,
  unit_price_rwf INTEGER NOT NULL CHECK (unit_price_rwf >= 0),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 20),
  line_total_rwf INTEGER NOT NULL CHECK (line_total_rwf >= 0)
);
GRANT SELECT, INSERT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS order_items_product_id_idx ON public.order_items (product_id);

-- 7. New Auth User Trigger + Atomic Place Order RPC
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name TEXT;
BEGIN
  v_name := left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1), 'Customer'), 80);
  INSERT INTO public.profiles (id, display_name, email, full_name)
  VALUES (new.id, v_name, new.email, v_name)
  ON CONFLICT (id) DO UPDATE SET display_name = COALESCE(NULLIF(trim(public.profiles.display_name), ''), EXCLUDED.display_name);

  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN new;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.place_order(p_items JSONB, p_note TEXT DEFAULT '')
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_order_id UUID;
  v_total INTEGER;
  v_expected INTEGER;
  v_found INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array'
    OR jsonb_array_length(p_items) < 1 OR jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'An order must contain between 1 and 50 items';
  END IF;
  IF char_length(coalesce(p_note, '')) > 1000 THEN
    RAISE EXCEPTION 'Order note is too long';
  END IF;

  SELECT count(*) INTO v_expected FROM jsonb_array_elements(p_items);

  WITH requested AS (
    SELECT
      (value ->> 'product_id')::UUID AS product_id,
      (value ->> 'quantity')::INTEGER AS quantity
    FROM jsonb_array_elements(p_items)
  )
  SELECT count(*), coalesce(sum(p.price_rwf * requested.quantity), 0)
  INTO v_found, v_total
  FROM requested
  JOIN public.products p ON p.id = requested.product_id
  WHERE p.available = true AND requested.quantity BETWEEN 1 AND 20;

  IF v_found <> v_expected THEN
    RAISE EXCEPTION 'The basket contains an unavailable product or invalid quantity';
  END IF;

  INSERT INTO public.orders (user_id, total_rwf, customer_note)
  VALUES (auth.uid(), v_total, coalesce(p_note, ''))
  RETURNING id INTO v_order_id;

  WITH requested AS (
    SELECT
      (value ->> 'product_id')::UUID AS product_id,
      (value ->> 'quantity')::INTEGER AS quantity
    FROM jsonb_array_elements(p_items)
  )
  INSERT INTO public.order_items (
    order_id, product_id, product_name, unit_price_rwf, quantity, line_total_rwf
  )
  SELECT
    v_order_id, p.id, p.name, p.price_rwf, requested.quantity,
    p.price_rwf * requested.quantity
  FROM requested
  JOIN public.products p ON p.id = requested.product_id;

  RETURN jsonb_build_object('order_id', v_order_id, 'total_rwf', v_total);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.place_order(JSONB, TEXT) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.place_order(JSONB, TEXT) TO authenticated;

-- 8. Align existing `blog_posts` table safely
DO $$
DECLARE col TEXT;
BEGIN
  FOREACH col IN ARRAY ARRAY['content', 'author', 'publication_status', 'excerpt'] LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'blog_posts' AND column_name = col
    ) THEN
      EXECUTE format('ALTER TABLE public.blog_posts ALTER COLUMN %I DROP NOT NULL', col);
    END IF;
  END LOOP;
END $$;

ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS body TEXT NOT NULL DEFAULT '';
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS cover_key TEXT;
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS author_name TEXT NOT NULL DEFAULT 'Chef Eric';
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'draft';
GRANT SELECT ON public.blog_posts TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.blog_posts TO authenticated;
GRANT ALL ON public.blog_posts TO service_role;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

-- 9. Extended CMS, Checkpoints, Promotions, Deliveries & AI Audit Logs
CREATE TABLE IF NOT EXISTS public.site_documents (
  key TEXT PRIMARY KEY,
  draft_json JSONB NOT NULL,
  published_json JSONB NOT NULL,
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ
);
GRANT SELECT ON public.site_documents TO anon, authenticated;
GRANT INSERT, UPDATE ON public.site_documents TO authenticated;
GRANT ALL ON public.site_documents TO service_role;
ALTER TABLE public.site_documents ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.site_checkpoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_page TEXT NOT NULL,
  target_section TEXT,
  description TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('admin', 'ai_agent')),
  previous_state JSONB NOT NULL,
  next_state JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.site_checkpoints TO authenticated;
GRANT ALL ON public.site_checkpoints TO service_role;
ALTER TABLE public.site_checkpoints ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  code TEXT,
  discount_percent INTEGER NOT NULL DEFAULT 0 CHECK (discount_percent BETWEEN 0 AND 90),
  badge TEXT,
  placement TEXT NOT NULL DEFAULT 'homepage',
  active BOOLEAN NOT NULL DEFAULT true,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.promotions TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.promotions TO authenticated;
GRANT ALL ON public.promotions TO service_role;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  fulfillment_type TEXT NOT NULL CHECK (fulfillment_type IN ('delivery', 'pickup')),
  scheduled_date TEXT NOT NULL,
  time_window TEXT NOT NULL,
  address TEXT,
  driver_name TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'preparing', 'out_for_delivery', 'ready_for_pickup', 'delivered', 'picked_up')),
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.deliveries TO authenticated;
GRANT ALL ON public.deliveries TO service_role;
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ai_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id),
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_page TEXT,
  target_section TEXT,
  summary TEXT NOT NULL,
  confirmed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.ai_audit_logs TO authenticated;
GRANT ALL ON public.ai_audit_logs TO service_role;
ALTER TABLE public.ai_audit_logs ENABLE ROW LEVEL SECURITY;

-- 10. Clean Idempotent RLS Policies
DROP POLICY IF EXISTS "Customers read their profile and admins read all" ON public.profiles;
CREATE POLICY "Customers read their profile and admins read all"
ON public.profiles FOR SELECT TO authenticated
USING ((select auth.uid()) = id OR (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Customers create their own profile" ON public.profiles;
CREATE POLICY "Customers create their own profile"
ON public.profiles FOR INSERT TO authenticated
WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Customers update their own profile" ON public.profiles;
CREATE POLICY "Customers update their own profile"
ON public.profiles FOR UPDATE TO authenticated
USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Users read their roles and admins read all roles" ON public.user_roles;
CREATE POLICY "Users read their roles and admins read all roles"
ON public.user_roles FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Anyone can read available products" ON public.products;
CREATE POLICY "Anyone can read available products"
ON public.products FOR SELECT TO anon USING (available = true);

DROP POLICY IF EXISTS "Customers read available products and admins read all" ON public.products;
CREATE POLICY "Customers read available products and admins read all"
ON public.products FOR SELECT TO authenticated
USING (available = true OR (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins create products" ON public.products;
CREATE POLICY "Admins create products"
ON public.products FOR INSERT TO authenticated
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins update products" ON public.products;
CREATE POLICY "Admins update products"
ON public.products FOR UPDATE TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins delete products" ON public.products;
CREATE POLICY "Admins delete products"
ON public.products FOR DELETE TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Anyone can read available menu items" ON public.menu_items;
CREATE POLICY "Anyone can read available menu items"
ON public.menu_items FOR SELECT TO anon USING (available = true);

DROP POLICY IF EXISTS "Customers read available menu items and admins read all" ON public.menu_items;
CREATE POLICY "Customers read available menu items and admins read all"
ON public.menu_items FOR SELECT TO authenticated
USING (available = true OR (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins create menu items" ON public.menu_items;
CREATE POLICY "Admins create menu items"
ON public.menu_items FOR INSERT TO authenticated
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins update menu items" ON public.menu_items;
CREATE POLICY "Admins update menu items"
ON public.menu_items FOR UPDATE TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins delete menu items" ON public.menu_items;
CREATE POLICY "Admins delete menu items"
ON public.menu_items FOR DELETE TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Visitors can send enquiries" ON public.contact_enquiries;
CREATE POLICY "Visitors can send enquiries"
ON public.contact_enquiries FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Admins read enquiries" ON public.contact_enquiries;
CREATE POLICY "Admins read enquiries"
ON public.contact_enquiries FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins update enquiries" ON public.contact_enquiries;
CREATE POLICY "Admins update enquiries"
ON public.contact_enquiries FOR UPDATE TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Customers read their orders and admins read all" ON public.orders;
CREATE POLICY "Customers read their orders and admins read all"
ON public.orders FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Customers create their own orders" ON public.orders;
CREATE POLICY "Customers create their own orders"
ON public.orders FOR INSERT TO authenticated
WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Admins update orders" ON public.orders;
CREATE POLICY "Admins update orders"
ON public.orders FOR UPDATE TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Customers read their order items and admins read all" ON public.order_items;
CREATE POLICY "Customers read their order items and admins read all"
ON public.order_items FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.orders
  WHERE orders.id = order_items.order_id
    AND (orders.user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')))
));

DROP POLICY IF EXISTS "Customers add items to their own orders" ON public.order_items;
CREATE POLICY "Customers add items to their own orders"
ON public.order_items FOR INSERT TO authenticated
WITH CHECK (EXISTS (
  SELECT 1 FROM public.orders
  WHERE orders.id = order_items.order_id AND orders.user_id = (select auth.uid())
));

DROP POLICY IF EXISTS "Anyone can read site documents" ON public.site_documents;
CREATE POLICY "Anyone can read site documents"
ON public.site_documents FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins manage site documents" ON public.site_documents;
CREATE POLICY "Admins manage site documents"
ON public.site_documents FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins read and create checkpoints" ON public.site_checkpoints;
CREATE POLICY "Admins read and create checkpoints"
ON public.site_checkpoints FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Public reads published blog posts" ON public.blog_posts;
CREATE POLICY "Public reads published blog posts"
ON public.blog_posts FOR SELECT TO anon USING (status = 'published');

DROP POLICY IF EXISTS "Authenticated reads published or admin reads all blog posts" ON public.blog_posts;
CREATE POLICY "Authenticated reads published or admin reads all blog posts"
ON public.blog_posts FOR SELECT TO authenticated
USING (status = 'published' OR (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins manage blog posts" ON public.blog_posts;
CREATE POLICY "Admins manage blog posts"
ON public.blog_posts FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Anyone reads active promotions" ON public.promotions;
CREATE POLICY "Anyone reads active promotions"
ON public.promotions FOR SELECT TO anon, authenticated
USING (active = true OR (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins manage promotions" ON public.promotions;
CREATE POLICY "Admins manage promotions"
ON public.promotions FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Customers read own deliveries and admins manage all" ON public.deliveries;
CREATE POLICY "Customers read own deliveries and admins manage all"
ON public.deliveries FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.orders WHERE orders.id = deliveries.order_id AND orders.user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins manage deliveries" ON public.deliveries;
CREATE POLICY "Admins manage deliveries"
ON public.deliveries FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins read and write AI audit logs" ON public.ai_audit_logs;
CREATE POLICY "Admins read and write AI audit logs"
ON public.ai_audit_logs FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

-- 11. Canonical Bakery Products & Restaurant Menu Items
INSERT INTO public.products (slug, name, description, category, price_rwf, image_key, featured, sort_order) VALUES
  ('braided-milk-loaf', 'Braided Milk Loaf', 'A soft, carefully braided loaf from Chef Eric''s bakery collection.', 'Bread', 6500, 'braided', true, 1),
  ('multiseed-brown-bread', 'Multiseed Brown Bread', 'A wholesome brown loaf with a generous mixture of seeds.', 'Bread', 7000, 'brownBread', false, 2),
  ('blackberry-opera-cake', 'Blackberry Opera Cake', 'Chef Eric''s signature layered cake with blackberry and chocolate.', 'Celebration Cakes', 45000, 'opera', true, 3),
  ('chocolate-celebration-cake', 'Chocolate Celebration Cake', 'A finished chocolate cake for sharing and special occasions.', 'Celebration Cakes', 38000, 'chocolateCake', false, 4),
  ('chocolate-mousse-cremeux', 'Chocolate Mousse-Crémeux', 'Chocolate mousse-crémeux with salted caramel and shortbread crumbs.', 'Individual Desserts', 12000, 'mousse', true, 5),
  ('tropical-pavlova-harmony', 'Tropical Pavlova Harmony', 'A plated pavlova-style dessert with fruit and chocolate decoration.', 'Individual Desserts', 11000, 'pavlova', false, 6),
  ('viennoiserie-selection', 'Viennoiserie Selection', 'An assortment inspired by the pastry kitchen''s viennoiserie production.', 'Pastry Box', 18000, 'viennoiserie', false, 7),
  ('chocolate-tart', 'Chocolate Tart', 'A refined chocolate tart from the Master Recipe Book collection.', 'Individual Desserts', 10000, NULL, false, 8)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.menu_items (slug, name, description, category, price_rwf, sort_order) VALUES
  ('bakery-breakfast', 'Bakery Breakfast', 'A bakery selection with eggs, fruit, preserves, and a hot drink.', 'Breakfast', 14000, 1),
  ('brioche-and-preserves', 'Brioche & Preserves', 'Soft brioche served with butter and seasonal fruit preserves.', 'Breakfast', 8000, 2),
  ('braided-loaf-menu', 'Braided Milk Loaf', 'A soft braided loaf from the bakery kitchen.', 'From the Bakery', 6500, 3),
  ('viennoiserie-menu', 'Viennoiserie Selection', 'A selection of carefully finished morning pastries.', 'From the Bakery', 12000, 4),
  ('opera-cake-slice', 'Blackberry Opera Cake', 'A slice of the signature layered blackberry and chocolate cake.', 'Desserts', 12000, 5),
  ('mousse-cremeux-menu', 'Chocolate Mousse-Crémeux', 'Salted caramel and shortbread crumbs with chocolate mousse-crémeux.', 'Desserts', 12000, 6),
  ('pavlova-menu', 'Tropical Pavlova Harmony', 'A tropical plated dessert with fruit and chocolate decoration.', 'Desserts', 11000, 7),
  ('espresso', 'Espresso', 'A short, freshly extracted coffee.', 'Coffee & Drinks', 2500, 8),
  ('cappuccino', 'Cappuccino', 'Espresso with steamed milk and a light foam.', 'Coffee & Drinks', 4000, 9),
  ('hot-chocolate', 'Hot Chocolate', 'A warm chocolate drink with a smooth finish.', 'Coffee & Drinks', 5000, 10),
  ('tropical-juice', 'Fresh Tropical Juice', 'A chilled juice inspired by tropical fruit.', 'Coffee & Drinks', 5000, 11),
  ('water', 'Still or Sparkling Water', 'Served chilled.', 'Coffee & Drinks', 2000, 12)
ON CONFLICT (slug) DO NOTHING;

-- 12. Backfill roles for existing users & assign Administrator access to site owners
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'customer'::public.app_role FROM auth.users
ON CONFLICT (user_id, role) DO NOTHING;

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role FROM auth.users
WHERE lower(email) IN ('chefericnorman@gmail.com', 'kwizerakwizera.rw@gmail.com', 'kwizerachristian.rw@gmail.com')
ON CONFLICT (user_id, role) DO NOTHING;
