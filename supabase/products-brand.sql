-- Glam4Less: a "brand" column on the products, sent to Google with each product.
-- Run once in Supabase > SQL Editor, BEFORE the admin with the "Brand" field goes online
-- (saving a product would fail without this column).
-- Safe to run again; nothing is deleted. Empty = the brand is read from the product name.

alter table public.products add column if not exists brand text;
