/* Lazy Adsterra: units load near viewport, after DOM ready.
   Every unit (banner AND native) loads inside a sandboxed
   /ad-frame.html iframe. 28 Dec 2026: pages auto-redirected to
   ipee.here with no click — the native script used to run directly
   in the page and banner frames were unsandboxed same-origin, so ad
   code could navigate the top window. The sandbox has no
   allow-top-navigation and no allow-same-origin, so ad code cannot
   redirect or touch the page. 28 Dec night: slots stayed blank —
   without allow-same-origin the frame is an opaque origin, so
   Adsterra gets no cookies/storage and refuses to fill. Adding
   allow-same-origin restores fill; sandbox still has NO
   allow-top-navigation, so the ad creative (nested cross-origin
   iframe) cannot redirect the news page, and allow-popups +
   allow-popups-to-escape-sandbox keeps normal ad clicks opening
   the advertiser in a new tab. Same keys/sizes/slots; still no
   popunder/social bar unit. */
(function () {
  "use strict";
  function loadSlot(slot) {
    if (!slot || slot.dataset.adLoaded) return;
    slot.dataset.adLoaded = "1";
    var min = parseInt(slot.dataset.adMin || "0", 10);
    if (min && !window.matchMedia("(min-width:" + min + "px)").matches) { slot.style.display = "none"; return; }
    if (slot.dataset.adNative) {
      var nf = document.createElement("iframe");
      nf.title = "Advertisement";
      nf.setAttribute("scrolling", "no"); nf.setAttribute("frameborder", "0");
      nf.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");
      nf.style.cssText = "border:0;width:100%;height:340px;max-width:100%;display:block;margin:0 auto";
      nf.loading = "eager"; nf.src = "/ad-frame.html?native=" + encodeURIComponent(slot.dataset.adNative);
      slot.appendChild(nf);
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
    f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");
    f.style.cssText = "border:0;width:" + w + "px;max-width:100%;height:auto;aspect-ratio:" + w + "/" + h + ";display:block;margin:0 auto";
    f.loading = "eager"; f.src = "/ad-frame.html?key=" + encodeURIComponent(key) + "&w=" + w + "&h=" + h;
    slot.appendChild(f);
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
