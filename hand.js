/* hand.js — every inked box on the site is redrawn as a drawing: a wobbly
   pen line that overshoots at one corner, a lighter second pass, and paper
   with an uneven edge. Finds any element with a dark solid 2px+ border, so new
   cards get it for free. The card room's playing cards are left alone. */
(function () {
  if (document.documentElement.dataset.page === 'projects') return;
  var NS = 'http://www.w3.org/2000/svg', seen = new WeakSet(), n = 0;

  function rng(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function lum(c) { var m = c.match(/[\d.]+/g); if (!m) return 1; return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255; }
  function alpha(c) { var m = c.match(/[\d.]+/g); return !m ? 0 : (m.length > 3 ? +m[3] : 1); }

  // points around a (rounded) rectangle, pushed in and out by a slow wave plus a little jitter
  function ring(w, h, r, R, amp) {
    r = Math.min(r, w / 2, h / 2);
    var pts = [], per = 2 * (w + h), step = Math.max(14, Math.min(34, per / 28));
    var ph1 = R() * 6.3, ph2 = R() * 6.3, f1 = 2 + R() * 2, f2 = 5 + R() * 3;
    function at(t) { // t in [0, per): point on the rounded rect + outward normal
      var s = t, x, y, nx, ny, a;
      var L = [w - 2 * r, Math.PI * r / 2, h - 2 * r, Math.PI * r / 2, w - 2 * r, Math.PI * r / 2, h - 2 * r, Math.PI * r / 2];
      var tot = L.reduce(function (p, q) { return p + q; }, 0); s = (s / per) * tot;
      for (var i = 0; i < 8; i++) { if (s <= L[i] || i == 7) break; s -= L[i]; }
      switch (i) {
        case 0: x = r + s; y = 0; nx = 0; ny = -1; break;
        case 1: a = -Math.PI / 2 + s / r; x = w - r + r * Math.cos(a); y = r + r * Math.sin(a); nx = Math.cos(a); ny = Math.sin(a); break;
        case 2: x = w; y = r + s; nx = 1; ny = 0; break;
        case 3: a = s / r; x = w - r + r * Math.cos(a); y = h - r + r * Math.sin(a); nx = Math.cos(a); ny = Math.sin(a); break;
        case 4: x = w - r - s; y = h; nx = 0; ny = 1; break;
        case 5: a = Math.PI / 2 + s / r; x = r + r * Math.cos(a); y = h - r + r * Math.sin(a); nx = Math.cos(a); ny = Math.sin(a); break;
        case 6: x = 0; y = h - r - s; nx = -1; ny = 0; break;
        default: a = Math.PI + s / r; x = r + r * Math.cos(a); y = r + r * Math.sin(a); nx = Math.cos(a); ny = Math.sin(a);
      }
      if (!isFinite(x)) { x = 0; y = 0; nx = 0; ny = 0; }
      return [x, y, nx, ny];
    }
    // corners get their own points so straight edges stay straight-ish
    var ts = [], t;
    for (t = 0; t < per; t += step) ts.push(t);
    ts.forEach(function (t) {
      var p = at(t), u = t / per * 6.283;
      var d = amp * (0.65 * Math.sin(u * f1 + ph1) + 0.35 * Math.sin(u * f2 + ph2)) + (R() - .5) * amp * .5;
      pts.push([p[0] + p[2] * d, p[1] + p[3] * d]);
    });
    return pts;
  }
  function curve(p, closed) { // Catmull-Rom to cubic beziers
    var d = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1), N = p.length;
    for (var i = 0; i < (closed ? N : N - 1); i++) {
      var a = p[(i - 1 + N) % N], b = p[i], c = p[(i + 1) % N], e = p[(i + 2) % N];
      if (!closed) { if (i == 0) a = b; if (i + 2 >= N) e = c; }
      d += 'C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ' ' + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + ' ' +
        (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ' ' + (c[1] - (e[1] - b[1]) / 6).toFixed(1) + ' ' + c[0].toFixed(1) + ' ' + c[1].toFixed(1);
    }
    return d + (closed ? 'Z' : '');
  }

  function draw(el) {
    var st = el._hd; if (!st) return;
    var w = el.offsetWidth, h = el.offsetHeight; if (w < 8 || h < 8) return;
    if (st.w === w && st.h === h) return; st.w = w; st.h = h;
    var bw = st.bw, R = rng(st.seed), pad = bw + 6, amp = Math.min(1.6, 0.5 + Math.min(w, h) / 160);
    var svg = st.svg;
    svg.setAttribute('viewBox', (-pad) + ' ' + (-pad) + ' ' + (w + 2 * pad) + ' ' + (h + 2 * pad));
    svg.style.cssText = 'position:absolute;left:' + (-pad - st.bl) + 'px;top:' + (-pad - st.bt) + 'px;width:' + (w + 2 * pad) + 'px;height:' + (h + 2 * pad) + 'px;overflow:visible;pointer-events:none;z-index:' + (st.over ? 6 : -1);
    var html = '';
    if (st.fill) {
      var fp = ring(w, h, st.r, R, amp * 1.1);
      html += '<path d="' + curve(fp, true) + '" fill="' + st.fill + '" style="filter:' + st.shadow + '"/>';
    }
    // pen: starts a little way into an edge, goes all the way round and runs past where it began
    var p = ring(w, h, st.r, R, amp), k = Math.floor(R() * p.length), N = p.length, line = [];
    var extra = 2 + Math.floor(R() * 2);
    for (var i = 0; i <= N + extra; i++) line.push(p[(k + i) % N]);
    var last = line[line.length - 1], prev = line[line.length - 2];
    line[line.length - 1] = [last[0] + (last[0] - prev[0]) * .35, last[1] + (last[1] - prev[1]) * .35];
    html += '<path d="' + curve(line, false) + '" fill="none" stroke="' + st.ink + '" stroke-width="' + (bw * 0.92).toFixed(2) + '" stroke-linecap="round" stroke-linejoin="round"' + (st.dash ? ' stroke-dasharray="' + st.dash + '"' : '') + '/>';
    if (!st.dash && bw >= 2) { // a quick lighter second pass along two sides
      var q = ring(w, h, st.r, rng(st.seed + 99), amp * 1.4), s0 = Math.floor(R() * q.length), seg = [];
      for (var j = 0; j < Math.floor(q.length * .45); j++) seg.push(q[(s0 + j) % q.length]);
      html += '<path d="' + curve(seg, false) + '" fill="none" stroke="' + st.ink + '" stroke-opacity=".45" stroke-width="' + (bw * .4).toFixed(2) + '" stroke-linecap="round"/>';
    }
    svg.innerHTML = html;
  }

  function adopt(el) {
    if (seen.has(el)) return; seen.add(el);
    var cs = getComputedStyle(el), bw = parseFloat(cs.borderTopWidth);
    var st = { bw: bw, bt: bw, bl: parseFloat(cs.borderLeftWidth), ink: cs.borderTopColor, seed: 1009 + (n++) * 7919 };
    st.r = parseFloat(cs.borderTopLeftRadius) || 0;
    if (cs.borderTopStyle === 'dashed') st.dash = (bw * 3) + ' ' + (bw * 2.2);
    var bg = cs.backgroundColor, hasImg = cs.backgroundImage !== 'none';
    st.over = cs.overflow !== 'visible' || hasImg || (alpha(bg) > .05 && lum(bg) < .3) || /^(IMG|CANVAS|VIDEO|INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    if (!st.over && alpha(bg) > .05) {
      st.fill = bg;
      var sh = cs.boxShadow;
      var m = sh && sh !== 'none' && !/inset/.test(sh) ? sh.match(/rgba?\([^)]*\)\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px/g) : null;
      var lastS = m && m[m.length - 1].match(/(rgba?\([^)]*\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px/);
      st.shadow = lastS ? 'drop-shadow(' + lastS[2] + 'px ' + (lastS[3] * .7).toFixed(1) + 'px ' + (lastS[4] * .4).toFixed(1) + 'px ' + lastS[1] + ')' : 'none';
      el.style.setProperty('background-color', 'transparent', 'important');
      if (!/inset/.test(sh)) el.style.setProperty('box-shadow', 'none', 'important');
    }
    if (cs.position === 'static') el.style.position = 'relative';
    if (!st.over) el.style.isolation = 'isolate';
    el.style.setProperty('border-color', 'transparent', 'important');
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'hd');
    st.svg = svg; el._hd = st; el.classList.add('hd-host');
    el.insertBefore(svg, el.firstChild);
    ro.observe(el); draw(el);
  }

  var ro = new ResizeObserver(function (es) { es.forEach(function (e) { draw(e.target); }); });
  var SKIP = '.sg-frame,.hd,svg,nav,.top,.stk-pill,.sfx-toggle,.sfx-song,.pv-toggle,canvas,[data-nohand]';
  function scan(root) {
    var all = (root || document).querySelectorAll('main *, dialog *, .stk-book *');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (seen.has(el) || el.closest(SKIP) || el.namespaceURI === NS) continue;
      var cs = getComputedStyle(el), bw = parseFloat(cs.borderTopWidth);
      if (bw < 1.5 || cs.borderTopStyle === 'none' || cs.borderTopStyle === 'hidden') continue;
      if (parseFloat(cs.borderRightWidth) < 1.5 || parseFloat(cs.borderBottomWidth) < 1.5 || parseFloat(cs.borderLeftWidth) < 1.5) continue;
      if (lum(cs.borderTopColor) > .45 || alpha(cs.borderTopColor) < .5) continue;
      if (/50%|9999/.test(cs.borderTopLeftRadius)) continue;
      adopt(el);
    }
  }
  function go() { scan(); var t; new MutationObserver(function () { clearTimeout(t); t = setTimeout(scan, 120); }).observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'complete') setTimeout(go, 50); else addEventListener('load', function () { setTimeout(go, 50); });
  window.sgHand = { scan: scan };
})();
