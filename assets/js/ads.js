/* Lazy Adsterra: units load after content, near viewport / idle.
   Banner units use an iframe srcdoc so document.write never blocks
   the page parser. Same keys/sizes as before. */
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
    f.srcdoc = "<!doctype html><body style='margin:0;text-align:center'>" +
      "<script>atOptions={'key':'" + key + "','format':'iframe','height':" + h + ",'width':" + w + ",'params':{}};<\/script>" +
      "<script src='https://bauval.org/22/" + key + "'><\/script></body>";
    slot.appendChild(f);
  }
  window.TheReportsAds = { loadSlot: loadSlot, loadNative: function (slot) { loadSlot(slot); } };
  function init() {
    var slots = document.querySelectorAll(".ad-slot[data-ad-key],.ad-slot[data-ad-native]");
    if (!("IntersectionObserver" in window)) { slots.forEach(loadSlot); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); loadSlot(e.target); } });
    }, { rootMargin: "500px 0px" });
    slots.forEach(function (s) { io.observe(s); });
  }
  function idle(fn) {
    if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 2500 });
    else setTimeout(fn, 1200);
  }
  if (document.readyState === "complete") idle(init);
  else window.addEventListener("load", function () { idle(init); }, { once: true });
})();
