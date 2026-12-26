/* The Reports — search results + section fronts.
   Renders from static stories immediately, then re-renders merged with
   published database stories (deduped, newest first). */
(function () {
  "use strict";
  var TR = window.TheReports;
  var esc = TR.esc;
  var params = new URLSearchParams(window.location.search);
  function sectionFromPath() { var m = window.location.pathname.match(/^\/section\/(.+?)\/?$/); if (!m) return ""; var slug = decodeURIComponent(m[1]).toLowerCase(); var map = {"india":"India","madhya-pradesh":"Madhya Pradesh","politics":"Politics","world":"World","business":"Business","technology":"Technology","tech":"Technology","sports":"Sports","entertainment":"Entertainment","opinion":"Opinion"}; return map[slug] || ""; }
  var mode = document.body.getAttribute("data-browse"); // "search" | "section"
  /* Day-wise pages (2026-12-21): one IST day's news per page.
     Page 1 is the newest day; Next goes to the next (older) day page,
     Previous goes back to the newer day. ?day=YYYY-MM-DD selects a day. */
  var selectedDay = params.get("day") || "";
  var lastAll = null;

  function dayPage(list) {
    var groups = TR.groupStoriesByDay(list);
    var index = 0;
    for (var i = 0; i < groups.length; i++) {
      if (groups[i].key === selectedDay) { index = i; break; }
    }
    return { groups: groups, index: index, group: groups[index] || null };
  }
  function renderDayPager(page) {
    var el = document.getElementById("browse-pagination");
    if (!el) return;
    if (!page.groups.length || page.groups.length < 2) { el.innerHTML = ""; return; }
    var prev = page.groups[page.index - 1] || null; // newer day
    var next = page.groups[page.index + 1] || null; // older day
    el.innerHTML =
      '<button type="button" class="pager-btn" data-day="' + (prev ? esc(prev.key) : "") + '"' +
      (prev ? "" : " disabled") + '>\u2190 Previous' +
      (prev ? '<span class="pager-day">' + esc(prev.label) + "</span>" : "") + "</button>" +
      '<span class="page-info">' + esc(page.group.label) + " \u00b7 Day " +
      (page.index + 1) + " of " + page.groups.length + "</span>" +
      '<button type="button" class="pager-btn" data-day="' + (next ? esc(next.key) : "") + '"' +
      (next ? "" : " disabled") + '>Next \u2192' +
      (next ? '<span class="pager-day">' + esc(next.label) + "</span>" : "") + "</button>";
    el.querySelectorAll("button[data-day]").forEach(function (b) {
      b.addEventListener("click", function () {
        var day = b.getAttribute("data-day");
        if (!day || day === selectedDay) return;
        selectedDay = day;
        try {
          var url = new URL(window.location.href);
          url.searchParams.set("day", day);
          url.searchParams.delete("page");
          window.history.replaceState(null, "", url);
        } catch (e) {}
        if (lastAll) render(lastAll);
        var head = document.getElementById("browse-heading");
        if (head) head.scrollIntoView({ behavior: "smooth", block: "start" });
        else window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }
  function dayHeading(group) {
    return '<div class="day-head"><h3>' + esc(group.label) + "</h3>" +
      '<span class="day-count">' + group.stories.length +
      (group.stories.length === 1 ? " story" : " stories") + "</span></div>";
  }

  var dateEl = document.getElementById("today-line");
  if (dateEl) dateEl.textContent = new Date().toLocaleDateString("en-IN",
    { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + " | New Delhi";

  function articleUrl(s) { return "/news/" + encodeURIComponent(s.slug || s.id); }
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
  function card(s) {
    return '<article class="card">' + TR.photoFigure(s, "card-photo") +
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
      renderDayPager({ groups: [], index: 0, group: null });
      return;
    }
    document.title = "Search: " + q + " | The Reports";
    var hits = TR.searchStories(TR.dedupeStories(all), q);
    head.textContent = "Results for \u201C" + q + "\u201D";
    status.textContent = hits.length
      ? hits.length + (hits.length === 1 ? " story" : " stories") + " found."
      : "No stories found for \u201C" + q + "\u201D. Try a name, place or topic — for example \u201CChinakuri\u201D or \u201Ccricket\u201D.";
    var pg = dayPage(hits);
    results.innerHTML = pg.group
      ? dayHeading(pg.group) + '<div class="cards day-cards">' +
        pg.group.stories.map(card).join("") + "</div>"
      : "";
    renderDayPager(pg);
  }

  function renderSection(all) {
    var wanted = (params.get("section") || sectionFromPath()).trim();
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
      leadEl.innerHTML = ""; results.innerHTML = ""; renderDayPager({ groups: [], index: 0, group: null });
      return;
    }
    var brand = (TR.sectionBrands && TR.sectionBrands[section]) || null;
    var isMp = section === "Madhya Pradesh";
    if (brand) {
      document.title = isMp
        ? "MP Reports — Latest MP & Indore News | The Reports"
        : section === "Entertainment"
          ? "Entertainment Reports — Latest News | The Reports"
          : brand.brand + " — Latest " + section + " News | The Reports";
      head.textContent = brand.brand;
      /* Keep The Reports parent masthead on section fronts; the section
         brand is the page heading below it, not a replacement masthead. */
      var desc = isMp
        ? brand.tagline + ". Latest Madhya Pradesh, Indore and Bhopal news, editor-approved."
        : brand.tagline + ". Latest " + section.toLowerCase() + " news today: breaking headlines and editor-approved stories.";
      var setMeta = function (sel, val) { var el = document.querySelector(sel); if (el) el.setAttribute("content", val); };
      setMeta('meta[name="description"]', desc);
      setMeta('meta[property="og:title"]', document.title);
      setMeta('meta[property="og:description"]', desc);
      setMeta('meta[name="twitter:title"]', document.title);
      setMeta('meta[name="twitter:description"]', desc);
      var canon = "https://www.thereports.co.in/section/" + section.toLowerCase().replace(/\s+/g, "-");
      var link = document.querySelector('link[rel="canonical"]');
      if (link) link.setAttribute("href", canon);
      setMeta('meta[property="og:url"]', canon);
    }
    /* Opinion buying guides are evergreen: pin all of them at the top of
       the Opinion section so day-wise paging never hides them, and keep
       them out of the day list to avoid duplicates. */
    var guideIds = ["best-phones-under-20000-india", "best-laptops-under-50000-india",
      "best-camera-phones-under-30000-india", "best-earbuds-under-2000-india",
      "best-smartwatches-under-5000-india"];
    var guides = section === "Opinion"
      ? guideIds.map(function (id) {
          return all.filter(function (s) { return (s.slug || s.id) === id; })[0] ||
            TR.stories.filter(function (s) { return (s.slug || s.id) === id; })[0];
        }).filter(Boolean)
      : [];
    var guidesHtml = guides.length
      ? '<div class="day-head"><h3>Buying Guides</h3>' +
        '<span class="day-count">' + guides.length + " guides</span></div>" +
        '<div class="cards day-cards">' + guides.map(card).join("") + "</div>"
      : "";
    var list = TR.sectionStories(all, section).filter(function (s) {
      return guideIds.indexOf(s.slug || s.id) < 0 || section !== "Opinion";
    });
    if (!list.length && !guides.length) {
      status.textContent = brand ? brand.tagline + ". Stories coming soon — please check back shortly."
        : "No " + section + " stories published yet. Please check back shortly.";
      leadEl.innerHTML = ""; results.innerHTML = ""; renderDayPager({ groups: [], index: 0, group: null });
      return;
    }
    status.textContent = isMp ? brand.tagline + ". Latest MP news from Indore, Bhopal and across Madhya Pradesh, newest first."
      : brand.tagline + ". Latest " + section + " news today, newest first.";
    var pg = dayPage(list);
    var dayStories = pg.group ? pg.group.stories : [];
    if (dayStories.length) {
      var lead = dayStories[0];
      leadEl.innerHTML = guidesHtml + dayHeading(pg.group) + TR.photoFigure(lead, "lead-photo", true) +
        '<p class="eyebrow">' + esc(lead.category) + (lead.exclusive ? ' <span class="exclusive-badge">Exclusive</span>' : "") + "</p>" +
        '<h2><a href="' + articleUrl(lead) + '">' + esc(lead.headline) + "</a></h2>" +
        '<p class="standfirst">' + esc(lead.summary || "") + "</p>" +
        '<p class="byline">' + esc(lead.author || "The Reports Desk") + "</p>" + stamp(lead);
      results.innerHTML = dayStories.slice(1).map(card).join("");
    } else {
      leadEl.innerHTML = guidesHtml;
      results.innerHTML = "";
    }
    renderDayPager(pg);
  }

  function render(all) {
    lastAll = all;
    if (mode === "search") renderSearch(all); else renderSection(all);
  }
  render(TR.stories);
  var fetchOpts = mode === "section"
    ? { limit: 200, category: (params.get("section") || sectionFromPath()).trim() }
    : { limit: 500 };
  TR.fetchDbStories(fetchOpts).then(function (dbStories) {
    if (dbStories.length) render(TR.mergeStories(dbStories).all);
  });
})();
