// games.js: the tabs, plus two more experiments beside the distillation.
// astrophysics: line a galaxy up behind a lens until its light makes an Einstein ring.
// biology: run an agarose gel and find the lane with the band you want.
(function () {
  const $ = (id) => document.getElementById(id);
  const play = (n) => { if (window.sfx) window.sfx.play(n); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- tabs ----------
  const tabs = document.querySelectorAll('#games [role=tab]');
  tabs.forEach((t) => t.addEventListener('click', () => {
    tabs.forEach((o) => o.setAttribute('aria-selected', o === t));
    document.querySelectorAll('#games .game').forEach((g) => { g.hidden = g.dataset.game !== t.dataset.tab; });
    play('paper'); if (t.dataset.tab === 'astro') lens.start(); if (t.dataset.tab === 'bio') gel.draw();
  }));

  // ---------- astrophysics: the Einstein ring ----------
  const lens = (function () {
    const c = $('lens-c'), g = c.getContext('2d'), W = c.width, H = c.height;
    const RES = 3, w = Math.ceil(W / RES), h = Math.ceil(H / RES);
    const img = g.createImageData(w, h), off = document.createElement('canvas'); off.width = w; off.height = h; const og = off.getContext('2d');
    const st = { sx: 120, sy: -80, tries: 0, won: false, drag: false, mass: 55 };
    const stars = Array.from({ length: 60 }, () => [Math.random() * W, Math.random() * H, Math.random() * 1.6 + 0.4]);
    function reset() { const a = Math.random() * Math.PI * 2, r = 90 + Math.random() * 60; st.sx = Math.cos(a) * r; st.sy = Math.sin(a) * r; st.won = false; st.tries++; $('lens-n').textContent = st.tries; say('drag the blue galaxy, or use the arrow keys.'); draw(); }
    function say(t) { $('lens-note').textContent = t; }
    function draw() {
      const thE = st.mass, R0 = 16, d = img.data, cx = W / 2, cy = H / 2;
      let ringHits = new Uint8Array(72);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const x = i * RES - cx, y = j * RES - cy, r2 = x * x + y * y + 1;
        const bx = x - thE * thE * x / r2, by = y - thE * thE * y / r2;            // where this ray came from in the source plane
        const ds = Math.hypot(bx - st.sx, by - st.sy), k = (j * w + i) * 4;
        let R = 20, G = 23, B = 58;                                              // night sky
        if (ds < R0) { const f = 1 - ds / R0; R = 120 + 135 * f; G = 170 + 70 * f; B = 255; const ang = Math.atan2(y, x); if (Math.abs(Math.sqrt(r2) - thE) < 10) ringHits[Math.floor(((ang + Math.PI) / (2 * Math.PI)) * 72) % 72] = 1; }
        d[k] = R; d[k + 1] = G; d[k + 2] = B; d[k + 3] = 255;
      }
      og.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = true; g.drawImage(off, 0, 0, W, H);
      g.fillStyle = '#fff'; stars.forEach(([x, y, r]) => { g.globalAlpha = 0.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); g.globalAlpha = 1;
      // the lens galaxy, drawn on top in ink
      g.save(); g.translate(cx, cy); g.rotate(-0.4);
      g.fillStyle = '#f6d36b'; g.strokeStyle = '#1d1b1a'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 22, 14, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#fffaf3'; g.beginPath(); g.ellipse(0, 0, 7, 5, 0, 0, 7); g.fill(); g.restore();
      // where the source really is: a dashed ghost
      g.setLineDash([4, 5]); g.strokeStyle = 'rgba(188,217,239,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(cx + st.sx, cy + st.sy, 16, 0, 7); g.stroke(); g.setLineDash([]);
      // the Einstein radius, faint
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(cx, cy, thE, 0, 7); g.stroke();
      const pct = Math.round(100 * ringHits.reduce((a, b) => a + b, 0) / 72);
      $('lens-p').textContent = pct + '%'; $('lens-bar').style.width = pct + '%';
      if (pct >= 95 && !st.won) { st.won = true; say('Einstein ring! the lens bent the light all the way round. I trained CNNs to spot these at Fermilab.'); play('done'); }
      else if (!st.won) say(pct > 60 ? 'so close. nudge it to the middle.' : pct > 20 ? 'see the arcs? keep going toward the centre.' : 'drag the blue galaxy behind the yellow one.');
    }
    function pos(e) { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width - W / 2, (e.clientY - r.top) * H / r.height - H / 2]; }
    c.addEventListener('pointerdown', (e) => { st.drag = true; c.setPointerCapture(e.pointerId); [st.sx, st.sy] = pos(e); draw(); });
    c.addEventListener('pointermove', (e) => { if (!st.drag) return; [st.sx, st.sy] = pos(e); draw(); });
    c.addEventListener('pointerup', () => { st.drag = false; });
    c.tabIndex = 0;
    c.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key]; if (!k) return; e.preventDefault(); st.sx += k[0]; st.sy += k[1]; draw(); });
    $('lens-m').addEventListener('input', (e) => { st.mass = +e.target.value; draw(); });
    $('lens-new').addEventListener('click', () => { reset(); play('shuffle'); });
    let started = false;
    return { start() { if (!started) { started = true; reset(); } } };
  })();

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
