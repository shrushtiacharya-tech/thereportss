// The Reports — scheduled news-discovery endpoint (Vercel serverless function).
//
// POST/GET /api/poll-news            (Authorization: Bearer $CRON_SECRET)
// POST/GET /api/poll-news?dry=1      (same auth; returns clusters, writes nothing)
//
// Flow: Currents API is used for story DISCOVERY/metadata only (its free
// terms do not permit storing or republishing article text). Headlines are
// deduped, clustered across sources and scored; Gemini writes an ORIGINAL
// draft from the headline-level facts with source attribution; the draft is
// inserted into Supabase as status='pending'. Nothing here publishes — the
// editor approval queue is the only publishing gate.
import { createHash, timingSafeEqual } from "node:crypto";
import { slugify, storyHash, guessCategory, scoreStory } from "../pipeline/lib.mjs";

export const config = { maxDuration: 60 };

const CATEGORIES = ["India", "Madhya Pradesh", "Politics", "World", "Business", "Technology", "Sports", "Entertainment", "Opinion"];
const MAX_DRAFTS_PER_RUN = 3;
const INDIA_KEYWORDS = [
  "india", "indian", "delhi", "mumbai", "bengaluru", "chennai", "kolkata",
  "hyderabad", "parliament", "modi", "lok sabha", "rajya sabha", "supreme court",
  "rbi", "sensex", "nifty", "rupee", "isro", "cricket", "ipl",
];
// MP Reports sub-brand: local Madhya Pradesh stories get a scoring boost
// and are categorised under Madhya Pradesh.
const MP_KEYWORDS = [
  "madhya pradesh", "indore", "bhopal", "jabalpur", "gwalior", "ujjain",
  "mohan yadav", "mp police", "mp board",
];
const STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "after", "over",
  "into", "says", "said", "will", "has", "have", "are", "was", "were",
  "its", "his", "her", "their", "than", "more", "new", "amid", "ahead",
]);

/* ---------------- auth ---------------- */

function safeEqual(a, b) {
  const ba = Buffer.from(String(a || ""));
  const bb = Buffer.from(String(b || ""));
  return ba.length === bb.length && ba.length > 0 && timingSafeEqual(ba, bb);
}

export function isAuthorized(req, secret) {
  if (!secret) return false;
  const headers = req.headers || {};
  const auth = headers.authorization || headers.Authorization || "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const alt = headers["x-cron-secret"] || headers["X-Cron-Secret"] || "";
  return safeEqual(bearer, secret) || safeEqual(alt, secret);
}

/* ---------------- fetch with timeout ---------------- */

