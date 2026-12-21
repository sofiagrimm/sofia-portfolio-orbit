// bench.js: a little distillation you can run, drawn as cute line art that's alive.
// Lines "boil" (the seed of a wobble filter changes a few times a second), the flasks have faces,
// and the whole thing actually runs: heat it, it boils, the condenser drips your product across.
const wrap = document.getElementById('bench');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const INK = '#1d1b1a', PINK = '#f4b3c9', DEEP = '#e07aa2', CLEAR = '#dceef3';

wrap.querySelector('.art').innerHTML = `
<svg viewBox="0 0 1000 560" role="img" aria-label="A cartoon distillation: a round flask with a face on a hot plate, a thermometer, a condenser with water running through it, and a happy conical flask catching the drips.">
  <defs>
    <filter id="wob" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence id="wobT" type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="2"/>
      <feDisplacementMap in="SourceGraphic" scale="3.2" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <clipPath id="bulb"><circle cx="340" cy="372" r="74"/></clipPath>
    <clipPath id="cone"><path d="M762 392 L788 392 L860 512 Q862 520 852 520 L698 520 Q688 520 690 512 Z"/></clipPath>
    <clipPath id="jacket"><path d="M430 140 L742 278 L720 330 L408 192 Z"/></clipPath>
  </defs>
  <g id="fills">
    <rect id="potFill" x="262" y="372" width="160" height="80" fill="${PINK}" clip-path="url(#bulb)" transform="translate(5 4)"/>
    <rect id="recvFill" x="680" y="520" width="190" height="0" fill="${CLEAR}" clip-path="url(#cone)" transform="translate(5 4)"/>
    <path d="M436 146 L740 284 L722 324 L414 188 Z" fill="#e3f0fb" transform="translate(4 3)"/>
    <g clip-path="url(#jacket)"><g id="water"></g></g>
    <rect id="coil" x="258" y="452" width="164" height="12" rx="6" fill="#ffb37a" opacity="0"/>
    <ellipse cx="306" cy="398" rx="11" ry="6" fill="${DEEP}" opacity=".55"/><ellipse cx="374" cy="398" rx="11" ry="6" fill="${DEEP}" opacity=".55"/>
    <ellipse cx="748" cy="476" rx="10" ry="5.5" fill="${DEEP}" opacity=".5"/><ellipse cx="808" cy="476" rx="10" ry="5.5" fill="${DEEP}" opacity=".5"/>
    <rect id="tcol" x="337" y="160" width="6" height="10" rx="3" fill="#e05a6d"/>
  </g>
  <g id="lines" filter="url(#wob)" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M150 40 L150 522"/><path d="M96 522 Q96 532 106 532 L250 532 Q260 532 258 522 L256 516 L98 516 Z"/>
    <path d="M150 230 L318 230"/><rect x="138" y="222" width="22" height="16" rx="3"/>
    <path d="M150 210 L470 210"/><rect x="138" y="202" width="22" height="16" rx="3"/>
    <path d="M246 452 Q246 446 252 446 L428 446 Q434 446 434 452 L434 500 Q434 508 426 508 L254 508 Q246 508 246 500 Z"/>
    <circle cx="408" cy="480" r="9"/><path id="knobTick" d="M408 480 L408 472"/>
    <path d="M270 482 L330 482" stroke-width="2"/>
    <path d="M322 302 L322 206 M358 206 L358 302"/>
    <path d="M322 302 Q266 312 266 372 A74 74 0 1 0 414 372 Q414 312 358 302"/>
    <path d="M316 206 L364 206"/>
    <g id="bubbles" clip-path="url(#bulb)" stroke-width="2.4"></g>
    <g id="face">
      <g id="eyesOpen"><circle cx="318" cy="384" r="3.4" fill="${INK}"/><circle cx="362" cy="384" r="3.4" fill="${INK}"/></g>
      <g id="eyesSleep"><path d="M311 384 Q318 389 325 384"/><path d="M355 384 Q362 389 369 384"/></g>
      <g id="eyesHot"><path d="M312 379 L322 385 L312 391"/><path d="M368 379 L358 385 L368 391"/></g>
      <path id="mouth" d="M332 400 Q340 408 348 400"/>
      <path id="sweat" d="M392 340 Q399 352 392 357 Q385 352 392 340" stroke-width="2.4"/>
    </g>
    <path d="M322 206 L322 128 M358 206 L358 176 M358 152 L358 128"/>
    <path d="M316 128 L364 128"/>
    <path d="M324 128 L328 104 L352 104 L356 128"/>
    <path d="M334 104 L334 56 Q340 48 346 56 L346 104" stroke-width="2.6"/>
    <circle cx="340" cy="170" r="7" stroke-width="2.6"/>
    <path d="M338 70 L342 70 M338 84 L342 84" stroke-width="1.8"/>
    <path d="M358 152 L400 152 M358 176 L388 176"/>
    <path d="M400 152 L760 312 M388 176 L748 336" stroke-width="3"/>
    <path d="M430 140 L742 278 M408 192 L720 330"/>
    <path d="M430 140 L408 192 M742 278 L720 330" stroke-width="3"/>
    <path d="M454 150 Q462 108 520 92 Q600 74 640 40" stroke-width="11"/>
    <path d="M706 326 Q700 380 640 420 Q600 450 560 452" stroke-width="11"/>
    <path d="M760 312 Q778 320 778 348 L778 380 M748 336 Q766 342 766 356 L766 380"/>
    <path d="M760 392 L760 360 M790 392 L790 360 M754 360 L796 360"/>
    <path d="M760 392 L690 512 Q686 522 698 522 L852 522 Q864 522 860 512 L790 392"/>
    <g id="face2">
      <circle cx="760" cy="466" r="3.2" fill="${INK}"/><circle cx="796" cy="466" r="3.2" fill="${INK}"/>
      <path id="mouth2" d="M770 480 Q778 486 786 480"/>
    </g>
  </g>
  <g fill="none" stroke="#d7e8f7" stroke-width="5" stroke-linecap="round" filter="url(#wob)"><path d="M454 150 Q462 108 520 92 Q600 74 640 40"/><path d="M706 326 Q700 380 640 420 Q600 450 560 452"/></g>
  <g font-family="'Sofia Hand', 'EB Garamond', serif" font-size="21" fill="${INK}">
    <text x="372" y="66">thermometer</text><path d="M368 60 Q356 62 350 72" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" filter="url(#wob)"/>
    <text x="566" y="190" transform="rotate(24 566 190)">condenser</text>
    <text x="604" y="80">cold water in</text>
    <text x="876" y="440">your product</text><path d="M872 434 Q858 432 846 446" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" filter="url(#wob)"/>
  </g>
  <g id="drops" fill="${CLEAR}" stroke="${INK}" stroke-width="2.4"></g>
  <g id="fx" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" filter="url(#wob)"></g>
</svg>`;

