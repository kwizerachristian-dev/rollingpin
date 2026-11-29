create table if not exists public.bakery_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bakery_products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.bakery_categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  price numeric(12,2),
  currency text not null default 'RWF',
  image_urls jsonb not null default '[]'::jsonb check (jsonb_typeof(image_urls) = 'array'),
  sku text unique,
  inventory_quantity integer,
  availability text not null default 'available' check (availability in ('available','unavailable','made_to_order')),
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.homepage_banners (
  id uuid primary key default gen_random_uuid(),
  eyebrow text,
  heading text not null,
  description text,
  image_url text,
  primary_label text,
  primary_href text,
  secondary_label text,
  secondary_href text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text,
  content text,
  featured_image_url text,
  author text,
  category text,
  tags jsonb not null default '[]'::jsonb check (jsonb_typeof(tags) = 'array'),
  seo_title text,
  seo_description text,
  publication_status text not null default 'draft' check (publication_status in ('draft','published','scheduled')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.custom_cake_inquiries (
  id uuid primary key default gen_random_uuid(),
  cake_type text not null,
  event_type text,
  event_date date,
  servings integer,
  preferred_flavor text,
  design_description text not null,
  budget text,
  reference_image_url text,
  customer_name text not null,
  phone text not null,
  email text,
  status text not null default 'new' check (status in ('new','contacted','quotation_sent','confirmed','in_preparation','ready','completed','cancelled')),
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_settings (
  id boolean primary key default true check (id),
  business_name text not null default 'The Rolling Pin Bakery',
  address text,
  latitude numeric,
  longitude numeric,
  maps_url text,
  opening_hours jsonb not null default '{}'::jsonb,
  bakery_phone text,
  bakery_email text,
  whatsapp text,
  social_links jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.bakery_categories enable row level security;
alter table public.bakery_products enable row level security;
alter table public.homepage_banners enable row level security;
alter table public.blog_posts enable row level security;
alter table public.custom_cake_inquiries enable row level security;
alter table public.contact_settings enable row level security;

do $$ begin
  create policy "Public can read active bakery categories" on public.bakery_categories for select using (is_active = true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Public can read available bakery products" on public.bakery_products for select using (availability <> 'unavailable');
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Public can read active banners" on public.homepage_banners for select using (is_active = true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Public can read published posts" on public.blog_posts for select using (publication_status = 'published');
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Public can read contact settings" on public.contact_settings for select using (true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Anyone can submit cake enquiries" on public.custom_cake_inquiries for insert with check (true);
exception when duplicate_object then null; end $$;
