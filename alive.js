// alive.js: small living things shared by every page.
// 1. the ink cat from her playing cards peeks over the bottom edge: eyes follow you, it blinks,
//    twitches an ear, naps when you go quiet, and tells you the page's trick when you pat it.
// 2. a little trail of stars behind the cursor (fine pointers only).
// 3. a scribble that draws itself under each page's script subtitle.
// 4. remembers where you clicked so the next page can open like a spotlight from there.
(function () {
  if (window.__alive) return; window.__alive = 1;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer: fine)').matches;
  var page = document.documentElement.getAttribute('data-page') || '';
  var play = function (n) { if (window.sfx) window.sfx.play(n); };
  var css = document.createElement('style');
  css.textContent = [
    '.sg-cat{all:unset;box-sizing:border-box;position:fixed;bottom:calc(var(--matb,34px) - 26px);right:26px;width:104px;height:84px;z-index:60;cursor:pointer;transition:transform .45s cubic-bezier(.34,1.56,.64,1);transform:translateY(0);-webkit-tap-highlight-color:transparent}',
    '.sg-cat.left{right:auto;left:110px}',
    '.sg-cat.duck{transform:translateY(62px)}',
    '.sg-cat.hop{animation:sgHop .5s cubic-bezier(.34,1.56,.64,1)}',
    '@keyframes sgHop{0%{transform:translateY(0) scale(1,1)}25%{transform:translateY(6px) scale(1.08,.9)}55%{transform:translateY(-20px) scale(.94,1.06)}100%{transform:translateY(0) scale(1,1)}}',
    '.sg-cat svg{width:100%;height:100%;overflow:visible;display:block}',
    '.sg-cat .head{transform-origin:52px 70px;transition:transform .35s cubic-bezier(.34,1.56,.64,1)}',
    '.sg-cat:hover .head{transform:rotate(-8deg)}',
    '.sg-cat .earL,.sg-cat .earR{transform-box:fill-box;transform-origin:50% 100%}',
    '.sg-cat .earL.tw{animation:sgTw .35s ease-in-out 2}.sg-cat .earR.tw{animation:sgTw .35s ease-in-out 2 reverse}',
    '@keyframes sgTw{50%{transform:rotate(-14deg)}}',
    '.sg-cat .lids{opacity:0}.sg-cat.blink .lids,.sg-cat.nap .lids{opacity:1}.sg-cat.blink .pupils,.sg-cat.nap .pupils{opacity:0}',
    '.sg-cat .blush{opacity:.55;transition:opacity .3s}.sg-cat:hover .blush{opacity:1}',
    '.sg-cat .z{opacity:0;font:400 20px/1 "Sofia Hand",cursive;fill:#1d1b1a}',
    '.sg-cat.nap .z{animation:sgZ 2.4s ease-in-out infinite}.sg-cat.nap .z2{animation-delay:1.2s}',
    '@keyframes sgZ{0%{opacity:0;transform:translate(0,0)}30%{opacity:1}100%{opacity:0;transform:translate(14px,-26px)}}',
    '.sg-bub{position:fixed;bottom:calc(var(--matb,34px) + 62px);right:22px;max-width:220px;z-index:61;background:#fffdf8;border:1.5px solid #1d1b1a;border-radius:14px;padding:8px 13px 9px;font:400 20px/1.15 "Sofia Hand","EB Garamond",serif;letter-spacing:-.02em;color:#1d1b1a;box-shadow:0 1px 1px rgba(60,20,30,.12),0 10px 22px -12px rgba(110,26,36,.45);transform-origin:85% 120%;transform:scale(.4) rotate(6deg);opacity:0;pointer-events:none;transition:transform .35s cubic-bezier(.34,1.56,.64,1),opacity .2s}',
    '.sg-bub.left{right:auto;left:92px;transform-origin:15% 120%}',
    '.sg-bub.on{transform:scale(1) rotate(-2deg);opacity:1}',
    '.sg-bub::after{content:"";position:absolute;bottom:-12px;right:40px;width:16px;height:16px;background:#fffdf8;border-right:2.5px solid #1d1b1a;border-bottom:2.5px solid #1d1b1a;transform:rotate(45deg) skew(8deg,8deg)}',
    '.sg-bub.left::after{right:auto;left:40px}',
    '.sg-heart{position:fixed;z-index:62;pointer-events:none;font-size:18px;color:#ef7fb4;animation:sgHeart .9s ease-out forwards}',
    '@keyframes sgHeart{to{transform:translate(var(--dx),-70px) rotate(var(--r));opacity:0}}',
    '.sg-spark{position:fixed;z-index:70;pointer-events:none;width:12px;height:12px;margin:-6px 0 0 -6px;animation:sgSpark .75s ease-out forwards}',
    '.sg-spark svg{width:100%;height:100%;display:block}',
    '@keyframes sgSpark{0%{transform:scale(.2) rotate(0)}30%{transform:scale(1) rotate(40deg)}100%{transform:translate(var(--dx),var(--dy)) scale(.1) rotate(160deg);opacity:0}}',
    '.ttl i{position:relative}',
    '.sg-scrib{position:absolute;left:4%;right:-4%;bottom:-.22em;height:.34em;overflow:visible;pointer-events:none}',
    '.sg-scrib path{fill:none;stroke:#ef7fb4;stroke-width:4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:var(--len);stroke-dashoffset:var(--len);animation:sgDraw .9s .35s cubic-bezier(.6,0,.3,1) forwards}',
    '@keyframes sgDraw{to{stroke-dashoffset:0}}',
    '@media (max-width:640px){.sg-cat{width:78px;height:63px;right:12px}.sg-cat.left{left:auto;right:12px}.sg-bub{bottom:66px;right:10px;font-size:18px}.sg-bub.left{left:auto;right:10px}}',
    '@media (prefers-reduced-motion:reduce){.sg-cat,.sg-cat .head{transition:none}.sg-scrib path{animation:none;stroke-dashoffset:0}}',
    '@media print{.sg-cat,.sg-bub{display:none}}'
  ].join('\n');
  document.head.appendChild(css);
  if (!document.querySelector('script[src="/delight.js"]')) { var dl = document.createElement('script'); dl.src = '/delight.js'; dl.defer = true; document.body.appendChild(dl); }
  if (!document.querySelector('script[src="/hand.js"]')) { var hd = document.createElement('script'); hd.src = '/hand.js'; hd.defer = true; document.body.appendChild(hd); }
  if (!document.querySelector('script[src="/stickers.js"]')) { var stk = document.createElement('script'); stk.src = '/stickers.js'; stk.defer = true; document.body.appendChild(stk); }
  // the mat around every page (grounds.css .sg-frame), with its own wobble filter for the inked edge
  if (!document.querySelector('.sg-frame')) {
    var fr = document.createElement('div'); fr.className = 'sg-frame'; fr.setAttribute('aria-hidden', 'true');
    fr.innerHTML = '<svg width="0" height="0" style="position:absolute"><filter id="sgFrameWob"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter>' +
      // crayon / riso grain: knocks small specks out of flat fills so paper shows through, like the crayon phone pin
      '<filter id="sgGrain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -16 10.8" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in" result="k"/><feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 -4 -4 -4 0 2.4" result="i0"/><feComposite in="i0" in2="SourceAlpha" operator="in" result="ink"/><feMerge><feMergeNode in="k"/><feMergeNode in="ink"/></feMerge></filter></svg>';
    document.body.appendChild(fr);
  }

  // ---------- the cat ----------
  var HINTS = {
    home: ['pick a record, any record', 'there\u2019s a sticker hidden on every page', 'psst. the lab has games'],
    research: ['pull a drawer', 'two stickers live in this cabinet', 'the Cushing files are my favourite'],
    projects: ['pick a card off the table', 'flip a card for a sticker', 'try spinning the roulette', 'list view is at the bottom'],
    travel: ['spin the globe!', 'pick a ticket and watch it fly (sticker inside)', 'Hong Kong is where I started'],
    crossword: ['every answer is on this site', 'stuck? try the riddle', 'build the house underneath'],
    about: ['I drew those cards myself', 'tap the lunch tray', 'the receipt has everything'],
    lab: ['the slingshot: 3 stars if first try', 'add a boiling chip!', 'there are old versions of the site in the box'],
    contact: ['dial 1 for email', 'lift the handset', 'dial 0 for the operator'],
    '': ['hi!']
  };
  var hints = HINTS[page] || HINTS[''];
  if (page !== 'world' && !document.querySelector('.sg-cat')) {
    var left = true; // bottom left, beside the sound switch: the right edge holds lists and tickets on most pages
    var cat = document.createElement('button');
    cat.type = 'button'; cat.className = 'sg-cat' + (left ? ' left' : '');
    cat.setAttribute('aria-label', 'A little ink cat. Pat it for a tip about this page.');
    cat.innerHTML = '<svg viewBox="0 0 104 84" aria-hidden="true">' +
      '<g class="head" stroke="#1d1b1a" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">' +
      '<path class="earL" d="M20 40 L18 8 L44 26 Z" fill="#fffdf8"/>' +
      '<path class="earR" d="M84 40 L88 8 L60 26 Z" fill="#1d1b1a"/>' +
      '<path d="M12 84 C10 48 26 24 52 24 C78 24 94 48 92 84 Z" fill="#fffdf8"/>' +
      '<path d="M62 25 C76 26 88 36 91 52 C84 50 74 44 68 36 C64 32 62 28 62 25 Z" fill="#1d1b1a" stroke="none"/>' +
      '<g class="pupils" fill="#1d1b1a" stroke="none"><circle class="pl" cx="38" cy="52" r="3.6"/><circle class="pr" cx="66" cy="52" r="3.6"/></g>' +
      '<g class="lids" fill="none" stroke-width="2.2"><path d="M32 52 q6 5 12 0"/><path d="M60 52 q6 5 12 0"/></g>' +
      '<g class="blush" fill="#ef7fb4" stroke="none"><ellipse cx="28" cy="61" rx="5" ry="3"/><ellipse cx="76" cy="61" rx="5" ry="3"/></g>' +
      '<path d="M48 60 q4 4 4 0 q0 4 4 0" fill="none" stroke-width="2"/>' +
      '<path d="M8 56 l14 2 M8 64 l14 -1 M96 56 l-14 2 M96 64 l-14 -1" stroke-width="1.6"/>' +
      '<text class="z" x="86" y="22">z</text><text class="z z2" x="94" y="12" style="font-size:15px">z</text>' +
      '</g>' +
      '<path d="M22 84 q0 -10 10 -10 q10 0 10 10 M62 84 q0 -10 10 -10 q10 0 10 10" fill="#fffdf8" stroke="#1d1b1a" stroke-width="2.6"/>' +
      '</svg>';
    document.body.appendChild(cat);
    var bub = document.createElement('div'); bub.className = 'sg-bub' + (left ? ' left' : ''); bub.setAttribute('role', 'status'); document.body.appendChild(bub);
    var pl = cat.querySelector('.pl'), pr = cat.querySelector('.pr');
    var hi = 0, bubT = 0, idleT = 0, lastY = scrollY;
    function look(x, y) {
      if (still) return;
      var r = cat.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.6;
      var dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1, k = Math.min(3.2, d / 60);
      var ox = dx / d * k, oy = dy / d * k * 0.8;
      pl.setAttribute('transform', 'translate(' + ox.toFixed(2) + ' ' + oy.toFixed(2) + ')');
      pr.setAttribute('transform', 'translate(' + ox.toFixed(2) + ' ' + oy.toFixed(2) + ')');
    }
    function wake() {
      if (cat.classList.contains('nap')) { cat.classList.remove('nap'); hop(); }
      clearTimeout(idleT); idleT = setTimeout(function () { if (!still) cat.classList.add('nap'); }, 18000);
    }
    function hop() { if (still) return; cat.classList.remove('hop'); void cat.offsetWidth; cat.classList.add('hop'); }
    addEventListener('pointermove', function (e) { look(e.clientX, e.clientY); wake(); }, { passive: true });
    addEventListener('keydown', wake);
    addEventListener('scroll', function () {
      var dy = scrollY - lastY; lastY = scrollY;
      if (Math.abs(dy) > 40) { cat.classList.add('duck'); clearTimeout(cat._d); cat._d = setTimeout(function () { cat.classList.remove('duck'); }, 600); }
      wake();
    }, { passive: true });
    (function blink() {
      setTimeout(function () {
        if (!cat.classList.contains('nap')) { cat.classList.add('blink'); setTimeout(function () { cat.classList.remove('blink'); }, 140); }
        if (!still && Math.random() < 0.35) { var e = cat.querySelector(Math.random() < 0.5 ? '.earL' : '.earR'); e.classList.remove('tw'); void e.getBBox(); e.classList.add('tw'); }
        blink();
      }, 2600 + Math.random() * 3800);
    })();
    cat.addEventListener('click', function () {
      wake(); hop(); play('toggle');
      bub.textContent = hints[hi++ % hints.length]; bub.classList.add('on');
      clearTimeout(bubT); bubT = setTimeout(function () { bub.classList.remove('on'); }, 3200);
      if (!still) {
        var r = cat.getBoundingClientRect();
        for (var i = 0; i < 4; i++) {
          var h = document.createElement('span'); h.className = 'sg-heart'; h.textContent = '\u2665';
          h.style.left = (r.left + r.width / 2 - 8 + (i - 1.5) * 14) + 'px'; h.style.top = (r.top + 6) + 'px';
          h.style.setProperty('--dx', ((i - 1.5) * 16) + 'px'); h.style.setProperty('--r', ((i - 1.5) * 18) + 'deg');
          h.style.animationDelay = (i * 60) + 'ms'; document.body.appendChild(h);
          setTimeout(function (n) { n.remove(); }.bind(null, h), 1200);
        }
      }
    });
    wake();
    // say hello once per visit, a moment after the page settles
    try {
      if (!sessionStorage.getItem('sg_cat_hi')) {
        sessionStorage.setItem('sg_cat_hi', '1');
        setTimeout(function () { hop(); bub.textContent = 'hi! pat me for tips'; bub.classList.add('on'); bubT = setTimeout(function () { bub.classList.remove('on'); }, 2600); }, 1800);
      }
    } catch (e) {}
  }

  // ---------- star trail ----------
  if (fine && !still) {
    var COLS = ['#ef7fb4', '#f6d36b', '#bcd9ef', '#b9d7a0', '#e0525a'];
    var last = 0, live = 0;
    addEventListener('pointermove', function (e) {
      var t = performance.now(); if (t - last < 45 || live > 12) return; last = t;
      if (e.target && e.target.closest && e.target.closest('canvas, input, textarea, .grid, [contenteditable]')) return;
      var s = document.createElement('span'); s.className = 'sg-spark'; live++;
      var c = COLS[(Math.random() * COLS.length) | 0], sz = 8 + Math.random() * 8;
      s.style.width = s.style.height = sz + 'px'; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px';
      s.style.setProperty('--dx', ((Math.random() - 0.5) * 30) + 'px'); s.style.setProperty('--dy', (10 + Math.random() * 24) + 'px');
      s.innerHTML = '<svg viewBox="0 0 20 20"><path d="M10 1 Q11 9 19 10 Q11 11 10 19 Q9 11 1 10 Q9 9 10 1Z" fill="' + c + '" stroke="#1d1b1a" stroke-width="1.4" stroke-linejoin="round"/></svg>';
      document.body.appendChild(s);
      setTimeout(function () { s.remove(); live--; }, 800);
    }, { passive: true });
  }

  // ---------- scribble under the script subtitle ----------
  // off (Dec 21): the same pink swash under every subtitle read as a template; kept for reference
  [].forEach.call([], function (i) {
    if (i.querySelector('.sg-scrib')) return;
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'sg-scrib'); svg.setAttribute('viewBox', '0 0 200 20'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', 'M2 12 C30 4 52 16 80 10 S130 4 160 11 S188 14 198 6');
    p.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.appendChild(p); i.appendChild(svg);
    try { p.style.setProperty('--len', Math.ceil(p.getTotalLength() * 3)); } catch (e) { p.style.setProperty('--len', 900); }
  });

  // ---------- page turns: remember the click so the next page opens from it ----------
  addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target || a.origin !== location.origin) return;
    try { sessionStorage.setItem('sg_vt', JSON.stringify([Math.round(e.clientX / innerWidth * 100), Math.round(e.clientY / innerHeight * 100)])); } catch (err) {}
  }, true);
})();
