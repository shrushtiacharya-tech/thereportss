-- The Reports — REMOVE auto photo system (editor 2026-12-25:
-- "Photo bakwas or irrelevant hai sari" / "Hatao yeh system").
-- Run ONCE in Supabase SQL editor. Nothing here publishes.
-- Manual uploads (/storage/v1/object/public/story-images/) are
-- NEVER touched. Published stories are NOT touched by this script.

-- 1) Count pending drafts carrying an auto photo (before).
select count(*) as pending_auto_photo_before
from public.drafts
where status = 'pending'
  and (image_url like 'https://upload.wikimedia.org/%'
       or image_url like 'https://thumb.wikimedia.org/%'
       or image_url like 'https://live.staticflickr.com/%');

-- 2) Clear auto photos from pending drafts only.
update public.drafts
set image_url = null, image_caption = null
where status = 'pending'
  and (image_url like 'https://upload.wikimedia.org/%'
       or image_url like 'https://thumb.wikimedia.org/%'
       or image_url like 'https://live.staticflickr.com/%');

-- 3) Verify: must return 0. Manual-upload pending count for reference.
select count(*) as pending_auto_photo_after
from public.drafts
where status = 'pending'
  and (image_url like 'https://upload.wikimedia.org/%'
       or image_url like 'https://thumb.wikimedia.org/%'
       or image_url like 'https://live.staticflickr.com/%');

select count(*) as pending_manual_photo_kept
from public.drafts
where status = 'pending'
  and image_url like '%/storage/v1/object/public/story-images/%';

-- 4) Drop the backfill RPCs entirely.
drop function if exists public.photo_backfill_list(text, int, int);
drop function if exists public.photo_backfill_list(text, int);
drop function if exists public.photo_set_draft(text, uuid, text, text);

-- 5) Restore poll_seen without the used-photo list (hashes/slugs only).
create or replace function public.poll_seen(p_secret text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text;
begin
  select secret_hash into v_hash from public.poll_secrets where id = 1;
  if v_hash is null
     or encode(sha256(coalesce(p_secret, '')::bytea), 'hex') <> v_hash then
    raise exception 'unauthorized' using errcode = '28000';
  end;
  return jsonb_build_object(
    'hashes', coalesce((
      select jsonb_agg(hash) from (
        select hash from public.candidates order by seen_at desc limit 1000
      ) h
    ), '[]'::jsonb),
    'slugs', coalesce((
      select jsonb_agg(slug) from (
        (select slug from public.drafts order by created_at desc limit 1000)
        union all
        (select slug from public.stories order by published_at desc limit 1000)
      ) s
    ), '[]'::jsonb)
  );
end;
$$;

-- 6) Published stories still carrying an auto photo (report only;
-- rendering is manual-only after the code PR, so these will show
-- no photo until editor uploads one — do not delete without her word).
select slug, headline, published_at, image_url
from public.stories
where image_url like 'https://upload.wikimedia.org/%'
   or image_url like 'https://thumb.wikimedia.org/%'
   or image_url like 'https://live.staticflickr.com/%'
order by published_at desc;
