-- =====================================================================
-- Selvora — initial schema
-- Run once in Supabase → SQL Editor (or `supabase db push`).
-- Security model:
--   * Public (anon) can READ published catalog data only.
--   * Public can INSERT enquiry events (WhatsApp taps) — nothing else.
--   * Exactly one admin (row in admin_users) can write everything.
--   * Admin membership is checked in the DATABASE (RLS), not just the app.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- types
do $$ begin
  create type stock_status as enum ('in_stock', 'low', 'sold_out');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- admin
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Enforce a single admin row, ever.
create unique index if not exists admin_users_singleton on public.admin_users ((true));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ------------------------------------------------------------ catalog
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  image text,
  sort int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists categories_parent_idx on public.categories(parent_id);

create table if not exists public.occasions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind text not null default 'occasion' check (kind in ('occasion', 'mood')),
  blurb text,
  image text,
  sort int not null default 0
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 120),
  category_id uuid not null references public.categories(id) on delete restrict,
  price integer not null check (price >= 0),
  compare_at_price integer check (compare_at_price is null or compare_at_price >= 0),
  description text,
  fabric text,
  fabric_story text,
  care text,
  styling_tips text,
  draping_guide text,
  stock_status stock_status not null default 'in_stock',
  is_featured boolean not null default false,
  is_published boolean not null default true,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_created_idx on public.products(created_at desc);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  url_md text,
  url_sm text,
  storage_path text, -- base path in the media bucket (for deletes)
  alt text,
  sort int not null default 0,
  is_cover boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists product_images_product_idx on public.product_images(product_id, sort);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  colour text,
  colour_hex text check (colour_hex is null or colour_hex ~ '^#[0-9a-fA-F]{6}$'),
  size text,
  stock_status stock_status not null default 'in_stock'
);
create index if not exists product_variants_product_idx on public.product_variants(product_id);

