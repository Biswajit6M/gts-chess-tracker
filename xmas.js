/* GlobalTechStories holiday theme: gentle snowfall, a small Santa hat and a
   greeting pill. Turns itself on from Dec 18 to Jan 2 (the visitor's own date)
   every year, so no deploy is needed to switch it off. Test any day with ?xmas=1,
   hide with ?xmas=0. Respects reduced motion and pauses when the tab is hidden. */
(function () {
  "use strict";
  var q = location.search, d = new Date(), m = d.getMonth() + 1, day = d.getDate();
  var inSeason = (m === 12 && day >= 18) || (m === 1 && day <= 2);
  if (/[?&]xmas=0\b/.test(q)) return;
  if (!inSeason && !/[?&]xmas=1\b/.test(q)) return;

  var me = document.currentScript;
  var hatSel = (me && me.getAttribute("data-hat")) ||
    ".nav-logo img, .logo img, .gts-logo svg, img[alt*='GlobalTechStories']";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var newYear = (m === 12 && day >= 27) || m === 1;

  var css =
    "#gts-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000}" +
    ".gts-hatwrap{position:relative;display:inline-block;line-height:0;flex:none}" +
    ".gts-hat{position:absolute;pointer-events:none;z-index:3;transform:rotate(-22deg);filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))}" +
    "#gts-xmas{position:fixed;left:14px;bottom:14px;z-index:2147483001;display:flex;align-items:center;gap:8px;" +
    "max-width:calc(100vw - 90px);padding:7px 10px 7px 12px;border-radius:999px;background:rgba(7,13,32,.92);" +
    "border:1px solid rgba(212,148,10,.55);box-shadow:0 4px 18px rgba(0,0,0,.45),0 0 12px rgba(212,148,10,.15);" +
    "color:#F4F7FF;font:600 13px/1.2 'Exo 2','Inter',system-ui,sans-serif;cursor:pointer;transition:opacity .4s,transform .4s}" +
    "#gts-xmas b{color:#F2C14E;font-weight:700}" +
    "#gts-xmas .x{border:0;background:none;color:#9aa6c4;font-size:16px;line-height:1;padding:0 0 0 4px;cursor:pointer}" +
    "#gts-xmas.mini{padding:7px 9px}#gts-xmas.mini .t,#gts-xmas.mini .x{display:none}" +
    "#gts-xmas:focus-visible,#gts-xmas .x:focus-visible{outline:2px solid #F2C14E;outline-offset:2px}" +
    "@media print{#gts-snow,#gts-xmas,.gts-hat{display:none!important}}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  function hatSvg(w) {
    return '<svg class="gts-hat" width="' + w + '" height="' + Math.round(w * 0.9) +
      '" viewBox="0 0 40 36" aria-hidden="true">' +
      '<path d="M6 27 C9 14 17 4 29 5 C33 6 36 10 35 15 C31 11 27 12 25 16 C23 20 26 25 32 27 Z" fill="#C8102E"/>' +
      '<path d="M8 22 C12 13 18 8 26 8" stroke="#E8344F" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>' +
      '<rect x="3" y="25" width="31" height="8" rx="4" fill="#F7F7F7"/>' +
      '<circle cx="34" cy="27.5" r="4.2" fill="#FFFFFF"/></svg>';
  }

  function addHat() {
    var list = document.querySelectorAll(hatSel), el = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].getClientRects().length && list[i].getBoundingClientRect().width > 0) { el = list[i]; break; }
    }
    if (!el || el.closest(".gts-hatwrap") || el.querySelector(".gts-hat")) return;
    var isText = !/^(IMG|SVG|svg|CANVAS|PICTURE)$/.test(el.tagName);
    if (isText) {
      // heading: hang the hat on the first letter without moving the text
      var fs = parseFloat(getComputedStyle(el).fontSize) || 32;
      var tw = Math.max(18, Math.min(40, Math.round(fs * 0.7)));
      var a = document.createElement("span");
      a.setAttribute("aria-hidden", "true");
      a.style.cssText = "position:relative;display:inline-block;width:0;height:0;vertical-align:top";
      a.innerHTML = hatSvg(tw);
      var th = a.firstChild;
      th.style.left = -Math.round(tw * 0.38) + "px";
      th.style.top = -Math.round(tw * 0.42) + "px";
      el.insertBefore(a, el.firstChild);
      return;
    }
    var r = el.getBoundingClientRect();
    var w = Math.max(16, Math.min(34, Math.round((r.height || 32) * 0.72)));
    var wrap = document.createElement("span");
    wrap.className = "gts-hatwrap";
    el.parentNode.insertBefore(wrap, el);
    wrap.appendChild(el);
    wrap.insertAdjacentHTML("beforeend", hatSvg(w));
    var hat = wrap.lastChild;
    hat.style.left = -Math.round(w * 0.32) + "px";
    hat.style.top = -Math.round(w * 0.58) + "px";
  }

  function addGreeting() {
    var key = "gts-xmas-closed-" + (m === 1 ? d.getFullYear() - 1 : d.getFullYear());
    var closed = false;
    try { closed = localStorage.getItem(key) === "1"; } catch (e) {}
    var b = document.createElement("div");
    b.id = "gts-xmas";
    b.setAttribute("role", "button");
    b.setAttribute("tabindex", "0");
    b.setAttribute("aria-label", newYear ? "Happy New Year from GlobalTechStories" : "Merry Christmas from GlobalTechStories");
    b.innerHTML = '<span aria-hidden="true">' + (newYear ? "\u2728" : "\uD83C\uDF84") + '</span>' +
      '<span class="t">' + (newYear ? "<b>Happy New Year</b> from GlobalTechStories" :
        "<b>Merry Christmas</b> from GlobalTechStories") + '</span>' +
      '<button class="x" type="button" aria-label="Make smaller">\u00D7</button>';
    if (closed) b.classList.add("mini");
    document.body.appendChild(b);
    function toggle(e) {
      if (e && e.target && e.target.classList && e.target.classList.contains("x")) {
        e.stopPropagation();
        b.classList.add("mini");
        try { localStorage.setItem(key, "1"); } catch (err) {}
        return;
      }
      b.classList.toggle("mini");
    }
    b.addEventListener("click", toggle);
    b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    // shrink to just the tree after a few seconds so it never gets in the way
    if (!closed) setTimeout(function () { b.classList.add("mini"); }, 9000);
  }

  function snow() {
    if (reduce) return;
    var c = document.createElement("canvas");
    c.id = "gts-snow";
    c.setAttribute("aria-hidden", "true");
    document.body.appendChild(c);
    var x = c.getContext("2d"), W = 0, H = 0, dpr = 1, flakes = [], raf = 0;
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight;
      c.width = W * dpr; c.height = H * dpr;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.max(22, Math.min(70, Math.round(W * H / 22000)));
      while (flakes.length < n) flakes.push(mk(true));
      flakes.length = n;
    }
    function mk(any) {
      var r = Math.random() * 1.8 + 0.6;
      return { x: Math.random() * W, y: any ? Math.random() * H : -6, r: r,
        v: 0.25 + r * 0.28 + Math.random() * 0.2, a: Math.random() * 6.28,
        s: 0.004 + Math.random() * 0.01, o: 0.35 + Math.random() * 0.45 };
    }
    function tick() {
      x.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.v; f.a += f.s; f.x += Math.sin(f.a) * 0.35;
        if (f.y > H + 6) { flakes[i] = mk(false); continue; }
        x.globalAlpha = f.o;
        x.fillStyle = "#fff";
        x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.2832); x.fill();
      }
      raf = requestAnimationFrame(tick);
    }
    size();
    addEventListener("resize", size, { passive: true });
    document.addEventListener("visibilitychange", function () {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(tick);
    });
    raf = requestAnimationFrame(tick);
  }

  function go() { addHat(); addGreeting(); snow(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go);
  else go();
})();
