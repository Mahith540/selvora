-- Marks testimonials from customers whose purchase you've confirmed.
-- The store shows a "Verified purchase" badge next to them.
alter table public.testimonials
  add column if not exists is_verified boolean not null default false;
