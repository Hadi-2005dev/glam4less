-- ---------------------------------------------------------------------------
-- Visual site editor (/admin/editeur)
--
-- Run this ONCE in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- It is safe to run again (nothing is deleted).
--
-- Until it has been run, the site simply keeps its current look (the editor
-- will say that saving is not possible yet).
-- ---------------------------------------------------------------------------

-- 1. The whole site as one JSON document: the "draft" being edited and the
--    "published" copy that visitors see.
create table if not exists public.site_content (
  id text primary key check (id in ('draft', 'published')),
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;

drop policy if exists "Visitors read the published site" on public.site_content;
create policy "Visitors read the published site" on public.site_content
  for select to anon, authenticated
  using (id = 'published');

drop policy if exists "Admin manages the site content" on public.site_content;
create policy "Admin manages the site content" on public.site_content
  for all to authenticated
  using (true)
  with check (true);

-- 2. A copy of every published version, to go back in time.
create table if not exists public.site_content_history (
  id bigint generated always as identity primary key,
  content jsonb not null,
  note text,
  created_at timestamptz not null default now()
);

alter table public.site_content_history enable row level security;

drop policy if exists "Admin manages the site history" on public.site_content_history;
create policy "Admin manages the site history" on public.site_content_history
  for all to authenticated
  using (true)
  with check (true);

-- 3. Photos, videos and animations uploaded from the editor (public files,
--    50 MB max each).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-media',
  'site-media',
  true,
  52428800,
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif',
    'video/mp4', 'video/webm', 'video/quicktime',
    'audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/wav', 'audio/x-wav', 'audio/ogg',
    'application/json'
  ]
)
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can view site media" on storage.objects;
create policy "Anyone can view site media" on storage.objects
  for select
  using (bucket_id = 'site-media');

drop policy if exists "Admin uploads site media" on storage.objects;
create policy "Admin uploads site media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-media');

drop policy if exists "Admin updates site media" on storage.objects;
create policy "Admin updates site media" on storage.objects
  for update to authenticated
  using (bucket_id = 'site-media');

drop policy if exists "Admin deletes site media" on storage.objects;
create policy "Admin deletes site media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-media');
