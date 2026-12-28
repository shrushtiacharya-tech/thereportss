// Egress fix 2026-12-28 regression checks (source-level).
import assert from "node:assert";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const admin = read("assets/js/admin.js");
assert.ok(!admin.includes(".select(\"\*\")"), "admin must not select *");
assert.ok(admin.includes('.eq("status", "pending")'), "admin drafts pending only");
assert.ok(admin.includes("ensureBody"), "admin body on demand");
const data = read("assets/js/data.js");
assert.ok(data.includes('"/api/stories?"'), "client reads via CDN cache");
const poll = read("api/poll-news.js");
assert.ok(!poll.includes("select=headline&order=published_at.desc&limit=1000"),
  "poll must not re-read 1000 headlines");
const sitemap = read("api/_sitemap.js");
assert.ok(sitemap.includes("serveStoriesJson"), "stories JSON route exists");
assert.ok(sitemap.includes("s-maxage=3600"), "sitemap CDN cache 1h");
const image = read("api/image.js");
assert.ok(image.includes("fetchStoryImage"), "image proxy slim lookup");
assert.ok(!admin.includes("limit(300)"), "admin lists must not cap at 300 (854 vs 300 bug)");
assert.ok(admin.includes(".range("), "admin lists use server pagination range()");
assert.ok(admin.includes("published-search-input"), "admin published search exists");
assert.ok(admin.includes("of \" + pubPg.total + \" published stories"), "admin shows X of Y published");
console.log("egress tests ok");