const svg = wrap.querySelector('svg');
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, a, parent) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); (parent || svg).appendChild(e); return e; };
const g = { pot: $('potFill'), recv: $('recvFill'), coil: $('coil'), water: $('water'), bubbles: $('bubbles'), drops: $('drops'), fx: $('fx'), tcol: $('tcol'),
  open: $('eyesOpen'), sleep: $('eyesSleep'), hot: $('eyesHot'), mouth: $('mouth'), sweat: $('sweat'), mouth2: $('mouth2'), knob: $('knobTick'), turb: $('wobT') };

const dashes = Array.from({ length: 14 }, (_, i) => ({ t: i / 14, e: el('path', { d: '', stroke: '#6ea8de', 'stroke-width': 3, 'stroke-linecap': 'round', fill: 'none' }, g.water) }));
const J = { x0: 728, y0: 304, x1: 422, y1: 168 };
const bubs = Array.from({ length: 16 }, () => ({ x: 0, y: 0, r: 0, v: 0, on: false, e: el('circle', { cx: -50, cy: -50, r: 3, fill: 'rgba(255,255,255,.55)' }, g.bubbles) }));
const drops = Array.from({ length: 6 }, () => ({ y: 0, v: 0, on: false, e: el('path', { d: '', opacity: 0 }, g.drops) }));
const sparks = [];
function sparkle(x, y, s = 1) {
  const e = el('path', { d: `M${x} ${y - 9 * s} Q${x} ${y} ${x + 9 * s} ${y} Q${x} ${y} ${x} ${y + 9 * s} Q${x} ${y} ${x - 9 * s} ${y} Q${x} ${y} ${x} ${y - 9 * s} Z`, fill: '#fff6c8' }, g.fx);
  sparks.push({ e, life: 1.1 });
}
function heart(x, y) {
  const e = el('path', { d: `M${x} ${y + 6} C${x - 12} ${y - 2} ${x - 7} ${y - 12} ${x} ${y - 5} C${x + 7} ${y - 12} ${x + 12} ${y - 2} ${x} ${y + 6} Z`, fill: PINK }, g.fx);
  sparks.push({ e, life: 1.6, up: true });
}
const steam = Array.from({ length: 3 }, () => el('path', { d: '', opacity: 0 }, g.fx));

