-- ADMIN WINNIE COPILOT CONVERSATION MEMORY & OFFICIAL MENU PRODUCT CATALOGUE
-- Safe, idempotent migration: never creates duplicate categories; preserves existing FK-linked order_items.

-- 1. Persistent Admin Winnie Copilot Conversation History
CREATE TABLE IF NOT EXISTS public.ai_copilot_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Winnie Copilot Session',
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_copilot_threads ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins manage copilot threads" ON public.ai_copilot_threads;
CREATE POLICY "Admins manage copilot threads"
ON public.ai_copilot_threads FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE INDEX IF NOT EXISTS ai_copilot_threads_updated_idx ON public.ai_copilot_threads (updated_at DESC);

-- 2. Overwrite Storefront Catalogue with Exact Bakery Products & Official RWF Pricing
-- Archive any older seed items referenced by historical orders; remove unreferenced legacy rows.
UPDATE public.products
SET available = false, featured = false
WHERE slug NOT IN (
  'donut',
  'croissant',
  'pain-chocolat',
  'muffin-small',
  'cupcake-box-6pax',
  'cupcake-12pax',
  'banana-loaf',
  'marble-cake',
  'chocolate-cake',
  'birthday-cake',
  'apple-pie',
  'strawberry-tart',
  'strawberry-tartelettes',
  'chocolate-tart',
  'chocolate-tartlets',
  'mixed-fruit-tart',
  'cookies-packet',
  'white-bread-rolls-packet',
  'wheat-bread-loaf',
  'salt-bread-loaf',
  'brown-bread-loaf'
);

DELETE FROM public.products p
WHERE slug NOT IN (
  'donut',
  'croissant',
  'pain-chocolat',
  'muffin-small',
  'cupcake-box-6pax',
  'cupcake-12pax',
  'banana-loaf',
  'marble-cake',
  'chocolate-cake',
  'birthday-cake',
  'apple-pie',
  'strawberry-tart',
  'strawberry-tartelettes',
  'chocolate-tart',
  'chocolate-tartlets',
  'mixed-fruit-tart',
  'cookies-packet',
  'white-bread-rolls-packet',
  'wheat-bread-loaf',
  'salt-bread-loaf',
  'brown-bread-loaf'
)
AND NOT EXISTS (
  SELECT 1 FROM public.order_items oi WHERE oi.product_id = p.id
);

INSERT INTO public.products (slug, name, description, category, price_rwf, stock_quantity, image_key, available, featured, sort_order)
VALUES
  ('donut', 'Donut', 'Golden fried ring donut baked fresh daily with light vanilla glaze.', 'Donuts', 1000, 30, 'subDonuts', true, true, 1),
  ('croissant', 'Croissant', 'Flaky hand-laminated French butter croissant baked crisp every morning.', 'Croissants', 1000, 35, 'subCroissants', true, true, 2),
  ('pain-chocolat', 'Pain chocolat', 'Crisp laminated pastry folded around twin batons of dark chocolate.', 'Croissants', 1600, 28, 'viennoiserie', true, true, 3),
  ('muffin-small', 'Muffin small', 'Soft individual bakery muffin, lightly spiced and tender inside.', 'Muffins', 400, 40, 'subMuffins', true, false, 4),
  ('cupcake-box-6pax', 'Cupcake box 6pax', 'Curated box of 6 freshly piped artisan cupcakes ready for gifting.', 'Cupcakes', 10000, 15, 'subCupcakes', true, true, 5),
  ('cupcake-12pax', 'Cupcake 12pax', 'Celebration box of 12 hand-piped gourmet cupcakes.', 'Cupcakes', 20000, 12, 'subCupcakes', true, false, 6),
  ('banana-loaf', 'Banana loaf', 'Moist ripe-banana tea cake loaf baked with warm caramel notes.', 'Birthday & Celebration Cakes', 2000, 20, 'braided', true, false, 7),
  ('marble-cake', 'Marble cake', 'Classic vanilla and rich cocoa swirled sponge slice baked in-house.', 'Birthday & Celebration Cakes', 2500, 20, 'subBirthdayCake', true, false, 8),
  ('chocolate-cake', 'Chocolate cake', 'Decadent cocoa sponge layered with smooth chocolate ganache.', 'Birthday & Celebration Cakes', 3000, 20, 'chocolateCake', true, true, 9),
  ('birthday-cake', 'Birthday cake', 'Celebration birthday cake — 15,000 RWF (6"), 20,000 RWF (10"), or 25,000 RWF (12").', 'Birthday & Celebration Cakes', 15000, 10, 'subBirthdayCake', true, true, 10),
  ('apple-pie', 'Apple pie', 'Whole baked golden pastry crust filled with spiced cinnamon apples.', 'Pastries & Treats', 20000, 8, 'viennoiserie', true, false, 11),
  ('strawberry-tart', 'Strawberry tart', 'Full patisserie shortcrust tart filled with vanilla cream and fresh strawberries.', 'Pastries & Treats', 25000, 8, 'pavlova', true, true, 12),
  ('strawberry-tartelettes', 'Strawberry tartelettes', 'Delicate strawberry cream tartelettes — 2,000 RWF per piece or 20,000 RWF per box.', 'Pastries & Treats', 2000, 24, 'pavlova', true, false, 13),
  ('chocolate-tart', 'Chocolate tart', 'Whole dark chocolate ganache tart in a crisp butter sablé shell.', 'Pastries & Treats', 30000, 8, 'mousse', true, true, 14),
  ('chocolate-tartlets', 'Chocolate tartlets', 'Rich dark chocolate ganache tartlets — 2,000 RWF per piece or 20,000 RWF per box.', 'Pastries & Treats', 2000, 24, 'mousse', true, false, 15),
  ('mixed-fruit-tart', 'Mixed fruit tart', 'Pastry cream tart crowned with glazed seasonal fresh fruits.', 'Pastries & Treats', 20000, 8, 'pavlova', true, false, 16),
  ('cookies-packet', 'Cookies packet', 'Freshly baked cookies packet available in Vanilla, Marble, or Chocolate Chip.', 'Cookies', 5000, 30, 'subCookies', true, true, 17),
  ('white-bread-rolls-packet', 'White bread rolls packet', 'Soft, pillowy white bread dinner rolls packed fresh from the oven.', 'White Bread', 1200, 30, 'subWhiteBread', true, false, 18),
  ('wheat-bread-loaf', 'Wheat bread loaf', 'Wholesome nutritious wheat bread loaf baked daily for everyday slicing.', 'Whole Wheat Bread', 1200, 25, 'subWholeWheat', true, true, 19),
  ('salt-bread-loaf', 'Salt bread loaf', 'Classic crisp-crust savoury white salt bread loaf.', 'White Bread', 1000, 30, 'subWhiteBread', true, false, 20),
  ('brown-bread-loaf', 'Brown bread loaf', 'Hearty wholegrain brown bread loaf with rich malted crumb.', 'Brown Bread', 1500, 25, 'brownBread', true, false, 21)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  price_rwf = EXCLUDED.price_rwf,
  stock_quantity = EXCLUDED.stock_quantity,
  image_key = EXCLUDED.image_key,
  available = true,
  featured = EXCLUDED.featured,
  sort_order = EXCLUDED.sort_order;
