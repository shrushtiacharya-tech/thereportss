/* Homepage title/meta must not truncate in Google; social entity
   signals (sameAs + footer links) point only at verified profiles. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("..", import.meta.url).pathname;
const read = (p) => readFileSync(root + p, "utf8");
const index = read("index.html");

test("homepage title is short, brand-first, consistent across og/twitter", () => {
  const title = index.match(/<title>([^<]+)<\/title>/)[1].replace(/&amp;/g, "&");
  assert.ok(title.length <= 60, `title ${title.length} chars: ${title}`);
  assert.ok(title.startsWith("The Reports"));
  for (const prop of ["og:title", "twitter:title"]) {
    const m = index.match(new RegExp(`(?:property|name)="${prop}" content="([^"]+)"`));
    assert.equal(m[1].replace(/&amp;/g, "&"), title);
  }
});

test("homepage meta description is complete and 140-160 chars", () => {
  const desc = index.match(/<meta name="description" content="([^"]+)">/)[1];
  assert.ok(desc.length >= 140 && desc.length <= 160, `desc ${desc.length} chars`);
  assert.ok(desc.endsWith("."));
  assert.match(desc, /India/);
  assert.match(desc, /Madhya Pradesh/);
});

test("sameAs lists only the verified Instagram, X and WhatsApp profiles", () => {
  const ld = JSON.parse(index.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const expected = [
    "https://www.instagram.com/thereports.co.in/",
    "https://x.com/TheReportsIndia",
    "https://whatsapp.com/channel/0029Vb9xYldIiRp1mtIxKP3Z",
  ];
  for (const node of ld["@graph"]) {
    assert.deepEqual(node.sameAs, expected, node["@type"]);
    assert.equal(node.name, "The Reports");
  }
});

test("public footers use Hindu-style icon-only social row; admin does not", () => {
  for (const page of ["index.html", "section.html", "article.html", "search.html",
    "about.html", "contact.html", "corrections.html", "privacy.html"]) {
    const html = read(page);
    // Icon-only tiles, X before Instagram (Hindu order), exact URLs.
    assert.match(html, /class="footer-social"/, page);
    assert.match(html, /class="social-tile" href="https:\/\/x\.com\/TheReportsIndia" rel="me noopener" target="_blank" aria-label="The Reports on X"/, page);
    assert.match(html, /class="social-tile" href="https:\/\/www\.instagram\.com\/thereports\.co\.in\/" rel="me noopener" target="_blank" aria-label="The Reports on Instagram"/, page);
    assert.ok(html.indexOf("x.com/TheReportsIndia") < html.lastIndexOf("instagram.com/thereports.co.in"), page);
    // No heading, handles or connect band (superseded PR #65 style).
    const footer = html.slice(html.indexOf("<footer>"));
    assert.doesNotMatch(footer, /connect-band|connect-btn|Connect with us|@TheReportsIndia/, page);
    // Row sits above the copyright line; each URL once in footer.
    assert.ok(footer.indexOf("footer-social") < footer.indexOf('class="copyright"'), page);
    assert.equal(footer.split("instagram.com/thereports.co.in").length - 1, 1, page);
    assert.equal(footer.split("x.com/TheReportsIndia").length - 1, 1, page);
    assert.match(html, /class="social-tile" href="https:\/\/whatsapp\.com\/channel\/0029Vb9xYldIiRp1mtIxKP3Z" rel="me noopener" target="_blank" aria-label="The Reports on WhatsApp Channel"/, page);
    assert.equal(footer.split("whatsapp.com/channel/0029Vb9xYldIiRp1mtIxKP3Z").length - 1, 1, page);
  }
  assert.doesNotMatch(read("admin.html"), /footer-social|social-tile|instagram\.com\/thereports/);
});

test("section titles stay within 60 chars", () => {
  const browse = read("assets/js/browse.js");
  assert.match(browse, /MP Reports — Latest MP & Indore News \| The Reports/);
  assert.match(browse, /Entertainment Reports — Latest News \| The Reports/);
  assert.doesNotMatch(browse, /News Today \| The Reports/);
});