// ---------- the chemistry (ethyl acetate, bp 77.1 °C) ----------
const BP = 77.1;
const S = { heat: 5, T: 22, head: 22, pot: 50, got: 0, pureSum: 0, chip: false, stir: true, bumpT: 0, done: false, time: 0 };
const GOAL = { mL: 40, pure: 0.95, sec: 120 };
const ui = { heat: $('heat'), heatV: $('heat-v'), pot: $('t-pot'), head: $('t-head'), got: $('got'), pure: $('pure'), note: $('bench-note'), chip: $('chip'), stir: $('stir'), again: $('again') };
ui.heat.addEventListener('input', () => { S.heat = +ui.heat.value; ui.heatV.textContent = S.heat; });
ui.chip.addEventListener('click', () => { if (S.chip) return; S.chip = true; ui.chip.disabled = true; ui.chip.textContent = 'boiling chip in'; if (window.sfx) sfx.play('drop'); sparkle(390, 330); });
ui.stir.addEventListener('click', () => { S.stir = !S.stir; ui.stir.textContent = S.stir ? 'stirring' : 'stir'; ui.stir.setAttribute('aria-pressed', S.stir); });
ui.again.addEventListener('click', () => { Object.assign(S, { T: 22, head: 22, pot: 50, got: 0, pureSum: 0, chip: false, bumpT: 0, done: false, time: 0 }); ui.chip.disabled = false; ui.chip.textContent = 'add a boiling chip'; $('d-stars').textContent = ''; noteT = ''; say('turn the heat up and watch the thermometer.'); if (window.sfx) sfx.play('shuffle'); });
let noteT = '';
function say(t) { if (t !== noteT) { noteT = t; ui.note.textContent = t; } }

