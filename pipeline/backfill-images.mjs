/* Backfill free-licensed Wikimedia Commons file photos onto published
   stories that have no image_url yet.
 *
 * DB writes need the editor's authenticated Supabase session (RLS), so
 * this cannot run unattended: sign in as the editor, copy the access
 * token, and run:
 *   SUPABASE_ACCESS_TOKEN=<editor jwt> node pipeline/backfill-images.mjs --apply
 * Without --apply it only reports what it would attach (dry run, no
 * token needed for reading published stories).
 * Editor-uploaded photos are never touched (only image_url IS NULL rows).
 */
import { findCommonsImage } from "../api/poll-news.js";

const SUPABASE_URL = (process.env.SUPABASE_URL ||
  "https://avmyhdzoemnpnmrrtfov.supabase.co").replace(/\/$/, "");
const PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_0TCyluwNGkS0eiI5ChWIQA_xMZSaV2S";
const apply = process.argv.includes("--apply");
const limit = Number(process.argv.find((a) => a.startsWith("--limit="))?.split("=")[1] || 50);

const headers = { apikey: PUBLISHABLE_KEY, Accept: "application/json" };
const res = await fetch(
  `${SUPABASE_URL}/rest/v1/stories?select=id,slug,headline,summary,body,category,tags,image_url` +
  `&image_url=is.null&order=published_at.desc&limit=${limit}`,
  { headers });
if (!res.ok) throw new Error(`stories read failed: HTTP ${res.status}`);
const stories = await res.json();
console.log(`${stories.length} published stories without an image (limit ${limit})`);

let attached = 0;
const usedImageUrls = new Set(); // every story gets a different photo
for (const story of stories) {
  const body = (Array.isArray(story.body) ? story.body : [])
    .map((b) => (b && typeof b === "object" ? (b.p || b.h || "") : String(b || "")));
  const photo = await findCommonsImage(story.headline, story.tags || [], {
    summary: story.summary, body, category: story.category,
    excludeUrls: [...usedImageUrls],
  });
  if (photo) usedImageUrls.add(photo.image_url);
  if (!photo) { console.log(`- no licensed photo: ${story.slug}`); continue; }
  console.log(`${apply ? "attach" : "would attach"}: ${story.slug} <- ${photo.image_url}`);
  if (!apply) { attached++; continue; }
  const token = process.env.SUPABASE_ACCESS_TOKEN;
  if (!token) throw new Error("--apply needs SUPABASE_ACCESS_TOKEN (editor session JWT)");
  const upd = await fetch(`${SUPABASE_URL}/rest/v1/stories?id=eq.${story.id}`, {
    method: "PATCH",
    headers: { ...headers, Authorization: `Bearer ${token}`,
      "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ image_url: photo.image_url, image_caption: photo.image_caption }),
  });
  if (!upd.ok) throw new Error(`update ${story.slug} failed: HTTP ${upd.status}`);
  attached++;
}
console.log(`${apply ? "Attached" : "Would attach"} ${attached} photo(s).`);
