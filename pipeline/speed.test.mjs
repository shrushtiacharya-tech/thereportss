import assert from "node:assert";
import { readFileSync } from "node:fs";
import { displayPhoto, photoFigure } from "../api/_ssr.js";
const url="https://avmyhdzoemnpnmrrtfov.supabase.co/storage/v1/object/public/story-images/x/1-photo.jpeg";
assert.ok(displayPhoto(url,800).includes("images.weserv.nl")&&displayPhoto(url,800).includes("w=800"));
const fig=photoFigure({headline:"H",image_url:url},"",false);
assert.ok(fig.includes("weserv")&&fig.includes('loading="lazy"')&&fig.includes("decoding=\"async\""));
assert.ok(fig.includes(url),"original fallback kept");
const admin=readFileSync("assets/js/admin.js","utf8");
assert.ok(admin.includes("compressPhoto")&&admin.includes("1200")&&admin.includes("300*1024"));
assert.ok(admin.includes("data-photo-status"));
console.log("speed tests ok");
// Fastest pass (2026-12-25): no blocking ads, light fetch, cached market
const home=readFileSync("index.html","utf8");
assert.ok(!home.includes("document.write"),"no document.write ads");
assert.ok(!home.includes("supabase-js"),"no supabase-js on homepage");
assert.ok(home.includes("data-ad-key")&&home.includes("assets/js/ads.js?v=44"),"lazy ads");
const data=readFileSync("assets/js/data.js","utf8");
assert.ok(!data.includes('select("*")')&&data.includes("LIGHT"),"light story fetch");
const widgets=readFileSync("assets/js/widgets.js","utf8");
assert.ok(widgets.includes("/api/market")&&!widgets.includes("api.gold-api.com/price"),"cached market api");
assert.ok(readFileSync("api/market.js","utf8").includes("s-maxage=900"),"market CDN cache");
console.log("fastest tests ok");

// Egress guard (2026-12-26): admin lists must stay light (no body),
// public lists go through the CDN-cached proxy.
import { readFileSync as rf } from "node:fs";
const adminJs = rf(new URL("../assets/js/admin.js", import.meta.url), "utf8");
assert.ok(!/\.select\("\*"\)/.test(adminJs), "admin must not select *");
assert.ok(adminJs.includes("fetchBody"), "admin fetches body on demand");
const dataJs = rf(new URL("../assets/js/data.js", import.meta.url), "utf8");
assert.ok(dataJs.includes("/api/stories?"), "public lists use cached proxy");
const proxy = rf(new URL("../api/stories.js", import.meta.url), "utf8");
assert.ok(proxy.includes("s-maxage=180"), "proxy CDN cache");
console.log("egress tests ok");
