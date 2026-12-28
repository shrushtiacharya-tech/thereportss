-- Representative-photo caption on drafts (licensed file photos).
alter table public.drafts add column if not exists image_caption text;

-- The Reports — poll endpoint RPC access (run once in Supabase SQL editor).
--
-- Why: transferring the Supabase service-role/secret key into Vercel kept
-- failing ("Invalid API key"), so api/poll-news.js now talks to the DB via
-- these two SECURITY DEFINER functions using only the publishable key.
-- The real gate is the cron secret: callers must present the secret whose
-- sha256 hash is stored in poll_secrets (the hash below is of the current
-- CRON_SECRET; to rotate, update CRON_SECRET in Vercel and re-run the
-- insert with the new hash). Drafts still land as status='pending' —
-- nothing publishes without editor approval.

create extension if not exists pgcrypto;

-- Private secret store: RLS on, no policies, no grants => only the
-- definer functions below (and service role) can read it.
create table if not exists public.poll_secrets (
  id          int primary key,
  secret_hash text not null
);
alter table public.poll_secrets enable row level security;
revoke all on table public.poll_secrets from public, anon, authenticated;

insert into public.poll_secrets (id, secret_hash)
values (1, 'bbb9f584503e869a7bc9daff03338bdedb62d38bcc8ed181719eeb5e7f07632a')
on conflict (id) do update set secret_hash = excluded.secret_hash;

-- Seen hashes/slugs for dedupe.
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
    ), '[]'::jsonb)
  );
end;
$$;

-- Insert one candidate + its pending draft atomically.
create or replace function public.poll_insert(p_secret text, p_candidate jsonb, p_draft jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text;
  v_candidate_id uuid;
  v_draft_id uuid;
begin
  select secret_hash into v_hash from public.poll_secrets where id = 1;
  if v_hash is null
     or encode(sha256(coalesce(p_secret, '')::bytea), 'hex') <> v_hash then
    raise exception 'unauthorized' using errcode = '28000';
  end if;

  insert into public.candidates
    (hash, title, summary, url, category, score, source_count, published_at)
  values (
    p_candidate->>'hash',
    p_candidate->>'title',
    nullif(p_candidate->>'summary', ''),
    p_candidate->>'url',
    nullif(p_candidate->>'category', ''),
    least(100, greatest(0, coalesce((p_candidate->>'score')::int, 0))),
    greatest(1, coalesce((p_candidate->>'source_count')::int, 1)),
    nullif(p_candidate->>'published_at', '')::timestamptz
  )
  on conflict (hash) do nothing
  returning id into v_candidate_id;

  if v_candidate_id is null then
    return jsonb_build_object('inserted', false);
  end if;

  insert into public.drafts
    (candidate_id, status, headline, summary, body, category, author,
     sources, cross_checked, score, slug, meta_title, meta_description,
     tags, image_prompt, image_url, image_caption, ai_assisted)
  values (
    v_candidate_id,
    'pending',
    p_draft->>'headline',
    p_draft->>'summary',
    coalesce(p_draft->'body', '[]'::jsonb),
    coalesce(nullif(p_draft->>'category', ''), 'India'),
    coalesce(nullif(p_draft->>'author', ''), 'The Reports Desk'),
    coalesce(p_draft->'sources', '[]'::jsonb),
    coalesce((p_draft->>'cross_checked')::boolean, false),
    (p_draft->>'score')::int,
    p_draft->>'slug',
    nullif(p_draft->>'meta_title', ''),
    nullif(p_draft->>'meta_description', ''),
    coalesce(
      (select array_agg(x) from jsonb_array_elements_text(
         coalesce(p_draft->'tags', '[]'::jsonb)) as x),
      '{}'::text[]
    ),
    nullif(p_draft->>'image_prompt', ''),
    nullif(p_draft->>'image_url', ''),
    nullif(p_draft->>'image_caption', ''),
    true
  )
  on conflict (slug) do nothing
  returning id into v_draft_id;

  if v_draft_id is null then
    return jsonb_build_object('inserted', false, 'candidate_id', v_candidate_id);
  end if;

  return jsonb_build_object(
    'inserted', true,
    'candidate_id', v_candidate_id,
    'draft_id', v_draft_id
  );
end;
$$;

-- Callable with the publishable key; the secret check inside is the gate.
revoke execute on function public.poll_seen(text) from public;
revoke execute on function public.poll_insert(text, jsonb, jsonb) from public;
grant execute on function public.poll_seen(text) to anon, authenticated;
grant execute on function public.poll_insert(text, jsonb, jsonb) to anon, authenticated;

-- 28 Dec 2026: one news, one time + queue cleanup support.
-- poll_seen now returns ALL relevant slugs/headlines (published stories
-- + pending/rejected drafts, generous limits) so the poll dedupes by
-- event against everything already posted or queued, not the last 50.
-- poll_queue / poll_reject give the secret-gated cleanup script
-- (pipeline/queue-cleanup.mjs) a safe route: read pending drafts'
-- minimal fields, and reject pending drafts by id (status change only,
-- published stories can never be touched through these functions).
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
        select hash from public.candidates order by seen_at desc limit 2000
      ) h
    ), '[]'::jsonb),
    'slugs', coalesce((
      select jsonb_agg(slug) from (
        (select slug from public.drafts order by created_at desc limit 2000)
        union all
        (select slug from public.stories order by published_at desc limit 2000)
      ) s
    ), '[]'::jsonb),
    'headlines', coalesce((
      select jsonb_agg(headline) from (
        (select headline from public.drafts
          where status in ('pending', 'rejected')
          order by created_at desc limit 2000)
        union all
        (select headline from public.stories
          order by published_at desc limit 2000)
      ) hd
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.poll_queue(p_secret text)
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
  return coalesce((
    select jsonb_agg(row_to_json(d)) from (
      select id, headline, slug, category, author, score, cross_checked,
             ai_assisted, image_url, sources, created_at, updated_at
      from public.drafts
      where status = 'pending'
      order by created_at desc
      limit 3000
    ) d
  ), '[]'::jsonb);
end;
$$;

create or replace function public.poll_reject(p_secret text, p_ids uuid[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text;
  v_count int;
begin
  select secret_hash into v_hash from public.poll_secrets where id = 1;
  if v_hash is null
     or encode(sha256(coalesce(p_secret, '')::bytea), 'hex') <> v_hash then
    raise exception 'unauthorized' using errcode = '28000';
  end if;
  -- Pending drafts only: published stories live in public.stories and
  -- are unreachable here; approved/published drafts are untouched.
  update public.drafts
     set status = 'rejected', updated_at = now()
   where id = any(p_ids) and status = 'pending';
  get diagnostics v_count = row_count;
  return jsonb_build_object('rejected', v_count);
end;
$$;

revoke execute on function public.poll_queue(text) from public;
revoke execute on function public.poll_reject(text, uuid[]) from public;
grant execute on function public.poll_queue(text) to anon, authenticated;
grant execute on function public.poll_reject(text, uuid[]) to anon, authenticated;
