/* Lazy Adsterra: units load near viewport, after DOM ready.
   Every unit (banner AND native) loads inside a sandboxed
   /ad-frame.html iframe. 28 Dec 2026: pages auto-redirected to
   ipee.here with no click — the native script used to run directly
   in the page and banner frames were unsandboxed same-origin, so ad
   code could navigate the top window. Sandbox has NO
   allow-top-navigation, so ad code cannot redirect the news page;
   allow-same-origin + allow-popups(-to-escape-sandbox) restore fill
   and normal ad clicks. Same keys/sizes/slots; still no
   popunder/social bar unit.
   Permanent slots (28 Dec late night, editor direction): ad space
   is reserved space and NEVER collapses or disappears — "agar
   wahan space hai ad ka toh let it be, wahan ad aane do." This
   supersedes the brief empty-slot collapse (PR #105/#106). A slot
   that does not fill keeps its space and label and re-requests an
   ad every 40s while the tab is visible; a filled slot is left
   completely alone and never hidden, in any scroll pattern.
   ad-frame.html postMessages when a creative renders so retries
   stop once filled.
   Width-gated slots (skyscraper 160x600, footer 468x60) used to be
   display:none'd below their data-ad-min width — on phones they
   rendered on first paint, then vanished and never returned
   (28 Dec night). They are permanent too: below the gate they load
   their mobile unit (data-ad-key-mobile/-w-mobile/-h-mobile)
   instead of hiding. No slot is ever removed at any width. */
(function () {
  "use strict";
  var slotSeq = 0;
  var watched = {}; /* token -> slot */
  var RETRY_MS = 40000; /* unfilled slots re-request every 40s */
  /* One watch per load attempt. Filled state lives on the slot
     dataset; once filled, retries stop and the ad stays put. */
  function watchSlot(slot, frame) {
    var token = "s" + (++slotSeq);
    watched[token] = slot;
    frame.dataset.adToken = token;
    slot.dataset.adAttemptAt = String(Date.now());
    return token;
  }
  window.addEventListener("message", function (e) {
    if (e.origin !== window.location.origin) return;
    var d = e.data;
    if (!d || d.type !== "tr-ad-filled" || !watched[d.token]) return;
    var slot = watched[d.token];
    slot.dataset.adFilled = "1"; /* permanent: never retry/hide again */
  });
  /* Effective unit for this viewport. A slot with a mobile unit
     swaps to it below its data-ad-min gate (or 768px when no gate);
     it is never hidden for being narrow. */
  function unitFor(slot) {
    var u = { key: slot.dataset.adKey,
      w: parseInt(slot.dataset.adW, 10), h: parseInt(slot.dataset.adH, 10) };
    if (slot.dataset.adKeyMobile) {
      var gate = parseInt(slot.dataset.adMin || "768", 10);
      if (!window.matchMedia("(min-width:" + gate + "px)").matches) {
        u.key = slot.dataset.adKeyMobile;
        u.w = parseInt(slot.dataset.adWMobile || "320", 10);
        u.h = parseInt(slot.dataset.adHMobile || "50", 10);
      }
    }
    return u;
  }
  function frameSrc(slot, token) {
    if (slot.dataset.adNative) {
      return "/ad-frame.html?native=" + encodeURIComponent(slot.dataset.adNative) +
        "&slot=" + encodeURIComponent(token);
    }
    var u = unitFor(slot);
    return "/ad-frame.html?key=" + encodeURIComponent(u.key) + "&w=" + u.w + "&h=" + u.h +
      "&slot=" + encodeURIComponent(token);
  }
  function buildFrame(slot) {
    var f = document.createElement("iframe");
    f.title = "Advertisement";
    f.setAttribute("scrolling", "no"); f.setAttribute("frameborder", "0");
    f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");
    f.loading = "eager";
    if (slot.dataset.adNative) {
      f.style.cssText = "border:0;width:100%;height:340px;max-width:100%;display:block;margin:0 auto";
    } else {
      var u = unitFor(slot), w = u.w, h = u.h;
      f.width = w; f.height = h;
      f.style.cssText = "border:0;width:" + w + "px;max-width:100%;height:auto;aspect-ratio:" + w + "/" + h + ";display:block;margin:0 auto";
    }
    f.src = frameSrc(slot, watchSlot(slot, f));
    return f;
  }
  function loadSlot(slot) {
    if (!slot || slot.dataset.adLoaded) return;
    slot.dataset.adLoaded = "1";
    if (!slot.dataset.adNative && !slot.dataset.adKey) return;
    slot.appendChild(buildFrame(slot));
    scheduleRetry(slot);
  }
  /* Unfilled slot: keep the reserved space and re-request every
     RETRY_MS while the page is open and the tab is visible.
     Filled slots are never re-requested or touched. */
  function scheduleRetry(slot) {
    if (slot._adRetryInterval) return;
    slot._adRetryInterval = setInterval(function () {
      if (slot.dataset.adFilled || document.hidden) return;
      var last = parseInt(slot.dataset.adAttemptAt || "0", 10);
      if (Date.now() - last < RETRY_MS) return;
      var old = slot.querySelector("iframe");
      var fresh = buildFrame(slot);
      if (old) slot.replaceChild(fresh, old); else slot.appendChild(fresh);
    }, 5000);
  }
  window.TheReportsAds = { loadSlot: loadSlot, loadNative: function (slot) { loadSlot(slot); } };
  function init() {
    var slots = document.querySelectorAll(".ad-slot[data-ad-key],.ad-slot[data-ad-native]");
    if (!("IntersectionObserver" in window)) { slots.forEach(loadSlot); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); loadSlot(e.target); } });
    }, { rootMargin: "1500px 0px" });
    slots.forEach(function (s, i) { if (i < 2) loadSlot(s); else io.observe(s); });
    /* Safety net: if the observer never fires for a slot already on
       screen (hidden-then-shown layouts), load visible slots anyway. */
    setTimeout(function () {
      slots.forEach(function (s) {
        if (s.dataset.adLoaded) return;
        var r = s.getBoundingClientRect();
        if (r.bottom > -1500 && r.top < window.innerHeight + 1500) loadSlot(s);
      });
    }, 1500);
  }
  /* Start at DOMContentLoaded, not full window load and with no idle
     delay: waiting meant short visits never requested an ad and the
     top slot sat blank. IntersectionObserver still gates each slot. */
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else init();
})();