create table if not exists public.product_occasions (
  product_id uuid not null references public.products(id) on delete cascade,
  occasion_id uuid not null references public.occasions(id) on delete cascade,
  primary key (product_id, occasion_id)
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text,
  quote text not null,
  photo text,
  storage_path text,
  product_id uuid references public.products(id) on delete set null,
  is_published boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.site_media (
  id uuid primary key default gen_random_uuid(),
  slot text not null check (slot in ('hero', 'banner', 'lookbook', 'gallery', 'process', 'designer')),
  url text not null,
  storage_path text,
  alt text,
  caption text,
  link text,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists site_media_slot_idx on public.site_media(slot, sort);

-- ---------------------------------------------------------- analytics
create table if not exists public.enquiry_events (
  id bigint generated always as identity primary key,
  product_id uuid references public.products(id) on delete set null,
  source text not null check (source in ('card', 'product', 'bag', 'float', 'sticky', 'contact', 'size-help')),
  detail text check (detail is null or char_length(detail) <= 200),
  item_count int not null default 1 check (item_count between 1 and 50),
  created_at timestamptz not null default now()
);
create index if not exists enquiry_events_created_idx on public.enquiry_events(created_at desc);

create table if not exists public.product_views (
  product_id uuid not null references public.products(id) on delete cascade,
  day date not null default (now() at time zone 'Asia/Kolkata')::date,
  views int not null default 0,
  primary key (product_id, day)
);

-- Anonymous visitors can bump a view counter, but never read or write the table directly.
create or replace function public.increment_product_view(p_product_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from products where id = p_product_id and is_published) then
    return;
  end if;
  insert into product_views (product_id, day, views)
  values (p_product_id, (now() at time zone 'Asia/Kolkata')::date, 1)
  on conflict (product_id, day) do update set views = product_views.views + 1;
end;
$$;
revoke all on function public.increment_product_view(uuid) from public;
grant execute on function public.increment_product_view(uuid) to anon, authenticated;

-- Login attempts (rate limiting). Only the service role touches this table.
create table if not exists public.login_attempts (
  id bigint generated always as identity primary key,
  ip text not null,
  email text,
  success boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists login_attempts_ip_idx on public.login_attempts(ip, created_at desc);

-- ------------------------------------------------------ updated_at trigger
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
for each row execute function public.touch_updated_at();

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.admin_users       enable row level security;
alter table public.categories        enable row level security;
alter table public.occasions         enable row level security;
alter table public.products          enable row level security;
alter table public.product_images    enable row level security;
alter table public.product_variants  enable row level security;
alter table public.product_occasions enable row level security;
alter table public.testimonials      enable row level security;
alter table public.site_media        enable row level security;
alter table public.enquiry_events    enable row level security;
alter table public.product_views     enable row level security;
alter table public.login_attempts    enable row level security;

-- admin_users: the admin may see their own row; nobody can write via the API.
drop policy if exists "admin reads self" on public.admin_users;
create policy "admin reads self" on public.admin_users for select using (user_id = auth.uid());

-- Helper: published product?
create or replace function public.product_is_public(pid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from products where id = pid and is_published);
$$;
grant execute on function public.product_is_public(uuid) to anon, authenticated;

-- categories / occasions / site_media: public read (active only), admin write
drop policy if exists "public read categories" on public.categories;
create policy "public read categories" on public.categories for select using (is_active or public.is_admin());
drop policy if exists "admin write categories" on public.categories;
create policy "admin write categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read occasions" on public.occasions;
create policy "public read occasions" on public.occasions for select using (true);
drop policy if exists "admin write occasions" on public.occasions;
create policy "admin write occasions" on public.occasions for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read media" on public.site_media;
create policy "public read media" on public.site_media for select using (true);
drop policy if exists "admin write media" on public.site_media;
create policy "admin write media" on public.site_media for all using (public.is_admin()) with check (public.is_admin());

-- products + children: public sees published only
drop policy if exists "public read products" on public.products;
create policy "public read products" on public.products for select using (is_published or public.is_admin());
drop policy if exists "admin write products" on public.products;
create policy "admin write products" on public.products for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read images" on public.product_images;
create policy "public read images" on public.product_images for select using (public.product_is_public(product_id) or public.is_admin());
drop policy if exists "admin write images" on public.product_images;
create policy "admin write images" on public.product_images for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read variants" on public.product_variants;
create policy "public read variants" on public.product_variants for select using (public.product_is_public(product_id) or public.is_admin());
drop policy if exists "admin write variants" on public.product_variants;
create policy "admin write variants" on public.product_variants for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read product_occasions" on public.product_occasions;
create policy "public read product_occasions" on public.product_occasions for select using (public.product_is_public(product_id) or public.is_admin());
drop policy if exists "admin write product_occasions" on public.product_occasions;
create policy "admin write product_occasions" on public.product_occasions for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read testimonials" on public.testimonials;
create policy "public read testimonials" on public.testimonials for select using (is_published or public.is_admin());
drop policy if exists "admin write testimonials" on public.testimonials;
create policy "admin write testimonials" on public.testimonials for all using (public.is_admin()) with check (public.is_admin());

-- enquiry_events: anyone may insert (WhatsApp tap), only admin can read/delete
drop policy if exists "anyone logs enquiry" on public.enquiry_events;
create policy "anyone logs enquiry" on public.enquiry_events for insert to anon, authenticated with check (true);
drop policy if exists "admin reads enquiries" on public.enquiry_events;
create policy "admin reads enquiries" on public.enquiry_events for select using (public.is_admin());
drop policy if exists "admin deletes enquiries" on public.enquiry_events;
create policy "admin deletes enquiries" on public.enquiry_events for delete using (public.is_admin());

-- product_views: admin read only (writes go through increment_product_view)
drop policy if exists "admin reads views" on public.product_views;
create policy "admin reads views" on public.product_views for select using (public.is_admin());

-- login_attempts: no policies → only the service role (which bypasses RLS) can use it.

-- =====================================================================
-- Storage: public "media" bucket, admin-only writes
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/webp', 'image/avif', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public read media bucket" on storage.objects;
create policy "public read media bucket" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "admin insert media bucket" on storage.objects;
create policy "admin insert media bucket" on storage.objects for insert with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "admin update media bucket" on storage.objects;
create policy "admin update media bucket" on storage.objects for update using (bucket_id = 'media' and public.is_admin());
drop policy if exists "admin delete media bucket" on storage.objects;
create policy "admin delete media bucket" on storage.objects for delete using (bucket_id = 'media' and public.is_admin());

-- =====================================================================
-- Realtime: broadcast catalog changes to storefronts, enquiries to admin
-- =====================================================================
do $$
declare t text;
begin
  foreach t in array array['products','product_images','product_variants','product_occasions','categories','occasions','testimonials','site_media','enquiry_events']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- Deletes need the old row's primary key for realtime filters
alter table public.product_images replica identity full;
alter table public.product_variants replica identity full;
alter table public.product_occasions replica identity full;
