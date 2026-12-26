import assert from "node:assert";
import { readFileSync, existsSync } from "node:fs";
for (const f of ["about.html","contact.html","privacy.html","corrections.html","editorial-policy.html","author.html"])
  assert.ok(existsSync(f), f);
const author = readFileSync("author.html","utf8");
assert.ok(author.includes("Shrushti Acharya") && author.includes("editor@thereports.co.in"));
assert.ok(!/Indore|Madhya Pradesh, India|\b\d{6}\b/.test(author), "no invented address");
for (const f of ["index.html","article.html","section.html","about.html","author.html","editorial-policy.html"])
  assert.ok(readFileSync(f,"utf8").includes("max-image-preview:large"), f+" discover meta");
assert.ok(readFileSync("api/_ssr.js","utf8").includes("eager ? 1200"), "hero 1200");
const key = readFileSync("api/_indexnow.js","utf8").match(/INDEXNOW_KEY = "([a-f0-9]+)"/)[1];
assert.ok(readFileSync(key + ".txt","utf8").trim() === key, "key file");
assert.ok(readFileSync("scripts/build.mjs","utf8").includes(key + ".txt"));
assert.ok(readFileSync("assets/js/admin.js","utf8").includes("/api/indexnow"));
assert.ok(readFileSync("api/daily-utility.js","utf8").includes("pingIndexNow"));
assert.ok(readFileSync("api/article.js","utf8").includes("CDN-Cache-Control"));
console.log("trust/indexnow tests ok");
