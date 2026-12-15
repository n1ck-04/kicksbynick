-- KicksbyNick product table (Task 5).
-- Run this once in the Supabase SQL editor. It is safe to run again.

create table if not exists public.products (
  id text primary key,
  name text not null,
  brand text not null,
  price integer not null check (price > 0), -- in rupees
  colour text not null,                     -- main colour, used by the filter
  sizes integer[] not null,                 -- UK sizes
  image text not null,
  featured_order integer                    -- position on the home page, or empty
);

insert into public.products (id, name, brand, price, colour, sizes, image, featured_order) values
  ('daily-canvas', 'Daily Canvas', 'Orvane',  3299, 'Blue',   '{6,7,8,9,10}', 'images/daily-canvas.jpg', null),
  ('skate-flat',   'Skate Flat',   'Orvane',  4599, 'Black',  '{7,8,9,10}',   'images/skate-flat.jpg',   null),
  ('court-low',    'Court Low',    'Orvane',  5499, 'White',  '{6,7,8,9,10}', 'images/court-low.jpg',    2),
  ('cloud-knit',   'Cloud Knit',   'Kestrow', 5999, 'Purple', '{6,7,8}',      'images/cloud-knit.jpg',   null),
  ('retro-84',     'Retro 84',     'Mirrun',  6799, 'Red',    '{7,8,9}',      'images/retro-84.jpg',     4),
  ('street-high',  'Street High',  'Kestrow', 7999, 'Black',  '{8,9,10}',     'images/street-high.jpg',  3),
  ('pace-runner',  'Pace Runner',  'Mirrun',  8499, 'Orange', '{6,7,8,9,10}', 'images/pace-runner.jpg',  1),
  ('block-chunky', 'Block Chunky', 'Mirrun',  8999, 'Yellow', '{6,7,8,9}',    'images/block-chunky.jpg', null),
  ('trail-grip',   'Trail Grip',   'Kestrow', 9299, 'Green',  '{7,8,9,10}',   'images/trail-grip.jpg',   null)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  price = excluded.price,
  colour = excluded.colour,
  sizes = excluded.sizes,
  image = excluded.image,
  featured_order = excluded.featured_order;

-- Security: visitors can read products but cannot add, change or delete them.
alter table public.products enable row level security;
revoke all on table public.products from anon, authenticated;
grant select on table public.products to anon, authenticated;

drop policy if exists "Anyone can view products" on public.products;
create policy "Anyone can view products"
  on public.products for select
  to anon, authenticated
  using (true);
