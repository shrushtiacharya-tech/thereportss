-- The Reports — Supabase Storage for editor-uploaded story photos.
-- Run once in the Supabase SQL editor (project thereports).
-- Bucket is public-read so published photos display on the site;
-- only the editor account may upload/replace/delete.

insert into storage.buckets (id, name, public)
values ('story-images', 'story-images', true)
on conflict (id) do update set public = true;

drop policy if exists "story images public read" on storage.objects;
create policy "story images public read"
  on storage.objects for select
  using (bucket_id = 'story-images');

drop policy if exists "editor uploads story images" on storage.objects;
create policy "editor uploads story images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'story-images'
    and (auth.jwt() ->> 'email') in ('shrushtiacharya@gmail.com', 'h4rsvardhan@gmail.com')
  );

drop policy if exists "editor updates story images" on storage.objects;
create policy "editor updates story images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'story-images'
    and (auth.jwt() ->> 'email') in ('shrushtiacharya@gmail.com', 'h4rsvardhan@gmail.com')
  )
  with check (
    bucket_id = 'story-images'
    and (auth.jwt() ->> 'email') in ('shrushtiacharya@gmail.com', 'h4rsvardhan@gmail.com')
  );

drop policy if exists "editor deletes story images" on storage.objects;
create policy "editor deletes story images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'story-images'
    and (auth.jwt() ->> 'email') in ('shrushtiacharya@gmail.com', 'h4rsvardhan@gmail.com')
  );
