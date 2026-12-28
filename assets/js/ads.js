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
   Empty-slot collapse (28 Dec night, editor-approved): a slot keeps
   its reserved space while the ad loads, ad-frame.html postMessages
   when a creative renders, and a slot with no fill collapses instead
   of leaving a blank white gap. A late fill re-opens its slot; a
   filled slot is NEVER hidden afterwards, in any scroll pattern.
   28 Dec late night: filled display slots were collapsing and never
   returning on scroll-up (fill detection missed about:blank/srcdoc
   banner creatives; fixed in ad-frame.html). Here: the no-fill wait
   is longer (9s after frame load), and a slot that collapsed
   unfilled re-expands and re-requests when scrolled back into view,
   max 3 retries per page view with a 15s cooldown, so a reader who
   scrolls down and back up sees the ad again without thrashing or
   inflating impressions. */
(function () {
  "use strict";
  var slotSeq = 0;
  var watched = {}; /* token -> slot */
  var MAX_RETRIES = 3, RETRY_COOLDOWN_MS = 15000;
  var NO_FILL_WAIT_MS = 9000, NO_LOAD_WAIT_MS = 12000;
  function expand(slot) {
    slot.classList.remove("ad-collapsed");
    slot.style.height = ""; slot.style.marginTop = ""; slot.style.marginBottom = "";
    slot.style.opacity = ""; slot.style.transition = "";
  }
  function collapse(slot) {
    if (slot.classList.contains("ad-collapsed") || slot.dataset.adFilled) return;
    var h = slot.offsetHeight;
    if (!h) { slot.classList.add("ad-collapsed"); return; }
    slot.style.height = h + "px";
    slot.style.transition = "height .35s ease, margin .35s ease, opacity .3s ease";
    void slot.offsetHeight; /* reflow so the transition runs */
    slot.style.height = "0px"; slot.style.marginTop = "0px";
    slot.style.marginBottom = "0px"; slot.style.opacity = "0";
    setTimeout(function () {
      /* Re-check: a fill may have arrived during the transition. */
      if (slot.dataset.adFilled) { expand(slot); return; }
      slot.classList.add("ad-collapsed");
      slot.style.height = ""; slot.style.marginTop = ""; slot.style.marginBottom = "";
      slot.style.opacity = ""; slot.style.transition = "";
    }, 400);
  }
  /* One watch per load attempt. Filled state lives on the slot
     dataset so a filled slot can never be collapsed by a stale
     timer from an earlier attempt. */
  function watchSlot(slot, frame) {
    var token = "s" + (++slotSeq);
    watched[token] = slot;
    frame.dataset.adToken = token;
    slot.dataset.adAttemptAt = String(Date.now());
    var done = false;
    function maybeCollapse() {
      if (done || slot.dataset.adFilled) return;
      done = true; collapse(slot);
    }
    frame.addEventListener("load", function () { setTimeout(maybeCollapse, NO_FILL_WAIT_MS); });
    setTimeout(maybeCollapse, NO_LOAD_WAIT_MS);
    return token;
  }
  window.addEventListener("message", function (e) {
    if (e.origin !== window.location.origin) return;
    var d = e.data;
    if (!d || d.type !== "tr-ad-filled" || !watched[d.token]) return;
    var slot = watched[d.token];
    slot.dataset.adFilled = "1"; /* permanent: never collapse again */
    expand(slot);
  });
  function frameSrc(slot, token) {
    if (slot.dataset.adNative) {
      return "/ad-frame.html?native=" + encodeURIComponent(slot.dataset.adNative) +
        "&slot=" + encodeURIComponent(token);
    }
    var w = parseInt(slot.dataset.adW, 10), h = parseInt(slot.dataset.adH, 10), key = slot.dataset.adKey;
    if (slot.dataset.adKeyMobile && !window.matchMedia("(min-width:768px)").matches) {
      key = slot.dataset.adKeyMobile; w = 320; h = 50;
    }
    return "/ad-frame.html?key=" + encodeURIComponent(key) + "&w=" + w + "&h=" + h +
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
      var w = parseInt(slot.dataset.adW, 10), h = parseInt(slot.dataset.adH, 10);
      if (slot.dataset.adKeyMobile && !window.matchMedia("(min-width:768px)").matches) { w = 320; h = 50; }
      f.width = w; f.height = h;
      f.style.cssText = "border:0;width:" + w + "px;max-width:100%;height:auto;aspect-ratio:" + w + "/" + h + ";display:block;margin:0 auto";
    }
    f.src = frameSrc(slot, watchSlot(slot, f));
    return f;
  }
  function loadSlot(slot) {
    if (!slot || slot.dataset.adLoaded) return;
    slot.dataset.adLoaded = "1";
    var min = parseInt(slot.dataset.adMin || "0", 10);
    if (min && !window.matchMedia("(min-width:" + min + "px)").matches) { slot.style.display = "none"; return; }
    if (!slot.dataset.adNative && !slot.dataset.adKey) return;
    slot.appendChild(buildFrame(slot));
    observeForRetry(slot);
  }
  /* Collapsed-unfilled slot scrolled back into view: re-expand and
     re-request, a few times at most, with cooldown. Filled slots
     are left completely alone — the ad stays put. */
  var retryIO = null;
  function observeForRetry(slot) {
    if (!("IntersectionObserver" in window) || !slot.parentNode) return;
    if (!retryIO) {
      retryIO = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) maybeRetry(e.target._adSlot); });
      }, { threshold: 0 });
    }
    /* A collapsed slot is display:none, so it can never intersect.
       Watch a 1px sentinel parked where the slot sits instead. */
    var sentinel = document.createElement("div");
    sentinel.style.cssText = "height:1px;margin:0;padding:0;overflow:hidden";
    sentinel.setAttribute("aria-hidden", "true");
    sentinel._adSlot = slot;
    slot._adSentinel = sentinel;
    slot.parentNode.insertBefore(sentinel, slot);
    retryIO.observe(sentinel);
  }
  function maybeRetry(slot) {
    if (slot.dataset.adFilled) return;
    if (!slot.classList.contains("ad-collapsed")) return;
    var retries = parseInt(slot.dataset.adRetries || "0", 10);
    if (retries >= MAX_RETRIES) return;
    var last = parseInt(slot.dataset.adAttemptAt || "0", 10);
    var wait = RETRY_COOLDOWN_MS - (Date.now() - last);
    if (wait > 0) {
      /* Scrolled back during cooldown: re-check once it expires,
         but only retry if the slot is still on screen then. */
      if (!slot._adRetryTimer) {
        slot._adRetryTimer = setTimeout(function () {
          slot._adRetryTimer = null;
          var s = slot._adSentinel;
          if (!s) return;
          var r = s.getBoundingClientRect();
          if (r.bottom > 0 && r.top < window.innerHeight) maybeRetry(slot);
        }, wait + 100);
      }
      return;
    }
    slot.dataset.adRetries = String(retries + 1);
    expand(slot);
    var old = slot.querySelector("iframe");
    var fresh = buildFrame(slot);
    if (old) slot.replaceChild(fresh, old); else slot.appendChild(fresh);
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
