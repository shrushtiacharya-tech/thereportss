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

  /* ---------- Market + weather strip ---------- */
  var header = document.querySelector("header");
  var strip = document.createElement("div");
  strip.className = "tr-strip";
  strip.setAttribute("aria-label", "Gold silver rate, share bazaar aur mausam");
  strip.innerHTML = '<div class="wrap tr-strip-inner"><span class="tr-strip-loading">Sona-Chandi bhav load ho raha hai…</span></div>';
  if (header && header.parentNode) header.parentNode.insertBefore(strip, header.nextSibling);
  var inner = strip.querySelector(".tr-strip-inner");
  var items = {};
  var order = ["gold", "silver", "sensex", "nifty", "usd", "weather"];
  function renderStrip() {
    var html = order.filter(function (k) { return items[k]; })
      .map(function (k) { return items[k]; }).join('<span class="tr-sep">•</span>');
    if (html) inner.innerHTML = html;
  }
  function chip(label, value, cls) {
    return '<span class="tr-chip"><strong>' + esc(label) + '</strong> <span class="' + (cls || "") + '">' + esc(value) + "</span></span>";
  }
  function pct(v) {
    if (v == null || isNaN(v)) return "";
    return (v >= 0 ? " ▲" : " ▼") + Math.abs(v).toFixed(2) + "%";
  }

  var usdInr = null, goldUsd = null, silverUsd = null;
  function renderMetals() {
    if (!usdInr) return;
    if (goldUsd) {
      var per10g = (goldUsd / 31.1034768) * 10 * usdInr;
      items.gold = chip("Sona (24K spot)", INR(per10g) + "/10g");
      var card = document.getElementById("tr-gold-24k");
      if (card) {
        document.getElementById("tr-gold-24k").textContent = INR(per10g);
        document.getElementById("tr-gold-22k").textContent = INR(per10g * 0.9167);
        document.getElementById("tr-gold-18k").textContent = INR(per10g * 0.75);
      }
    }
    if (silverUsd) {
      var perKg = (silverUsd / 31.1034768) * 1000 * usdInr;
      items.silver = chip("Chandi", INR(perKg) + "/kg");
      var sc = document.getElementById("tr-silver-kg");
      if (sc) sc.textContent = INR(perKg);
    }
    renderStrip();
  }
  fetch("https://open.er-api.com/v6/latest/USD").then(function (r) { return r.json(); })
    .then(function (d) {
      usdInr = d && d.rates && d.rates.INR;
      if (usdInr) items.usd = chip("Dollar", "₹" + usdInr.toFixed(2));
      renderMetals(); renderStrip();
    }).catch(function () {});
  fetch("https://api.gold-api.com/price/XAU").then(function (r) { return r.json(); })
    .then(function (d) { goldUsd = d && d.price; renderMetals(); }).catch(function () {});
  fetch("https://api.gold-api.com/price/XAG").then(function (r) { return r.json(); })
    .then(function (d) { silverUsd = d && d.price; renderMetals(); }).catch(function () {});

  function indexQuote(symbol, key, label) {
    fetch("https://query1.finance.yahoo.com/v8/finance/chart/" + encodeURIComponent(symbol) + "?interval=1d&range=1d")
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var m = d && d.chart && d.chart.result && d.chart.result[0] && d.chart.result[0].meta;
        if (!m || !m.regularMarketPrice) return;
        var chg = m.regularMarketChangePercent;
        if (chg == null && m.chartPreviousClose) {
          chg = ((m.regularMarketPrice - m.chartPreviousClose) / m.chartPreviousClose) * 100;
        }
        items[key] = chip(label,
          Math.round(m.regularMarketPrice).toLocaleString("en-IN") + pct(chg),
          chg >= 0 ? "tr-up" : "tr-down");
        renderStrip();
      }).catch(function () {});
  }
  indexQuote("^BSESN", "sensex", "Sensex");
  indexQuote("^NSEI", "nifty", "Nifty");

  // Weather: Indore by default (MP readers), reader can allow location.
  var WMO = { 0: "Saaf aasman", 1: "Halke badal", 2: "Badal", 3: "Ghare badal", 45: "Kohra", 48: "Kohra", 51: "Halki boonda-baandi", 53: "Boonda-baandi", 55: "Boonda-baandi", 61: "Halki baarish", 63: "Baarish", 65: "Tez baarish", 71: "Barf", 80: "Baarish ke jhonke", 81: "Baarish", 82: "Tez baarish", 95: "Aandhi-baarish" };
  function weather(lat, lon, city) {
    fetch("https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon + "&current=temperature_2m,weather_code&timezone=Asia%2FKolkata")
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !d.current) return;
        var t = Math.round(d.current.temperature_2m);
        var desc = WMO[d.current.weather_code] || "";
        items.weather = chip("Mausam " + city, t + "°C " + desc);
        renderStrip();
      }).catch(function () {});
  }
  weather(22.7196, 75.8577, "Indore");

  /* ---------- Homepage: gold card + rashifal + newsletter ---------- */
  var main = document.querySelector("main");
  var isHome = /(^|\/)index\.html$/.test(location.pathname) || location.pathname === "/";
  if (main && isHome) {
    var today = new Date().toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric" });
    var block = document.createElement("section");
    block.className = "tr-home-widgets";
    block.innerHTML =
      '<div class="tr-card tr-gold-card">' +
        "<h2>Aaj Ka Sona-Chandi Bhav</h2>" +
        '<p class="tr-card-date">' + esc(today) + " · Antarrashtriya spot bhav, rupaye mein</p>" +
        '<table class="tr-rate-table">' +
        '<tr><td>Sona 24K (10 gram)</td><td id="tr-gold-24k">…</td></tr>' +
        '<tr><td>Sona 22K (10 gram)</td><td id="tr-gold-22k">…</td></tr>' +
        '<tr><td>Sona 18K (10 gram)</td><td id="tr-gold-18k">…</td></tr>' +
        '<tr><td>Chandi (1 kg)</td><td id="tr-silver-kg">…</td></tr>' +
        "</table>" +
        '<p class="tr-note">Ye sanketik (indicative) bhav hai. Kharidne se pehle apne sheher ke jeweller ka rate zaroor check karein — GST aur making charges alag lagte hain.</p>' +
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
    renderMetals();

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