let dropAcc = 0;
function step(dt) {
  const target = 22 + S.heat * 13;
  const boiling = S.pot > 1 && S.T >= BP;
  const cap = S.pot > 1 ? BP + Math.max(0, target - BP) * 0.35 : target;
  S.T += (Math.min(target, cap) - S.T) * (1 - Math.exp(-dt * 0.45));
  const headTarget = boiling ? BP + Math.max(0, S.T - 100) * 0.4 : Math.max(22, S.T - 25);
  S.head += (headTarget - S.head) * (1 - Math.exp(-dt * (boiling ? 1.2 : 0.3)));
  let rate = 0, dropPure = 1;
  if (boiling) {
    rate = Math.min(1.6, (S.T - BP + 2) / 10) * 0.55;
    dropPure = 1 - Math.min(0.55, Math.max(0, S.T - 98) / 45);
    const mL = Math.min(S.pot - 1, rate * dt);
    S.pot -= mL; S.got += mL; S.pureSum += mL * dropPure;
    dropAcc += rate * dt * 1.4;
  }
  if (!S.done) S.time += dt;
  S.bumpT -= dt;
  if (boiling && !S.chip && S.T > 92 && S.bumpT <= 0 && Math.random() < dt * (S.stir ? 0.25 : 0.9)) {
    S.bumpT = 3; S.pot = Math.max(1, S.pot - 2.5); S.pureSum *= 0.94;
    say('it bumped! add a boiling chip, or turn the heat down.'); if (window.sfx) sfx.play('rattle');
  }
  const pure = S.got > 0 ? S.pureSum / S.got : 1;
  if (!S.done && S.pot <= 1.2) {
    S.done = true;
    const stars = (S.got >= GOAL.mL ? 1 : 0) + (pure >= GOAL.pure ? 1 : 0) + (S.time <= GOAL.sec ? 1 : 0);
    $('d-stars').textContent = '\u2605'.repeat(stars) + '\u2606'.repeat(3 - stars);
    say(stars === 3 ? 'three stars. clean, quick and nearly all of it.' : pure < GOAL.pure ? 'it came over dirty: too much heat. reset and go gentler.' : S.got < GOAL.mL ? 'it bumped and you lost some. use a boiling chip.' : 'clean, but slow. a little more heat next time.');
    if (window.sfx) sfx.play(stars === 3 ? 'done' : 'place');
    if (pure > 0.95) for (let i = 0; i < 5; i++) setTimeout(() => heart(760 + Math.random() * 40, 440), i * 200);
  } else if (!S.done && S.bumpT <= 0) {
    if (S.heat === 0) say('the hot plate is off. turn the heat up.');
    else if (!boiling) say(S.T < 60 ? 'warming up...' : 'almost at a boil. ethyl acetate boils at 77 °C.');
    else if (S.T > 98) say('too hot: the impurity is coming over with it.');
    else say('distilling. every drop is your product.');
  }
  $('d-time').textContent = Math.floor(S.time / 60) + ':' + String(Math.floor(S.time % 60)).padStart(2, '0');
  return { boiling, rate, pure, dropPure };
}

