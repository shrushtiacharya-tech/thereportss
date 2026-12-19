# The Reports — AI News Portal (MVP)

A deployable MVP codebase for **thereports.co.in**: a serious newspaper-style
portal (layout inspired by classic Indian newspaper homepages — masthead,
section nav, lead story, most-read rail; no third-party logo or trade dress)
with an AI newsroom pipeline behind an **editor approval gate**.

> **Status:** live at thereports.co.in (Vercel, production branch `main`).
> Stories are real, source-credited reports. The approval queue is backed by
> Supabase (`drafts`/`stories`/`approvals`) behind editor magic-link login;
> the static stories in `assets/js/data.js` are the fallback front page.
> Update 19 Dec 2026: OTP code login for the editor admin and the RPC-based
> poll endpoint (`/api/poll-news` via secret-gated Supabase RPC) are live.

## How it works

```
Licensed news API / publisher feeds        (NOT Google scraping — Google News
        │  poll every POLL_MINUTES          RSS is personal/non-commercial only)
        ▼
pipeline/poll-news.mjs
        │  dedupe (title+URL hash) → cluster same story across sources
        │  → score → cross-check flag (2+ sources)
        ▼
pipeline/draft-generator.mjs
        │  AI draft: original headline/summary/body, SEO fields,
        │  labelled-illustration image prompt, source attribution
        ▼
Approval queue  (admin.html + Supabase `drafts` table, editor login)
        │  editor: Approve / Edit / Reject   ← nothing publishes without this
        ▼
Published story → homepage + article page + sitemap.xml + news-sitemap.xml
```

Editorial rules baked in:

- **Approval is the publishing gate.** The pipeline only ever creates
  `pending` drafts.
- **Cross-check:** stories carried by a single source are flagged
  "Needs cross-check" and the queue asks for confirmation before publishing.
- **No copy-paste reporting.** The AI prompt requires original writing from
  source facts, attribution, and no invented facts/quotes/numbers.
- **Images are labelled AI illustrations**, never fake photos of real
  people/events. Every article carries an AI-assistance disclosure, byline,
  publish/update times, source credit and a corrections link.

## What's in here

| Path | What |
|---|---|
| `index.html` | Homepage: masthead, date line, section nav, latest ticker, lead + secondary grid, most-read, section blocks |
| `article.html` | Article template: byline, times, source credit, AI disclosure, labelled illustration caption, tags, related stories, NewsArticle JSON-LD, OG/Twitter meta |
| `admin.html` | Editorial approval queue (editor magic-link login): pending drafts with sources + SEO fields + image prompt; Approve / Reject / Edit / Unpublish against Supabase |
| `about.html`, `privacy.html`, `contact.html`, `corrections.html` | Trust pages (publisher details to fill in before launch) |
| `robots.txt`, `sitemap.xml`, `news-sitemap.xml` | SEO; news sitemap is the last-48-hours Google News format, regenerated on publish in production |
| `manifest.webmanifest`, `logo.svg`, `favicon.svg` | PWA manifest + brand marks |
| `assets/css/styles.css`, `assets/js/{config,data,site,article,admin}.js` | Vanilla CSS/JS, no build step; `config.js` holds the public Supabase publishable key |
| `pipeline/poll-news.mjs` | Poller: fetch → dedupe → cluster → score → draft JSON files |
| `pipeline/draft-generator.mjs` | AI draft module (OpenAI-compatible endpoint via env vars; template stub without a key) |
| `pipeline/lib.mjs` | Hashing, category guessing, scoring, response normalising |
| `pipeline/schema.sql` | Supabase schema: `sources`, `candidates`, `drafts`, `stories`, `approvals` + editor-only RLS |
| `pipeline/seed.sql` | One-time seed: the 11 published stories + 3 pending drafts (idempotent) |
| `pipeline/.env.example` | Every env var, no real keys anywhere |
| `api/poll-news.js` | Production automation endpoint (Vercel function): Currents discovery → cluster/score → Gemini draft → Supabase `pending` draft |
| `api/index.ts` | Health/status route |
| `pipeline/poll-news-endpoint.test.mjs` | Offline tests for the endpoint (stubbed fetch, no keys) |

## Automation endpoint (production)

`api/poll-news.js` is the scheduled newsroom trigger. Each run it:

1. Requires `Authorization: Bearer $CRON_SECRET` (or `x-cron-secret`); 401 otherwise.
2. Fetches Currents API latest news + an India-focused search (2 requests/run).
   Currents is used for **discovery/metadata only** — its article text is
   never stored or republished.
3. Dedupes against Supabase `candidates` hashes and existing draft/story
   slugs, clusters the same story across sources, and scores by source
   count, recency and India relevance.
4. Sends the top 3 clusters to Gemini (`GEMINI_MODEL`, default
   `gemini-2.5-flash`) with a strict original-writing prompt: facts only,
   no invented quotes/numbers, attribution, uncertainty stated, labelled
   illustration prompt with no real people. If Gemini fails, that story is
   skipped (and reported) rather than queued as a template.
5. Inserts a `candidates` row (metadata only, `summary` left null) and a
   `drafts` row with `status='pending'`, `ai_assisted=true` and source
   links. **Drafts always need editor approval — nothing auto-publishes.**

Database access uses Supabase RPC functions (`pipeline/poll-rpc.sql`, run
once in the SQL editor) called with the publishable key; the cron secret is
verified inside the functions against its stored sha256 hash, so **no
Supabase secret/service-role key is needed in Vercel**.

