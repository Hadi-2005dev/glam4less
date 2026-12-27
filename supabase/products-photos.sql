-- Glam4Less: several photos per product.
-- Run once in Supabase > SQL Editor. Safe to run again; nothing is deleted or changed.
-- image_url stays the main photo; "images" holds the other ones, in order.

alter table public.products add column if not exists images text[] not null default '{}';

-- makes the new column known to the site at once
notify pgrst, 'reload schema';

select count(*) as products, count(*) filter (where cardinality(images) > 0) as with_several_photos from public.products;
