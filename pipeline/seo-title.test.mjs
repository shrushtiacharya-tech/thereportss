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

test("sameAs lists only the verified Instagram and X profiles", () => {
  const ld = JSON.parse(index.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const expected = [
    "https://www.instagram.com/thereports.co.in/",
    "https://x.com/TheReportsIndia",
  ];
  for (const node of ld["@graph"]) {
    assert.deepEqual(node.sameAs, expected, node["@type"]);
    assert.equal(node.name, "The Reports");
  }
});

test("public footers highlight a Connect with us block; admin does not", () => {
  for (const page of ["index.html", "section.html", "article.html", "search.html",
    "about.html", "contact.html", "corrections.html", "privacy.html"]) {
    const html = read(page);
    // Highlighted connect band with exact phrase, handles and URLs.
    assert.match(html, /class="connect-band"/, page);
    assert.match(html, /Connect with us on Instagram and X/, page);
    assert.match(html, /class="connect-btn" href="https:\/\/www\.instagram\.com\/thereports\.co\.in\/" rel="me noopener" target="_blank">/, page);
    assert.match(html, /class="connect-btn" href="https:\/\/x\.com\/TheReportsIndia" rel="me noopener" target="_blank">/, page);
    assert.match(html, /@thereports\.co\.in/, page);
    assert.match(html, /@TheReportsIndia/, page);
    // Plain links removed from the Editorial column (no duplication):
    // each profile URL appears exactly once in the footer.
    const footer = html.slice(html.indexOf("<footer>"));
    assert.equal(footer.split("instagram.com/thereports.co.in").length - 1, 1, page);
    assert.equal(footer.split("x.com/TheReportsIndia").length - 1, 1, page);
    const editorial = footer.slice(footer.indexOf("<h4>Editorial</h4>"), footer.indexOf("connect-band"));
    assert.doesNotMatch(editorial, /instagram\.com|x\.com/, page);
  }
  assert.doesNotMatch(read("admin.html"), /connect-band|instagram\.com\/thereports/);
});

test("section titles stay within 60 chars", () => {
  const browse = read("assets/js/browse.js");
  assert.match(browse, /MP Reports — Latest MP & Indore News \| The Reports/);
  assert.match(browse, /Entertainment Reports — Latest News \| The Reports/);
  assert.doesNotMatch(browse, /News Today \| The Reports/);
});
