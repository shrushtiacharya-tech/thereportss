/* The Reports — homepage rendering (MVP, localStorage-backed). */
(function () {
  "use strict";
  var TR = window.TheReports;
  var esc = TR.esc;

  function fmtDate(d) {
    return d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  var dateEl = document.getElementById("today-line");
  if (dateEl) dateEl.textContent = fmtDate(new Date()) + " | New Delhi";

  function articleUrl(story) { return "article.html?id=" + encodeURIComponent(story.id); }
  function demoFlag(story) { return story.demo ? ' <span class="demo-flag">DEMO</span>' : ""; }
  function imgPh(story, label) {
    return '<div class="ph" role="img" aria-label="' + esc(story.imageCaption || "AI illustration placeholder") + '">' +
      esc(label || "AI illustration placeholder") + "</div>";
  }

  /* Approved stories (from admin queue) appear above the demo front page. */
  var published = TR.getPublished();
  var pubSection = document.getElementById("published-section");
  if (pubSection && published.length) {
    pubSection.hidden = false;
    document.getElementById("published-cards").innerHTML = published.map(function (s) {
      return '<article class="card">' + imgPh(s) +
        '<p class="eyebrow">' + esc(s.category) + demoFlag(s) + "</p>" +
        '<h3><a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a></h3>" +
        "<p>" + esc(s.summary) + "</p></article>";
    }).join("");
  }

  var stories = TR.demoStories;
  var lead = stories[0];

  var ticker = document.getElementById("ticker-items");
  if (ticker) {
    var tickerStories = published.concat(stories).slice(0, 6);
    ticker.innerHTML = tickerStories.map(function (s) {
      return '<a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a>";
    }).join("");
  }

  var leadEl = document.getElementById("lead-story");
  if (leadEl) {
    leadEl.innerHTML =
      '<p class="eyebrow">' + esc(lead.category) + demoFlag(lead) + "</p>" +
      '<h2><a href="' + articleUrl(lead) + '">' + esc(lead.headline) + "</a></h2>" +
      '<p class="standfirst">' + esc(lead.summary) + "</p>" +
      '<p class="byline">' + esc(lead.author) + "</p>" +
      "<figure>" + imgPh(lead, "Lead image — labelled AI illustration will appear here") +
      "<figcaption>" + esc(lead.imageCaption) + "</figcaption></figure>";
  }

  var secondary = document.getElementById("secondary-stories");
  if (secondary) {
    secondary.innerHTML = stories.slice(1, 5).map(function (s) {
      return '<article class="story"><p class="eyebrow">' + esc(s.category) + demoFlag(s) + "</p>" +
        '<h3><a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a></h3>" +
        "<p>" + esc(s.summary) + "</p>" +
        '<p class="byline">' + esc(s.author) + "</p></article>";
    }).join("");
  }

  var mostRead = document.getElementById("most-read");
  if (mostRead) {
    mostRead.innerHTML = published.concat(stories).slice(0, 5).map(function (s) {
      return '<li><a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a></li>";
    }).join("");
  }

  /* Section blocks */
  ["India", "World", "Business", "Technology", "Sports", "Entertainment", "Opinion"].forEach(function (section) {
    var el = document.getElementById("section-" + section.toLowerCase());
    if (!el) return;
    var inSection = published.concat(stories).filter(function (s) { return s.category === section; });
    if (!inSection.length) {
      el.innerHTML = '<p class="empty">No stories in ' + esc(section) + " yet. Approved stories will appear here.</p>";
      return;
    }
    el.innerHTML = inSection.slice(0, 4).map(function (s) {
      return '<article class="card">' + imgPh(s) +
        '<p class="eyebrow">' + esc(s.category) + demoFlag(s) + "</p>" +
        '<h3><a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a></h3>" +
        "<p>" + esc(s.summary) + "</p></article>";
    }).join("");
  });
})();
