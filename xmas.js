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
    "#gts-xmas{position:fixed;left:28px;bottom:16px;z-index:2147483001;display:flex;align-items:center;gap:8px;" +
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


  // ── Border decor: string lights along the top, pine garland with baubles
  //    down both sides, holly in the top corners. Pure overlay: it never moves
  //    the page or changes the banner height, and clicks pass straight through.
  function svgUrl(svg) { return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'; }

  function addDecor() {
    var wire = '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="26" viewBox="0 0 96 26">' +
      '<path d="M0 3 Q24 19 48 3 T96 3" fill="none" stroke="#1d3a24" stroke-width="2"/></svg>';
    var pine = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="96" viewBox="0 0 28 96">' +
      '<g stroke-linecap="round" stroke-width="2.2">' +
      (function () { var o = ""; for (var y = 0; y < 96; y += 6) {
        o += '<path d="M14 ' + y + ' L3 ' + (y + 5) + '" stroke="#1f5a34"/>' +
             '<path d="M14 ' + y + ' L25 ' + (y + 5) + '" stroke="#2a7444"/>' +
             '<path d="M14 ' + (y + 3) + ' L7 ' + (y + 9) + '" stroke="#174a2a"/>' +
             '<path d="M14 ' + (y + 3) + ' L21 ' + (y + 9) + '" stroke="#236a3c"/>'; } return o; })() +
      '<path d="M14 0 V96" stroke="#143d24" stroke-width="2.6"/></g>' +
      '<path d="M3 10 Q14 22 25 34 M3 58 Q14 70 25 82" stroke="#F2C14E" stroke-width="1.4" fill="none" opacity=".85"/>' +
      '<circle cx="14" cy="28" r="5.2" fill="#C8102E"/><circle cx="12.3" cy="26.3" r="1.5" fill="#fff" opacity=".7"/>' +
      '<rect x="12.6" y="21.4" width="2.8" height="2" fill="#F2C14E"/>' +
      '<circle cx="14" cy="76" r="5.2" fill="#D4940A"/><circle cx="12.3" cy="74.3" r="1.5" fill="#fff" opacity=".7"/>' +
      '<rect x="12.6" y="69.4" width="2.8" height="2" fill="#F2C14E"/></svg>';
    var holly = '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' +
      '<path d="M6 6 C18 4 26 10 30 20 C24 18 20 22 20 28 C14 24 8 26 6 32 C4 22 2 14 6 6Z" fill="#1f6a3a"/>' +
      '<path d="M6 6 C10 18 4 26 -2 30" stroke="#0f3f20" stroke-width="1.4" fill="none"/>' +
      '<path d="M8 6 C20 8 30 4 38 -2 C38 6 44 8 50 8 C46 14 48 20 54 22 C44 24 36 22 30 18Z" fill="#2a8048"/>' +
      '<path d="M8 6 C22 10 34 10 50 8" stroke="#145028" stroke-width="1.2" fill="none"/>' +
      '<circle cx="12" cy="12" r="4.4" fill="#D4142E"/><circle cx="19" cy="9" r="4" fill="#B80F28"/>' +
      '<circle cx="15" cy="18" r="3.8" fill="#C8102E"/><circle cx="10.8" cy="10.8" r="1.2" fill="#fff" opacity=".7"/></svg>';

    var css =
      "#gts-decor{position:fixed;inset:0;pointer-events:none;z-index:2147482999}" +
      "#gts-decor .wire{position:absolute;left:0;right:0;top:0;height:26px;background:" + svgUrl(wire) + " repeat-x 0 0}" +
      "#gts-decor .bulb{position:absolute;top:0;width:9px;height:13px;margin-left:-4.5px;border-radius:50% 50% 45% 45%/60% 60% 40% 40%;" +
      "box-shadow:0 0 8px 2px currentColor;background:currentColor;animation:gts-tw 2.4s ease-in-out infinite}" +
      "#gts-decor .bulb::before{content:'';position:absolute;left:2px;top:-4px;width:5px;height:5px;border-radius:1px;background:#3b4a3e}" +
      "#gts-decor .side{position:absolute;top:0;bottom:0;width:28px;background:" + svgUrl(pine) + " repeat-y 0 0;" +
      "filter:drop-shadow(0 0 4px rgba(0,0,0,.5))}" +
      "#gts-decor .l{left:-7px}#gts-decor .r{right:-7px;transform:scaleX(-1)}" +
      "#gts-decor .holly{position:absolute;top:0;width:64px;height:64px;background:" + svgUrl(holly) + " no-repeat;" +
      "filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}" +
      "#gts-decor .hl{left:0}#gts-decor .hr{right:0;transform:scaleX(-1)}" +
      "@keyframes gts-tw{0%,100%{opacity:1}50%{opacity:.35;box-shadow:0 0 2px 0 currentColor}}" +
      "@media(max-width:700px){#gts-decor .side{width:18px;background-size:18px auto}#gts-decor .l{left:-6px}#gts-decor .r{right:-6px}" +
      "#gts-decor .holly{width:42px;height:42px;background-size:42px}}" +
      "@media(prefers-reduced-motion:reduce){#gts-decor .bulb{animation:none}}" +
      "@media print{#gts-decor{display:none!important}}";
    var st2 = document.createElement("style");
    st2.textContent = css;
    document.head.appendChild(st2);

    var box = document.createElement("div");
    box.id = "gts-decor";
    box.setAttribute("aria-hidden", "true");
    box.innerHTML = '<div class="side l"></div><div class="side r"></div><div class="wire"></div>' +
      '<div class="lights"></div><div class="holly hl"></div><div class="holly hr"></div>';
    document.body.appendChild(box);
    var lights = box.querySelector(".lights");
    var cols = ["#ff4d5e", "#F2C14E", "#4ade80", "#7cc4ff", "#ffffff"];
    function lay() {
      var W = innerWidth, n = Math.floor(W / 48), h = "";
      for (var i = 0; i < n; i++) {
        var x = 24 + i * 48, y = 9;                         // bottom of each dip in the wire
        h += '<span class="bulb" style="left:' + x + "px;top:" + Math.round(y) + "px;color:" + cols[i % cols.length] +
          ";animation-delay:" + ((i * 0.37) % 2.4).toFixed(2) + 's"></span>';
      }
      lights.innerHTML = h;
    }
    lay();
    var rt;
    addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(lay, 150); }, { passive: true });
  }

  function go() { addDecor(); addHat(); addGreeting(); snow(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go);
  else go();
})();
