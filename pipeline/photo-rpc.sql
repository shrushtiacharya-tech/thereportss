-- The Reports — free-licensed headline photos (editor approved 2026-12-25).
-- Run ONCE in Supabase SQL editor. Adds secret-gated RPCs used by
-- api/photo-backfill.js and extends poll_seen with used photo URLs so
-- every draft photo is UNIQUE (editor: "photo unique honi chahiye
-- same nahi"). Gate = same cron secret hash in poll_secrets.
-- Nothing here publishes; photos land on pending drafts for editor
-- approval in admin, where she can replace/remove before publishing.

-- poll_seen: also return image_urls already used on pending drafts +
-- published stories (uniqueness check for new drafts).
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
  end if;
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
    ), '[]'::jsonb),
    'image_urls', coalesce((
      select jsonb_agg(image_url) from (
        (select image_url from public.drafts
          where image_url is not null and status = 'pending')
        union all
        (select image_url from public.stories where image_url is not null)
      ) i
    ), '[]'::jsonb)
  );
end;
$$;

-- List pending drafts that still need a photo + all used photo URLs.
create or replace function public.photo_backfill_list(p_secret text, p_limit int default 40)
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
  end if;
  return jsonb_build_object(
    'pending_total', (select count(*) from public.drafts where status = 'pending'),
    'pending_with_photo', (select count(*) from public.drafts
      where status = 'pending' and image_url is not null),
    'drafts', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id, 'headline', headline, 'tags', tags, 'category', category))
      from (
        select id, headline, tags, category from public.drafts
        where status = 'pending' and image_url is null
        order by created_at desc
        limit least(greatest(coalesce(p_limit, 40), 1), 200)
      ) d
    ), '[]'::jsonb),
    'used_image_urls', coalesce((
      select jsonb_agg(image_url) from (
        (select image_url from public.drafts
          where image_url is not null and status = 'pending')
        union all
        (select image_url from public.stories where image_url is not null)
      ) i
    ), '[]'::jsonb)
  );
end;
$$;

-- Attach a photo to ONE pending draft, only if it has none and the
-- same URL is not already used on any pending draft/published story.
create or replace function public.photo_set_draft(
  p_secret text, p_draft_id uuid, p_image_url text, p_image_caption text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text;
  v_updated int;
begin
  select secret_hash into v_hash from public.poll_secrets where id = 1;
  if v_hash is null
     or encode(sha256(coalesce(p_secret, '')::bytea), 'hex') <> v_hash then
    raise exception 'unauthorized' using errcode = '28000';
  end if;
  if p_image_url is null
     or (p_image_url !~ '^https://(upload|thumb)\.wikimedia\.org/'
         and p_image_url !~ '^https://live\.staticflickr\.com/') then
    return jsonb_build_object('updated', false, 'reason', 'url_not_allowed');
  end if;
  if exists (select 1 from public.drafts
             where status = 'pending' and image_url = p_image_url)
     or exists (select 1 from public.stories where image_url = p_image_url) then
    return jsonb_build_object('updated', false, 'reason', 'duplicate_photo');
  end if;
  update public.drafts
     set image_url = p_image_url, image_caption = p_image_caption
   where id = p_draft_id and status = 'pending' and image_url is null;
  get diagnostics v_updated = row_count;
  return jsonb_build_object('updated', v_updated > 0);
end;
$$;

revoke execute on function public.photo_backfill_list(text, int) from public;
revoke execute on function public.photo_set_draft(text, uuid, text, text) from public;
grant execute on function public.photo_backfill_list(text, int) to anon, authenticated;
grant execute on function public.photo_set_draft(text, uuid, text, text) to anon, authenticated;