// ---------- draw ----------
let t0 = 0, last = performance.now(), boilT = 0, statT = 0, seed = 2, mood = '';
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; t0 += dt;
  const st = step(dt);
  boilT -= dt; if (boilT <= 0 && !still) { boilT = 0.13; seed = (seed % 6) + 1; g.turb.setAttribute('seed', seed); }
  const lvl = 450 - (S.pot / 50) * 105;
  g.pot.setAttribute('y', lvl.toFixed(1)); g.pot.setAttribute('height', (460 - lvl).toFixed(1));
  const wob = st.boiling ? Math.sin(t0 * 9) * 1.5 : 0;
  g.pot.setAttribute('transform', `translate(5 ${(4 + wob).toFixed(2)})`);
  const rl = Math.min(100, S.got / 45 * 100);
  g.recv.setAttribute('y', (520 - rl).toFixed(1)); g.recv.setAttribute('height', rl.toFixed(1));
  const p = st.pure; g.recv.setAttribute('fill', p > 0.95 ? CLEAR : p > 0.85 ? '#ecebc9' : '#e6cf9c');
  g.coil.setAttribute('opacity', (S.heat / 10 * 0.9).toFixed(2));
  g.knob.setAttribute('transform', `rotate(${S.heat * 27 - 135} 408 480)`);
  const h = 6 + Math.min(100, S.head / 160 * 100);
  g.tcol.setAttribute('y', (170 - h).toFixed(1)); g.tcol.setAttribute('height', h.toFixed(1));
  const m = S.bumpT > 2.2 ? 'shock' : S.T > 98 && st.boiling ? 'hot' : st.boiling ? 'happy' : S.T > 50 ? 'awake' : 'sleep';
  if (m !== mood) {
    mood = m;
    g.open.style.display = m === 'sleep' || m === 'hot' ? 'none' : '';
    g.sleep.style.display = m === 'sleep' ? '' : 'none';
    g.hot.style.display = m === 'hot' ? '' : 'none';
    g.mouth.setAttribute('d', m === 'shock' ? 'M334 398 a6 7 0 1 0 12 0 a6 7 0 1 0 -12 0' : m === 'hot' ? 'M330 404 Q335 398 340 404 Q345 410 350 404' : m === 'happy' ? 'M330 398 Q340 412 350 398' : m === 'sleep' ? 'M334 402 L346 402' : 'M332 400 Q340 406 348 400');
    g.sweat.style.display = m === 'hot' || m === 'shock' ? '' : 'none';
  }
  g.mouth2.setAttribute('d', S.got > 0.3 ? 'M768 478 Q778 490 788 478' : 'M770 480 Q778 484 786 480');
  const intensity = st.boiling ? Math.min(1, (S.T - BP + 3) / 14) : Math.max(0, (S.T - 60) / 40) * 0.2;
  const n = Math.round(bubs.length * intensity) + (S.bumpT > 2.2 ? bubs.length : 0);
  bubs.forEach((b, i) => {
    if (i < n) {
      if (!b.on || b.y < lvl + 4) { b.x = 290 + Math.random() * 100; b.y = 438 - Math.random() * 10; b.r = 2.5 + Math.random() * 4; b.v = 40 + Math.random() * 60; b.on = true; }
      b.y -= b.v * dt * (S.bumpT > 2.2 ? 3 : 1); b.x += Math.sin(t0 * 5 + i) * 0.4;
      b.e.setAttribute('cx', b.x.toFixed(1)); b.e.setAttribute('cy', b.y.toFixed(1)); b.e.setAttribute('r', (b.r * (1 + (438 - b.y) / 160)).toFixed(1));
    } else if (b.on) { b.on = false; b.e.setAttribute('cy', -50); }
  });
  steam.forEach((s, i) => {
    const on = st.boiling && S.T > 88;
    const k = (t0 * 0.6 + i / 3) % 1, x = 330 + i * 10, y = 44 - k * 40;
    s.setAttribute('d', on ? `M${x} ${(y + 14).toFixed(1)} q-6 -6 0 -12 q6 -6 0 -12` : '');
    s.setAttribute('opacity', on ? (1 - k).toFixed(2) : 0);
  });
  dashes.forEach((d) => {
    if (!still) d.t = (d.t + dt * 0.12) % 1;
    const x = J.x0 + (J.x1 - J.x0) * d.t, y = J.y0 + (J.y1 - J.y0) * d.t + Math.sin(d.t * 40) * 4;
    d.e.setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)} l-12 -5.3`);
  });
  while (dropAcc >= 1) { dropAcc -= 1; const d = drops.find((x) => !x.on); if (d) { d.on = true; d.y = 384; d.v = 0; } }
  drops.forEach((d) => {
    if (!d.on) return;
    d.v += 900 * dt; d.y += d.v * dt;
    d.e.setAttribute('d', `M772 ${(d.y - 8).toFixed(1)} Q778 ${(d.y + 2).toFixed(1)} 772 ${(d.y + 4).toFixed(1)} Q766 ${(d.y + 2).toFixed(1)} 772 ${(d.y - 8).toFixed(1)} Z`); d.e.setAttribute('opacity', 1);
    if (d.y > 520 - rl - 4) { d.on = false; d.e.setAttribute('opacity', 0); if (Math.random() < 0.35) sparkle(745 + Math.random() * 70, 500 - rl - Math.random() * 30, 0.7); if (window.sfx && Math.random() < 0.12) sfx.play('drop'); }
  });
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]; s.life -= dt;
    if (s.up) s.e.setAttribute('transform', `translate(0 ${(-(1.6 - s.life) * 50).toFixed(1)})`);
    s.e.setAttribute('opacity', Math.max(0, Math.min(1, s.life)).toFixed(2));
    if (s.life <= 0) { s.e.remove(); sparks.splice(i, 1); }
  }
  statT -= dt;
  if (statT <= 0) {
    statT = 0.2;
    ui.pot.textContent = Math.round(S.T) + ' °C'; ui.head.textContent = S.head.toFixed(1) + ' °C';
    ui.got.textContent = S.got.toFixed(1) + ' mL'; ui.pure.textContent = S.got > 0.05 ? Math.round(st.pure * 100) + '% pure' : '';
  }
  if (visible) requestAnimationFrame(frame); else running = false;
}
let visible = true, running = false;
new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }).observe(wrap);
ui.heat.value = S.heat; ui.heatV.textContent = S.heat;
wrap.classList.add('ready');
