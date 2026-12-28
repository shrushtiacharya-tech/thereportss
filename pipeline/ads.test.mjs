import assert from "node:assert";
import { readFileSync } from "node:fs";

// 28 Dec 2026: Adsterra impressions collapsed 795 (23 Dec) -> single
// digits after banners moved into iframe srcdoc (location
// "about:srcdoc", no hostname/referrer for the ad script). Banners
// must load via the same-origin ad frame instead.
const ads = readFileSync("assets/js/ads.js", "utf8");
assert.ok(!ads.includes(".srcdoc"), "no srcdoc ad iframe");
assert.ok(ads.includes("/ad-frame.html?key="), "banner loads via ad-frame");
assert.ok(ads.includes("IntersectionObserver"), "lazy near-viewport load kept");
assert.ok(ads.includes("DOMContentLoaded"), "starts at DOM ready, not full load");

const frame = readFileSync("ad-frame.html", "utf8");
assert.ok(frame.includes("atOptions"), "frame sets atOptions");
assert.ok(frame.includes("bauval.org/22/"), "frame loads banner script");
assert.ok(frame.includes("noindex"), "frame not indexed");
assert.ok(/\[a-f0-9\]\{32\}/.test(frame), "frame validates ad key");

const build = readFileSync("scripts/build.mjs", "utf8");
assert.ok(build.includes('"ad-frame.html"'), "build copies ad-frame to dist");

for (const page of ["index.html", "article.html", "section.html", "search.html"]) {
  const html = readFileSync(page, "utf8");
  assert.ok(html.includes("ad-slot"), `${page} has ad slots`);
  assert.ok(html.includes("/assets/js/ads.js?v=48"), `${page} loads ads.js v48`);
  assert.ok(!html.includes("document.write"), `${page} no document.write`);
}
const admin = readFileSync("admin.html", "utf8");
assert.ok(!admin.includes("bauval.org") && !admin.includes("ad-slot"), "admin ad-free");
console.log("ads tests ok");