async function fetchJson(url, options = {}, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { /* non-JSON body */ }
    if (!res.ok) {
      // Google APIs nest the detail: {error:{code,message,status}} — pull the
      // message/status out instead of stringifying the object.
      const gErr = data?.error && typeof data.error === "object" ? data.error : null;
      const message = gErr?.message || data?.message || data?.msg ||
        data?.error_description || (typeof data?.error === "string" ? data.error : "");
      const statusName = gErr?.status || data?.status || "";
      const detail = [statusName, message].filter(Boolean).join(": ");
      const host = (() => { try { return new URL(url).host; } catch { return ""; } })();
      const err = new Error(`HTTP ${res.status} from ${host}${detail ? `: ${String(detail).slice(0, 300)}` : ""}`);
      err.status = res.status;
      throw err;
    }
    return data;
  } catch (err) {
    if (err?.name === "AbortError") {
      const host = (() => { try { return new URL(url).host; } catch { return ""; } })();
      const timeoutErr = new Error(`Timeout after ${timeoutMs}ms fetching ${host}`);
      timeoutErr.code = "ETIMEDOUT";
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/* ---------------- Currents normalisation / dedupe / cluster ---------------- */

export function normaliseCurrents(payload) {
  const items = payload?.news || [];
  return items
    .map((it) => ({
      title: String(it.title || "").trim(),
      // Description is used transiently as drafting input only; it is never
      // stored in Supabase or republished (Currents free-terms constraint).
      description: String(it.description || "").trim().slice(0, 600),
      url: String(it.url || "").trim(),
      sourceName: String(it.author || "Currents source").trim(),
      publishedAt: it.published || null,
      categoryHint: Array.isArray(it.category) ? it.category[0] : it.category || null,
    }))
    .filter((it) => it.title && /^https?:\/\//.test(it.url))
    .map((it) => ({ ...it, hash: storyHash(it.title, it.url) }));
}

export function dedupeItems(items, seenHashes = new Set()) {
  const seen = new Set(seenHashes);
  const out = [];
  for (const item of items) {
    if (seen.has(item.hash)) continue;
    seen.add(item.hash);
    out.push(item);
  }
  return out;
}

function titleTokens(title) {
  return new Set(
    String(title).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/)
      .filter((w) => w.length > 3 && !STOPWORDS.has(w)),
  );
}

export function clusterItems(items) {
  const clusters = [];
  for (const item of items) {
    const tokens = titleTokens(item.title);
    const match = clusters.find((c) => {
      const ct = titleTokens(c.lead.title);
      const overlap = [...tokens].filter((t) => ct.has(t)).length;
      const denom = Math.min(tokens.size, ct.size) || 1;
      return overlap >= 3 && overlap / denom >= 0.55;
    });
    if (match) match.items.push(item);
    else clusters.push({ lead: item, items: [item] });
  }
  return clusters.map((c) => {
    const byUrl = new Map();
    for (const it of c.items) {
      if (!byUrl.has(it.url)) byUrl.set(it.url, { name: it.sourceName, url: it.url });
    }
    const sources = [...byUrl.values()];
    const domains = new Set(sources.map((s) => {
      try { return new URL(s.url).hostname.replace(/^www\./, ""); } catch { return s.url; }
    }));
    const text = c.items.map((i) => i.title).join(" ");
    const hint = c.lead.categoryHint
      ? c.lead.categoryHint[0].toUpperCase() + c.lead.categoryHint.slice(1).toLowerCase()
      : "India";
    const mpHits = MP_KEYWORDS.filter((k) => text.toLowerCase().includes(k)).length;
    const category = mpHits
      ? "Madhya Pradesh"
      : guessCategory(text, CATEGORIES.includes(hint) ? hint : "India");
    const indiaHits = INDIA_KEYWORDS.filter((k) => text.toLowerCase().includes(k)).length;
    const base = scoreStory({
      publishedAt: c.lead.publishedAt,
      sourceCount: domains.size,
      text,
    });
    const score = Math.max(0, Math.min(100,
      base + Math.min(15, indiaHits * 5) + Math.min(15, mpHits * 8)));
    return {
      lead: c.lead,
      items: c.items,
      sources,
      sourceCount: domains.size,
      crossChecked: domains.size >= 2,
      category,
      score,
      slug: slugify(c.lead.title),
    };
  }).sort((a, b) => b.score - a.score);
}

/* ---------------- Supabase RPC ----------------
   DB access goes through SECURITY DEFINER functions (pipeline/poll-rpc.sql)
   called with the publishable key — public by design, same key as
   assets/js/config.js. The cron secret is verified inside the functions
   against its stored sha256 hash, so no service-role/secret key is needed
   in Vercel. */

const DEFAULT_SUPABASE_URL = "https://avmyhdzoemnpnmrrtfov.supabase.co";
const DEFAULT_PUBLISHABLE_KEY = "sb_publishable_0TCyluwNGkS0eiI5ChWIQA_xMZSaV2S";

function supabaseRpc(env) {
  const url = (env.SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/$/, "");
  const key = (env.SUPABASE_PUBLISHABLE_KEY || DEFAULT_PUBLISHABLE_KEY).trim();
  const secret = env.CRON_SECRET || "";
  const headers = { apikey: key, "Content-Type": "application/json" };
  async function rpc(fn, args) {
    return fetchJson(`${url}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers,
      body: JSON.stringify(args),
    }, 10000);
  }
  return {
    configured: Boolean(url && key && secret),
    async loadSeen() {
      const data = await rpc("poll_seen", { p_secret: secret });
      return {
        hashes: new Set(data?.hashes || []),
        slugs: new Set(data?.slugs || []),
      };
    },
    async insertCandidateDraft(candidate, draft) {
      return rpc("poll_insert", {
        p_secret: secret,
        p_candidate: candidate,
        p_draft: draft,
      });
    },
  };
}


/* -------- representative photo: Wikimedia Commons (free licences) -------- */
// Agency/paper news photos are copyrighted; we only attach Commons images
// whose licence metadata is CC/public-domain, credited in the caption and
// labelled a representative file photo. Fail-soft: any error -> null.
export async function findCommonsImage(headline, tags = []) {
  try {
    const words = String(headline || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/).filter((w) => w.length > 3 && !STOPWORDS.has(w)).slice(0, 5);
    const query = [...words, ...(tags || []).slice(0, 2)].join(" ").trim();
    if (!query) return null;
    const base = "https://commons.wikimedia.org/w/api.php";
    const headers = { "User-Agent": "TheReportsBot/1.0 (thereports.co.in)" };
    const search = await fetchJson(
      `${base}?action=query&format=json&list=search&srnamespace=6&srlimit=8&srsearch=${encodeURIComponent(query)}`,
      { headers }, 8000);
    const titles = (search?.query?.search || []).map((x) => x.title).filter(Boolean);
    if (!titles.length) return null;
    const info = await fetchJson(
      `${base}?action=query&format=json&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1200&titles=${encodeURIComponent(titles.join("|"))}`,
      { headers }, 8000);
    const pages = Object.values(info?.query?.pages || {});
    for (const title of titles) {
      const page = pages.find((pg) => pg.title === title);
      const ii = page?.imageinfo?.[0];
      if (!ii || !["image/jpeg", "image/png"].includes(ii.mime)) continue;
      if ((ii.width || 0) < 640 || (ii.height || 0) < 360) continue;
      const em = ii.extmetadata || {};
      const val = (k) => String(em[k]?.value || "").replace(/<[^>]+>/g, "").trim();
      const licence = val("LicenseShortName");
      if (!/^(CC|Public domain|CC0|GODL)/i.test(licence)) continue;
      const artist = val("Artist").slice(0, 80) || "Wikimedia Commons contributor";
      const desc = title.replace(/^File:/, "").replace(/\.[a-z]+$/i, "").replace(/_/g, " ");
      return {
        image_url: ii.thumburl || ii.url,
        image_caption: `File photo: ${desc}. Representative image, not from the event reported. Credit: ${artist} / Wikimedia Commons (${licence}). Source: ${ii.descriptionurl}`,
      };
    }
    return null;
  } catch {
    return null;
  }
}

/* ---------------- Gemini drafting ---------------- */

const DRAFT_PROMPT = `You are a newsroom drafting assistant for The Reports, an Indian digital news portal.
Write an ORIGINAL pending-editor-review news draft using ONLY the headline-level facts supplied.
Strict rules:
- Never copy sentences or phrasing from the supplied material; write entirely in your own words.
- Never invent facts, quotes, numbers, names, dates or outcomes. If the facts are thin or uncertain, say what is not yet known and attribute claims ("according to reports", naming the outlet where given).
- Neutral, serious newspaper tone. No sensationalism, no clickbait.
- Write a FULL news article: 6-8 substantial body paragraphs (at least 1200 characters of body text in total), structured as: (1) lead paragraph with the key development, (2-3) the reported details with attribution, (4) background/context from the supplied facts, (5) reactions, significance or what it means, (6) what happens next / what is not yet known. Never submit a 2-3 line summary as the body. Where facts are thin, expand with attributed context and clearly flagged uncertainty — never invented detail.
- The final paragraph must note that the report is based on the linked sources and is pending editor verification against the originals.
- image_prompt: an editorial ILLUSTRATION concept only, no real people, no recognisable faces, no text, never a fake photograph of a real event.
Reply with ONLY valid JSON in exactly this shape:
{"headline":"...","summary":"2-3 sentences","body":["para1","para2","para3","para4","para5","para6"],"category":"India|Madhya Pradesh|Politics|World|Business|Technology|Sports|Entertainment|Opinion","slug":"kebab-case","meta_title":"<=60 chars","meta_description":"<=155 chars","tags":["..."],"image_prompt":"..."}`;

export function validateDraft(raw, cluster) {
  if (!raw || typeof raw !== "object") throw new Error("Gemini returned no draft object");
  const headline = String(raw.headline || "").trim();
  const summary = String(raw.summary || "").trim();
  const rawBody = typeof raw.body === "string" ? raw.body.split(/\n\s*\n/) : (Array.isArray(raw.body) ? raw.body : []);
  const body = rawBody
    .map((p) => String((p && typeof p === "object" ? (p.p ?? p.text ?? "") : p) || "").trim())
    .filter(Boolean).slice(0, 8);
  if (!headline || !summary || !body.length) throw new Error("Gemini draft missing headline/summary/body");
  const bodyChars = body.reduce((n, p) => n + p.length, 0);
  if (body.length < 5 || bodyChars < 1200) {
    const err = new Error(
      `Gemini draft body too short (${body.length} paragraphs, ${bodyChars} chars; need >=5 paragraphs and >=1200 chars)`);
    err.code = "DRAFT_TOO_SHORT";
    throw err;
  }
  const category = CATEGORIES.includes(raw.category) ? raw.category : cluster.category;
  const tags = (Array.isArray(raw.tags) ? raw.tags : [])
    .map((t) => String(t).trim()).filter(Boolean).slice(0, 8);
  return {
    headline: headline.slice(0, 220),
    summary: summary.slice(0, 600),
    body,
    category,
    slug: slugify(raw.slug || headline),
    meta_title: String(raw.meta_title || `${headline} | The Reports`).slice(0, 60),
    meta_description: String(raw.meta_description || summary).slice(0, 155),
    tags: tags.length ? tags : [category, "The Reports"],
    image_prompt: String(raw.image_prompt ||
      "Editorial illustration related to the story topic, muted newspaper ink tones, no text, no real people").slice(0, 500),
  };
}

// Model availability varies by API key/project (newer keys can 404 on a
// model name that works elsewhere) and the working model can return 503
// UNAVAILABLE under high demand or simply time out, so on 404/503/timeout
// walk this fallback list of current free-tier models. (gemini-1.5-flash
// was removed 19 Dec 2026: it 404s on v1beta for this key/project, and as
// the last fallback its error masked the real per-model failures. On
// 20 Dec 2026 Google reported the 2.5/2.0 families are no longer available
// to new users and recommended gemini-3.5-flash-lite / gemini-3.8-flash,
// so those lead the list, with the rolling -latest aliases behind them.)
// Other errors (auth, quota, bad request) would fail identically on every
// model, so they surface immediately — but still with earlier models'
// errors attached, so one failure never masks another.
const GEMINI_FALLBACK_MODELS = [
  "gemini-3.8-flash",
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
];

export function geminiModels(env) {
  const configured = (env.GEMINI_MODEL || "").trim();
  // Ignore stale overrides from retired families: 1.5 is gone from v1beta
  // and 2.5/2.0 are no longer available to new users (Google, 20 Dec 2026).
  const retired = /^gemini-(1\.5|2\.0|2\.5)/.test(configured);
  const primary = configured && !retired
    ? configured
    : "gemini-3.5-flash-lite";
  return [...new Set([primary, ...GEMINI_FALLBACK_MODELS])];
}

// Per-call Gemini timeouts: 25s for the first model tried (gemini-flash-
// latest timed out at 12s on 20 Dec 2026, so the lead model gets real
// headroom), 12s for each fallback, all capped by the 45s run budget
// below so a run stays inside the 60s function limit even when several
// drafts are generated in parallel and models are overloaded. Env
// overrides exist for tests/tuning only.
const GEMINI_TIMEOUT_MS = 25000;
const GEMINI_FALLBACK_TIMEOUT_MS = 12000;
// A 503 is often transient high demand, so the same model gets one retry
// after a short pause — but only while the run's time budget (well inside
// the 60s function limit, leaving room for the DB insert) still allows a
// meaningful attempt. Env overrides exist for tests/tuning only.
const GEMINI_503_RETRY_DELAY_MS = 1500;
const GEMINI_BUDGET_MS = 45000;
const GEMINI_MIN_RETRY_MS = 5000;

function timeoutFromEnv(env, name, fallback) {
  const n = Number.parseInt(env[name] || "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function delayFromEnv(env, name, fallback) {
  const n = Number.parseInt(env[name] || "", 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// "gemini-3.5-flash-lite: HTTP 503 ...; gemini-3.8-flash: HTTP 404 ..."
// Every model tried contributes its own status, so the final error string
// shows the whole picture instead of only the last model's failure.
function formatModelErrors(attemptErrors) {
  return attemptErrors.map((e) => `${e.model}: ${e.message}`).join("; ");
}

// Shared across one run's parallel drafts: once a model succeeds it is
// reused for the remaining drafts, and models that 404/503/time out in
// this run are not re-probed (a fresh run starts with a clean state).
export function createModelState() {
  return { workingModel: null, deadModels: new Set() };
}

function isModelFallbackError(err) {
  return err?.status === 404 || err?.status === 503 ||
    err?.code === "ETIMEDOUT" || err?.name === "AbortError";
}

export async function generateDraft(env, cluster, modelState = createModelState()) {
  const facts = cluster.items.map((i) => ({
    headline: i.title,
    metadata_summary: i.description,
    source: i.sourceName,
    url: i.url,
    published: i.publishedAt,
  }));
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: DRAFT_PROMPT }] },
    contents: [{
      role: "user",
      parts: [{ text: JSON.stringify({ category_hint: cluster.category, cross_checked: cluster.crossChecked, sources: facts }) }],
    }],
    generationConfig: { temperature: 0.25, maxOutputTokens: 2600, responseMimeType: "application/json" },
  });
  const models = geminiModels(env);
  // Start from the model already proven to work in this run, if any.
  let queue = modelState.workingModel
    ? [modelState.workingModel, ...models.filter((m) => m !== modelState.workingModel)]
    : [...models];
  const attempted = new Set();
  const attemptErrors = []; // one entry per failed model, for the final error
  let lastErr = null;
  let callCount = 0;
  const deadline = Date.now() + timeoutFromEnv(env, "GEMINI_BUDGET_MS", GEMINI_BUDGET_MS);
  const retryDelayMs = delayFromEnv(env, "GEMINI_503_RETRY_DELAY_MS", GEMINI_503_RETRY_DELAY_MS);
  while (queue.length) {
    let model = queue.shift();
    if (modelState.deadModels.has(model) || attempted.has(model)) continue;
    // A parallel draft may have found the working model while this one was
    // walking fallbacks — jump straight to it instead of probing further.
    const working = modelState.workingModel;
    if (working && working !== model && !attempted.has(working) && !modelState.deadModels.has(working)) {
      queue = [model, ...queue.filter((m) => m !== working)];
      model = working;
    }
    if (attemptErrors.length && Date.now() >= deadline) break; // budget spent
    attempted.add(model);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    // One retry on 503 (transient high demand) if the time budget allows.
    let data = null;
    let modelErr = null;
    let retried503 = false;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      callCount += 1;
      const baseTimeoutMs = callCount === 1
        ? timeoutFromEnv(env, "GEMINI_TIMEOUT_MS", GEMINI_TIMEOUT_MS)
        : timeoutFromEnv(env, "GEMINI_FALLBACK_TIMEOUT_MS", GEMINI_FALLBACK_TIMEOUT_MS);
      const remainingMs = deadline - Date.now();
      const timeoutMs = remainingMs > 0
        ? Math.max(1, Math.min(baseTimeoutMs, remainingMs))
        : baseTimeoutMs;
      try {
        data = await fetchJson(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
          body,
        }, timeoutMs);
        modelErr = null;
        break;
      } catch (err) {
        modelErr = err;
        const canRetry503 = err?.status === 503 && attempt === 0 &&
          Date.now() + retryDelayMs + GEMINI_MIN_RETRY_MS < deadline;
        if (!canRetry503) break;
        retried503 = true;
        if (retryDelayMs > 0) await sleep(retryDelayMs);
      }
    }
    if (modelErr) {
      const note = retried503 ? " (503 retried once)" : "";
      if (!isModelFallbackError(modelErr)) {
        // Auth/quota/bad request: fallback won't help, but keep any earlier
        // models' failures visible instead of masking them.
        if (!attemptErrors.length) throw modelErr;
        throw new Error(
          `Gemini failed (${formatModelErrors(attemptErrors)}; ${model}: ${modelErr.message}${note})`);
      }
      modelState.deadModels.add(model);
      if (modelState.workingModel === model) modelState.workingModel = null;
      attemptErrors.push({ model, message: `${modelErr.message}${note}` });
      lastErr = modelErr;
      continue;
    }
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
    if (!text) {
      const err = new Error("Gemini returned empty response");
      if (!attemptErrors.length) throw err;
      throw new Error(`Gemini failed (${formatModelErrors(attemptErrors)}; ${model}: ${err.message})`);
    }
    try {
      const draft = validateDraft(JSON.parse(text), cluster);
      modelState.workingModel = model; // cache for the rest of this run
      return draft;
    } catch (err) {
      // A stub-length article is not publishable: retry on the next model
      // instead of inserting a 2-line draft into the editor queue.
      if (err?.code !== "DRAFT_TOO_SHORT") {
        if (!attemptErrors.length) throw err;
        throw new Error(`Gemini failed (${formatModelErrors(attemptErrors)}; ${model}: ${err.message})`);
      }
      attemptErrors.push({ model, message: err.message });
      lastErr = err;
      continue;
    }
  }
  if (!attemptErrors.length) {
    // Every model was already marked dead by a parallel draft in this run.
    throw new Error(
      `Gemini unavailable on all models (tried ${models.join(", ")}): ` +
      `all models already failed earlier in this run (${[...modelState.deadModels].join(", ") || "none recorded"})`);
  }
  throw new Error(lastErr?.code === "DRAFT_TOO_SHORT" &&
      attemptErrors.every((e) => /too short/.test(e.message))
    ? `Gemini draft too short on all models: ${formatModelErrors(attemptErrors)}`
    : `Gemini unavailable on all models: ${formatModelErrors(attemptErrors)}`);
}

/* ---------------- handler ---------------- */

function send(res, status, body) {
  res.status(status).json(body);
}

export async function runPoll({ env = process.env, dryRun = false } = {}) {
  const newsKey = env.NEWS_API_KEY || env.CURRENTS_API_KEY || "";
  if (!newsKey) throw Object.assign(new Error("NEWS_API_KEY is not configured"), { status: 500 });
  const db = supabaseRpc(env);
  if (!db.configured) throw Object.assign(new Error("CRON_SECRET is not configured"), { status: 500 });
  if (!dryRun && !env.GEMINI_API_KEY) throw Object.assign(new Error("GEMINI_API_KEY is not configured"), { status: 500 });

  // Three Currents calls per run: general latest + India search + MP
  // Reports (Madhya Pradesh) search. At a 30-minute schedule that is
  // ~144 requests/day, inside the 250/day free quota. One feed failing
  // does not sink the run.
  const feeds = [
    "https://api.currentsapi.services/v1/latest-news?language=en",
    `https://api.currentsapi.services/v1/search?keywords=${encodeURIComponent("India")}&language=en`,
    `https://api.currentsapi.services/v1/search?keywords=${encodeURIComponent("Madhya Pradesh Indore Bhopal")}&language=en`,
  ];
  const feedErrors = [];
  const settled = await Promise.allSettled(feeds.map((u) => fetchJson(u, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${newsKey.trim()}`,
      "User-Agent": "thereports-newsroom/1.0",
    },
  }, 12000)));
  const items = [];
  settled.forEach((r, i) => {
    if (r.status === "fulfilled") items.push(...normaliseCurrents(r.value));
    else feedErrors.push({ feed: ["latest-news", "search-india", "search-madhya-pradesh"][i] || "feed-" + i, error: String(r.reason?.message || r.reason) });
  });
  if (!items.length) {
    throw Object.assign(new Error("Currents returned no usable items"), { status: 502, feedErrors });
  }

  const seen = await db.loadSeen();

  const fresh = dedupeItems(items, seen.hashes);
  const clusters = clusterItems(fresh)
    .filter((c) => !seen.slugs.has(c.slug))
    .slice(0, MAX_DRAFTS_PER_RUN);

  const summary = {
    ok: true,
    dryRun,
    fetched: items.length,
    fresh: fresh.length,
    clustersConsidered: clusters.length,
    feedErrors,
    drafts: [],
    errors: [],
  };

  if (dryRun) {
    summary.candidates = clusters.map((c) => ({
      headline: c.lead.title,
      category: c.category,
      score: c.score,
      sourceCount: c.sourceCount,
      crossChecked: c.crossChecked,
      sources: c.sources,
    }));
    return summary;
  }

  // Drafts are generated in parallel: sequentially, 3 drafts x Gemini
  // latency (plus any model fallbacks) blew the function time limit
  // (504 FUNCTION_INVOCATION_TIMEOUT). One shared modelState means the
  // first model that works is reused and 404 models are not re-probed.
  const modelState = createModelState();
  const processCluster = async (cluster) => {
    // Draft first: if Gemini fails we skip without marking the story seen,
    // so a later run can retry and the queue stays clean.
    const draft = await generateDraft(env, cluster, modelState);
    const photo = await findCommonsImage(draft.headline, draft.tags);
    // Reserve the slug synchronously (no await between check and add) so
    // parallel drafts cannot claim the same slug.
    let slug = draft.slug;
    if (seen.slugs.has(slug)) slug = `${slug}-${cluster.lead.hash.slice(0, 6)}`;
    seen.slugs.add(slug);

    const inserted = await db.insertCandidateDraft(
      {
        hash: cluster.lead.hash,
        title: cluster.lead.title,
        summary: null, // metadata only; Currents text is not stored
        url: cluster.lead.url,
        category: cluster.category,
        score: cluster.score,
        source_count: cluster.sourceCount,
        published_at: cluster.lead.publishedAt || null,
      },
      {
        status: "pending",
        headline: draft.headline,
        summary: draft.summary,
        body: draft.body,
        category: draft.category,
        author: "The Reports Desk",
        sources: cluster.sources,
        cross_checked: cluster.crossChecked,
        score: cluster.score,
        slug,
        meta_title: draft.meta_title,
        meta_description: draft.meta_description,
        tags: draft.tags,
        image_prompt: draft.image_prompt,
        image_url: photo?.image_url || null,
        image_caption: photo?.image_caption || null,
        ai_assisted: true,
      },
    );
    if (!inserted?.inserted) {
      throw new Error("candidate already seen; skipped");
    }
    return {
      id: inserted.draft_id || null,
      headline: draft.headline,
      slug,
      category: draft.category,
      score: cluster.score,
      crossChecked: cluster.crossChecked,
      status: "pending",
    };
  };

  const results = await Promise.allSettled(clusters.map(processCluster));
  // Report in cluster (score) order regardless of completion order.
  results.forEach((r, i) => {
    if (r.status === "fulfilled") summary.drafts.push(r.value);
    else summary.errors.push({ headline: clusters[i].lead.title, error: String(r.reason?.message || r.reason) });
  });
  summary.inserted = summary.drafts.length;
  return summary;
}

export default async function handler(req, res) {
  try {
    if (req.method && !["GET", "POST"].includes(req.method)) {
      return send(res, 405, { ok: false, error: "Method not allowed" });
    }
    if (!process.env.CRON_SECRET) {
      return send(res, 500, { ok: false, error: "CRON_SECRET is not configured" });
    }
    if (!isAuthorized(req, process.env.CRON_SECRET)) {
      return send(res, 401, { ok: false, error: "Unauthorized" });
    }
    const url = new URL(req.url || "/", "https://thereports.co.in");
    const dryRun = url.searchParams.get("dry") === "1" || url.searchParams.get("dry") === "true";
    const result = await runPoll({ dryRun });
    return send(res, 200, result);
  } catch (err) {
    return send(res, err.status || 500, {
      ok: false,
      error: String(err?.message || "Poll failed"),
      ...(err.feedErrors ? { feedErrors: err.feedErrors } : {}),
    });
  }
}

// Stable fingerprint helper exported for tests/diagnostics (no secrets).
export function fingerprint(text) {
  return createHash("sha256").update(String(text)).digest("hex").slice(0, 12);
}
