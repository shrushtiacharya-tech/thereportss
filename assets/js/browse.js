/* The Reports — search results + section fronts.
   Renders from static stories immediately, then re-renders merged with
   published database stories (deduped, newest first). */
(function () {
  "use strict";
  var TR = window.TheReports;
  var esc = TR.esc;
  var params = new URLSearchParams(window.location.search);
  var mode = document.body.getAttribute("data-browse"); // "search" | "section"
  /* Day-wise pages (2026-12-21): one IST day's news per page.
     Page 1 is the newest day; Next goes to the next (older) day page,
     Previous goes back to the newer day. ?day=YYYY-MM-DD selects a day. */
  var selectedDay = params.get("day") || "";
  var lastAll = null;
  var dbSettled = false;
  var lastJumpSig = "";

  function isValidDayKey(key) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key || "")) return false;
    var d = new Date(key + "T12:00:00Z");
    return !isNaN(d) && d.toISOString().slice(0, 10) === key;
  }
  function dayLabel(key) {
    if (!isValidDayKey(key)) return key;
    return new Date(key + "T12:00:00Z").toLocaleDateString("en-IN",
      { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  }
  function dayPage(list) {
    var groups = TR.groupStoriesByDay(list);
    var index = -1;
    for (var i = 0; i < groups.length; i++) {
      if (groups[i].key === selectedDay) { index = i; break; }
    }
    var missing = false, nearest = null;
    if (index < 0) {
      index = 0;
      /* A chosen date with no news: show the nearest available day
         (only once database stories have loaded, so a day that exists
         only in the database is not wrongly reported as empty). */
      if (selectedDay && groups.length && dbSettled) {
        missing = true;
        if (isValidDayKey(selectedDay)) {
          var target = Date.parse(selectedDay + "T12:00:00Z");
          var best = Infinity;
          groups.forEach(function (g, gi) {
            if (!isValidDayKey(g.key)) return;
            var diff = Math.abs(Date.parse(g.key + "T12:00:00Z") - target);
            if (diff < best) { best = diff; index = gi; }
          });
        }
        nearest = groups[index] || null;
      }
    }
    return { groups: groups, index: index, group: groups[index] || null,
             requested: selectedDay, missing: missing, nearest: nearest };
  }
  function goToDay(day) {
    if (!day) return;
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
  }
  /* Jump straight to a date: date picker + Go, plus a dropdown of the
     dates that actually have news. */
  function renderDateJump(page) {
    var el = document.getElementById("browse-date-jump");
    if (!el) return;
    if (!page.groups.length) { el.innerHTML = ""; lastJumpSig = ""; return; }
    var sig = page.groups.map(function (g) { return g.key + ":" + g.stories.length; }).join(",") +
      "|" + selectedDay + "|" + (page.missing ? "missing" : "") + "|" + (page.group ? page.group.key : "");
    if (sig === lastJumpSig && el.innerHTML) return;
    lastJumpSig = sig;
    var dated = page.groups.filter(function (g) { return isValidDayKey(g.key); });
    var newest = dated.length ? dated[0].key : "";
    var inputValue = isValidDayKey(selectedDay) ? selectedDay
      : (page.group && isValidDayKey(page.group.key) ? page.group.key : newest);
    var options = page.groups.map(function (g) {
      return '<option value="' + esc(g.key) + '"' +
        (page.group && g.key === page.group.key ? " selected" : "") + ">" +
        esc(g.label) + " (" + g.stories.length +
        (g.stories.length === 1 ? " story" : " stories") + ")</option>";
    }).join("");
    var msg = "";
    if (page.missing) {
      msg = '<p class="date-jump-msg" role="status">No news on ' +
        esc(dayLabel(page.requested)) + ". " +
        (page.nearest
          ? 'Showing the nearest available date: <strong>' + esc(page.nearest.label) +
            '</strong>. <button type="button" class="date-jump-nearest" data-nearest="' +
            esc(page.nearest.key) + '">Go to ' + esc(page.nearest.label) + "</button>"
          : "") + "</p>";
    }
    el.innerHTML =
      '<form class="date-jump-form" id="date-jump-form">' +
      '<label for="date-jump-input">Jump to date</label>' +
      '<input type="date" id="date-jump-input" value="' + esc(inputValue) + '">' +
      '<button type="submit" class="date-jump-go">Go</button>' +
      '<label for="date-jump-select">Available dates</label>' +
      '<select id="date-jump-select" aria-label="Available dates">' + options + "</select>" +
      "</form>" + msg;
    var form = document.getElementById("date-jump-form");
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var input = document.getElementById("date-jump-input");
      var day = input ? input.value : "";
      if (!isValidDayKey(day)) {
        var note = el.querySelector(".date-jump-msg");
        if (!note) {
          note = document.createElement("p");
          note.className = "date-jump-msg";
          note.setAttribute("role", "status");
          el.appendChild(note);
        }
        note.textContent = "Please choose a date, then press Go.";
        if (input) input.focus();
        return;
      }
      goToDay(day);
    });
    var select = document.getElementById("date-jump-select");
    select.addEventListener("change", function () { goToDay(select.value); });
    var nearestBtn = el.querySelector("button[data-nearest]");
    if (nearestBtn) nearestBtn.addEventListener("click", function () {
      goToDay(nearestBtn.getAttribute("data-nearest"));
    });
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
        goToDay(day);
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
      renderDateJump({ groups: [], index: 0, group: null });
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
    renderDateJump(pg);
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
      leadEl.innerHTML = ""; results.innerHTML = ""; renderDayPager({ groups: [], index: 0, group: null });
      renderDateJump({ groups: [], index: 0, group: null });
      return;
    }
    var brand = (TR.sectionBrands && TR.sectionBrands[section]) || null;
    var isMp = section === "Madhya Pradesh";
    if (brand) {
      document.title = isMp
        ? brand.brand + " — Latest MP News Today: Indore, Bhopal & Madhya Pradesh | The Reports"
        : brand.brand + " — Latest " + section + " News Today | The Reports";
      head.textContent = brand.brand;
      var mast = document.querySelector(".masthead h1 a");
      if (mast) mast.textContent = brand.brand;
      var tag = document.querySelector(".masthead .tagline");
      if (tag) tag.textContent = brand.tagline;
      var desc = isMp
        ? brand.tagline + ". Latest Madhya Pradesh, Indore and Bhopal news, editor-approved."
        : brand.tagline + ". Latest " + section.toLowerCase() + " news today: breaking headlines and editor-approved stories.";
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
    }
    var list = TR.sectionStories(all, section);
    if (!list.length) {
      status.textContent = brand ? brand.tagline + ". Stories coming soon — please check back shortly."
        : "No " + section + " stories published yet. Please check back shortly.";
      leadEl.innerHTML = ""; results.innerHTML = ""; renderDayPager({ groups: [], index: 0, group: null });
      renderDateJump({ groups: [], index: 0, group: null });
      return;
    }
    status.textContent = isMp ? brand.tagline + ". Latest MP news from Indore, Bhopal and across Madhya Pradesh, newest first."
      : brand.tagline + ". Latest " + section + " news today, newest first.";
    var pg = dayPage(list);
    var dayStories = pg.group ? pg.group.stories : [];
    if (dayStories.length) {
      var lead = dayStories[0];
      leadEl.innerHTML = dayHeading(pg.group) + TR.photoFigure(lead, "lead-photo", true) +
        '<p class="eyebrow">' + esc(lead.category) + (lead.exclusive ? ' <span class="exclusive-badge">Exclusive</span>' : "") + "</p>" +
        '<h2><a href="' + articleUrl(lead) + '">' + esc(lead.headline) + "</a></h2>" +
        '<p class="standfirst">' + esc(lead.summary || "") + "</p>" +
        '<p class="byline">' + esc(lead.author || "The Reports Desk") + "</p>" + stamp(lead);
      results.innerHTML = dayStories.slice(1).map(card).join("");
    } else {
      leadEl.innerHTML = "";
      results.innerHTML = "";
    }
    renderDayPager(pg);
    renderDateJump(pg);
  }

  function render(all) {
    lastAll = all;
    if (mode === "search") renderSearch(all); else renderSection(all);
  }
  render(TR.stories);
  TR.fetchDbStories().then(function (dbStories) {
    dbSettled = true;
    if (dbStories.length) render(TR.mergeStories(dbStories).all);
    else if (lastAll) render(lastAll);
  });
})();
