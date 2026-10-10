-- Marks product photos that use an AI-generated model, so the store can show
-- a "colour and design may vary slightly" notice next to them.
alter table public.product_images
  add column if not exists is_ai boolean not null default false;
