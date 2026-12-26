// The Reports — market/weather strip, gold-silver card, rashifal, newsletter,
// dark mode, back-to-top, article reading tools. All data from free public
// APIs (gold-api.com, open.er-api.com, Yahoo Finance chart, Open-Meteo).
(function () {
  "use strict";
  var INR = function (n) {
    return "₹" + Math.round(n).toLocaleString("en-IN");
  };
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };

  /* ---------- Dark mode ---------- */
  try {
    if (localStorage.getItem("tr-theme") === "dark") {
      document.documentElement.classList.add("tr-dark");
    }
  } catch (e) {}
  var themeBtn = document.createElement("button");
  themeBtn.className = "tr-theme-btn";
  themeBtn.type = "button";
  themeBtn.setAttribute("aria-label", "Dark mode on/off");
  themeBtn.textContent = document.documentElement.classList.contains("tr-dark") ? "☀ Light" : "☾ Dark";
  themeBtn.addEventListener("click", function () {
    var dark = document.documentElement.classList.toggle("tr-dark");
    themeBtn.textContent = dark ? "☀ Light" : "☾ Dark";
    try { localStorage.setItem("tr-theme", dark ? "dark" : "light"); } catch (e) {}
  });
  var topbar = document.querySelector(".topbar .wrap");
  if (topbar) topbar.appendChild(themeBtn);

  /* ---------- Back to top ---------- */
  var topBtn = document.createElement("button");
  topBtn.className = "tr-top-btn";
  topBtn.type = "button";
  topBtn.textContent = "↑ Upar";
  topBtn.setAttribute("aria-label", "Back to top");
  topBtn.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.body.appendChild(topBtn);
  window.addEventListener("scroll", function () {
    topBtn.classList.toggle("show", window.scrollY > 600);
  }, { passive: true });

  /* ---------- Empty ad slots (desktop) ---------- */
  /* Give Adsterra time to fill each placement, then collapse a desktop
     slot that is still only its label/placeholder. Filled units — iframe,
     image, link or native content — are never touched. */
  if (window.matchMedia && window.matchMedia("(min-width: 901px)").matches) {
    setTimeout(function () {
      document.querySelectorAll(".ad-slot").forEach(function (slot) {
        if (slot.querySelector("iframe, img, a, ins")) return;
        var clone = slot.cloneNode(true);
        clone.querySelectorAll(".ad-label, script").forEach(function (el) { el.remove(); });
        var text = (clone.textContent || "").trim();
        var hasContent = Array.prototype.some.call(clone.children, function (el) {
          return (el.textContent || "").trim() && !/your ad here/i.test(el.textContent);
        });
        if (!hasContent || /your ad here/i.test(text)) slot.style.visibility = "hidden"; /* keep reserved height: no CLS */
      });
    }, 10000);
  }

  /* ---------- Market + weather strip ---------- */
  var header = document.querySelector("header");
  var strip = document.createElement("div");
  strip.className = "tr-strip";
  strip.setAttribute("aria-label", "Gold silver rate, share bazaar aur mausam");
  // Professional market-bar layout (Moneycontrol / NDTV Profit pattern):
  // gold accent label on the left, then divided quote cells. Skeleton cells
  // hold the exact final height so the page never jumps while rates load.
  var order = ["gold", "silver", "sensex", "nifty", "usd", "weather"];
  var skeleton = order.map(function () {
    return '<span class="tr-chip tr-chip-skel" aria-hidden="true">' +
      '<span class="tr-skel tr-skel-label"></span>' +
      '<span class="tr-skel tr-skel-value"></span></span>';
  }).join("");
  strip.innerHTML = '<span class="tr-strip-label">Bazaar Live</span>' +
    '<div class="tr-strip-viewport"><div class="tr-strip-track">' +
    '<div class="tr-strip-group">' + skeleton + "</div></div></div>";
  if (header && header.parentNode) header.parentNode.insertBefore(strip, header.nextSibling);
  var track = strip.querySelector(".tr-strip-track");
  var items = {};
  var settled = false; // after timeout, failed sources are dropped, not skeleton forever
  var renderTimer = null;
  function renderStrip() {
    // Debounce: several APIs resolve together; rebuilding on each one would
    // restart the marquee and make the strip jump.
    clearTimeout(renderTimer);
    renderTimer = setTimeout(function () {
      var keys = order.filter(function (k) { return items[k] || !settled; });
      var html = keys.map(function (k) {
        return items[k] || '<span class="tr-chip tr-chip-skel" aria-hidden="true">' +
          '<span class="tr-skel tr-skel-label"></span>' +
          '<span class="tr-skel tr-skel-value"></span></span>';
      }).join("");
      var ready = keys.some(function (k) { return items[k]; });
      // Duplicate the group so translateX(-50%) loops seamlessly, TV-ticker style.
      track.innerHTML = '<div class="tr-strip-group">' + html + "</div>" +
        '<div class="tr-strip-group" aria-hidden="true">' + html + "</div>";
      strip.style.setProperty("--tr-dur", Math.max(20, keys.length * 6) + "s");
      strip.classList.toggle("tr-ready", ready);
    }, 500);
  }
  // Some free sources (Yahoo Finance) block browser calls; do not leave
  // shimmering empty cells forever — drop whatever has not loaded in 7s.
  setTimeout(function () { settled = true; renderStrip(); }, 7000);
  // Touch pauses the ticker so rates can be read; resumes shortly after.
  var pauseTimer = null;
  strip.addEventListener("touchstart", function () {
    strip.classList.add("tr-paused"); clearTimeout(pauseTimer);
  }, { passive: true });
  strip.addEventListener("touchend", function () {
    pauseTimer = setTimeout(function () { strip.classList.remove("tr-paused"); }, 2500);
  }, { passive: true });
  // label: small uppercase caption; value: bold figure; opts: {unit, dot, cls, change}
  function chip(label, value, opts) {
    opts = opts || {};
    var change = "";
    if (opts.change != null && !isNaN(opts.change)) {
      var up = opts.change >= 0;
      change = '<span class="tr-change ' + (up ? "tr-up" : "tr-down") + '">' +
        (up ? "▲ " : "▼ ") + Math.abs(opts.change).toFixed(2) + "%</span>";
    }
    return '<span class="tr-chip' + (opts.cls ? " " + opts.cls : "") + '">' +
      '<span class="tr-chip-label">' +
        (opts.dot ? '<span class="tr-dot tr-dot-' + opts.dot + '"></span>' : "") +
        esc(label) + "</span>" +
      '<span class="tr-chip-value">' + esc(value) +
        (opts.unit ? '<span class="tr-unit">' + esc(opts.unit) + "</span>" : "") +
        change + "</span></span>";
  }

  /* Market data: one CDN-cached /api/market call after idle, with
     last-known values from localStorage shown instantly. Previously
     6 third-party APIs (gold, silver, FX, Sensex, Nifty, weather)
     were called from every visitor's phone. */
  var market = null;
  try { market = JSON.parse(localStorage.getItem("tr-market") || "null"); } catch (e) {}
  function applyMarket(d) {
    if (!d) return;
    if (d.gold24) {
      items.gold = chip("Sona 24K", INR(d.gold24), { unit: "/10 gram", dot: "gold", cls: "tr-chip-gold" });
      var g = document.getElementById("tr-gold-24k");
      if (g) {
        g.textContent = INR(d.gold24);
        document.getElementById("tr-gold-22k").textContent = INR(d.gold22);
        document.getElementById("tr-gold-18k").textContent = INR(d.gold18);
      }
    }
    if (d.silverKg) {
      items.silver = chip("Chandi", INR(d.silverKg), { unit: "/kg", dot: "silver", cls: "tr-chip-silver" });
      var sc = document.getElementById("tr-silver-kg");
      if (sc) sc.textContent = INR(d.silverKg);
    }
    if (d.sensex) items.sensex = chip("Sensex", Math.round(d.sensex.price).toLocaleString("en-IN"), { dot: "market", change: d.sensex.change });
    if (d.nifty) items.nifty = chip("Nifty", Math.round(d.nifty.price).toLocaleString("en-IN"), { dot: "market", change: d.nifty.change });
    if (d.usdInr) items.usd = chip("Dollar (USD)", "\u20B9" + Number(d.usdInr).toFixed(2), { dot: "market" });
    if (d.weather) items.weather = chip("Mausam \u00B7 " + d.weather.city, d.weather.temp + "\u00B0C", { unit: WMO[d.weather.code] || "" });
    var stamp = document.getElementById("tr-market-updated");
    if (stamp && d.updatedAt) {
      stamp.textContent = "Updated " + new Date(d.updatedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) + " IST";
    }
    renderStrip();
  }
  var WMO = { 0: "Saaf aasman", 1: "Halke badal", 2: "Badal", 3: "Ghare badal", 45: "Kohra", 48: "Kohra", 51: "Halki boonda-baandi", 53: "Boonda-baandi", 55: "Boonda-baandi", 61: "Halki baarish", 63: "Baarish", 65: "Tez baarish", 71: "Barf", 80: "Baarish ke jhonke", 81: "Baarish", 82: "Tez baarish", 95: "Aandhi-baarish" };
  if (market) applyMarket(market);
  function loadMarket() {
    fetch("/api/market").then(function (r) { return r.json(); }).then(function (d) {
      if (!d || (!d.gold24 && !d.silverKg)) return;
      market = d;
      try { localStorage.setItem("tr-market", JSON.stringify(d)); } catch (e) {}
      applyMarket(d);
    }).catch(function () {});
  }
  if (window.requestIdleCallback) requestIdleCallback(loadMarket, { timeout: 3000 });
  else setTimeout(loadMarket, 800);

  /* ---------- Homepage: gold card + rashifal + newsletter ---------- */
  var main = document.querySelector("main");
  var isHome = /(^|\/)index\.html$/.test(location.pathname) || location.pathname === "/";
  if (main && isHome) {
    var today = new Date().toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
    var block = document.createElement("section");
    block.className = "tr-home-widgets";
    block.innerHTML =
      '<div class="tr-card tr-gold-card">' +
        '<div class="tr-gold-head">' +
          "<h2>Aaj Ka Sona-Chandi Bhav</h2>" +
          '<p class="tr-card-date">' + esc(today) + " · Antarrashtriya spot bhav, rupaye mein</p>" +
        "</div>" +
        '<div class="tr-gold-body">' +
        '<table class="tr-rate-table">' +
        "<thead><tr><th>Dhaatu</th><th>Bhav</th></tr></thead><tbody>" +
        '<tr><td class="tr-rate-name"><span class="tr-dot tr-dot-gold"></span>Sona 24K' +
          '<span class="tr-rate-sub">99.9% shudh · 10 gram</span></td>' +
          '<td class="tr-rate-value" id="tr-gold-24k">…</td></tr>' +
        '<tr><td class="tr-rate-name"><span class="tr-dot tr-dot-gold"></span>Sona 22K' +
          '<span class="tr-rate-sub">91.6% shudh · 10 gram</span></td>' +
          '<td class="tr-rate-value" id="tr-gold-22k">…</td></tr>' +
        '<tr><td class="tr-rate-name"><span class="tr-dot tr-dot-gold"></span>Sona 18K' +
          '<span class="tr-rate-sub">75% shudh · 10 gram</span></td>' +
          '<td class="tr-rate-value" id="tr-gold-18k">…</td></tr>' +
        '<tr><td class="tr-rate-name"><span class="tr-dot tr-dot-silver"></span>Chandi' +
          '<span class="tr-rate-sub">999 shudh · 1 kilogram</span></td>' +
          '<td class="tr-rate-value" id="tr-silver-kg">…</td></tr>' +
        "</tbody></table>" +
        '<p class="tr-note">Ye sanketik (indicative) bhav hai. Kharidne se pehle apne sheher ke jeweller ka rate zaroor check karein — GST aur making charges alag lagte hain.</p>' +
        "</div>" +
      "</div>" +
      '<div class="tr-card tr-rashifal-card">' +
        "<h2>Aaj Ka Rashifal</h2>" +
        '<p class="tr-card-date">' + esc(today) + "</p>" +
        '<div class="tr-rashi-grid" id="tr-rashi-grid"></div>' +
        '<p class="tr-rashi-text" id="tr-rashi-text">Apni rashi chunein.</p>' +
      "</div>" +
      '<div class="tr-card tr-newsletter-card">' +
        "<h2>The Reports Newsletter</h2>" +
        "<p>Roz ki sabse badi khabrein seedha apne email par paayein. Free hai, spam nahi bhejte.</p>" +
        '<form id="tr-newsletter-form">' +
          '<input type="email" required placeholder="Aapka email" aria-label="Email address">' +
          '<button type="submit">Subscribe Karein</button>' +
        "</form>" +
        '<p class="tr-note" id="tr-newsletter-msg"></p>' +
      "</div>";
    main.appendChild(block);
    if (market) applyMarket(market);

    // Rashifal: deterministic daily text per sign (same for all readers that day)
    var signs = ["Mesh", "Vrishabh", "Mithun", "Kark", "Singh", "Kanya", "Tula", "Vrishchik", "Dhanu", "Makar", "Kumbh", "Meen"];
    var lines = [
      "Aaj ka din naye kaam ki shuruaat ke liye shubh hai. Paiso ke mamle mein soch-samajh kar faisla lein.",
      "Parivaar ke saath samay bitane ka mauka milega. Sehat par dhyaan dein, paani zyada piyein.",
      "Kaam mein mehnat rang layegi. Kisi purane dost se mulaqat ho sakti hai.",
      "Aaj kharch par control rakhein. Shaam tak koi achhi khabar mil sakti hai.",
      "Atmavishwas ke saath aage badhein. Virodhi shaant rahenge, din aapke paksh mein hai.",
      "Padhai aur naukri mein pragati ke yog hain. Bado ka aashirwad milega.",
      "Sajhedaari ke kaam mein laabh hoga. Vaani par sanyam rakhein.",
      "Ruke hue kaam pure honge. Yatra ke yog ban rahe hain, saaman sambhal kar rakhein.",
      "Dhan laabh ke sanket hain. Kisi ki madad karne se man ko shanti milegi.",
      "Mehnat ka phal milega, dhairya rakhein. Sehat mein sudhaar hoga.",
      "Naye vichaar aayenge, unpar amal karein. Dostoon ke saath samay achha bitega.",
      "Man shaant rahega. Kala aur sangeet mein ruchi badhegi, din sukhad rahega."
    ];
    var daySeed = Math.floor(Date.now() / 86400000);
    var grid = document.getElementById("tr-rashi-grid");
    var text = document.getElementById("tr-rashi-text");
    signs.forEach(function (sign, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = sign;
      b.addEventListener("click", function () {
        grid.querySelectorAll("button").forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active");
        text.textContent = sign + ": " + lines[(daySeed + i) % lines.length];
      });
      grid.appendChild(b);
    });

    var form = document.getElementById("tr-newsletter-form");
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var email = form.querySelector("input").value.trim();
      var msg = document.getElementById("tr-newsletter-msg");
      msg.textContent = "Dhanyavaad! Subscribe karne ke liye email app khul raha hai — bas Send dabayein.";
      location.href = "mailto:editor@thereports.co.in?subject=" +
        encodeURIComponent("Newsletter Subscribe") + "&body=" +
        encodeURIComponent("Mujhe The Reports ka newsletter chahiye. Mera email: " + email);
    });
  }

  /* ---------- Breaking News band: auto-scroll like a TV news ticker ---------- */
  var tickerItems = document.getElementById("ticker-items");
  if (tickerItems) {
    var tickerBand = tickerItems.closest(".ticker");
    var makeTicker = function () {
      if (tickerItems.querySelector(".tr-ticker-track")) return;
      var links = tickerItems.querySelectorAll("a");
      if (!links.length) return;
      var group = '<div class="tr-ticker-group">' + tickerItems.innerHTML + "</div>";
      tickerItems.innerHTML = '<div class="tr-ticker-track">' + group +
        group.replace('class="tr-ticker-group"', 'class="tr-ticker-group" aria-hidden="true"') + "</div>";
      // Speed scales with headline count so it never races or crawls.
      tickerItems.style.setProperty("--tr-ticker-dur", Math.max(30, links.length * 9) + "s");
    };
    makeTicker();
    // site.js fills headlines after fetching stories; watch for that (and re-renders).
    new MutationObserver(makeTicker).observe(tickerItems, { childList: true });
    if (tickerBand) {
      var tPause = null;
      tickerBand.addEventListener("touchstart", function () {
        tickerBand.classList.add("tr-paused"); clearTimeout(tPause);
      }, { passive: true });
      tickerBand.addEventListener("touchend", function () {
        tPause = setTimeout(function () { tickerBand.classList.remove("tr-paused"); }, 2500);
      }, { passive: true });
    }
  }

  /* ---------- Article tools: reading time + font size ---------- */
  function initArticleTools() {
  var articleBody = document.querySelector(".article-body, article .body, #article-body, #article-root .body, #article-root p");
  if (articleBody && articleBody.textContent.trim().length > 200 && !document.querySelector(".tr-article-tools")) {
    articleBody = articleBody.closest("#article-root") || articleBody;
    var words = articleBody.textContent.trim().split(/\s+/).length;
    var mins = Math.max(1, Math.round(words / 200));
    var tools = document.createElement("div");
    tools.className = "tr-article-tools";
    tools.innerHTML = "<span>" + mins + " minute mein padhein</span>" +
      '<span class="tr-font-btns"><button type="button" data-f="-1" aria-label="Font chhota">A-</button>' +
      '<button type="button" data-f="1" aria-label="Font bada">A+</button></span>';
    articleBody.parentNode.insertBefore(tools, articleBody);
    var size = 100;
    try { size = parseInt(localStorage.getItem("tr-font") || "100", 10) || 100; } catch (e) {}
    articleBody.style.fontSize = size + "%";
    tools.addEventListener("click", function (ev) {
      var btn = ev.target.closest("button[data-f]");
      if (!btn) return;
      size = Math.min(140, Math.max(85, size + parseInt(btn.dataset.f, 10) * 10));
      articleBody.style.fontSize = size + "%";
      try { localStorage.setItem("tr-font", String(size)); } catch (e) {}
    });
    return true;
  }
  return false;
  }
  if (!initArticleTools()) {
    var tries = 0;
    var iv = setInterval(function () {
      if (initArticleTools() || ++tries > 20) clearInterval(iv);
    }, 500);
  }
})();
