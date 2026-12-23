-- The Reports — daily utility auto-publish RPC (run once in Supabase SQL editor).
--
-- Editor's standing instruction (23 Dec 2026): daily utility topics
-- (gold/silver rate, petrol/diesel, weather, Sensex/Nifty+dollar, and
-- agent-verified cricket / bank holiday / LPG) publish every morning
-- WITHOUT approval. This function is the enforcement point: same cron
-- secret gate as poll_insert, but it only accepts utility slug prefixes,
-- so it can never be used to auto-publish general news. Everything else
-- still goes through drafts + editor approval.

create or replace function public.utility_publish(p_secret text, p_story jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text;
  v_slug text := p_story->>'slug';
  v_id uuid;
begin
  select secret_hash into v_hash from public.poll_secrets where id = 1;
  if v_hash is null
     or encode(sha256(coalesce(p_secret, '')::bytea), 'hex') <> v_hash then
    raise exception 'unauthorized' using errcode = '28000';
  end if;

  if v_slug is null or not (
       v_slug like 'gold-rate-today-%'
    or v_slug like 'petrol-diesel-price-today-%'
    or v_slug like 'weather-today-%'
    or v_slug like 'sensex-nifty-share-market-today-%'
    or v_slug like 'cricket-%'
    or v_slug like 'bank-holiday-%'
    or v_slug like 'lpg-cylinder-price-%'
  ) then
    raise exception 'slug not allowed for utility auto-publish: %', v_slug
      using errcode = '22023';
  end if;

  insert into public.stories
    (slug, headline, summary, body, category, author, sources, tags,
     meta_title, meta_description, image_url, image_caption, ai_assisted,
     published_at, updated_at)
  values (
    v_slug,
    p_story->>'headline',
    p_story->>'summary',
    coalesce(p_story->'body', '[]'::jsonb),
    coalesce(nullif(p_story->>'category', ''), 'Business'),
    coalesce(nullif(p_story->>'author', ''), 'The Reports Desk'),
    coalesce(p_story->'sources', '[]'::jsonb),
    coalesce(
      (select array_agg(x) from jsonb_array_elements_text(
         coalesce(p_story->'tags', '[]'::jsonb)) as x),
      '{}'::text[]
    ),
    nullif(p_story->>'meta_title', ''),
    nullif(p_story->>'meta_description', ''),
    null,   -- manual photos only; utility stories carry no photo
    null,
    false,
    now(),
    now()
  )
  on conflict (slug) do nothing
  returning id into v_id;

  return jsonb_build_object('inserted', v_id is not null, 'slug', v_slug);
end;
$$;

revoke execute on function public.utility_publish(text, jsonb) from public;
grant execute on function public.utility_publish(text, jsonb) to anon, authenticated;
