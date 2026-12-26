import assert from "node:assert";
import { buildRssXml, buildSitemapXml } from "../api/_sitemap.js";
import { topicSlug } from "../api/_story.js";
import fs from "node:fs";
const stories=[{slug:"a-story",headline:"A & B",summary:"Sum",category:"India",author:"Desk",tags:["Madhya Pradesh","Elections"],published_at:"2026-12-26T10:00:00Z",updated_at:"2026-12-26T11:00:00Z",image_url:""},
{slug:"b-story",headline:"B",summary:"S2",category:"World",author:"Desk",tags:["Elections"],published_at:"2026-12-26T09:00:00Z",updated_at:"2026-12-26T09:30:00Z",image_url:""}];
const rss=buildRssXml(stories,{});
assert(rss.includes("<rss")&&rss.includes("A &amp; B")&&rss.includes("/news/a-story")&&rss.includes("<pubDate>"));
const sm=buildSitemapXml(stories,new Date("2026-12-27T00:00:00Z"));
assert(sm.includes("/topic/elections"),"topic hub in sitemap");
assert(!sm.includes("/topic/madhya-pradesh"),"single-story topic excluded");
assert.equal(topicSlug("Madhya Pradesh"),"madhya-pradesh");
const v=JSON.parse(fs.readFileSync(new URL("../vercel.json",import.meta.url)));
assert(v.rewrites.some(r=>r.source==="/rss.xml"));
assert(v.rewrites.some(r=>r.source==="/topic/:slug"));
assert(v.redirects.some(r=>r.source==="/section.html"&&r.destination.endsWith("?")));
const art=fs.readFileSync(new URL("../assets/js/article.js",import.meta.url),"utf8");
assert(!art.includes("new Date().toISOString()"),"no dynamic today date");
console.log("url-rss-hubs ok");
