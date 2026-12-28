/* Lazy Adsterra: units load near viewport, after DOM ready.
   Banner units load in a same-origin /ad-frame.html iframe so the ad
   script sees a real thereports.co.in URL + page referrer. The old
   iframe-srcdoc version gave it location "about:srcdoc" and counted
   impressions collapsed 795/day -> single digits (23-24 Dec 2026).
   Same keys/sizes as before; no popunder/social bar. */
(function () {
  "use strict";
  function loadSlot(slot) {
    if (!slot || slot.dataset.adLoaded) return;
    slot.dataset.adLoaded = "1";
    var min = parseInt(slot.dataset.adMin || "0", 10);
    if (min && !window.matchMedia("(min-width:" + min + "px)").matches) { slot.style.display = "none"; return; }
    if (slot.dataset.adNative) {
      var box = document.createElement("div");
      box.id = "container-" + slot.dataset.adNative;
      var s = document.createElement("script");
      s.async = true; s.setAttribute("fetchpriority", "low"); s.setAttribute("data-cfasync", "false");
      s.src = "https://bauval.org/21/" + slot.dataset.adNative;
      slot.appendChild(box); slot.appendChild(s);
      return;
    }
    var w = parseInt(slot.dataset.adW, 10), h = parseInt(slot.dataset.adH, 10), key = slot.dataset.adKey;
    if (slot.dataset.adKeyMobile && !window.matchMedia("(min-width:768px)").matches) {
      key = slot.dataset.adKeyMobile; w = 320; h = 50;
    }
    if (!key || !w || !h) return;
    var f = document.createElement("iframe");
    f.width = w; f.height = h; f.title = "Advertisement";
    f.setAttribute("scrolling", "no"); f.setAttribute("frameborder", "0");
    f.style.cssText = "border:0;max-width:100%;height:auto;aspect-ratio:" + w + "/" + h + ";display:block;margin:0 auto";
    f.src = "/ad-frame.html?key=" + encodeURIComponent(key) + "&w=" + w + "&h=" + h;
    slot.appendChild(f);
  }
  window.TheReportsAds = { loadSlot: loadSlot, loadNative: function (slot) { loadSlot(slot); } };
  function init() {
    var slots = document.querySelectorAll(".ad-slot[data-ad-key],.ad-slot[data-ad-native]");
    if (!("IntersectionObserver" in window)) { slots.forEach(loadSlot); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); loadSlot(e.target); } });
    }, { rootMargin: "800px 0px" });
    slots.forEach(function (s) { io.observe(s); });
    /* Safety net: if the observer never fires for a slot already on
       screen (hidden-then-shown layouts), load visible slots anyway. */
    setTimeout(function () {
      slots.forEach(function (s) {
        if (s.dataset.adLoaded) return;
        var r = s.getBoundingClientRect();
        if (r.bottom > -800 && r.top < window.innerHeight + 800) loadSlot(s);
      });
    }, 4000);
  }
  function idle(fn) {
    if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 800 });
    else setTimeout(fn, 300);
  }
  /* Start at DOMContentLoaded, not full window load: waiting for every
     image meant short visits never requested an ad at all. */
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { idle(init); }, { once: true });
  } else idle(init);
})();
