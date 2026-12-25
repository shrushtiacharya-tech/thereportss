-- The Reports — Supabase (Postgres) schema for the AI newsroom pipeline.
-- Run in the Supabase SQL editor. Status workflow:
--   draft:  pending -> approved -> published
--                     \-> rejected
-- Nothing reaches `stories` as published without an `approvals` row
-- recorded by an authenticated editor.

create extension if not exists pgcrypto;

-- Licensed feeds / APIs and publisher sources we monitor.
create table if not exists public.sources (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  homepage    text,
  feed_url    text,
  licence     text,                       -- e.g. 'Currents API free, attribution required'
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- Raw candidate stories picked up by the poller (deduped by hash).
create table if not exists public.candidates (
  id            uuid primary key default gen_random_uuid(),
  hash          text not null unique,     -- sha256(title|url) from pipeline/lib.mjs
  title         text not null,
  summary       text,
  url           text not null,
  source_id     uuid references public.sources(id),
  category      text,
  score         int  not null default 0 check (score between 0 and 100),
  source_count  int  not null default 1,  -- >1 means cross-checked cluster
  published_at  timestamptz,
  seen_at       timestamptz not null default now()
);

-- AI-generated drafts awaiting the editor. This is the approval queue.
create table if not exists public.drafts (
  id                uuid primary key default gen_random_uuid(),
  candidate_id      uuid references public.candidates(id),
  status            text not null default 'pending'
                    check (status in ('pending','approved','published','rejected')),
  headline          text not null,
  summary           text not null,
  body              jsonb not null default '[]'::jsonb,  -- array of paragraphs
  category          text not null default 'India',
  author            text not null default 'The Reports Desk',
  sources           jsonb not null default '[]'::jsonb,  -- [{name,url}] attribution
  cross_checked     boolean not null default false,
  score             int,
  slug              text not null,
  meta_title        text,
  meta_description  text,
  tags              text[] not null default '{}',
  image_prompt      text,
  image_url         text,                  -- licensed file photo or labelled AI illustration
  image_caption     text,
  ai_assisted       boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists drafts_status_created_idx
  on public.drafts (status, created_at desc);
create unique index if not exists drafts_slug_idx on public.drafts (slug);

-- Published stories (copied from an approved draft at publish time).
create table if not exists public.stories (
  id                uuid primary key default gen_random_uuid(),
  draft_id          uuid references public.drafts(id),
  slug              text not null unique,
  headline          text not null,
  summary           text not null,
  body              jsonb not null default '[]'::jsonb,
  category          text not null,
  author            text not null default 'The Reports Desk',
  sources           jsonb not null default '[]'::jsonb,
  tags              text[] not null default '{}',
  meta_title        text,
  meta_description  text,
  image_url         text,
  image_caption     text default 'AI-generated illustration. Not a photograph of a real event.',
  ai_assisted       boolean not null default true,
  published_at      timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists stories_published_idx
  on public.stories (published_at desc);
create index if not exists stories_category_idx
  on public.stories (category, published_at desc);

-- Audit trail: who approved/rejected what, and when.
create table if not exists public.approvals (
  id          uuid primary key default gen_random_uuid(),
  draft_id    uuid not null references public.drafts(id),
  editor      text not null,              -- authenticated editor email/id
  action      text not null check (action in ('approved','rejected','edited','unpublished')),
  note        text,
  created_at  timestamptz not null default now()
);
create index if not exists approvals_draft_idx on public.approvals (draft_id, created_at);

-- Row Level Security: public may READ published stories only.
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
