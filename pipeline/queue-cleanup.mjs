// The Reports — existing draft-queue cleanup (28 Dec 2026 instruction:
// "sirf acchi, top aur recent publishable news; ek news sirf ek baar").
//
// Usage:
//   CRON_SECRET=... node pipeline/queue-cleanup.mjs          # dry run, report only
//   CRON_SECRET=... node pipeline/queue-cleanup.mjs --apply  # reject the listed drafts
//
// Requires the poll_queue / poll_reject RPCs from pipeline/poll-rpc.sql
// to be applied in Supabase (SQL editor, once). Rejection is a status
// change on pending drafts only — published stories are never touched.
// Dry run is the default; nothing changes without --apply.
import { titleTokens, sameEventTokens, assessQuality } from "../api/poll-news.js";

const SUPABASE_URL = (process.env.SUPABASE_URL ||
  "https://avmyhdzoemnpnmrrtfov.supabase.co").replace(/\/$/, "");
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_0TCyluwNGkS0eiI5ChWIQA_xMZSaV2S";
const SECRET = process.env.CRON_SECRET || "";
const APPLY = process.argv.includes("--apply");
// Fresh-news queue: pending drafts older than this are stale. Manual
// drafts / drafts with her uploaded photo are preserved regardless.
const STALE_HOURS = 72;
const JUNK_REASONS = new Set([
  "tutorial", "listicle", "astrology", "shopping", "foreign-explainer",
  "foreign-obituary", "minor-foreign", "minor-entertainment",
]);

async function rpc(fn, args) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${fn} HTTP ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

async function publishedHeadlines() {
  const out = [];
  for (let offset = 0; offset < 3000; offset += 1000) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/stories?select=headline,slug,published_at` +
      `&order=published_at.desc&limit=1000&offset=${offset}`,
      { headers: { apikey: KEY, Accept: "application/json" } });
    if (!res.ok) throw new Error(`stories HTTP ${res.status}`);
    const rows = await res.json();
    out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}

const isManual = (d) => d.ai_assisted === false ||
  (d.author && d.author !== "The Reports Desk");
const hasPhoto = (d) => Boolean(d.image_url);
const ageHours = (d) => (Date.now() - Date.parse(d.created_at)) / 3.6e6;

export function planCleanup(pending, published, nowMs = Date.now()) {
  const publishedSets = published
    .map((s) => titleTokens(s.headline)).filter((t) => t.size >= 3);
  const reject = { publishedDuplicate: [], draftDuplicate: [], staleJunk: [] };
  const survivors = [];

  // (a) Same event as an already-published story — reject even if it has
  // a photo: "jo hum already post kar chuke hain, woh dobara nahi".
  for (const d of pending) {
    const tokens = titleTokens(d.headline);
    if (publishedSets.some((s) => sameEventTokens(tokens, s))) {
      reject.publishedDuplicate.push(d);
    } else survivors.push(d);
  }

  // (b) Duplicates within the queue: keep the best copy (manual photo
  // first, then score, then newest). When unsure, sameEventTokens is
  // conservative (numeric/action guards), so both stay.
  const ranked = [...survivors].sort((a, b) =>
    (hasPhoto(b) - hasPhoto(a)) || (isManual(b) - isManual(a)) ||
    ((b.score || 0) - (a.score || 0)) ||
    (Date.parse(b.created_at) - Date.parse(a.created_at)));
  const kept = [];
  const keptSets = [];
  for (const d of ranked) {
    const tokens = titleTokens(d.headline);
    const dupOf = keptSets.findIndex((s) => sameEventTokens(tokens, s));
    if (dupOf >= 0 && !(hasPhoto(d) && hasPhoto(kept[dupOf]))) {
      reject.draftDuplicate.push(d);
    } else {
      kept.push(d);
      keptSets.push(tokens);
    }
  }

  // (c) Stale or clearly-unpublishable junk. Manual/photo drafts are
  // preserved here — she may be mid-edit on them.
  const final = [];
  for (const d of kept) {
    const verdict = assessQuality({
      lead: { title: d.headline, publishedAt: d.created_at },
      items: [{ title: d.headline, publishedAt: d.created_at }],
      category: d.category, score: d.score || 0,
      crossChecked: Boolean(d.cross_checked),
      sourceCount: Array.isArray(d.sources) ? d.sources.length : 1,
    }, nowMs);
    const junk = !verdict.ok && JUNK_REASONS.has(verdict.reason);
    const stale = ageHours(d) > STALE_HOURS;
    if ((junk || stale) && !isManual(d) && !hasPhoto(d)) {
      reject.staleJunk.push({ ...d, _reason: junk ? verdict.reason : "stale" });
    } else final.push(d);
  }
  final.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  return { reject, final };
}

async function main() {
  if (!SECRET) throw new Error("CRON_SECRET env is required");
  const [pending, published] = await Promise.all([
    rpc("poll_queue", { p_secret: SECRET }),
    publishedHeadlines(),
  ]);
  const { reject, final } = planCleanup(pending, published);
  const ids = [...reject.publishedDuplicate, ...reject.draftDuplicate,
    ...reject.staleJunk].map((d) => d.id);
  const report = {
    pendingBefore: pending.length,
    publishedChecked: published.length,
    rejectedPublishedDuplicate: reject.publishedDuplicate.length,
    rejectedDraftDuplicate: reject.draftDuplicate.length,
    rejectedStaleJunk: reject.staleJunk.length,
    pendingAfter: final.length,
    staleCutoffHours: STALE_HOURS,
    applied: false,
    topRemaining: final.slice(0, 15).map((d) => ({
      headline: d.headline, category: d.category,
      created_at: d.created_at, score: d.score,
      cross_checked: d.cross_checked, has_photo: hasPhoto(d),
    })),
    examples: {
      publishedDuplicate: reject.publishedDuplicate.slice(0, 10).map((d) => d.headline),
      draftDuplicate: reject.draftDuplicate.slice(0, 10).map((d) => d.headline),
      staleJunk: reject.staleJunk.slice(0, 10)
        .map((d) => `${d.headline} [${d._reason}]`),
    },
  };
  if (APPLY && ids.length) {
    let rejected = 0;
    for (let i = 0; i < ids.length; i += 200) {
      const r = await rpc("poll_reject",
        { p_secret: SECRET, p_ids: ids.slice(i, i + 200) });
      rejected += r?.rejected || 0;
    }
    report.applied = true;
    report.rejectedConfirmed = rejected;
    const after = await rpc("poll_queue", { p_secret: SECRET });
    report.pendingAfterConfirmed = after.length;
  }
  console.log(JSON.stringify(report, null, 2));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => { console.error(err.message); process.exit(1); });
}
