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
  assert.match(html, /\/images\/badi-khabar-headline--test-khabar\.webp/);
  assert.match(html, /<figcaption>Badi &lt;khabar&gt; &amp; &quot;headline&quot;<\/figcaption>/, "caption = headline");
  assert.match(html, /alt="Badi &lt;khabar&gt; &amp; &quot;headline&quot;"/, "alt = headline");
  assert.doesNotMatch(html, /Editor photo/, "manual caption not shown, headline caption instead");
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
  assert.match(html, /href="\/news\/test-khabar"/);
  assert.match(html, /href="\/news\/doosri"/);
  assert.match(html, /Badi &lt;khabar&gt;/);
});

test("normalizeBody handles string and object bodies", () => {
  assert.deepEqual(normalizeBody("Ek.\n\nDo."), [{ p: "Ek." }, { p: "Do." }]);
  assert.deepEqual(normalizeBody([{ paragraph: "Teen." }]), [{ p: "Teen." }]);
});

test("routing: news redirect, index redirect, SSR rewrites, search noindex", () => {
  const v = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  const red = Object.fromEntries(v.redirects.map((r) => [r.source, r.destination]));
  assert.equal(red["/index.html"], "/");
  const rew = Object.fromEntries(v.rewrites.map((r) => [r.source, r.destination]));
  assert.equal(rew["/"], "/api/home");
  assert.equal(rew["/news/:slug"], "/api/article?id=:slug");
  assert.equal(rew["/section/:slug"], "/api/section?section=:slug");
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

test("single h1: masthead is site-title except homepage; headline/section/search is the h1", () => {
  const read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
  const h1s = (html) => (html.match(/<h1[\s>]/g) || []).length;
  // Article shell has no h1; SSR injects exactly one, the headline.
  assert.equal(h1s(read("article.html")), 0);
  assert.equal(h1s(renderArticle(story)), 1);
  for (const page of ["article.html", "section.html", "search.html"]) {
    assert.match(read(page), /<p class="site-title"><a href="index\.html">The Reports<\/a><\/p>/, page);
    assert.doesNotMatch(read(page), /<h1><a href="index\.html">The Reports<\/a><\/h1>/, page);
  }
  assert.equal(h1s(read("section.html")), 1);
  assert.match(read("section.html"), /<h1 id="browse-heading">Section<\/h1>/);
  assert.equal(h1s(read("search.html")), 1);
  assert.match(read("search.html"), /<h1 id="browse-heading">Search<\/h1>/);
  assert.match(read("api/section.js"), /'<h1 id="browse-heading">Section<\/h1>'/);
  // Homepage keeps the masthead as its only h1.
  assert.equal(h1s(read("index.html")), 1);
  assert.match(read("index.html"), /<h1><a href="index\.html">The Reports<\/a>/);
  // Identical masthead look for the demoted element, incl. desktop.
  assert.match(read("assets/css/styles.css"), /\.masthead h1,\.masthead \.site-title\{/);
  assert.match(read("assets/css/desktop.css"), /\.masthead h1, \.masthead \.site-title \{ font-size: 76px; \}/);
});

test("homepage SSR fills Top Stories and every section block with links", () => {
  const home = readFileSync(new URL("../api/home.js", import.meta.url), "utf8");
  assert.match(home, /fetchLatestStories\(\{ limit: 50 \}\)/);
  assert.match(home, /most-read/);
  for (const s of ["India", "Madhya Pradesh", "Politics", "World", "Business", "Technology", "Sports", "Entertainment", "Opinion"]) {
    assert.ok(home.includes('"' + s + '"'), s);
  }
  assert.match(home, /renderCards\(inSection\)/);
  const index = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const id of ["section-india", "section-madhya-pradesh", "section-politics", "section-world", "section-business", "section-technology", "section-sports", "section-entertainment", "section-opinion"]) {
    assert.ok(index.includes('id="' + id + '"'), id);
    assert.ok(index.includes('id="' + id + '-block"'), id + "-block");
  }
});
