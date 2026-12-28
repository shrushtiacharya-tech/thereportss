// Dynamic /sitemap.xml — see api/_sitemap.js.
// POST {slug} (admin, after approve): IndexNow ping for that story,
// folded in here to stay under the free-plan function limit.
import { serveSitemap, serveFeed, serveStoriesJson } from "./_sitemap.js";
import { fetchStory } from "./_story.js";
import { pingIndexNow } from "./_indexnow.js";

export const config = { maxDuration: 30 };

export default async function handler(req, res) {
  if (req.method === "POST") {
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
    res.end(JSON.stringify(out)); return;
  }
  if (req.query && req.query.feed === "stories") {
    await serveStoriesJson(req, res);
    return;
  }
  if (req.query && req.query.feed) {
    await serveFeed(res, String(req.query.section || "").toLowerCase());
    return;
  }
  await serveSitemap("sitemap", res);
}
