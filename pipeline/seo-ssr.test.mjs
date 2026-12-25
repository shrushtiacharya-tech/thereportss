/* SEO server-rendering (2026-12-25): article body, homepage/section
   cards and related links must be in the raw HTML for crawlers,
   escaped, with only the editor's manual photo rendering. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderArticle, renderCards, normalizeBody, esc } from "../api/_ssr.js";

const story = {
  slug: "test-khabar",
  headline: 'Badi <khabar> & "headline"',
  summaryRaw: "Summary <b>text</b>",
  category: "India",
  author: "The Reports Desk",
  publishedAt: "2026-12-25T08:00:00+00:00",
  updatedAt: "2026-12-25T09:00:00+00:00",
  image: "https://avmyhdzoemnpnmrrtfov.supabase.co/storage/v1/object/public/story-images/x.jpg",
  imageCaption: "Editor photo <caption>",
  body: ["Pehla paragraph.", { h: "Sub heading" }, { p: "Doosra paragraph." },
    "AI-assisted draft disclosure para"],
  sources: [{ name: "PIB", url: "https://pib.gov.in/x" }],
  tags: ["india news"],
};

test("article SSR has h1, summary, body, byline, editor, photo, sources", () => {
  const html = renderArticle(story);
  assert.match(html, /<h1>Badi &lt;khabar&gt; &amp; &quot;headline&quot;<\/h1>/);
  assert.match(html, /standfirst">Summary &lt;b&gt;text&lt;\/b&gt;/);
  assert.match(html, /<p>Pehla paragraph\.<\/p>/);
  assert.match(html, /<h2>Sub heading<\/h2>/);
  assert.match(html, /<p>Doosra paragraph\.<\/p>/);
  assert.doesNotMatch(html, /AI-assisted draft/);
  assert.match(html, /Shrushti Acharya/);
  assert.match(html, /story-images\/x\.jpg/);
  assert.match(html, /Editor photo &lt;caption&gt;/);
  assert.match(html, /href="https:\/\/pib\.gov\.in\/x"/);
  assert.match(html, /search\.html\?q=india%20news/);
});

test("non-editor photo never renders", () => {
  const html = renderArticle({ ...story, image: "https://upload.wikimedia.org/x.jpg" });
  assert.doesNotMatch(html, /wikimedia/);
  assert.doesNotMatch(html, /<figure class="story-photo/);
});

test("cards carry real article links and escape headlines", () => {
  const html = renderCards([story, { slug: "doosri", headline: "Doosri khabar", category: "Sports" }]);
  assert.match(html, /href="article\.html\?id=test-khabar"/);
  assert.match(html, /href="article\.html\?id=doosri"/);
  assert.match(html, /Badi &lt;khabar&gt;/);
});

test("normalizeBody handles string and object bodies", () => {
  assert.deepEqual(normalizeBody("Ek.\n\nDo."), [{ p: "Ek." }, { p: "Do." }]);
  assert.deepEqual(normalizeBody([{ paragraph: "Teen." }]), [{ p: "Teen." }]);
});

test("routing: news redirect, index redirect, SSR rewrites, search noindex", () => {
  const v = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  const red = Object.fromEntries(v.redirects.map((r) => [r.source, r.destination]));
  assert.equal(red["/news/:slug"], "/article.html?id=:slug");
  assert.equal(red["/index.html"], "/");
  const rew = Object.fromEntries(v.rewrites.map((r) => [r.source, r.destination]));
  assert.equal(rew["/"], "/api/home");
  assert.equal(rew["/section.html"], "/api/section");
  assert.equal(rew["/article.html"], "/api/article");
  const search = readFileSync(new URL("../search.html", import.meta.url), "utf8");
  assert.match(search, /name="robots" content="noindex, follow"/);
  const build = readFileSync(new URL("../scripts/build.mjs", import.meta.url), "utf8");
  assert.match(build, /home-shell\.html/);
  assert.match(build, /section-shell\.html/);
  assert.doesNotMatch(build, /"index\.html",\n  "search\.html"/);
});

test("esc escapes quotes and angle brackets", () => {
  assert.equal(esc('<a href="x">&'), "&lt;a href=&quot;x&quot;&gt;&amp;");
});
