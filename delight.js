/* delight.js — the pen leaks when you touch things. Every click on something
   you can use squirts a few riso doodles (stars, hearts, sparkles, squiggles)
   in that page's colours; stickers and finished games get a bigger burst.
   Nothing moves until it's touched, and reduced-motion gets none of it. */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) { window.sgPop = function () {}; return; }
  var NS = 'http://www.w3.org/2000/svg';
  var INK = '#1d1b1a';
  var PAL = { pink: '#ef5f93', blue: '#3d63c9', butter: '#f5c544', tomato: '#e5493a', mint: '#57b98a', lilac: '#a98be0', blush: '#f7b3cb' };
  var page = document.documentElement.dataset.page || (location.pathname.replace(/\//g, '') || 'home');
  var LEAD = { home: 'pink', research: 'blue', travel: 'butter', crossword: 'mint', about: 'pink', lab: 'lilac', contact: 'tomato', projects: 'butter', world: 'mint' };
  var lead = PAL[LEAD[page.split('/')[0]] || 'pink'];
  var cols = [lead, lead, PAL.pink, PAL.blue, PAL.butter, PAL.mint, PAL.tomato, PAL.lilac];
  var SH = {
    star: '<path d="M12 2.5 L14.5 9 L21.5 9.4 L16 13.8 L18 21 L12 17 L6 21 L8 13.8 L2.5 9.4 L9.5 9 Z"/>',
    heart: '<path d="M12 20.5 C 4.5 14.5, 2.5 9.5, 6 5.8 C 8.8 3, 11.6 4.8, 12 7.2 C 12.4 4.8, 15.2 3, 18 5.8 C 21.5 9.5, 19.5 14.5, 12 20.5 Z"/>',
    spark: '<path d="M12 2 C 12.8 8.6, 15.2 11, 22 12 C 15.2 13, 12.8 15.4, 12 22 C 11.2 15.4, 8.8 13, 2 12 C 8.8 11, 11.2 8.6, 12 2 Z"/>',
    flower: '<g><circle cx="12" cy="6.5" r="4"/><circle cx="17.2" cy="10.4" r="4"/><circle cx="15.2" cy="16.6" r="4"/><circle cx="8.8" cy="16.6" r="4"/><circle cx="6.8" cy="10.4" r="4"/><circle cx="12" cy="12" r="3" fill="#fff6d6"/></g>',
    squig: 'line:<path d="M2 13 C 5 6, 8 19, 12 12 S 19 5, 22 12"/>',
    dot: '<circle cx="12" cy="12" r="5"/>'
  };
  var KEYS = Object.keys(SH);
  var layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:640;overflow:hidden';
  document.body.appendChild(layer);

  function doodle(k, c) {
    var s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24');
    var body = SH[k];
    if (body.indexOf('line:') === 0) s.innerHTML = '<g fill="none" stroke="' + c + '" stroke-width="3.2" stroke-linecap="round">' + body.slice(5) + '</g>';
    else s.innerHTML = '<g fill="' + c + '" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round">' + body + '</g>';
    return s;
  }
  var R = Math.random;
  function pop(x, y, n, big) {
    n = n || 7;
    var base = R() * Math.PI * 2;
    for (var i = 0; i < n; i++) {
      var k = KEYS[Math.floor(R() * KEYS.length)], c = cols[Math.floor(R() * cols.length)];
      var d = doodle(k, c), size = (big ? 22 : 15) + R() * (big ? 20 : 11);
      d.style.cssText = 'position:absolute;left:' + (x - size / 2) + 'px;top:' + (y - size / 2) + 'px;width:' + size + 'px;height:' + size + 'px;overflow:visible';
      layer.appendChild(d);
      var a = base + i / n * Math.PI * 2 + (R() - .5) * .9, dist = (big ? 90 : 38) + R() * (big ? 140 : 46);
      var dx = Math.cos(a) * dist, dy = Math.sin(a) * dist - (big ? 30 : 12), rot = (R() - .5) * 220;
      var dur = (big ? 1100 : 620) + R() * 260;
      d.animate([
        { transform: 'translate(0,0) scale(.2) rotate(0deg)', opacity: 1, easing: 'cubic-bezier(.15,.9,.3,1)' },
        { transform: 'translate(' + dx * .8 + 'px,' + dy * .8 + 'px) scale(1.15) rotate(' + rot * .7 + 'deg)', opacity: 1, offset: .5, easing: 'cubic-bezier(.5,0,.8,.6)' },
        { transform: 'translate(' + dx + 'px,' + (dy + (big ? 60 : 22)) + 'px) scale(.7) rotate(' + rot + 'deg)', opacity: 0 }
      ], { duration: dur }).onfinish = (function (el) { return function () { el.remove(); }; })(d);
    }
  }
  window.sgPop = pop;

  var HIT = 'a,button,[role="button"],summary,label,input[type="checkbox"],input[type="radio"],.leaf,.tk,[data-sfx-click],[data-pop]';
  var last = 0;
  document.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    var t = e.target && e.target.closest && e.target.closest(HIT);
    if (!t || t.closest('[data-nopop]')) return;
    var now = performance.now(); if (now - last < 90) return; last = now;
    pop(e.clientX, e.clientY, 5 + Math.floor(R() * 4));
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = document.activeElement; if (!t || !t.matches || !t.matches(HIT)) return;
    var r = t.getBoundingClientRect(); pop(r.left + r.width / 2, r.top + r.height / 2, 6);
  });

  // springy paper: inked things you can use lift and tip on hover, squish on press
  var st = document.createElement('style');
  st.textContent =
    '.hd-host:is(a,button,[role="button"],.tk,.leaf){transition:translate .4s cubic-bezier(.3,1.7,.45,1),rotate .4s cubic-bezier(.3,1.7,.45,1),scale .18s ease}' +
    '@media (hover:hover){.hd-host:is(a,button,[role="button"],.tk):hover{translate:0 -5px;rotate:-1.2deg}}' +
    '.hd-host:is(a,button,[role="button"],.tk):active{scale:.95}' +
    '.stk-pill.party{animation:sgParty .7s cubic-bezier(.3,1.8,.5,1)}@keyframes sgParty{0%{scale:1}30%{scale:1.35;rotate:-8deg}60%{scale:.92;rotate:5deg}100%{scale:1;rotate:0}}';
  document.head.appendChild(st);

  // a bigger burst when a sticker lands, and a party when the book is full
  document.addEventListener('sg:sticker', function (e) {
    var p = document.querySelector('.stk-pill'); if (!p) return;
    var r = p.getBoundingClientRect();
    p.classList.remove('party'); void p.offsetWidth; p.classList.add('party');
    pop(r.left + 20, r.top + r.height / 2, 12, true);
    if (e.detail && e.detail.all) {
      [0, 260, 520].forEach(function (d, i) { setTimeout(function () { pop(innerWidth * (.3 + .2 * i), innerHeight * .45, 18, true); }, d); });
    }
  });
  // games call sgPop(...) or dispatch sg:win on the element that was won
  document.addEventListener('sg:win', function (e) {
    var el = e.target && e.target.getBoundingClientRect ? e.target : document.body, r = el.getBoundingClientRect();
    pop(r.left + r.width / 2, r.top + Math.min(r.height / 2, innerHeight / 2), 16, true);
  });
})();
