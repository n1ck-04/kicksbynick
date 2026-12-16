-- KicksbyNick orders and order history (Task 9).
-- Run this after products.sql. It is safe to run again.
-- Accounts and passwords are handled by Supabase Auth, which only stores passwords in hashed form.

create table if not exists public.orders (
  id bigint generated always as identity (start with 100001) primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  total integer not null check (total > 0), -- in rupees
  created_at timestamptz not null default now()
);

create index if not exists orders_user_id_idx on public.orders (user_id);

-- The name and price are copied here, so old orders stay the same if a product changes later.
create table if not exists public.order_items (
  order_id bigint not null references public.orders (id) on delete cascade,
  product_id text not null,
  name text not null,
  size integer not null,
  quantity integer not null check (quantity between 1 and 10),
  price integer not null check (price > 0),
  primary key (order_id, product_id, size)
);

-- Logged-in users can read their own orders. Nobody can add, change or delete orders directly.
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

revoke all on public.orders, public.order_items from anon, authenticated;
grant select on public.orders, public.order_items to authenticated;

drop policy if exists "Users can read their own orders" on public.orders;
create policy "Users can read their own orders" on public.orders
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can read items in their own orders" on public.order_items;
create policy "Users can read items in their own orders" on public.order_items
  for select to authenticated
  using (order_id in (select id from public.orders where user_id = (select auth.uid())));

-- The only way to create an order. The website sends product IDs, sizes and quantities,
-- and this function looks up the prices itself, so a visitor can't choose their own price.
create or replace function public.place_order(items jsonb, expected_total integer)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  buyer uuid := auth.uid();
  order_total integer;
  new_order_id bigint;
  item_count integer;
  found_count integer;
begin
  if buyer is null then
    raise exception 'not_logged_in';
  end if;

  if items is null or jsonb_typeof(items) <> 'array' then
    raise exception 'invalid_items';
  end if;
  item_count := jsonb_array_length(items);
  if item_count not between 1 and 100 then
    raise exception 'invalid_items';
  end if;

  -- Match each item to a real product that is sold in that size.
  select count(*), sum(product.price * item.quantity)
  into found_count, order_total
  from jsonb_to_recordset(items) as item (id text, size integer, quantity integer)
  join public.products as product on product.id = item.id and item.size = any (product.sizes)
  where item.quantity between 1 and 10;

  if found_count <> item_count then
    raise exception 'item_unavailable';
  end if;
  if order_total is distinct from expected_total then
    raise exception 'total_changed';
  end if;

  insert into public.orders (user_id, total)
  values (buyer, order_total)
  returning id into new_order_id;

  insert into public.order_items (order_id, product_id, name, size, quantity, price)
  select new_order_id, product.id, product.name, item.size, item.quantity, product.price
  from jsonb_to_recordset(items) as item (id text, size integer, quantity integer)
  join public.products as product on product.id = item.id;

  return new_order_id;
end;
$$;

revoke execute on function public.place_order(jsonb, integer) from public, anon;
grant execute on function public.place_order(jsonb, integer) to authenticated;
