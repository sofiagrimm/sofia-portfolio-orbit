// games.js: the tabs, plus two more experiments beside the distillation.
// astrophysics: a gravity slingshot. pull the comet back, let go, and the planets bend its path to the star.
// biology: run an agarose gel and find the lane with the band you want.
(function () {
  const $ = (id) => document.getElementById(id);
  const play = (n) => { if (window.sfx) window.sfx.play(n); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- tabs ----------
  const tabs = document.querySelectorAll('.tabs [role=tab]');
  tabs.forEach((t) => t.addEventListener('click', () => {
    tabs.forEach((o) => o.setAttribute('aria-selected', o === t));
    document.querySelectorAll('#games .game').forEach((g) => { g.hidden = g.dataset.game !== t.dataset.tab; });
    play('paper'); if (t.dataset.tab === 'astro') sling.start(); if (t.dataset.tab === 'bio') gel.draw();
  }));

  // ---------- astrophysics: the gravity slingshot ----------
  // pull the comet back like the cue on the pool table, let go, and the planets bend its path toward the star.
  const sling = (function () {
    const c = $('sling-c'), g = c.getContext('2d'), W = 560, H = 420, DPR = Math.min(2, window.devicePixelRatio || 1);
    c.width = W * DPR; c.height = H * DPR; g.scale(DPR, DPR);
    const INK = '#1d1b1a';
    const LEVELS = [
      { name: 'around one', comet: [70, 340], star: [490, 90], planets: [{ x: 280, y: 215, r: 42, m: 1700, col: '#bcd9ef', ring: false }] },
      { name: 'the long way', comet: [60, 210], star: [500, 210], planets: [{ x: 300, y: 210, r: 46, m: 1900, col: '#f4b3c9', ring: true }, { x: 190, y: 70, r: 24, m: 700, col: '#f6d36b' }] },
      { name: 'hide and seek', comet: [70, 90], star: [470, 345], planets: [{ x: 360, y: 300, r: 44, m: 2000, col: '#b9d7a0' }, { x: 220, y: 200, r: 28, m: 1000, col: '#bcd9ef' }] },
      { name: 'moon in the way', comet: [60, 330], star: [480, 100], planets: [{ x: 290, y: 220, r: 40, m: 1800, col: '#f4b3c9', ring: true }], moon: { cx: 290, cy: 220, R: 95, r: 14, w: 0.012 } },
    ];
    const st = { lv: 0, shots: 0, best: {}, comet: null, trail: [], flying: false, drag: null, t: 0, won: false, boom: null, party: [] };
    try { st.best = JSON.parse(localStorage.getItem('sg_sling') || '{}'); } catch (e) {}
    const stars = Array.from({ length: 26 }, () => [Math.random() * W, Math.random() * H, Math.random() * 6.283]);
    function L() { return LEVELS[st.lv]; }
    function moonPos(t) { const m = L().moon; return m ? [m.cx + Math.cos(t * m.w) * m.R, m.cy + Math.sin(t * m.w) * m.R] : null; }
    function bodies(t) { const b = L().planets.slice(); const mp = moonPos(t); if (mp) b.push({ x: mp[0], y: mp[1], r: L().moon.r, m: 300, moon: true }); return b; }
    function accel(x, y, t) { let ax = 0, ay = 0; for (const p of bodies(t)) { const dx = p.x - x, dy = p.y - y, d2 = dx * dx + dy * dy + 30, d = Math.sqrt(d2); ax += p.m * dx / (d2 * d); ay += p.m * dy / (d2 * d); } return [ax, ay]; }
    function say(s) { $('sling-note').textContent = s; }
    function hud() { $('sling-lv').textContent = (st.lv + 1) + ' / ' + LEVELS.length; $('sling-n').textContent = st.shots; $('sling-name').textContent = L().name; const b = st.best[st.lv]; $('sling-stars').textContent = b ? '★'.repeat(b) + '☆'.repeat(3 - b) : ''; $('sling-next').hidden = !st.best[st.lv] || st.lv === LEVELS.length - 1; }
    function park() { st.comet = { x: L().comet[0], y: L().comet[1], vx: 0, vy: 0 }; st.trail = []; st.flying = false; st.boom = null; }
    function level(i) { st.lv = i; st.shots = 0; st.won = false; st.party = []; park(); hud(); say(i ? 'level ' + (i + 1) + '. same rules, sneakier sky.' : 'pull the comet back and let go.'); }
    const P = 0.085, VMAX = 7.5;
    function launchV() { const dx = st.drag.sx - st.drag.x, dy = st.drag.sy - st.drag.y; let vx = dx * P, vy = dy * P; const v = Math.hypot(vx, vy); if (v > VMAX) { vx *= VMAX / v; vy *= VMAX / v; } return [vx, vy]; }
    function step(o, t) { const [ax, ay] = accel(o.x, o.y, t); o.vx += ax; o.vy += ay; o.x += o.vx; o.y += o.vy; }
    function hit(o, t) {
      const [sx, sy] = L().star; if (Math.hypot(o.x - sx, o.y - sy) < 20) return 'star';
      for (const p of bodies(t)) if (Math.hypot(o.x - p.x, o.y - p.y) < p.r + 4) return 'planet';
      if (o.x < -40 || o.x > W + 40 || o.y < -40 || o.y > H + 40) return 'out'; return null;
    }
    // drawing, all flat ink
    function blob(x, y, r, fill, wob) { g.beginPath(); for (let a = 0; a <= 6.3; a += 0.35) { const rr = r + Math.sin(a * 3 + wob) * 0.9; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 2.6; g.strokeStyle = INK; g.stroke(); }
    function face(x, y, s, mood) {
      g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 2; g.lineCap = 'round';
      const blink = (st.t % 260) < 8;
      if (mood === 'sleep' || blink) { g.beginPath(); g.arc(x - 7 * s, y - 2 * s, 3.5 * s, 0.2, Math.PI - 0.2); g.stroke(); g.beginPath(); g.arc(x + 7 * s, y - 2 * s, 3.5 * s, 0.2, Math.PI - 0.2); g.stroke(); }
      else { const ex = st.comet ? Math.max(-1.5, Math.min(1.5, (st.comet.x - x) / 60)) : 0, ey = st.comet ? Math.max(-1.5, Math.min(1.5, (st.comet.y - y) / 60)) : 0; g.beginPath(); g.arc(x - 7 * s + ex, y - 2 * s + ey, 2.2 * s, 0, 7); g.arc(x + 7 * s + ex, y - 2 * s + ey, 2.2 * s, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(239,127,180,.55)'; g.beginPath(); g.ellipse(x - 12 * s, y + 4 * s, 3.5 * s, 2.2 * s, 0, 0, 7); g.ellipse(x + 12 * s, y + 4 * s, 3.5 * s, 2.2 * s, 0, 0, 7); g.fill();
      g.beginPath(); if (mood === 'wow') g.arc(x, y + 5 * s, 2.6 * s, 0, 7); else g.arc(x, y + 3 * s, 3 * s, 0.25, Math.PI - 0.25); g.lineWidth = 2; g.stroke();
    }
    function star5(x, y, r, rot, fill) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.48 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 2.4; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); }
    function draw() {
      g.clearRect(0, 0, W, H);
      g.fillStyle = '#20265c'; g.fillRect(0, 0, W, H);
      // twinkles, drawn as little plus signs in cream
      g.strokeStyle = '#fdf6ee'; g.lineWidth = 1.6; g.lineCap = 'round';
      for (const [x, y, ph] of stars) { const k = 1.5 + 1.5 * Math.sin(st.t * 0.04 + ph); g.globalAlpha = 0.35 + 0.15 * k; g.beginPath(); g.moveTo(x - k, y); g.lineTo(x + k, y); g.moveTo(x, y - k); g.lineTo(x, y + k); g.stroke(); }
      g.globalAlpha = 1;
      // a faint orbit for the moon
      const lv = L(); if (lv.moon) { g.setLineDash([3, 7]); g.strokeStyle = 'rgba(253,246,238,.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(lv.moon.cx, lv.moon.cy, lv.moon.R, 0, 7); g.stroke(); g.setLineDash([]); }
      // the target star, bobbing a little
      const [sx, sy] = lv.star, bob = Math.sin(st.t * 0.05) * 2.5;
      g.fillStyle = 'rgba(246,211,107,.18)'; g.beginPath(); g.arc(sx, sy + bob, 30 + Math.sin(st.t * 0.08) * 3, 0, 7); g.fill();
      star5(sx, sy + bob, 22, Math.sin(st.t * 0.03) * 0.15, '#f6d36b'); face(sx, sy + bob + 2, 0.55, st.won ? 'wow' : 'smile');
      // planets with faces that watch the comet
      for (const p of lv.planets) {
        g.fillStyle = 'rgba(29,27,26,.28)'; g.beginPath(); g.arc(p.x + 5, p.y + 6, p.r, 0, 7); g.fill();
        if (p.ring) { g.save(); g.translate(p.x, p.y); g.rotate(-0.35); g.lineWidth = 2.6; g.strokeStyle = INK; g.fillStyle = '#fdf6ee'; g.beginPath(); g.ellipse(0, 0, p.r * 1.65, p.r * 0.42, 0, Math.PI, Math.PI * 2); g.stroke(); g.restore(); }
        blob(p.x, p.y, p.r, p.col, st.t * 0.02 + p.x);
        g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2.4; g.beginPath(); g.arc(p.x, p.y, p.r * 0.72, -2.6, -1.9); g.stroke();
        face(p.x, p.y + 2, p.r / 34, st.flying && st.comet && Math.hypot(st.comet.x - p.x, st.comet.y - p.y) < p.r + 50 ? 'wow' : (st.flying ? 'smile' : 'smile'));
        if (p.ring) { g.save(); g.translate(p.x, p.y); g.rotate(-0.35); g.lineWidth = 2.6; g.strokeStyle = INK; g.beginPath(); g.ellipse(0, 0, p.r * 1.65, p.r * 0.42, 0, 0, Math.PI); g.stroke(); g.restore(); }
      }
      const mp = moonPos(st.t); if (mp) { blob(mp[0], mp[1], lv.moon.r, '#fdf6ee', st.t * 0.05); g.fillStyle = INK; g.beginPath(); g.arc(mp[0] - 3, mp[1] - 1, 1.4, 0, 7); g.arc(mp[0] + 3, mp[1] - 1, 1.4, 0, 7); g.fill(); }
      // the trail, as dashes that fade
      for (let i = 1; i < st.trail.length; i += 2) { const a = st.trail[i - 1], b = st.trail[i]; g.globalAlpha = i / st.trail.length; g.strokeStyle = '#f4b3c9'; g.lineWidth = 3; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      g.globalAlpha = 1;
      // the aim: a dotted guess at the first bit of the path, and the stretched band
      if (st.drag && !st.flying) {
        const [vx, vy] = launchV(); const o = { x: st.comet.x, y: st.comet.y, vx, vy }; g.fillStyle = '#fdf6ee';
        for (let i = 0; i < 60; i++) { step(o, st.t + i); if (i % 5 === 0) { g.globalAlpha = 1 - i / 60; g.beginPath(); g.arc(o.x, o.y, 2.4, 0, 7); g.fill(); } if (hit(o, st.t + i)) break; }
        g.globalAlpha = 1; g.strokeStyle = '#ef7fb4'; g.lineWidth = 3; g.beginPath(); g.moveTo(st.drag.sx, st.drag.sy); g.lineTo(st.drag.x, st.drag.y); g.stroke();
      }
      // a ring that breathes round the comet while it waits to be pulled
      if (st.comet && !st.flying && !st.drag && !st.boom && !st.won) { g.setLineDash([4, 5]); g.strokeStyle = '#fdf6ee'; g.lineWidth = 2; g.globalAlpha = 0.6 + 0.3 * Math.sin(st.t * 0.08); g.beginPath(); g.arc(st.comet.x, st.comet.y, 20 + 3 * Math.sin(st.t * 0.08), 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      // the comet: a little pink ball with a face and a tail
      if (st.comet && !st.boom) {
        const o = st.comet, px = st.drag && !st.flying ? st.drag.x : o.x, py = st.drag && !st.flying ? st.drag.y : o.y;
        const sp = Math.hypot(o.vx, o.vy), ang = Math.atan2(o.vy, o.vx);
        if (st.flying && sp > 0.5) { g.save(); g.translate(px, py); g.rotate(ang); g.fillStyle = '#f6d36b'; g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-8, -8); g.quadraticCurveTo(-34 - sp * 3, 0, -8, 8); g.closePath(); g.fill(); g.stroke(); g.restore(); }
        const sq = st.flying ? Math.min(0.25, sp * 0.03) : 0;
        g.save(); g.translate(px, py); g.rotate(ang); g.scale(1 + sq, 1 - sq); g.fillStyle = '#ef7fb4'; g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); g.stroke(); g.restore();
        g.fillStyle = INK; g.beginPath(); g.arc(px - 3, py - 1, 1.5, 0, 7); g.arc(px + 3, py - 1, 1.5, 0, 7); g.fill();
      }
      if (st.boom) { const b = st.boom, k = b.t / 30; for (let i = 0; i < 8; i++) { const a = i * 0.785; g.strokeStyle = '#f6d36b'; g.lineWidth = 3; g.beginPath(); g.moveTo(b.x + Math.cos(a) * 8 * k * 3, b.y + Math.sin(a) * 8 * k * 3); g.lineTo(b.x + Math.cos(a) * 14 * k * 3, b.y + Math.sin(a) * 14 * k * 3); g.stroke(); } g.fillStyle = '#fdf6ee'; g.font = "22px 'Sofia Hand', cursive"; g.textAlign = 'center'; g.fillText(b.word, b.x, b.y - 26 - b.t * 0.4); }
      for (const q of st.party) star5(q.x, q.y, q.r, q.a, q.c);
    }
    function frame() {
      if (document.hidden || $('sling').hidden) { raf = 0; return; }
      st.t++;
      if (st.flying) {
        for (let k = 0; k < 2; k++) { step(st.comet, st.t); st.trail.push([st.comet.x, st.comet.y]); if (st.trail.length > 90) st.trail.shift(); const h = hit(st.comet, st.t); if (h) { land(h); break; } }
      }
      if (st.boom && ++st.boom.t > 40) { st.boom = null; if (!st.won) park(); }
      st.party.forEach((q) => { q.x += q.vx; q.y += q.vy; q.vy += 0.12; q.a += 0.1; }); st.party = st.party.filter((q) => q.y < H + 30);
      draw(); raf = requestAnimationFrame(frame);
    }
    function land(h) {
      st.flying = false; const o = st.comet;
      if (h === 'star') {
        st.won = true; const s = st.shots <= 1 ? 3 : st.shots <= 3 ? 2 : 1; if (!st.best[st.lv] || s > st.best[st.lv]) st.best[st.lv] = s; try { localStorage.setItem('sg_sling', JSON.stringify(st.best)); } catch (e) {}
        play('done'); st.comet = null; const [sx, sy] = L().star; st.party = Array.from({ length: still ? 0 : 18 }, () => ({ x: sx, y: sy, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 6 - 1, r: 5 + Math.random() * 5, a: 0, c: ['#f6d36b', '#f4b3c9', '#bcd9ef', '#fdf6ee'][Math.floor(Math.random() * 4)] }));
        say(st.lv === LEVELS.length - 1 ? 'all four! gravity is on your side.' : 'got it! ' + (s === 3 ? 'first try.' : s === 2 ? 'nicely done.' : 'tricky one.') + ' next level is open.'); hud();
      } else { play('wrong'); st.boom = { x: o.x, y: o.y, t: 0, word: h === 'planet' ? 'bonk' : 'whoosh' }; say(h === 'planet' ? 'bonk. swing a bit wider.' : 'off into space. a little less pull, maybe.'); }
    }
    function pos(e) { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; }
    c.addEventListener('pointerdown', (e) => { if (st.flying || st.boom || st.won || !st.comet) return; const [x, y] = pos(e); if (Math.hypot(x - st.comet.x, y - st.comet.y) > 60) return; st.drag = { sx: st.comet.x, sy: st.comet.y, x, y }; c.setPointerCapture(e.pointerId); play('chip'); });
    c.addEventListener('pointermove', (e) => { if (!st.drag) return; let [x, y] = pos(e); const dx = x - st.drag.sx, dy = y - st.drag.sy, d = Math.hypot(dx, dy); if (d > 95) { x = st.drag.sx + dx * 95 / d; y = st.drag.sy + dy * 95 / d; } st.drag.x = x; st.drag.y = y; });
    function fire() { if (!st.drag) return; const [vx, vy] = launchV(); const far = Math.hypot(vx, vy) > 0.6; if (far) { st.comet.vx = vx; st.comet.vy = vy; st.flying = true; st.shots++; hud(); play('shove'); say('wheee'); } st.drag = null; }
    c.addEventListener('pointerup', fire); c.addEventListener('pointercancel', () => { st.drag = null; });
    // keyboard: arrows aim, space pulls and lets go
    let kAng = -0.6, kPow = 60; c.tabIndex = 0;
    c.addEventListener('keydown', (e) => {
      if (st.flying || st.won || !st.comet) return; const k = e.key;
      if (k === 'ArrowLeft') kAng -= 0.06; else if (k === 'ArrowRight') kAng += 0.06; else if (k === 'ArrowUp') kPow = Math.min(95, kPow + 4); else if (k === 'ArrowDown') kPow = Math.max(10, kPow - 4); else if (k === ' ' || k === 'Enter') { e.preventDefault(); fire(); return; } else return;
      e.preventDefault(); st.drag = { sx: st.comet.x, sy: st.comet.y, x: st.comet.x - Math.cos(kAng) * kPow, y: st.comet.y - Math.sin(kAng) * kPow };
    });
    $('sling-again').addEventListener('click', () => { level(st.lv); play('shuffle'); });
    $('sling-next').addEventListener('click', () => { level(Math.min(LEVELS.length - 1, st.lv + 1)); play('paper'); });
    let raf = 0, started = false;
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('sling').hidden && !raf) raf = requestAnimationFrame(frame); });
    return { start() { if (!started) { started = true; level(0); } if (!raf) raf = requestAnimationFrame(frame); }, LEVELS, accel, hit, step, bodies, st };
  })();

  window.__sling = sling;
  // ---------- biology: the gel ----------
  const gel = (function () {
    const s = $('gel-s'), NS = 'http://www.w3.org/2000/svg';
    const LADDER = [1000, 700, 500, 400, 300, 200, 100];
    const TOP = 70, BOT = 380, LANES = 4;
    const st = { t: 0, running: false, done: false, target: 300, lanes: [], score: 0 };
    const speed = (bp) => 38 * (Math.log10(3000) - Math.log10(bp));   // smaller pieces run faster
    function el(tag, a, p) { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); (p || s).appendChild(e); return e; }
    function newGel() {
      const pool = [150, 250, 350, 450, 600, 800, 900];
      const pick = (n) => pool.slice().sort(() => Math.random() - 0.5).slice(0, n);
      st.target = [200, 300, 400, 500, 700][Math.floor(Math.random() * 5)];
      const right = Math.floor(Math.random() * 3);
      st.lanes = [0, 1, 2].map((k) => { const b = pick(2).filter((x) => Math.abs(x - st.target) > 60); if (k === right) b.push(st.target); return b.slice(0, 3); });
      st.right = right; st.t = 0; st.done = false; $('gel-t').textContent = st.target; $('gel-note').textContent = 'hold run to switch the current on.'; draw();
    }
    function y(bp) { return TOP + 14 + st.t * speed(bp); }
    function draw() {
      s.innerHTML = `<defs><filter id="wobL" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter></defs>`;
      const g = el('g', { filter: 'url(#wobL)' });
      el('rect', { x: 46, y: 60, width: 440, height: 334, rx: 10, fill: '#f6c3d6' }, g).setAttribute('transform', 'translate(8 8)');
      el('rect', { x: 46, y: 60, width: 440, height: 334, rx: 10, fill: '#e9e3f6', stroke: '#1d1b1a', 'stroke-width': 3.4 }, g);
      el('text', { x: 40, y: 50, fill: '#1d1b1a', 'font-family': 'Sofia Hand', 'font-size': 20 }, g).textContent = '\u2212 wells';
      el('text', { x: 430, y: 414, fill: '#1d1b1a', 'font-family': 'Sofia Hand', 'font-size': 20 }, g).textContent = '+';
      const xs = [130, 230, 330, 430];
      ['ladder', 'sample 1', 'sample 2', 'sample 3'].forEach((name, k) => {
        el('rect', { x: xs[k] - 30, y: TOP, width: 60, height: 10, rx: 3, fill: '#fffaf3', stroke: '#1d1b1a', 'stroke-width': 2.4 }, g);
        el('text', { x: xs[k], y: 412, 'text-anchor': 'middle', fill: '#4a1631', 'font-family': 'Sofia Hand', 'font-size': 17 }, g).textContent = name;
        const bands = k === 0 ? LADDER : st.lanes[k - 1];
        bands.forEach((bp) => {
          const yy = y(bp); if (yy > BOT - 4) return;
          el('rect', { x: xs[k] - 26, y: yy, width: 52, height: 7, rx: 3.5, fill: st.t > 0.05 ? '#ef7fb4' : '#b98ad6', stroke: '#1d1b1a', 'stroke-width': 1.4 }, g);
          if (k === 0 && st.t > 1.2) el('text', { x: xs[k] - 34, y: yy + 7, 'text-anchor': 'end', fill: '#5d5852', 'font-family': 'Jost', 'font-size': 10 }, g).textContent = bp;
        });
        if (k > 0) { const hit = el('rect', { class: 'lane', x: xs[k] - 34, y: TOP - 6, width: 68, height: BOT - TOP + 26, fill: 'transparent' }); hit.addEventListener('click', () => pickLane(k - 1, hit, xs[k])); }
      });
      const lost = LADDER.concat(...st.lanes).some((bp) => y(bp) > BOT - 4);
      if (lost && !st.done) { st.done = true; st.running = false; $('gel-note').textContent = 'too long! the small bands ran off the end. new gel.'; play('wrong'); }
      $('gel-time').textContent = Math.round(st.t * 12) + ' min'; $('gel-v').textContent = st.running ? '100 V' : 'off'; $('gel-score').textContent = st.score;
    }
    function pickLane(k, hit, x) {
      if (st.done) return;
      if (st.t < 2.2) { $('gel-note').textContent = 'run it longer first: the bands are still bunched up.'; play('wrong'); return; }
      st.done = true;
      if (k === st.right) { st.score++; $('gel-note').textContent = `yes: sample ${k + 1} has the ${st.target} bp band. read it against the ladder.`; play('done'); el('text', { x, y: 52, 'text-anchor': 'middle', 'font-size': 26, fill: '#2f8a4e', 'font-family': 'Sofia Hand' }).textContent = '\u2713'; }
      else { $('gel-note').textContent = `not that one. it was sample ${st.right + 1}. compare each band to the ladder.`; play('wrong'); }
      $('gel-score').textContent = st.score;
    }
    let last = 0;
    function tick(now) { if (!st.running) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; st.t += dt * 0.55; draw(); requestAnimationFrame(tick); }
    const run = $('gel-run');
    const on = (e) => { e.preventDefault(); if (st.done) return; st.running = true; last = performance.now(); $('gel-note').textContent = 'running... DNA is negative, so it heads for the + end.'; play('click'); requestAnimationFrame(tick); };
    const off = () => { if (st.running) { st.running = false; if (!st.done) $('gel-note').textContent = st.t < 2.2 ? 'current off. hold run a bit longer to spread the bands.' : 'current off. which sample has the band? tap its lane.'; draw(); } };
    run.addEventListener('pointerdown', on); run.addEventListener('pointerup', off); run.addEventListener('pointerleave', off);
    run.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') on(e); }); run.addEventListener('keyup', off);
    $('gel-new').addEventListener('click', () => { newGel(); play('shuffle'); });
    newGel();
    return { draw };
  })();
})();
