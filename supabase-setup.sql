-- نفّذ هذا الملف في Supabase SQL Editor.
-- يستخدم مفتاح anon/publishable فقط ولا يحتوي على service_role.

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  image_url text,
  active boolean not null default true
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sku text,
  category_id uuid references public.categories(id),
  price numeric(12,2) not null default 0,
  item_price numeric(12,2) not null default 0,
  stock integer not null default 0,
  unit text not null default 'حبة',
  is_available boolean not null default true,
  image_url text,
  image_urls jsonb not null default '[]'::jsonb,
  description text not null default '',
  preparation_policy text not null default ''
);

create table if not exists public.prep_orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint,
  customer_name text not null,
  phone text not null,
  notes text not null default '',
  pickup_time text,
  status text not null default 'new',
  total numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.prep_order_items (
  id uuid primary key default gen_random_uuid(),
  prep_order_id uuid not null references public.prep_orders(id) on delete cascade,
  product_id uuid references public.products(id),
  name text not null,
  qty integer not null check (qty > 0),
  price numeric(12,2) not null default 0,
  image_url text
);

create table if not exists public.promo_media (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  media_type text not null check (media_type in ('image', 'video')),
  media_url text not null,
  storage_path text not null,
  placement text not null default 'home',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.categories
  add column if not exists image_url text,
  add column if not exists active boolean not null default true;

alter table public.products
  add column if not exists sku text,
  add column if not exists category_id uuid references public.categories(id),
  add column if not exists price numeric(12,2) not null default 0,
  add column if not exists item_price numeric(12,2) not null default 0,
  add column if not exists stock integer not null default 0,
  add column if not exists unit text not null default 'حبة',
  add column if not exists is_available boolean not null default true,
  add column if not exists image_url text,
  add column if not exists image_urls jsonb not null default '[]'::jsonb,
  add column if not exists description text not null default '',
  add column if not exists preparation_policy text not null default '';

alter table public.prep_orders
  add column if not exists order_number bigint,
  add column if not exists customer_name text,
  add column if not exists phone text,
  add column if not exists notes text not null default '',
  add column if not exists pickup_time text,
  add column if not exists status text not null default 'new',
  add column if not exists total numeric(12,2) not null default 0,
  add column if not exists created_at timestamptz not null default now();

alter table public.prep_order_items
  add column if not exists prep_order_id uuid references public.prep_orders(id) on delete cascade,
  add column if not exists product_id uuid references public.products(id),
  add column if not exists name text,
  add column if not exists qty integer,
  add column if not exists price numeric(12,2) not null default 0,
  add column if not exists image_url text;

alter table public.promo_media
  add column if not exists title text not null default '',
  add column if not exists media_type text,
  add column if not exists media_url text,
  add column if not exists storage_path text,
  add column if not exists placement text not null default 'home',
  add column if not exists sort_order integer not null default 0,
  add column if not exists is_active boolean not null default true,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.prep_orders enable row level security;
alter table public.prep_order_items enable row level security;
alter table public.promo_media enable row level security;

grant usage on schema public to authenticated;
grant usage on schema public to anon;
grant select, insert, update, delete
  on public.categories, public.products, public.prep_orders, public.prep_order_items
  to authenticated;
grant select on public.promo_media to anon;
grant select, insert, update, delete on public.promo_media to authenticated;

drop policy if exists "authenticated manage categories" on public.categories;
create policy "authenticated manage categories"
on public.categories for all to authenticated
using (auth.uid() is not null)
with check (auth.uid() is not null);

drop policy if exists "authenticated manage products" on public.products;
create policy "authenticated manage products"
on public.products for all to authenticated
using (auth.uid() is not null)
with check (auth.uid() is not null);

drop policy if exists "authenticated manage prep orders" on public.prep_orders;
create policy "authenticated manage prep orders"
on public.prep_orders for all to authenticated
using (auth.uid() is not null)
with check (auth.uid() is not null);

drop policy if exists "authenticated manage prep order items" on public.prep_order_items;
create policy "authenticated manage prep order items"
on public.prep_order_items for all to authenticated
using (auth.uid() is not null)
with check (auth.uid() is not null);

drop policy if exists "public read active promo media" on public.promo_media;
create policy "public read active promo media"
on public.promo_media for select to anon
using (is_active = true);

drop policy if exists "authenticated manage promo media" on public.promo_media;
create policy "authenticated manage promo media"
on public.promo_media for all to authenticated
using (auth.uid() is not null)
with check (auth.uid() is not null);

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "public read product-images" on storage.objects;
create policy "public read product-images"
on storage.objects for select to anon
using (bucket_id = 'product-images');

drop policy if exists "authenticated manage product-images" on storage.objects;
create policy "authenticated manage product-images"
on storage.objects for all to authenticated
using (bucket_id = 'product-images' and auth.uid() is not null)
with check (bucket_id = 'product-images' and auth.uid() is not null);

-- يجب تفعيل Anonymous Sign-ins في Supabase Authentication > Providers
-- حتى يحصل admin.js على جلسة authenticated بعد إدخال رمز D717662.
