-- KicksbyNick product descriptions, photos and reviews (Task 6).
-- Run this after products.sql. It is safe to run again.
-- The reviews are sample data written for this project, not real customer feedback.

alter table public.products add column if not exists description text not null default '';
alter table public.products add column if not exists images text[] not null default '{}';

update public.products as p
set description = v.description,
    images = array[
      'images/' || p.id || '.jpg',
      'images/' || p.id || '-top.jpg',
      'images/' || p.id || '-back.jpg',
      'images/' || p.id || '-sole.jpg'
    ]
from (values
  ('daily-canvas', 'A simple canvas sneaker with a cotton lining and a flat rubber sole. Light enough for warm days and easy to wear with anything.'),
  ('skate-flat',   'A suede skate shoe with a flat gum rubber sole for steady board feel. The padded collar keeps it comfortable off the board too.'),
  ('court-low',    'A clean white leather sneaker with a dark green heel. The stitched rubber sole has a herringbone grip for court or street.'),
  ('cloud-knit',   'A slip-on sneaker with a stretchy knit upper and no laces. The soft foam sole bends with your foot on long walks.'),
  ('retro-84',     'A jogging shoe inspired by the 1980s, with a nylon upper and burgundy suede panels. The studded rubber sole grips well on pavements.'),
  ('street-high',  'A high-top in tough ripstop fabric with a wide ankle strap and quick toggle laces. The chunky sole handles rough streets and rain.'),
  ('pace-runner',  'A light running shoe with a breathable knit upper, a thick foam sole and rubber grip pads. Made for daily runs and all-day wear.'),
  ('block-chunky', 'A bold platform sneaker in white leather and mustard suede. The oversized sole adds height and plenty of cushioning.'),
  ('trail-grip',   'A trail shoe with a ripstop upper and a protective toe guard. Deep rubber lugs hold on to mud, gravel and wet rock.')
) as v (id, description)
where p.id = v.id;

create table if not exists public.reviews (
  product_id text not null references public.products (id) on delete cascade,
  reviewer text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  review_date date not null,
  primary key (product_id, reviewer)
);

insert into public.reviews (product_id, reviewer, rating, comment, review_date) values
  ('daily-canvas', 'Ananya', 5, 'Goes with everything I own. Great value for the price.', '2026-12-05'),
  ('daily-canvas', 'Rohan',  4, 'Light and comfortable. The canvas needed a day to soften.', '2026-11-20'),
  ('daily-canvas', 'Divya',  4, 'Lovely navy colour. I would like a little more cushioning.', '2026-11-03'),
  ('skate-flat',   'Arjun',  5, 'Grippy sole and solid board feel. The suede is holding up well.', '2026-12-08'),
  ('skate-flat',   'Neha',   4, 'Comfortable from the first day. Runs slightly wide.', '2026-11-27'),
  ('skate-flat',   'Vikram', 3, 'Looks great, but the suede marks easily in the rain.', '2026-10-30'),
  ('court-low',    'Isha',   5, 'Clean, simple and smart enough for work.', '2026-12-10'),
  ('court-low',    'Karan',  5, 'The green heel is a nice touch. Fits true to size.', '2026-11-22'),
  ('court-low',    'Pooja',  4, 'Good leather and easy to wipe clean. A bit stiff at first.', '2026-11-08'),
  ('cloud-knit',   'Sneha',  5, 'Feels like wearing socks. Perfect for travel.', '2026-12-03'),
  ('cloud-knit',   'Aditya', 4, 'Very soft sole. I wear them all day.', '2026-11-18'),
  ('cloud-knit',   'Tara',   3, 'Comfortable, but the knit lets water in.', '2026-11-01'),
  ('retro-84',     'Nikhil', 5, 'The colours look even better in person.', '2026-12-07'),
  ('retro-84',     'Priya',  4, 'Comfortable retro style. The laces could be shorter.', '2026-11-25'),
  ('retro-84',     'Sameer', 4, 'Good grip and a snug fit around the heel.', '2026-11-09'),
  ('street-high',  'Dev',    5, 'The strap makes it feel really secure. Love the shape.', '2026-12-09'),
  ('street-high',  'Ritu',   4, 'Warm and sturdy. Takes a minute to put on.', '2026-11-28'),
  ('street-high',  'Imran',  4, 'Kept my feet dry in a downpour. Slightly heavy.', '2026-11-12'),
  ('pace-runner',  'Aarav',  5, 'Light, comfortable and true to size. My new daily pair.', '2026-12-02'),
  ('pace-runner',  'Meera',  4, 'Great cushioning on long walks. The knit stays cool.', '2026-11-24'),
  ('pace-runner',  'Kabir',  4, 'Looks even better in person. Laces are a little long.', '2026-11-11'),
  ('block-chunky', 'Zoya',   5, 'Adds height and still feels light. I get asked about them a lot.', '2026-12-06'),
  ('block-chunky', 'Manav',  4, 'Really soft sole. The white leather needs regular cleaning.', '2026-11-19'),
  ('block-chunky', 'Lakshmi', 3, 'Fun design, but the sole is wider than I expected.', '2026-11-05'),
  ('trail-grip',   'Farhan', 5, 'Excellent grip on wet rock. Used them on two treks so far.', '2026-12-04'),
  ('trail-grip',   'Anjali', 5, 'The toe guard saved me more than once. Very sturdy.', '2026-11-21'),
  ('trail-grip',   'Joel',   4, 'Great on trails, a little firm on roads.', '2026-11-06')
on conflict (product_id, reviewer) do update set
  rating = excluded.rating,
  comment = excluded.comment,
  review_date = excluded.review_date;

-- Security: visitors can read reviews but cannot add, change or delete them.
alter table public.reviews enable row level security;
revoke all on table public.reviews from anon, authenticated;
grant select on table public.reviews to anon, authenticated;

drop policy if exists "Anyone can view reviews" on public.reviews;
create policy "Anyone can view reviews"
  on public.reviews for select
  to anon, authenticated
  using (true);
