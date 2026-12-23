/* world2.js — the world as a board game. Roll the die, the cat hops along a
   hand-drawn path past the places in Sofia's life; each place hands you a card
   and a word for "sofia is a ___". Drawn in the same ink and riso as the rest. */
(function () {
  var NS = 'http://www.w3.org/2000/svg', INK = '#1d1b1a';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bd = document.getElementById('bd'), dieBtn = document.getElementById('die'), dieSvg = document.getElementById('dieSvg');
  var say = document.getElementById('say'), card = document.getElementById('card'), isa = document.querySelector('.isa');
  var C = { pink: '#f7b3cb', blue: '#bcd4f2', butter: '#f8dc8a', mint: '#bfe3c8', lilac: '#d9c9f2', tomato: '#f5b19f', cream: '#fffaf2' };
  var sfx = function (k) { try { window.sfx && sfx_(k); } catch (e) {} }; function sfx_(k) { window.sfx.play(k); }

  var ICON = {
    hk: '<path d="M8 46 C 20 52, 44 52, 56 46 L 50 40 L 14 40 Z" fill="#fffaf2"/><path d="M30 40 V10 M42 40 V16"/><path d="M30 12 C 18 18, 18 32, 30 36 Z" fill="#e5493a"/><path d="M42 18 C 52 22, 52 32, 42 36 Z" fill="#e5493a"/><path d="M6 56 q5 -4 10 0 t10 0 t10 0 t10 0 t10 0" stroke-width="2.4"/>',
    chi: '<path d="M8 56 V30 H18 V56 M18 56 V20 H28 V56 M28 56 V8 H38 V56 M38 56 V24 H48 V56 M48 56 V34 H56 V56" fill="#fffaf2"/><path d="M31 8 V2 M35 8 V3"/><path d="M4 56 H60"/>',
    fermi: '<ellipse cx="32" cy="46" rx="26" ry="9" fill="none"/><path d="M20 46 L28 10 H36 L44 46" fill="#fffaf2"/><path d="M26 22 H38 M24 32 H40"/>',
    old: '<path d="M22 58 V24 L32 6 L42 24 V58 Z" fill="#fffaf2"/><path d="M26 24 H38 M28 34 q4 -6 8 0 V44 H28 Z M27 58 V50 q5 -7 10 0 V58"/>',
    say: '<path d="M10 58 V26 Q 32 -4 54 26 V58 Z" fill="#fffaf2"/><path d="M32 12 V58 M10 34 H54 M18 58 V40 q6 -8 12 0 M34 58 V40 q6 -8 12 0"/>',
    research: '<path d="M6 18 H26 L30 24 H58 V54 H6 Z" fill="#f8dc8a"/><path d="M14 34 H48 M14 42 H40"/>',
    lab: '<path d="M26 6 H38 M28 6 V22 L12 52 Q 10 58 16 58 H48 Q 54 58 52 52 L36 22 V6" fill="#fffaf2"/><path d="M17 44 H47 L51 52 Q 52 56 47 56 H17 Q 12 56 13 52 Z" fill="#f7b3cb" stroke="none"/><circle cx="28" cy="48" r="2" fill="' + INK + '"/><circle cx="38" cy="47" r="2" fill="' + INK + '"/>',
    crossword: '<rect x="10" y="10" width="44" height="44" fill="#fffaf2"/><path d="M24.7 10 V54 M39.3 10 V54 M10 24.7 H54 M10 39.3 H54"/><rect x="24.7" y="10" width="14.6" height="14.7" fill="' + INK + '"/><rect x="10" y="39.3" width="14.7" height="14.7" fill="' + INK + '"/>',
    projects: '<circle cx="32" cy="32" r="24" fill="' + INK + '"/><circle cx="32" cy="27" r="10" fill="#fffaf2" stroke="none"/><text x="32" y="32" text-anchor="middle" font-size="13" fill="' + INK + '" stroke="none" font-family="Georgia,serif">8</text>',
    contact: '<path d="M10 50 Q 12 30 22 28 H42 Q 52 30 54 50 Z" fill="#e5493a"/><circle cx="32" cy="40" r="8" fill="#fffaf2"/><path d="M8 24 Q 32 6 56 24 L50 30 Q 32 20 14 30 Z" fill="#e5493a"/>',
    end: '<path d="M32 54 C 12 40, 6 28, 14 18 C 20 11, 29 14, 32 21 C 35 14, 44 11, 50 18 C 58 28, 52 40, 32 54 Z" fill="#ef5f93"/>'
  };
  var SQ = [
    { lm: 'hk', t: 'Hong Kong', w: 'Hong Kong kid', f: 'Sofia grew up in Hong Kong.', c: 'tomato', start: true },
    {}, { lm: 'chi', t: 'Chicago', w: 'Chicagoan', f: 'She finished school in Chicago.', c: 'blue' },
    { sp: 2, say: 'windy city! +2' }, {},
    { lm: 'fermi', t: 'Fermilab', w: 'physicist, briefly', f: 'She trained CNNs to sort gravitational lenses at Fermilab.', c: 'lilac' },
    {}, { lm: 'old', t: 'Old Campus', w: 'Yalie', f: 'Yale, class of 2029.', c: 'butter' },
    {}, { lm: 'say', t: 'Saybrook', w: 'Saybrugian', f: 'Her residential college.', c: 'pink', href: '/about' },
    { sp: 2, say: 'shortcut across Cross Campus! +2' }, {},
    { lm: 'research', t: 'the archive', w: 'researcher', f: 'She works in the Cushing Brain Tumor Registry.', c: 'butter', href: '/research' },
    {}, { lm: 'lab', t: 'Science Hill', w: 'tinkerer', f: 'She designed her own LEGO set, A House Like Yours.', c: 'mint', href: '/lab/' },
    {}, { lm: 'crossword', t: 'the crossword', w: 'puzzler', f: 'She speaks four languages.', c: 'blue', href: '/crossword' },
    { sp: -2, say: 'lost in the stacks. back 2' }, {},
    { lm: 'projects', t: 'the pool hall', w: 'builder', f: 'She won Best Solo Hack at YHack.', c: 'mint', href: '/projects' },
    {}, { lm: 'contact', t: 'the phone booth', w: 'phone call away', f: 'She draws her own playing cards.', c: 'tomato', href: '/contact' },
    {}, { lm: 'end', t: 'the end, for now', w: 'storyteller', f: 'Related to the Brothers Grimm. Yes, those ones.', c: 'pink', end: true }
  ];
  var N = SQ.length, pos = 0, busy = false, P = [], words = [];

  function rng(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function wob(x, y, w, h, R, r) { // a hand-drawn rounded square path
    var pts = [], k = 0, sides = [[x + r, y, x + w - r, y], [x + w, y + r, x + w, y + h - r], [x + w - r, y + h, x + r, y + h], [x, y + h - r, x, y + r]];
    var d = '';
    sides.forEach(function (s, i) {
      var j1 = (R() - .5) * 3, j2 = (R() - .5) * 3, mx = (s[0] + s[2]) / 2 + (R() - .5) * 3, my = (s[1] + s[3]) / 2 + (R() - .5) * 3;
      d += (i ? 'L' : 'M') + (s[0] + j1).toFixed(1) + ' ' + (s[1] + j2).toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + (s[2] + j2).toFixed(1) + ' ' + (s[3] + j1).toFixed(1);
      var nx = sides[(i + 1) % 4], cx = [x + w, x + w, x, x][i], cy = [y, y + h, y + h, y][i];
      d += ' Q' + cx + ' ' + cy + ' ' + nx[0].toFixed(1) + ' ' + nx[1].toFixed(1);
    });
    return d + 'Z';
  }
  function layout() {
    var narrow = bd.parentNode.clientWidth < 700, cols = narrow ? 3 : 8, rows = Math.ceil(N / cols);
    var cw = 150, ch = narrow ? 178 : 168, W = cols * cw + 30, H = rows * ch + 40, R = rng(77);
    bd.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    P = SQ.map(function (s, i) {
      var r = Math.floor(i / cols), c = i % cols; if (r % 2) c = cols - 1 - c;
      var rr = narrow ? r : rows - 1 - r; // desktop climbs up from the bottom, phones read top down
      return { x: 15 + cw / 2 + c * cw + (R() - .5) * 16, y: 20 + ch / 2 + rr * ch + (R() - .5) * 18 - 10, rot: (R() - .5) * 8 };
    });
    draw();
  }
  function draw() {
    bd.innerHTML = '';
    var R = rng(11), road = el('g', { fill: 'none', stroke: INK, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-dasharray': '2 10', filter: 'url(#sgFrameWob)' }, bd);
    var d = 'M' + P[0].x + ' ' + P[0].y;
    for (var i = 1; i < N; i++) { var a = P[i - 1], b = P[i], mx = (a.x + b.x) / 2 + (R() - .5) * 30, my = (a.y + b.y) / 2 + (R() - .5) * 30; d += ' Q' + mx + ' ' + my + ' ' + b.x + ' ' + b.y; }
    el('path', { d: d }, road);
    SQ.forEach(function (s, i) {
      var p = P[i], big = !!s.lm, z = big ? 108 : 78, g = el('g', { class: 'sq' + (big ? ' lm' : ''), transform: 'translate(' + p.x + ' ' + p.y + ') rotate(' + p.rot + ')' }, bd);
      s.g = g; var Rq = rng(100 + i * 31);
      var fill = big ? C[s.c] : s.sp ? (s.sp > 0 ? C.butter : C.lilac) : C.cream;
      el('path', { d: wob(-z / 2, -z / 2, z, z, Rq, big ? 16 : 12), fill: fill, stroke: INK, 'stroke-width': big ? 3 : 2.5, 'stroke-linejoin': 'round', style: 'filter:drop-shadow(0 5px 6px rgba(110,26,36,.22))' }, g);
      if (big) {
        var ic = el('g', { transform: 'translate(-26 -30) scale(.81)', fill: 'none', stroke: INK, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'riso' }, g);
        ic.innerHTML = ICON[s.lm];
        var lb = el('text', { class: 'lbl', x: 0, y: z / 2 + 24, 'text-anchor': 'middle', transform: 'rotate(' + (-p.rot) + ')' }, g); lb.textContent = s.start ? 'start: ' + s.t : s.t;
        var st = el('g', { class: 'stamp' }, g);
        el('circle', { cx: z / 2 - 8, cy: -z / 2 + 8, r: 17, fill: '#fffaf2', stroke: '#c23a35', 'stroke-width': 2.4 }, st);
        var tt = el('text', { x: z / 2 - 8, y: -z / 2 + 13, 'text-anchor': 'middle', 'font-size': 13, fill: '#c23a35', 'font-family': 'var(--hand)' }, st); tt.textContent = 'been';
        if (i <= pos && i > 0 || (i === 0 && words.length)) g.classList.add('seen');
      } else if (s.sp) {
        var t = el('text', { class: 'spc', x: 0, y: 6, 'text-anchor': 'middle', 'font-size': 22 }, g); t.textContent = (s.sp > 0 ? '+' : '') + s.sp;
        var a2 = el('path', { d: s.sp > 0 ? 'M-16 20 Q0 30 16 20 M10 16 L16 20 L11 26' : 'M16 20 Q0 30 -16 20 M-10 16 L-16 20 L-11 26', fill: 'none', stroke: '#c23a35', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, g);
      } else {
        var n = el('text', { class: 'num', x: 0, y: 6, 'text-anchor': 'middle' }, g); n.textContent = i + 1;
      }
    });
    var cat = el('g', { id: 'cat' }, bd);
    var inner = el('g', { id: 'catIn' }, cat);
    inner.innerHTML = '<g transform="translate(-24 -44) scale(1.2)">' + (document.querySelector('.lg-o') ? document.querySelector('.lg-o').innerHTML : '') + '</g>';
    place(pos);
  }
  function place(i, lift, sq) {
    var p = P[i]; document.getElementById('cat').setAttribute('transform', 'translate(' + p.x + ' ' + (p.y - 14 - (lift || 0)) + ')');
    document.getElementById('catIn').setAttribute('transform', sq ? 'scale(' + (1 + sq * .18) + ' ' + (1 - sq * .18) + ')' : '');
  }
  function hop(from, to) {
    return new Promise(function (res) {
      if (still) { place(to); return res(); }
      var a = P[from], b = P[to], t0 = performance.now(), D = 300;
      (function f(t) {
        var k = Math.min(1, (t - t0) / D), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        var x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e - Math.sin(k * Math.PI) * 46;
        document.getElementById('cat').setAttribute('transform', 'translate(' + x + ' ' + (y - 14) + ')');
        document.getElementById('catIn').setAttribute('transform', 'scale(' + (1 - Math.sin(k * Math.PI) * .08) + ' ' + (1 + Math.sin(k * Math.PI) * .1) + ')');
        if (k < 1) requestAnimationFrame(f); else { place(to, 0, .5); setTimeout(function () { place(to); }, 110); sfx('key'); res(); }
      })(t0);
    });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, still ? 0 : ms); }); }
  var PIPS = { 1: [[0, 0]], 2: [[-18, -18], [18, 18]], 3: [[-18, -18], [0, 0], [18, 18]], 4: [[-18, -18], [18, -18], [-18, 18], [18, 18]], 5: [[-18, -18], [18, -18], [0, 0], [-18, 18], [18, 18]], 6: [[-18, -20], [18, -20], [-18, 0], [18, 0], [-18, 20], [18, 20]] };
  function face(n, rot) {
    var R = rng(n * 13 + 5);
    dieSvg.innerHTML = '<g transform="rotate(' + (rot || 0) + ')"><path d="' + wob(-40, -40, 80, 80, R, 16) + '" fill="#fffaf2" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      PIPS[n].map(function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="6.5" fill="' + (n === 1 ? '#e5493a' : INK) + '"/>'; }).join('') + '</g>';
  }
  async function roll() {
    if (busy) return; busy = true; dieBtn.disabled = true; close();
    if (pos === N - 1) { reset(); }
    if (!words.length) addWord(SQ[0]);
    var n = 1 + Math.floor(Math.random() * 6); sfx('rattle');
    if (!still) for (var k = 0; k < 9; k++) { face(1 + Math.floor(Math.random() * 6), (Math.random() - .5) * 60); await wait(55 + k * 8); }
    face(n, -4); sfx('drop'); say.textContent = 'a ' + n + '!';
    var r = dieBtn.getBoundingClientRect(); window.sgPop && sgPop(r.left + r.width / 2, r.top + r.height / 2, 6);
    await wait(250);
    for (var s = 0; s < n && pos < N - 1; s++) { await hop(pos, pos + 1); pos++; await wait(60); }
    await land();
    busy = false; dieBtn.disabled = false;
  }
  async function land() {
    var s = SQ[pos];
    if (s.sp) {
      say.textContent = s.say; await wait(500);
      var to = Math.max(0, Math.min(N - 1, pos + s.sp));
      var dir = to > pos ? 1 : -1; while (pos !== to) { await hop(pos, pos + dir); pos += dir; }
      s = SQ[pos]; if (!s.lm) return;
    }
    if (s.lm) show(s); else say.textContent = ['roll again', 'keep going', 'nice', 'one more'][pos % 4];
  }
  function show(s) {
    s.g.classList.add('seen');
    addWord(s);
    document.getElementById('cardPic').style.setProperty('--c', C[s.c]);
    document.getElementById('cardPic').innerHTML = '<svg viewBox="0 0 64 64" class="riso"><g fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' + ICON[s.lm] + '</g></svg>';
    document.getElementById('cardT').textContent = s.t;
    document.getElementById('cardF').textContent = s.f;
    document.getElementById('cardG').textContent = s.end ? 'you got all of me: ' + words.length + ' words' : 'sofia is a ' + s.w;
    var a = document.getElementById('cardA'); if (s.href) { a.hidden = false; a.href = s.href; } else a.hidden = true;
    document.getElementById('cardX').textContent = s.end ? 'play again' : 'keep rolling';
    card.classList.add('on'); say.textContent = s.end ? 'you made it!' : 'roll again';
    var r = s.g.getBoundingClientRect(); window.sgPop && sgPop(r.left + r.width / 2, r.top + r.height / 2, s.end ? 20 : 12, true);
    sfx(s.end ? 'done' : 'place');
    setTimeout(function () { document.getElementById('cardX').focus({ preventScroll: true }); }, 50);
  }
  function addWord(s) {
    if (words.indexOf(s.w) >= 0) return;
    words.push(s.w); s.g && s.g.classList.add('seen');
    var cols = ['#f7b3cb', '#bcd4f2', '#f8dc8a', '#bfe3c8', '#d9c9f2', '#f5b19f'];
    var blank = isa.querySelector('.blank'); if (blank) blank.remove();
    var b = document.createElement('b'); b.textContent = s.w; b.style.setProperty('--c', cols[words.length % cols.length]); b.style.setProperty('--r', ((words.length % 2 ? -1 : 1) * (1 + words.length % 3)) + 'deg');
    isa.appendChild(b);
    if (!still && b.animate) b.animate([{ transform: 'scale(.3) rotate(-20deg)', opacity: 0 }, { transform: 'scale(1.15) rotate(var(--r))', opacity: 1, offset: .6 }, { transform: 'scale(1) rotate(var(--r))' }], { duration: 450, easing: 'ease-out' });
  }
  function close() { card.classList.remove('on'); }
  function reset() { pos = 0; words = []; isa.querySelectorAll('b').forEach(function (b) { b.remove(); }); var b = document.createElement('b'); b.className = 'blank'; b.style.setProperty('--c', '#fffaf2'); b.textContent = 'roll to find out'; isa.appendChild(b); draw(); }
  document.getElementById('cardX').addEventListener('click', function () { var end = SQ[pos].end; close(); if (end) { reset(); } dieBtn.focus({ preventScroll: true }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  dieBtn.addEventListener('click', roll);
  face(5, -6);
  layout();
  var lw = bd.parentNode.clientWidth; addEventListener('resize', function () { var w = bd.parentNode.clientWidth; if ((w < 700) !== (lw < 700)) { lw = w; layout(); } });
})();
