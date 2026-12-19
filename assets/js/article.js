/* The Reports — article page rendering + NewsArticle JSON-LD (MVP). */
(function () {
  "use strict";
  var TR = window.TheReports;
  var esc = TR.esc;
  var params = new URLSearchParams(window.location.search);
  var story = TR.findStory(params.get("id") || "demo-lead");
  var canonical = "https://www.thereports.co.in/article.html?id=" + encodeURIComponent(story.id);

  function fmt(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return iso || "";
    return d.toLocaleString("en-IN", {
      day: "numeric", month: "long", year: "numeric",
      hour: "numeric", minute: "2-digit", hour12: true
    }) + " IST";
  }

  document.title = story.headline + " | The Reports";
  function setMeta(selector, value) {
    var el = document.querySelector(selector);
    if (el) el.setAttribute("content", value);
  }
  setMeta('meta[name="description"]', story.summary || "");
  setMeta('meta[property="og:title"]', story.headline);
  setMeta('meta[property="og:description"]', story.summary || "");
  setMeta('meta[property="og:url"]', canonical);
  setMeta('meta[name="twitter:title"]', story.headline);
  setMeta('meta[name="twitter:description"]', story.summary || "");
  var canonEl = document.querySelector('link[rel="canonical"]');
  if (canonEl) canonEl.setAttribute("href", canonical);

  var publishedAt = story.publishedAt || story.createdAt || new Date().toISOString();
  var updatedAt = story.updatedAt || publishedAt;
  var tags = (story.tags || (story.seo && story.seo.tags) || []);

  var ld = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "headline": story.headline,
    "description": story.summary || "",
    "datePublished": publishedAt,
    "dateModified": updatedAt,
    "author": { "@type": "Organization", "name": story.author || "The Reports Desk" },
    "publisher": {
      "@type": "Organization",
      "name": "The Reports",
      "logo": { "@type": "ImageObject", "url": "https://www.thereports.co.in/logo.svg" }
    },
    "mainEntityOfPage": { "@type": "WebPage", "@id": canonical },
    "articleSection": story.category || "News",
    "keywords": tags.join(", "),
    "isAccessibleForFree": true
  };
  var ldEl = document.getElementById("newsarticle-jsonld");
  if (ldEl) ldEl.textContent = JSON.stringify(ld, null, 2);

  var sources = story.sources || [];
  var sourceLinks = sources.map(function (s) {
    return '<a href="' + esc(s.url) + '" rel="noopener" target="_blank">' + esc(s.name) + "</a>";
  }).join(", ");

  var body = (story.body || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");

  document.getElementById("article-root").innerHTML =
    '<p class="eyebrow">' + esc(story.category || "News") +
      (story.demo ? ' <span class="demo-flag">DEMO — sample content, not real news</span>' : "") + "</p>" +
    "<h1>" + esc(story.headline) + "</h1>" +
    '<p class="standfirst">' + esc(story.summary || "") + "</p>" +
    '<div class="meta"><span>By <strong>' + esc(story.author || "The Reports Desk") + "</strong></span>" +
      "<span>Published: " + esc(fmt(publishedAt)) + "</span>" +
      "<span>Updated: " + esc(fmt(updatedAt)) + "</span></div>" +
    "<figure><div class=\"ph\" role=\"img\" aria-label=\"" + esc(story.imageCaption || "AI illustration") + "\">" +
      "Labelled AI illustration will appear here</div>" +
      "<figcaption>" + esc(story.imageCaption || "AI-generated illustration. Not a photograph of a real event.") +
      "</figcaption></figure>" +
    '<div class="body">' + body + "</div>" +
    '<div class="disclosure"><strong>How this story was produced:</strong> This report was drafted with AI assistance ' +
      "from licensed news sources, cross-checked where required, and reviewed and approved by the editor before " +
      "publication. The illustration is AI-generated and labelled as such; it is not a photograph. " +
      'Errors can be reported via our <a href="corrections.html">Corrections</a> page.</div>' +
    '<p class="source-credit"><strong>Sources:</strong> ' + (sourceLinks || "The Reports Desk") + "</p>" +
    '<nav class="tags" aria-label="Tags">' + tags.map(function (t) {
      return '<a href="index.html">' + esc(t) + "</a>";
    }).join("") + "</nav>";

  var related = TR.getPublished().concat(TR.demoStories)
    .filter(function (s) { return s.id !== story.id; }).slice(0, 4);
  document.getElementById("related-cards").innerHTML = related.map(function (s) {
    return '<article class="card"><div class="ph">AI illustration placeholder</div>' +
      '<p class="eyebrow">' + esc(s.category) + (s.demo ? ' <span class="demo-flag">DEMO</span>' : "") + "</p>" +
      '<h3><a href="article.html?id=' + encodeURIComponent(s.id) + '">' + esc(s.headline) + "</a></h3>" +
      "<p>" + esc(s.summary || "") + "</p></article>";
  }).join("");
})();
