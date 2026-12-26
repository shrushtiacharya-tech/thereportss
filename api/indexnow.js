// POST {slug}: verify the story is published, then IndexNow-ping it.
// Called by admin after approve; only real published slugs are sent.
import { fetchStory } from "./_story.js";
import { pingIndexNow } from "./_indexnow.js";
export default async function handler(req, res) {
  if (req.method !== "POST") { res.writeHead(405); res.end(); return; }
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const slug = String((body && body.slug) || "").trim();
  const story = slug ? await fetchStory(slug).catch(() => null) : null;
  if (!story) {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: false, error: "not published" })); return;
  }
  const out = await pingIndexNow([story.slug]);
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify(out));
}
