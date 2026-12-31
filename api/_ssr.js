// The Reports — server-rendered article/list HTML for crawlers.
//
// Article bodies and homepage/section cards used to render only in
// page JavaScript, so Google's first crawl saw empty shells with no
// headline, no body text and no internal article links. These pure
// helpers render the same content into the raw HTML; page JS then
// replaces the containers with its identical client render, so
// readers see no duplication. Everything is escaped, and photos
// follow the editor policy: only her manual story-images uploads.

import { editorPhoto } from "./_story.js";

export function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const DISCLOSURE_RE = /(pending (editor|formal editor) verification|based on the linked sources|compiled (directly )?from external media sources|drafted with AI assistance|AI-assisted draft)/i;

/* Mirror of assets/js/data.js normalizeBody. */
export function normalizeBody(body) {
  let items = [];
  if (typeof body === "string") items = body.split(/\n\s*\n/);
  else if (Array.isArray(body)) items = body;
  else if (body && typeof body === "object") items = [body];
  const out = [];
  for (const item of items) {
    if (item == null) continue;
    if (typeof item === "string") {
      for (const para of item.split(/\n\s*\n/)) {
        const p = para.trim();
        if (p && !DISCLOSURE_RE.test(p)) out.push({ p });
      }
      continue;
    }
    if (typeof item === "object") {
      if (item.img) {
        out.push({ img: String(item.img), alt: String(item.alt || ""), caption: String(item.caption || "") });
        continue;
      }
      if (item.buy && item.buy.url) {
        out.push({ buy: { label: String(item.buy.label || "Amazon par khareedein"), url: String(item.buy.url) } });
        continue;
      }
      const heading = item.h != null ? item.h : item.heading;
      const para = item.p != null ? item.p : (item.paragraph != null ? item.paragraph : item.text);
      if (heading != null && String(heading).trim()) {
        out.push({ h: String(heading).trim() });
      } else if (para != null && String(para).trim()) {
        for (const chunk of String(para).split(/\n\s*\n/)) {
          const p = chunk.trim();
          if (p && !DISCLOSURE_RE.test(p)) out.push({ p });
        }
      }
    }
  }
  return out;
}

