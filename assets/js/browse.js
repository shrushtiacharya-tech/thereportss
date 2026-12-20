/* The Reports — search results + section fronts.
   Renders from static stories immediately, then re-renders merged with
   published database stories (deduped, newest first). */
(function () {
  "use strict";
  var TR = window.TheReports;
  var esc = TR.esc;
  var params = new URLSearchParams(window.location.search);
  var mode = document.body.getAttribute("data-browse"); // "search" | "section"

  var dateEl = document.getElementById("today-line");
  if (dateEl) dateEl.textContent = new Date().toLocaleDateString("en-IN",
    { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + " | New Delhi";

  function articleUrl(s) { return "article.html?id=" + encodeURIComponent(s.slug || s.id); }
  function stamp(s) {
    var iso = s.publishedAt || s.updatedAt || "";
    var d = new Date(iso);
    if (isNaN(d)) return "";
    var text = d.toLocaleString("en-IN", {
      day: "numeric", month: "short", year: "numeric",
      hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata"
    }) + " IST";
    return '<p class="timestamp"><time datetime="' + esc(iso) + '">' + esc(text) + "</time></p>";
  }
  function photo(s) {
    var url = TR.dbPhoto ? TR.dbPhoto(s) : "";
    if (!url) return "";
    return '<figure class="card-photo"><img src="' + esc(url) + '" alt="' +
      esc(s.imageCaption || s.headline) + '" loading="lazy">' +
      (s.imageCaption ? "<figcaption>" + esc(s.imageCaption) + "</figcaption>" : "") + "</figure>";
  }
  function card(s) {
    return '<article class="card">' + photo(s) +
      '<p class="eyebrow">' + esc(s.category) + (s.exclusive ? ' <span class="exclusive-badge">Exclusive</span>' : "") + "</p>" +
      '<h3><a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a></h3>" +
      "<p>" + esc(s.summary || "") + "</p>" + stamp(s) + "</article>";
  }

  function renderSearch(all) {
    var q = (params.get("q") || "").trim();
    var input = document.getElementById("search-input");
    if (input && document.activeElement !== input) input.value = q;
    var head = document.getElementById("browse-heading");
    var status = document.getElementById("browse-status");
    var results = document.getElementById("browse-results");
    if (!q) {
      head.textContent = "Search";
      status.textContent = "Search headlines, topics and full reports from The Reports.";
      results.innerHTML = "";
      return;
    }
    document.title = "Search: " + q + " | The Reports";
    var hits = TR.searchStories(TR.dedupeStories(all), q);
    head.textContent = "Results for \u201C" + q + "\u201D";
    status.textContent = hits.length
      ? hits.length + (hits.length === 1 ? " story" : " stories") + " found."
      : "No stories found for \u201C" + q + "\u201D. Try a name, place or topic — for example \u201CChinakuri\u201D or \u201Ccricket\u201D.";
    results.innerHTML = hits.map(card).join("");
  }

  function renderSection(all) {
    var wanted = (params.get("section") || "").trim();
    var section = TR.sections.filter(function (s) {
      return s.toLowerCase() === wanted.toLowerCase();
    })[0];
    var head = document.getElementById("browse-heading");
    var status = document.getElementById("browse-status");
    var leadEl = document.getElementById("section-lead");
    var results = document.getElementById("browse-results");
    document.querySelectorAll(".mainnav a[data-section]").forEach(function (a) {
      if (section && a.getAttribute("data-section") === section) {
        a.classList.add("active"); a.setAttribute("aria-current", "page");
      }
    });
    if (!section) {
      head.textContent = "Sections";
      status.textContent = "Choose a section: " + TR.sections.join(", ") + ".";
      leadEl.innerHTML = ""; results.innerHTML = "";
      return;
    }
    var brand = (TR.sectionBrands && TR.sectionBrands[section]) || null;
    if (brand) {
      document.title = brand.brand + " — Latest MP News Today: Indore, Bhopal & Madhya Pradesh | The Reports";
      head.textContent = brand.brand;
      var mast = document.querySelector(".masthead h1 a");
      if (mast) mast.textContent = brand.brand;
      var tag = document.querySelector(".masthead .tagline");
      if (tag) tag.textContent = brand.tagline;
      var desc = brand.tagline + ". Latest Madhya Pradesh, Indore and Bhopal news, editor-approved.";
      var setMeta = function (sel, val) { var el = document.querySelector(sel); if (el) el.setAttribute("content", val); };
      setMeta('meta[name="description"]', desc);
      setMeta('meta[property="og:title"]', document.title);
      setMeta('meta[property="og:description"]', desc);
      setMeta('meta[name="twitter:title"]', document.title);
      setMeta('meta[name="twitter:description"]', desc);
      var canon = "https://www.thereports.co.in/section.html?section=" + encodeURIComponent(section);
      var link = document.querySelector('link[rel="canonical"]');
      if (link) link.setAttribute("href", canon);
      setMeta('meta[property="og:url"]', canon);
    } else {
      document.title = section + " News — Latest " + section + " News Today | The Reports";
      head.textContent = section + " News";
      var sdesc = "Latest " + section + " news today: breaking headlines and editor-approved " +
        section.toLowerCase() + " stories from The Reports.";
      var setMeta2 = function (sel, val) { var el = document.querySelector(sel); if (el) el.setAttribute("content", val); };
      setMeta2('meta[name="description"]', sdesc);
      setMeta2('meta[property="og:title"]', document.title);
      setMeta2('meta[property="og:description"]', sdesc);
      setMeta2('meta[name="twitter:title"]', document.title);
      setMeta2('meta[name="twitter:description"]', sdesc);
      var scanon = "https://www.thereports.co.in/section.html?section=" + encodeURIComponent(section);
      var slink = document.querySelector('link[rel="canonical"]');
      if (slink) slink.setAttribute("href", scanon);
      setMeta2('meta[property="og:url"]', scanon);
    }
    var list = TR.sectionStories(all, section);
    if (!list.length) {
      status.textContent = brand ? brand.tagline + ". Stories coming soon — please check back shortly."
        : "No " + section + " stories published yet. Please check back shortly.";
      leadEl.innerHTML = ""; results.innerHTML = "";
      return;
    }
    status.textContent = brand ? brand.tagline + ". Latest MP news from Indore, Bhopal and across Madhya Pradesh, newest first."
      : "Latest " + section + " news today from The Reports, newest first.";
    var lead = list[0];
    leadEl.innerHTML = photo(lead) +
      '<p class="eyebrow">' + esc(lead.category) + (lead.exclusive ? ' <span class="exclusive-badge">Exclusive</span>' : "") + "</p>" +
      '<h2><a href="' + articleUrl(lead) + '">' + esc(lead.headline) + "</a></h2>" +
      '<p class="standfirst">' + esc(lead.summary || "") + "</p>" +
      '<p class="byline">' + esc(lead.author || "The Reports Desk") + "</p>" + stamp(lead);
    results.innerHTML = list.slice(1).map(card).join("");
  }

  function render(all) {
    if (mode === "search") renderSearch(all); else renderSection(all);
  }
  render(TR.stories);
  TR.fetchDbStories().then(function (dbStories) {
    if (dbStories.length) render(TR.mergeStories(dbStories).all);
  });
})();
