-- Extended CMS, Visual Editor, Checkpoints, Blog, Promotions, Deliveries, Reservations & AI Audit Logs
-- Companion migration to 0000_bakery_platform_foundation.sql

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

CREATE POLICY "Anyone can read site documents"
ON public.site_documents FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins manage site documents"
ON public.site_documents FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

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

CREATE POLICY "Admins read and create checkpoints"
ON public.site_checkpoints FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE IF NOT EXISTS public.blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL,
  cover_key TEXT,
  author_name TEXT NOT NULL DEFAULT 'Chef Eric',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.blog_posts TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.blog_posts TO authenticated;
GRANT ALL ON public.blog_posts TO service_role;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public reads published blog posts"
ON public.blog_posts FOR SELECT TO anon
USING (status = 'published');
CREATE POLICY "Authenticated reads published or admin reads all blog posts"
ON public.blog_posts FOR SELECT TO authenticated
USING (status = 'published' OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins manage blog posts"
ON public.blog_posts FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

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

CREATE POLICY "Anyone reads active promotions"
ON public.promotions FOR SELECT TO anon, authenticated USING (active = true OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins manage promotions"
ON public.promotions FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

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

CREATE POLICY "Customers read own deliveries and admins manage all"
ON public.deliveries FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.orders WHERE orders.id = deliveries.order_id AND orders.user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins manage deliveries"
ON public.deliveries FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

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

CREATE POLICY "Admins read and write AI audit logs"
ON public.ai_audit_logs FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
