/* The Reports — Hindi / English toggle.
   Clean EN | हिंदी switch in the topbar (or masthead on static pages),
   powered by the free Google Translate widget. The Google banner and
   gadget are hidden; only our own toggle shows. The reader's choice is
   remembered in a cookie + localStorage, so it carries across pages. */
(function () {
  "use strict";
  if (/admin\.html/.test(location.pathname)) return;

  var KEY = "tr-lang";

  function cookieLang() {
    var m = document.cookie.match(/(?:^|;\s*)googtrans=\/en\/(hi|en)/);
    return m ? m[1] : null;
  }
  function savedLang() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function currentLang() {
    return cookieLang() || savedLang() || "en";
  }
  function setCookie(lang) {
    var value = "/en/" + lang;
    var expires = "; expires=" + new Date(Date.now() + 365 * 864e5).toUTCString();
    document.cookie = "googtrans=" + value + expires + "; path=/";
    var host = location.hostname;
    if (host.indexOf(".") > -1) {
      document.cookie = "googtrans=" + value + expires + "; path=/; domain=" + host;
      document.cookie = "googtrans=" + value + expires + "; path=/; domain=." + host.replace(/^www\./, "");
    }
  }
  function save(lang) {
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    setCookie(lang);
  }

  /* Hide Google's banner/gadget; keep the page from shifting down. */
  var style = document.createElement("style");
  style.textContent =
    ".goog-te-banner-frame,.goog-te-gadget,.goog-te-balloon-frame,#google_translate_element{display:none!important}" +
    "body{top:0!important;position:static!important}" +
    ".goog-text-highlight{background:none!important;box-shadow:none!important}" +
    ".tr-lang-toggle{display:inline-flex;align-items:center;border:1px solid #141414;border-radius:999px;overflow:hidden;font:700 12px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;line-height:1}" +
    ".tr-lang-toggle button{appearance:none;border:0;background:transparent;color:#141414;padding:7px 12px;min-height:30px;cursor:pointer;font:inherit;letter-spacing:.02em}" +
    ".tr-lang-toggle button[aria-pressed='true']{background:#9c1c1c;color:#fff}" +
    ".tr-lang-toggle button:focus-visible{outline:2px solid #9c1c1c;outline-offset:1px}" +
    ".masthead .tr-lang-toggle{margin-top:12px}" +
    "@media(max-width:720px){.tr-lang-toggle button{padding:8px 13px;min-height:34px}}";
  document.head.appendChild(style);

  /* Hidden Google Translate element. */
  var holder = document.createElement("div");
  holder.id = "google_translate_element";
  holder.setAttribute("aria-hidden", "true");
  document.body.appendChild(holder);

  window.googleTranslateElementInit = function () {
    if (!window.google || !google.translate) return;
    new google.translate.TranslateElement({
      pageLanguage: "en",
      includedLanguages: "en,hi",
      autoDisplay: false
    }, "google_translate_element");
  };
  var scriptLoaded = false;
  function loadTranslateScript() {
    if (scriptLoaded) return;
    scriptLoaded = true;
    var script = document.createElement("script");
    script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    script.async = true;
    document.head.appendChild(script);
  }
  if (currentLang() === "hi") loadTranslateScript();

  function applyViaWidget(lang, tries) {
    var select = document.querySelector(".goog-te-combo");
    if (select) {
      select.value = lang;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }
    if (tries > 0) {
      setTimeout(function () { applyViaWidget(lang, tries - 1); }, 300);
      return true;
    }
    return false;
  }

  function choose(lang) {
    if (lang === currentLang() && cookieLang() === lang) return;
    save(lang);
    paint(lang);
    if (lang === "en") {
      /* Returning to the original language is cleanest with a reload. */
      location.reload();
      return;
    }
    loadTranslateScript();
    if (!applyViaWidget(lang, 20)) location.reload();
  }

  var buttons = {};
  function paint(lang) {
    ["en", "hi"].forEach(function (code) {
      if (buttons[code]) buttons[code].setAttribute("aria-pressed", code === lang ? "true" : "false");
    });
  }

  function buildToggle() {
    var wrap = document.createElement("span");
    wrap.className = "tr-lang-toggle notranslate";
    wrap.setAttribute("role", "group");
    wrap.setAttribute("aria-label", "Language / भाषा");
    [["en", "EN", "Read in English"], ["hi", "हिंदी", "हिंदी में पढ़ें"]].forEach(function (item) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = item[1];
      btn.title = item[2];
      btn.setAttribute("aria-label", item[2]);
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", function () { choose(item[0]); });
      buttons[item[0]] = btn;
      wrap.appendChild(btn);
    });
    return wrap;
  }

  var toggle = buildToggle();
  var topbar = document.querySelector(".topbar .wrap");
  var masthead = document.querySelector(".masthead");
  if (topbar) topbar.appendChild(toggle);
  else if (masthead) masthead.appendChild(toggle);
  else document.body.insertBefore(toggle, document.body.firstChild);

  paint(currentLang());

  /* If Hindi was chosen earlier but the cookie was cleared, restore it. */
  if (savedLang() === "hi" && cookieLang() !== "hi") {
    setCookie("hi");
    applyViaWidget("hi", 15);
  }
})();
