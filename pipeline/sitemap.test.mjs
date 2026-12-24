/* Dynamic sitemap / news sitemap generation (2026-12-24): every
   published story must be listed for Google, news sitemap only the
   last 48 hours, and a database failure must still yield a valid
   static-pages sitemap instead of an error. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildSitemapXml,
  buildNewsSitemapXml,
  escapeXml,
  formatIst,
  GUIDE_SLUGS,
  SECTIONS,
} from "../api/_sitemap.js";

const now = new Date("2026-12-24T14:41:02.000Z"); // 20:11 IST
const stories = [
  {
    slug: "aaj-ki-khabar",
    headline: "Aaj ki khabar & <badi> \"headline\"",
    published_at: "2026-12-24T14:31:30.964+00:00",
    updated_at: "2026-12-24T14:35:00.000+00:00",
  },
  {
    slug: "kal-ki-khabar",
    headline: "Kal ki khabar",
    published_at: "2026-12-23T10:00:00.000+00:00",
    updated_at: "2026-12-23T10:00:00.000+00:00",
  },
  {
    slug: "purani-khabar",
    headline: "Purani khabar",
    published_at: "2026-12-19T10:00:00.000+00:00",
    updated_at: "2026-12-19T10:00:00.000+00:00",
  },
  {
    slug: "best-phones-under-20000-india",
    headline: "Guide duplicate slug",
    published_at: "2026-12-22T10:00:00.000+00:00",
    updated_at: "2026-12-22T10:00:00.000+00:00",
  },
];

test("sitemap lists static pages, sections, guides and all stories once", () => {
  const xml = buildSitemapXml(stories, now);
  assert.ok(xml.includes("<loc>https://www.thereports.co.in/</loc>"));
  for (const section of SECTIONS) {
    assert.ok(
      xml.includes("/section.html?section=" + encodeURIComponent(section).replace(/%20/g, "%20")),
      section + " section listed"
    );
  }
  for (const slug of GUIDE_SLUGS) {
    assert.ok(xml.includes("article.html?id=" + slug), slug + " guide listed");
  }
  for (const story of stories) {
    assert.ok(xml.includes("article.html?id=" + story.slug), story.slug + " listed");
  }
  const guideCount = xml.split("article.html?id=best-phones-under-20000-india").length - 1;
  assert.equal(guideCount, 1, "guide slug not duplicated");
  assert.ok(xml.includes("<lastmod>2026-12-24T20:05:00+05:30</lastmod>"), "IST lastmod");
});

test("sitemap falls back to static pages when no stories load", () => {
  const xml = buildSitemapXml([], now);
  assert.ok(xml.includes("<loc>https://www.thereports.co.in/</loc>"));
  assert.ok(xml.includes("section.html?section=India"));
  assert.ok(xml.trimEnd().endsWith("</urlset>"));
});

test("news sitemap keeps only the last 48 hours, escaped, IST dated", () => {
  const xml = buildNewsSitemapXml(stories, now);
  assert.ok(xml.includes("aaj-ki-khabar"));
  assert.ok(xml.includes("kal-ki-khabar"));
  assert.ok(!xml.includes("purani-khabar"), "older than 48h excluded");
  assert.ok(!xml.includes("best-phones"), "older than 48h excluded");
  assert.ok(xml.includes("<news:name>The Reports</news:name>"));
  assert.ok(xml.includes("<news:language>en</news:language>"));
  assert.ok(
    xml.includes("<news:publication_date>2026-12-24T20:01:30+05:30</news:publication_date>"),
    "publication_date in IST"
  );
  assert.ok(
    xml.includes("Aaj ki khabar &amp; &lt;badi&gt; &quot;headline&quot;"),
    "headline XML-escaped"
  );
});

test("news sitemap is a valid empty urlset when nothing is fresh", () => {
  const xml = buildNewsSitemapXml([], now);
  assert.ok(xml.includes("sitemap-news/0.9"));
  assert.ok(!xml.includes("<url>"));
  assert.ok(xml.trimEnd().endsWith("</urlset>"));
});

test("escapeXml and formatIst", () => {
  assert.equal(escapeXml("a & b <c> \"d\" 'e'"), "a &amp; b &lt;c&gt; &quot;d&quot; &apos;e&apos;");
  assert.equal(formatIst("2026-12-24T14:41:02.000Z"), "2026-12-24T20:11:02+05:30");
  assert.equal(formatIst("not-a-date"), "");
});
