-- The Reports — editor access: add h4rsvardhan@gmail.com (2026-12-25, Rashi approved).
-- Run ONCE in Supabase SQL editor (project thereports). Idempotent; Rashi keeps access.

-- Drafts/approvals and story writes are restricted to the editor
-- account (magic-link login, public sign-ups disabled). To change the
-- editor, replace the email below and re-run this section.
alter table public.sources    enable row level security;
alter table public.candidates enable row level security;
alter table public.drafts     enable row level security;
alter table public.stories    enable row level security;
alter table public.approvals  enable row level security;

drop policy if exists "public read published stories" on public.stories;
create policy "public read published stories"
  on public.stories for select
  using (true);

drop policy if exists "editors manage drafts" on public.drafts;
drop policy if exists "editor manages drafts" on public.drafts;
create policy "editor manages drafts"
  on public.drafts for all
  to authenticated
  using ((auth.jwt() ->> 'email') in ('shrushtiacharya@gmail.com', 'h4rsvardhan@gmail.com'))
  with check ((auth.jwt() ->> 'email') in ('shrushtiacharya@gmail.com', 'h4rsvardhan@gmail.com'));

drop policy if exists "editors read approvals" on public.approvals;
drop policy if exists "editor reads approvals" on public.approvals;
create policy "editor reads approvals"
  on public.approvals for select
  to authenticated
  using ((auth.jwt() ->> 'email') in ('shrushtiacharya@gmail.com', 'h4rsvardhan@gmail.com'));

drop policy if exists "editors write approvals" on public.approvals;
drop policy if exists "editor writes approvals" on public.approvals;
create policy "editor writes approvals"
  on public.approvals for insert
  to authenticated
  with check ((auth.jwt() ->> 'email') in ('shrushtiacharya@gmail.com', 'h4rsvardhan@gmail.com'));

drop policy if exists "editor inserts stories" on public.stories;
create policy "editor inserts stories"
  on public.stories for insert
  to authenticated
  with check ((auth.jwt() ->> 'email') in ('shrushtiacharya@gmail.com', 'h4rsvardhan@gmail.com'));

drop policy if exists "editor updates stories" on public.stories;
create policy "editor updates stories"
  on public.stories for update
  to authenticated
  using ((auth.jwt() ->> 'email') in ('shrushtiacharya@gmail.com', 'h4rsvardhan@gmail.com'))
  with check ((auth.jwt() ->> 'email') in ('shrushtiacharya@gmail.com', 'h4rsvardhan@gmail.com'));

drop policy if exists "editor deletes stories" on public.stories;
create policy "editor deletes stories"
  on public.stories for delete
  to authenticated
  using ((auth.jwt() ->> 'email') in ('shrushtiacharya@gmail.com', 'h4rsvardhan@gmail.com'));

-- candidates/sources: no public or authenticated policies => service role only
-- (the poller runs server-side with the service key, kept in host secrets).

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