export function normalizeSources(sources) {
  let items = sources;
  if (typeof items === "string") {
    try { items = JSON.parse(items); } catch { items = items.split(","); }
  }
  if (!Array.isArray(items)) return [];
  const out = [];
  for (const item of items) {
    if (item == null) continue;
    if (typeof item === "string") {
      const name = item.trim();
      if (name) out.push({ name, url: "" });
      continue;
    }
    if (typeof item === "object") {
      const url = String(item.url || item.link || item.href || "").trim();
      let label = String(item.name || item.title || item.source || item.publisher || item.label || "").trim();
      if (!label && url) {
        try { label = new URL(url).hostname.replace(/^www\./, ""); } catch { label = ""; }
      }
      if (label) out.push({ name: label, url: /^https:\/\//i.test(url) ? url : "" });
    }
  }
  return out;
}

function bodyText(text) {
  return esc(text).replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g,
    '<a class="buy-btn" href="$2" target="_blank" rel="sponsored nofollow noopener">$1</a>');
}

/* X / Instagram embeds (editor, 30 Dec 2026): a markdown link or a
   bare post URL in the body renders the official embed in place.
   Strict allowlist of URL shapes only — every other link keeps the
   existing buy-btn rendering and all other body HTML stays escaped.
   t.co shortlinks are never embedded (destination unknown). */
function parseEmbed(url) {
  var m = String(url || "").match(/^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{5,25})(?:[/?#].*)?$/);
  if (m) return { type: "x", url: "https://x.com/" + m[1] + "/status/" + m[2] };
  m = String(url || "").match(/^https:\/\/(?:www\.)?instagram\.com\/(p|reel|reels)\/([A-Za-z0-9_-]{5,30})\/?(?:[?#].*)?$/);
  if (m) return { type: "instagram", url: "https://www.instagram.com/" + (m[1] === "p" ? "p" : "reel") + "/" + m[2] + "/" };
  return null;
}

function embedHtml(embed, label) {
  var text = label && String(label).trim() ? String(label).trim()
    : (embed.type === "x" ? "View post on X" : "View post on Instagram");
  var inner = embed.type === "x"
    ? '<blockquote class="twitter-tweet" data-dnt="true"><a href="' + esc(embed.url) +
      '" target="_blank" rel="noopener">' + esc(text) + "</a></blockquote>"
    : '<blockquote class="instagram-media" data-instgrm-permalink="' + esc(embed.url) +
      '" data-instgrm-version="14"><a href="' + esc(embed.url) +
      '" target="_blank" rel="noopener">' + esc(text) + "</a></blockquote>";
  return '<div class="post-embed post-embed-' + embed.type + '">' + inner +
    '<p class="embed-source"><a href="' + esc(embed.url) +
    '" target="_blank" rel="noopener">' + esc(text) + "</a></p></div>";
}

/* Paragraph -> HTML: embed links become embed blocks, the text
   around them stays normal paragraphs. */
function renderParagraph(text) {
  var re = /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)|(https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/[A-Za-z0-9_]{1,15}\/status\/\d{5,25}[^\s)]*|https:\/\/(?:www\.)?instagram\.com\/(?:p|reel|reels)\/[A-Za-z0-9_-]{5,30}\/?[^\s)]*)/g;
  var out = "", buf = "", last = 0, m;
  function flush() {
    if (buf.trim()) out += "<p>" + bodyText(buf.trim()) + "</p>";
    buf = "";
  }
  while ((m = re.exec(text)) !== null) {
    var rawUrl = (m[2] || m[3] || "").replace(/[.,!?;:]+$/, "");
    var embed = parseEmbed(rawUrl);
    if (!embed) continue; /* ordinary link: stays in the text buffer */
    buf += text.slice(last, m.index);
    flush();
    out += embedHtml(embed, m[1] || "");
    last = m.index + m[0].length - ((m[2] || m[3] || "").length - rawUrl.length);
    re.lastIndex = last;
  }
  buf += text.slice(last);
  flush();
  return out;
}

export function fmtIst(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return String(iso || "");
  return d.toLocaleString("en-IN", {
    day: "numeric", month: "long", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata",
  }) + " IST";
}

export function headlineSlug(headline) {
  return String(headline || "story-photo").toLowerCase()
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 100).replace(/-+$/g, "") || "story-photo";
}
/* Image link carries the headline (editor, 2026-12-26) for Google
   Images: /images/<headline-slug>--<story-slug>.webp (api/image.js). */
export function displayPhoto(story, width) {
  const slug = String(story.slug || story.id || "story");
  return "/images/" + headlineSlug(story.headline) + "--" + slug +
    ".webp?w=" + width;
}
export function photoFigure(story, cls, eager) {
  const url = editorPhoto(story.image || story.imageUrl || story.image_url);
  if (!url) return "";
  /* Caption = headline (editor decision 2026-12-26) so Google Images
     ties every story photo to its headline; alt already headline. */
  const caption = String(story.headline || "").trim();
  return '<figure class="story-photo ' + esc(cls || "") + '">' +
    '<img src="' + esc(displayPhoto(story, eager ? 1200 : 600)) + '" alt="' + esc(story.headline || "Story photo") + '"' +
    (eager ? ' loading="eager" fetchpriority="high"' : ' loading="lazy" fetchpriority="low"') + ' decoding="async" width="1200" height="675"' +
    ' onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src=\'' + esc(displayPhoto(story, 1200)) + '\';}else if(!this.dataset.fb2){this.dataset.fb2=1;this.src=\'/api/og-image?slug=' + encodeURIComponent(story.slug || story.id || "") + '\';}else{this.closest(\'figure\').remove();}">' +
    (caption ? "<figcaption>" + esc(caption) + "</figcaption>" : "") + "</figure>";
}

export function articleUrl(slug) {
  return "/news/" + encodeURIComponent(slug);
}

/* WhatsApp Channel callout at the end of every article (editor,
   31 Dec 2026): one bold line + Join link, in normal page flow after
   the body — never a pop-up, never inside/over an ad slot. Mirror of
   the client render in assets/js/article.js; keep both in step. */
export const WHATSAPP_CHANNEL_URL =
  "https://whatsapp.com/channel/0029Vb9xYldIiRp1mtIxKP3Z";
export function whatsappCallout() {
  return '<p class="wa-callout"><strong>Get breaking news alerts on WhatsApp:</strong> ' +
    'join The Reports WhatsApp Channel for the latest updates. ' +
    '<a class="wa-callout-btn" href="' + WHATSAPP_CHANNEL_URL +
    '" target="_blank" rel="noopener">Join WhatsApp Channel</a></p>';
}

const SECTION_SLUGS = {
  "India": "india", "Madhya Pradesh": "madhya-pradesh",
  "Politics": "politics", "World": "world", "Business": "business",
  "Technology": "technology", "Sports": "sports",
  "Entertainment": "entertainment", "Opinion": "opinion",
};
export function sectionUrl(category) {
  const slug = SECTION_SLUGS[category];
  return slug ? "/section/" + slug : "";
}

/* Full article markup for #article-root (JS replaces it on load). */
export function renderArticle(story) {
  const body = normalizeBody(story.body).map((item) => {
    if (item.h != null) return "<h2>" + esc(item.h) + "</h2>";
    if (item.img) {
      if (!/^(https:\/\/|\/)/.test(item.img)) return "";
      return '<figure class="product-photo"><img src="' + esc(item.img) + '" alt="' +
        esc(item.alt || "") + '" loading="lazy">' +
        (item.caption ? "<figcaption>" + esc(item.caption) + "</figcaption>" : "") + "</figure>";
    }
    if (item.buy) {
      return '<p class="buy-row"><a class="buy-btn" href="' + esc(item.buy.url) +
        '" target="_blank" rel="sponsored nofollow noopener">' + esc(item.buy.label) + "</a></p>";
    }
    return item.p ? renderParagraph(item.p) : "";
  }).join("");
  const sources = normalizeSources(story.sources);
  const sourceLinks = sources.map((s) => s.url
    ? '<a href="' + esc(s.url) + '" rel="noopener" target="_blank">' + esc(s.name) + "</a>"
    : esc(s.name)).join(", ");
  const tags = Array.isArray(story.tags) ? story.tags : [];
  const published = story.publishedAt || "";
  const updated = story.updatedAt || published;
  const secUrl = sectionUrl(story.category);
  return '<p class="eyebrow">' + (secUrl
      ? '<a href="' + secUrl + '">' + esc(story.category) + "</a>"
      : esc(story.category || "News")) + "</p>" +
    "<h1>" + esc(story.headline) + "</h1>" +
    '<p class="standfirst">' + esc(story.summaryRaw || story.summary || "") + "</p>" +
    '<div class="meta"><span>By <strong>' + esc(story.author || "The Reports Desk") + "</strong></span>" +
    (published ? "<span>Published: " + esc(fmtIst(published)) + "</span>" : "") +
    (updated ? "<span>Updated: " + esc(fmtIst(updated)) + "</span>" : "") + "</div>" +
    photoFigure(story, "hero-photo", true) +
    '<div class="body">' + body + "</div>" +
    whatsappCallout() +
    '<div class="disclosure">Edited by <strong><a href="/author.html">Shrushti Acharya</a></strong> (editor@thereports.co.in). ' +
    'Errors can be reported via our <a href="/corrections.html">Corrections</a> page.</div>' +
    '<p class="source-credit"><strong>Sources:</strong> ' + (sourceLinks || "The Reports Desk") + "</p>" +
    (tags.length
      ? '<nav class="tags" aria-label="Tags">' + tags.map((t) =>
          '<a href="/topic/' + encodeURIComponent(String(t).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")) + '">' + esc(t) + "</a>").join("") + "</nav>"
      : "");
}

/* Card list markup for homepage / section / related containers. */
export function renderCards(stories) {
  return (stories || []).filter((s) => s && s.slug && s.headline).map((s) =>
    '<article class="card">' + photoFigure(s, "card-photo") +
    '<p class="eyebrow">' + esc(s.category || "News") + "</p>" +
    '<h3><a href="' + articleUrl(s.slug) + '">' + esc(s.headline) + "</a></h3>" +
    "<p>" + esc(s.summaryRaw || s.summary || "") + "</p>" +
    (s.publishedAt
      ? '<p class="timestamp"><time datetime="' + esc(s.publishedAt) + '">' +
        esc(fmtIst(s.publishedAt)) + "</time></p>"
      : "") +
    "</article>").join("");
}

export function setMeta(html, attr, key, value) {
  const re = new RegExp(
    "(<meta\\s+" + attr + '="' + key.replace(/[:]/g, "\\:") +
    '"\\s+content=")[^"]*(")', "i");
  if (re.test(html)) return html.replace(re, "$1" + esc(value) + "$2");
  return html.replace("</head>",
    "<meta " + attr + '="' + key + '" content="' + esc(value) + '">\n</head>');
}

export async function fetchShell(site, name) {
  try {
    const r = await fetch(site + "/" + name);
    if (r.ok) return await r.text();
  } catch { /* caller falls back */ }
  return "";
}

export function sendHtml(res, status, html, cache) {
  const c = cache || "public, s-maxage=30, stale-while-revalidate=30";
  /* Browsers must revalidate HTML (max-age=0) so no visitor keeps a
     stale template pointing at old cached JS — 28 Dec 2026 a browser
     with pre-fix HTML kept hitting the ad redirect after the fix.
     CDN caching (s-maxage) is unchanged via the CDN headers below. */
  const browser = c.startsWith("public") ? "public, max-age=0, must-revalidate, " + c.slice(8) : c;
  res.writeHead(status, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": browser,
    "CDN-Cache-Control": c,
    "Vercel-CDN-Cache-Control": c,
  });
  res.end(html);
}
