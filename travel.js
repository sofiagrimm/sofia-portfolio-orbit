// travel.js: a hand-inked globe with every flight and drive on it, and a stack of tickets to pick from.
// Edit JOURNEYS to add a trip: from/to are [longitude, latitude].
(function () {
  const JOURNEYS = [
    { code: ['HKG', 'ORD'], from: [113.92, 22.31], to: [-87.9, 41.98], what: 'Hong Kong to Chicago', note: 'the big move. new school, new winters.', mode: 'fly' },
    { code: ['CHI', 'BAT'], from: [-87.63, 41.88], to: [-88.26, 41.84], what: 'Fermilab', note: 'training CNNs on Einstein rings', when: '2023', mode: 'drive' },
    { code: ['ORD', 'LHR'], from: [-87.9, 41.98], to: [0.12, 52.2], what: 'Cambridge', note: 'CCIR, a transit model in Julia', when: '2023', mode: 'fly' },
    { code: ['ORD', 'SVQ'], from: [-87.9, 41.98], to: [-5.98, 37.39], what: 'Sevilla', note: 'shadowing at Clínica Santa Isabel, all in Spanish', mode: 'fly' },
    { code: ['CHI', 'LAN'], from: [-87.63, 41.88], to: [-84.48, 42.7], what: 'East Lansing', note: 'the Sun Lab, top-down proteomics', mode: 'drive' },
    { code: ['ORD', 'SFO'], from: [-87.9, 41.98], to: [-122.17, 37.43], what: 'Palo Alto', note: 'Stan-X, a fly line of my own', mode: 'fly' },
    { code: ['ORD', 'HVN'], from: [-87.9, 41.98], to: [-72.93, 41.31], what: 'New Haven', note: 'Yale, class of 2029. Saybrook.', when: '2025', mode: 'fly' },
    { code: ['HVN', 'LEB'], from: [-72.93, 41.31], to: [-72.29, 43.7], what: 'Hanover', note: 'HackDartmouth, NeuroPrint', when: '2026', mode: 'drive' },
  ];
  const VISITED = ['United States of America', 'China', 'United Kingdom', 'Spain'];
  const svg = document.getElementById('globe'), list = document.getElementById('tickets');
  if (!svg || !window.d3) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play = (n) => { if (window.sfx) window.sfx.play(n); };
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

  const S = 500, R = 228;
  const proj = d3.geoOrthographic().scale(R).translate([S / 2, S / 2]).clipAngle(90).precision(0.4);
  const path = d3.geoPath(proj);
  let rot = [96, -28, 0];
  proj.rotate(rot);

  // layers
  const g = el('g', { filter: 'url(#wobG)' }, svg);
  el('circle', { cx: S / 2 + 12, cy: S / 2 + 12, r: R, fill: '#f6c3d6' }, g);                      // flat offset shadow
  const ocean = el('path', { fill: '#bcd9ef', stroke: 'none' }, g);
  const grat = el('path', { fill: 'none', stroke: '#7fa6cc', 'stroke-width': .8, 'stroke-dasharray': '2 4' }, g);
  const landG = el('g', {}, g);
  const routeG = el('g', {}, g);
  const rim = el('path', { fill: 'none', stroke: '#1d1b1a', 'stroke-width': 3.2 }, g);
  const gloss = el('path', { d: 'M120 140 Q150 92 210 70', fill: 'none', stroke: '#fff', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: .55 }, svg);
  const plane = el('g', { class: 'plane' }, svg);
  plane.innerHTML = '<path d="M-14 0 L12 -2 Q18 0 12 2 Z M-2 -1 L-8 -13 L-3 -13 L6 -1 Z M-2 1 L-8 13 L-3 13 L6 1 Z M-12 -1 L-15 -6 L-12 -6 L-8 -1Z M-12 1 L-15 6 L-12 6 L-8 1Z" fill="#fffaf3" stroke="#1d1b1a" stroke-width="1.6" stroke-linejoin="round"/>';
  plane.style.display = 'none';
  const sphere = { type: 'Sphere' }, graticule = d3.geoGraticule10();
  let countries = [], land = [];

  fetch('/vendor/geo/countries-110m.json').then((r) => r.json()).then((topo) => {
    const fc = topojson.feature(topo, topo.objects.countries);
    countries = fc.features;
    countries.forEach((f) => {
      const v = VISITED.includes(f.properties.name);
      f._p = el('path', { fill: v ? '#f4b3c9' : '#fffaf3', stroke: '#1d1b1a', 'stroke-width': v ? 1.5 : 1.1, 'stroke-linejoin': 'round' }, landG);
    });
    draw();
  });

  // routes and pins
  const routes = JOURNEYS.map((j, i) => {
    const line = { type: 'LineString', coordinates: arcPts(j.from, j.to) };
    const p = el('path', { class: 'route', fill: 'none', stroke: j.mode === 'drive' ? '#2a4fa8' : '#b23a48', 'stroke-width': 2.2, 'stroke-dasharray': j.mode === 'drive' ? '1 5' : '7 5', 'stroke-linecap': 'round' }, routeG);
    const a = el('circle', { r: 4.5, fill: '#fffaf3', stroke: '#1d1b1a', 'stroke-width': 1.6 }, routeG);
    const b = el('circle', { r: 4.5, fill: '#f4b3c9', stroke: '#1d1b1a', 'stroke-width': 1.6 }, routeG);
    return { j, line, p, a, b, i };
  });
  function arcPts(a, b) { const f = d3.geoInterpolate(a, b), n = 48, out = []; for (let i = 0; i <= n; i++) out.push(f(i / n)); return out; }
  function visible(c) { const r = proj.rotate(), d = d3.geoDistance(c, [-r[0], -r[1]]); return d < Math.PI / 2 - 0.02; }

  let sel = -1;
  function draw() {
    ocean.setAttribute('d', path(sphere)); grat.setAttribute('d', path(graticule)); rim.setAttribute('d', path(sphere));
    countries.forEach((f) => f._p.setAttribute('d', path(f) || ''));
    routes.forEach((r) => {
      r.p.setAttribute('d', path(r.line) || '');
      r.p.classList.toggle('on', r.i === sel); r.p.style.opacity = sel < 0 || r.i === sel ? 1 : .28;
      [[r.a, r.j.from], [r.b, r.j.to]].forEach(([c, ll]) => { const on = visible(ll), xy = proj(ll); c.style.display = on ? '' : 'none'; if (on) { c.setAttribute('cx', xy[0]); c.setAttribute('cy', xy[1]); } });
    });
  }

  // drag to spin, and a slow drift when left alone
  let drag = null, idle = 0, anim = null;
  svg.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, r: proj.rotate().slice() }; svg.setPointerCapture(e.pointerId); idle = 0; anim = null; });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return; const k = 0.32 * (S / svg.getBoundingClientRect().width);
    rot = [drag.r[0] + (e.clientX - drag.x) * k, Math.max(-70, Math.min(70, drag.r[1] - (e.clientY - drag.y) * k)), 0];
    proj.rotate(rot); draw();
  });
  svg.addEventListener('pointerup', () => { drag = null; });

  // fly to a journey: turn the globe to the middle of the route, then send the little plane along it
  function go(i) {
    sel = i; const r = routes[i], mid = d3.geoInterpolate(r.j.from, r.j.to)(0.5);
    const from = proj.rotate().slice(), to = [-mid[0], -mid[1] * 0.8, 0];
    let dl = to[0] - from[0]; dl = ((dl + 540) % 360) - 180; to[0] = from[0] + dl;
    const t0 = performance.now(), dur = still ? 1 : 900;
    anim = (now) => {
      const k = Math.max(0, Math.min(1, (now - t0) / dur)), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      rot = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e, 0]; proj.rotate(rot); draw();
      if (k >= 1) { anim = null; fly(r); }
    };
    list.querySelectorAll('.tk').forEach((t, k) => t.classList.toggle('on', k === i));
    play(r.j.mode === 'drive' ? 'slide' : 'shuffle');
  }
  let flight = null;
  function fly(r) {
    if (still) return;
    flight = { r, t0: performance.now(), dur: 1600 + r.line.coordinates.length * 10 };
    plane.style.display = '';
  }
  function tick(now) {
    if (anim) anim(now);
    else if (!drag && !flight && !still && sel < 0) { idle += 1; if (idle > 30) { rot = [rot[0] + 0.12, rot[1], 0]; proj.rotate(rot); draw(); } }
    if (flight) {
      const k = Math.max(0, Math.min(1, (now - flight.t0) / flight.dur)), c = flight.r.line.coordinates, f = k * (c.length - 1), i = Math.min(c.length - 2, Math.floor(f));
      const a = c[i], b = c[i + 1], ll = [a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i)];
      const p = proj(ll) || [0, 0], q = proj(b) || p, ang = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
      const lift = Math.sin(k * Math.PI) * 18;
      plane.setAttribute('transform', `translate(${p[0]} ${p[1] - lift}) rotate(${ang}) scale(${flight.r.j.mode === 'drive' ? 0.8 : 1.15})`);
      plane.style.opacity = visible(ll) ? 1 : 0;
      if (k >= 1) { flight = null; setTimeout(() => { plane.style.display = 'none'; }, 500); play('place'); }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // the tickets
  const R_EARTH = 3959;
  let miles = 0;
  JOURNEYS.forEach((j, i) => {
    const mi = Math.round(d3.geoDistance(j.from, j.to) * R_EARTH); miles += mi;
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" class="tk ${j.mode}" style="--r:${(i % 3 - 1) * 0.8}deg">
      <span class="stub"><b>${j.code[0]}</b><i aria-hidden="true">${j.mode === 'drive' ? 'by car' : '&#9992;'}</i><b>${j.code[1]}</b></span>
      <span class="body"><span class="what">${j.what}</span><span class="note">${j.note}</span><span class="meta">${j.when ? j.when + ', ' : ''}${mi.toLocaleString()} miles</span></span></button>`;
    li.firstChild.addEventListener('click', () => go(i));
    li.firstChild.addEventListener('mouseenter', () => { if (sel !== i) { sel = i; draw(); } });
    list.appendChild(li);
  });
  list.addEventListener('mouseleave', () => { if (!flight && !anim) { sel = -1; draw(); list.querySelectorAll('.tk').forEach((t) => t.classList.remove('on')); } });
  const st = document.getElementById('stamps');
  if (st) st.innerHTML = `<span><b>${JOURNEYS.length}</b>journeys</span><span><b>${VISITED.length}</b>countries</span><span><b>${miles.toLocaleString()}</b>miles</span>`;
  // the boiling line
  if (!still) { const t = document.getElementById('wobGT'); let k = 2; setInterval(() => { k = k % 5 + 1; t.setAttribute('seed', k); }, 140); }
  draw();
})();