Env vars (set in Vercel, never in code): `NEWS_API_KEY`, `GEMINI_API_KEY`,
`GEMINI_MODEL` (optional), `SUPABASE_URL` (optional, defaults to the
project URL), `SUPABASE_PUBLISHABLE_KEY` (optional, defaults to the public
key in `assets/js/config.js`), `CRON_SECRET`. See `pipeline/.env.example`.

Trigger manually / from cron:

```bash
curl -X POST https://thereports.co.in/api/poll-news \
  -H "Authorization: Bearer <CRON_SECRET>"

# Dry run: returns candidate clusters, writes nothing (same auth)
curl "https://thereports.co.in/api/poll-news?dry=1" \
  -H "Authorization: Bearer <CRON_SECRET>"
```

Quota: Currents free tier allows 250 requests/day; polling every 30 minutes
uses ~96/day. Response is a JSON summary (fetched/fresh counts, inserted
draft headlines, per-story errors) and never contains secrets.

Offline tests: `node --test pipeline/poll-news-endpoint.test.mjs`

## Preview locally

```bash
cd thereports-portal
python3 -m http.server 8000
# open http://localhost:8000/          (homepage)
# open http://localhost:8000/admin.html (approval queue — try Approve/Edit/Reject)
```

The queue requires the editor magic-link login (redirects to the live
admin page), so locally you will see the login form. Homepage/article pages
merge published Supabase stories over the static fallback stories.

Pipeline offline test (no keys needed):

```bash
cd pipeline
node poll-news.mjs --demo     # writes sample pending drafts to pipeline/drafts/
```

## Run the pipeline for real

Requires Node 18+ (built-in `fetch`; zero npm dependencies).

```bash
cd pipeline
cp .env.example .env          # fill in keys LOCALLY, or set host secrets
export $(grep -v '^#' .env | xargs)
node poll-news.mjs            # one poll
node poll-news.mjs --watch    # poll every POLL_MINUTES (default 10)
```

Defaults: Currents API (`CURRENTS_API_KEY`), `MIN_SCORE=55`,
`MAX_DRAFTS_PER_RUN=8` to control AI cost. `NEWS_API_URL` can point at any
compatible licensed API; `AI_API_URL`/`AI_MODEL` at any OpenAI-compatible
chat endpoint. Without `AI_API_KEY`, drafts are clearly-marked templates.

In production, run the poller on a schedule (GitHub Actions cron, Cloudflare
Cron Trigger, or a small server) and write drafts to Supabase instead of
JSON files; the admin queue then reads/writes Supabase behind editor login,
and approving inserts into `stories`, regenerates both sitemaps, and records
an `approvals` audit row.

## Deploy (pick one)

The site is plain static files — no build step.

**GitHub Pages**
1. Push this folder to a repo, enable Pages (Settings → Pages → deploy from branch).
2. Add custom domain `www.thereports.co.in` in Pages settings (creates `CNAME`).
3. DNS at the registrar: `www` CNAME → `<username>.github.io`;
   apex `thereports.co.in` A records → `185.199.108.153`, `185.199.109.153`,
   `185.199.110.153`, `185.199.111.153` (verify current values in GitHub docs).
4. Tick "Enforce HTTPS" once the certificate is issued.

**Vercel**
1. Import the repo/folder as a project (framework preset: Other, no build command).
2. Settings → Domains → add `thereports.co.in` and `www.thereports.co.in`.
3. DNS: apex A → `76.76.21.21`; `www` CNAME → `cname.vercel-dns.com`
   (use the exact values Vercel shows for the project).

**Cloudflare Pages**
1. Create a Pages project from the repo/folder (no build command, output dir = root).
2. Custom domains → add both apex and `www`; if DNS is on Cloudflare this is automatic.
3. Otherwise add the CNAME records Cloudflare shows at the registrar.

Whichever host: keep `pipeline/` out of the public deploy if the host allows
excluding paths (it contains no secrets, but it isn't reader-facing), and set
all API keys in the host's **secret store**, never in the repo.

## What Rashi must provide (via secure entry, never in chat)

1. **Registrar/DNS access** for thereports.co.in (confirmed: GoDaddy) — via a
   secure login handover or by adding the DNS records above herself with
   step-by-step guidance. Also: what the current placeholder site is hosted
   on, so it can be replaced safely.
2. **News API key** — e.g. a Currents API account (free tier requires
   attribution + source links, which the templates already include), entered
   into the host's secret store.
3. **AI API key** — for drafting (and later image generation), entered the
   same way. Budget note: cost is per drafted story, capped by
   `MAX_DRAFTS_PER_RUN`.
4. **Supabase project** (free tier is fine) for production drafts/stories and
   editor login; run `pipeline/schema.sql` in its SQL editor.
5. **Publisher details** for About/Contact: publisher/editor name and address,
   real contact emails, and the final section list / language decision
   (English first assumed; Hindi edition can be added as a section later).

## Pre-launch checklist

- [ ] Replace DEMO stories; confirm no placeholder content is indexable
- [ ] Fill publisher/editor details on About + Contact
- [ ] Real editor login in front of `admin.html` (Supabase Auth)
- [ ] Pipeline scheduled + writing to Supabase; sitemaps regenerate on publish
- [ ] Google Search Console + Publisher Center verified; submit both sitemaps
- [ ] HTTPS enforced; apex ↔ www redirect decided
- [ ] Corrections email monitored
