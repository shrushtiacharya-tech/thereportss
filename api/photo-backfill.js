// The Reports — attach free-licensed headline photos to pending drafts
// that have none (editor approved 2026-12-25: headline ke according
// photo draft me dalo, sahi lage toh publish karugi; photo unique
// honi chahiye, same nahi).
//
// POST /api/photo-backfill?limit=40   (Authorization: Bearer $CRON_SECRET)
// Requires pipeline/photo-rpc.sql installed once in Supabase.
// Strict entity relevance + CC0/PD/CC BY/CC BY-SA only + credit caption;
// no confident unique match -> draft stays photo-less. Nothing publishes.
import { timingSafeEqual } from "node:crypto";
import {
  findFreeImageCandidates, pickUniqueCandidate, imageIdentityKey,
} from "../pipeline/free-images.mjs";

export const config = { maxDuration: 60 };

const SUPABASE_URL = (process.env.SUPABASE_URL ||
  "https://avmyhdzoemnpnmrrtfov.supabase.co").replace(/\/$/, "");
const PUBLISHABLE_KEY = (process.env.SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_0TCyluwNGkS0eiI5ChWIQA_xMZSaV2S").trim();

function safeEqual(a, b) {
  const ba = Buffer.from(String(a || ""));
  const bb = Buffer.from(String(b || ""));
  return ba.length === bb.length && ba.length > 0 && timingSafeEqual(ba, bb);
}

async function rpc(fn, args) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: PUBLISHABLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* ignore */ }
  if (!res.ok) {
    throw Object.assign(
      new Error(`rpc ${fn} HTTP ${res.status}: ${text.slice(0, 200)}`),
      { status: res.status });
  }
  return data;
}

export async function runPhotoBackfill({ secret, limit = 40 } = {}) {
  const list = await rpc("photo_backfill_list", {
    p_secret: secret, p_limit: limit,
  });
  const drafts = Array.isArray(list?.drafts) ? list.drafts : [];
  const usedKeys = new Set();
  for (const u of list?.used_image_urls || []) {
    const k = imageIdentityKey(u);
    if (k) usedKeys.add(k);
  }
  const results = [];
  let withPhoto = 0;
  // Small concurrency: Commons/Openverse are free; be polite.
  const queue = [...drafts];
  async function worker() {
    while (queue.length) {
      const d = queue.shift();
      let photo = null;
      try {
        const found = await findFreeImageCandidates(d.headline, {
          tags: Array.isArray(d.tags) ? d.tags : [], timeoutMs: 5000,
        });
        photo = pickUniqueCandidate(found.candidates, usedKeys);
        if (photo) usedKeys.add(imageIdentityKey(photo.url)); // reserve
      } catch { photo = null; }
      if (!photo) {
        results.push({ headline: d.headline, photo: null });
        continue;
      }
      const out = await rpc("photo_set_draft", {
        p_secret: secret, p_draft_id: d.id,
        p_image_url: photo.url, p_image_caption: photo.caption,
      });
      if (out?.updated) {
        withPhoto += 1;
        results.push({ headline: d.headline, photo: photo.url, caption: photo.caption });
      } else {
        results.push({ headline: d.headline, photo: null, reason: out?.reason || "not_updated" });
      }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  return {
    ok: true,
    pendingTotal: list?.pending_total ?? null,
    pendingWithPhotoBefore: list?.pending_with_photo ?? null,
    processed: drafts.length,
    gotPhoto: withPhoto,
    noPhoto: drafts.length - withPhoto,
    distinctPhotoUrls: results.filter((r) => r.photo).length,
    results,
  };
}

export default async function handler(req, res) {
  try {
    if (req.method && !["GET", "POST"].includes(req.method)) {
      return res.status(405).json({ ok: false, error: "Method not allowed" });
    }
    const secret = process.env.CRON_SECRET || "";
    if (!secret) return res.status(500).json({ ok: false, error: "CRON_SECRET is not configured" });
    const auth = req.headers?.authorization || req.headers?.Authorization || "";
    const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
    const alt = req.headers?.["x-cron-secret"] || "";
    if (!safeEqual(bearer, secret) && !safeEqual(alt, secret)) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }
    const url = new URL(req.url || "/", "https://thereports.co.in");
    const limit = Math.min(60, Math.max(1, Number(url.searchParams.get("limit") || 40) || 40));
    return res.status(200).json(await runPhotoBackfill({ secret, limit }));
  } catch (err) {
    return res.status(err.status || 500).json({
      ok: false, error: String(err?.message || "Photo backfill failed"),
    });
  }
}
