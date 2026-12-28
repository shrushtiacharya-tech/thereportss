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
   popunder/social bar unit.
   Empty-slot collapse (28 Dec night, editor-approved): a slot keeps
   its reserved space while the ad loads (so fill/viewability are
   unaffected), ad-frame.html postMessages when a creative renders,
   and a slot with no fill after a few seconds collapses smoothly
   (label included) instead of leaving a blank white gap. A late
   fill re-opens its slot; a filled slot is never hidden. */
(function () {
  "use strict";
  var slotSeq = 0;
  var watched = {}; /* token -> {slot, filled} */
  function expand(slot) {
    slot.classList.remove("ad-collapsed");
    slot.style.height = ""; slot.style.marginTop = ""; slot.style.marginBottom = "";
    slot.style.opacity = ""; slot.style.transition = "";
  }
  function collapse(slot) {
    if (slot.classList.contains("ad-collapsed")) return;
    var h = slot.offsetHeight;
    if (!h) { slot.classList.add("ad-collapsed"); return; }
    slot.style.height = h + "px";
    slot.style.transition = "height .35s ease, margin .35s ease, opacity .3s ease";
    void slot.offsetHeight; /* reflow so the transition runs */
    slot.style.height = "0px"; slot.style.marginTop = "0px";
    slot.style.marginBottom = "0px"; slot.style.opacity = "0";
    setTimeout(function () {
      slot.classList.add("ad-collapsed");
      slot.style.height = ""; slot.style.marginTop = ""; slot.style.marginBottom = "";
      slot.style.opacity = ""; slot.style.transition = "";
    }, 400);
  }
  function watchSlot(slot, frame) {
    var token = "s" + (++slotSeq);
    watched[token] = { slot: slot, filled: false };
    frame.dataset.adToken = token;
    /* No fill signal within 4.5s of the frame loading: collapse.
       If the frame itself never loads, collapse after 7s anyway.
       A fill message arriving later re-opens the slot. */
    var collapsed = false;
    function maybeCollapse() {
      if (watched[token].filled || collapsed) return;
      collapsed = true; collapse(slot);
    }
    frame.addEventListener("load", function () { setTimeout(maybeCollapse, 4500); });
    setTimeout(maybeCollapse, 7000);
    return token;
  }
  window.addEventListener("message", function (e) {
    if (e.origin !== window.location.origin) return;
    var d = e.data;
    if (!d || d.type !== "tr-ad-filled" || !watched[d.token]) return;
    watched[d.token].filled = true;
    expand(watched[d.token].slot);
  });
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
      nf.loading = "eager";
      nf.src = "/ad-frame.html?native=" + encodeURIComponent(slot.dataset.adNative) +
        "&slot=" + encodeURIComponent(watchSlot(slot, nf));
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
    f.loading = "eager";
    f.src = "/ad-frame.html?key=" + encodeURIComponent(key) + "&w=" + w + "&h=" + h +
      "&slot=" + encodeURIComponent(watchSlot(slot, f));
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
