// travel.js: after Sofia's original lab globe. A big cartoon globe rises out of the bottom of the sheet,
// land drawn as soft blobs with no borders, the tickets sit in a ring around it, and picking one turns the
// globe and flies a little plane along that route. Edit JOURNEYS to add a trip: from/to are [longitude, latitude].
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
  const svg = document.getElementById('globe'), list = document.getElementById('tickets');
  const trip = document.querySelector('.trip'), orbit = document.querySelector('.orbit');
  const card = document.getElementById('postcard'), pick = document.getElementById('pick');
  if (!svg || !window.d3) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play = (n) => { if (window.sfx) window.sfx.play(n); };
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const R_EARTH = 3959;

  // soft cartoon land: blur the land shape and threshold it so coasts round off and tiny islands melt,
  // then ink only the outer edge (the same trick as her original felt-map globe, done in 2D)
  const defs = el('defs', {}, svg);
  const blob = el('filter', { id: 'blobLand', filterUnits: 'userSpaceOnUse', x: 0, y: 0, width: 100, height: 100, 'color-interpolation-filters': 'sRGB' }, defs);
  blob.innerHTML = '<feGaussianBlur in="SourceAlpha" stdDeviation="5.5" result="b"/>' +
    '<feColorMatrix in="b" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 26 -12" result="a"/>' +
    '<feFlood flood-color="#c9e3ad" result="fc"/><feComposite in="fc" in2="a" operator="in" result="fill"/>' +
    '<feMorphology in="a" operator="erode" radius="1.4" result="ae"/><feComposite in="a" in2="ae" operator="out" result="edge"/>' +
    '<feFlood flood-color="#1d1b1a"/><feComposite in2="edge" operator="in" result="ink"/>' +
    '<feMerge><feMergeNode in="fill"/><feMergeNode in="ink"/></feMerge>';
  const wob = el('filter', { id: 'wobT', x: '-5%', y: '-5%', width: '110%', height: '110%' }, defs);
  wob.innerHTML = '<feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G"/>';

  const ringC = el('circle', { fill: 'none', stroke: '#e58aa8', 'stroke-width': 2, 'stroke-dasharray': '6 9', 'stroke-linecap': 'round' }, svg);
  const g = el('g', { filter: 'url(#wobT)' }, svg);
  const sea = el('circle', { class: 'sea', fill: '#bcd9ef' }, g);
  const grat = el('path', { fill: 'none', stroke: '#8fb2d4', 'stroke-width': .9, 'stroke-dasharray': '2 5' }, g);
  const landP = el('path', { fill: '#000', filter: 'url(#blobLand)' }, g);
  const routeG = el('g', {}, g);
  const pinG = el('g', {}, g);
  const rim = el('circle', { fill: 'none', stroke: '#1d1b1a', 'stroke-width': 3.2 }, g);
  const plane = el('g', { class: 'plane' }, svg);
  plane.innerHTML = '<path d="M-14 0 L12 -2 Q18 0 12 2 Z M-2 -1 L-8 -13 L-3 -13 L6 -1 Z M-2 1 L-8 13 L-3 13 L6 1 Z M-12 -1 L-15 -6 L-12 -6 L-8 -1Z M-12 1 L-15 6 L-12 6 L-8 1Z" fill="#fffaf3" stroke="#1d1b1a" stroke-width="1.6" stroke-linejoin="round"/>';
  plane.style.display = 'none';

  const proj = d3.geoOrthographic().clipAngle(90).precision(0.5);
  const path = d3.geoPath(proj);
  const sphere = { type: 'Sphere' }, graticule = d3.geoGraticule().step([20, 20])();
  let land = null, W = 0, H = 0, R = 0, cx = 0, cy = 0, lift = 50, wide = true;
  let rot = [40, 0, 0];

  fetch('/vendor/geo/countries-110m.json').then((r) => r.json()).then((topo) => { land = topojson.feature(topo, topo.objects.land); draw(); });

  // routes and pins
  const routes = JOURNEYS.map((j, i) => {
    const line = { type: 'LineString', coordinates: arcPts(j.from, j.to) };
    const p = el('path', { fill: 'none', stroke: j.mode === 'drive' ? '#2a4fa8' : '#b23a48', 'stroke-width': 2.4, 'stroke-dasharray': j.mode === 'drive' ? '1 6' : '8 6', 'stroke-linecap': 'round' }, routeG);
    return { j, line, p, i, mi: Math.round(d3.geoDistance(j.from, j.to) * R_EARTH) };
  });
  const PINC = ['#f4b3c9', '#f3c969', '#b9a7ea', '#9fd0c0', '#f39a8c'];
  const spots = [];
  JOURNEYS.forEach((j) => [j.from, j.to].forEach((ll) => { if (!spots.some((s) => d3.geoDistance(s.ll, ll) < 0.004)) spots.push({ ll }); }));
  spots.forEach((s, k) => {
    s.g = el('g', {}, pinG);
    el('line', { x1: 0, y1: 0, x2: 0, y2: -13, stroke: '#1d1b1a', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, s.g);
    el('circle', { cx: 0, cy: -15, r: 5.5, fill: PINC[k % PINC.length], stroke: '#1d1b1a', 'stroke-width': 1.6 }, s.g);
  });
  function arcPts(a, b) { const f = d3.geoInterpolate(a, b), n = 64, out = []; for (let i = 0; i <= n; i++) out.push(f(i / n)); return out; }
  function visible(c) { const r = proj.rotate(), d = d3.geoDistance(c, [-r[0], -r[1]]); return d < Math.PI / 2 - 0.02; }

  // where the focus point of a route should sit on the visible cap
  function focusRot(ll) { return [-ll[0], Math.max(-80, Math.min(80, -(ll[1] - lift))), 0]; }

  function layout() {
    const b = orbit.getBoundingClientRect(); W = b.width; H = b.height; wide = innerWidth > 900;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    blob.setAttribute('width', W); blob.setAttribute('height', H);
    if (wide) { R = Math.min(W * 0.4, H * 0.9); cx = W * 0.56; cy = H * 0.47 + R; }
    else { R = Math.min(W * 0.62, 330); cx = W / 2; cy = H * 0.36 + R; }
    lift = Math.asin(Math.min(0.95, (cy - H * (wide ? 0.62 : 0.58)) / R)) * 180 / Math.PI;
    proj.scale(R).translate([cx, cy]);
    ringC.setAttribute('cx', cx); ringC.setAttribute('cy', cy); ringC.setAttribute('r', R + 22);
    [sea, rim].forEach((c) => { c.setAttribute('cx', cx); c.setAttribute('cy', cy); c.setAttribute('r', R); });
    placeTickets();
    draw();
  }

  function placeTickets() {
    const items = [...list.children];
    if (!wide) { items.forEach((li) => { li.style.left = li.style.top = ''; li.style.removeProperty('--r'); }); return; }
    const off = orbit.offsetTop, Rt = R + 112, halfW = 104, halfH = 34;
    const sinR = Math.min(0.99, (W - cx - halfW - 6) / Rt), sinL = Math.min(0.99, (cx - halfW - 6) / Rt);
    const cosB = Math.max(0.05, (cy - (H - halfH - 140)) / Rt);
    const right = Math.min(Math.asin(sinR), Math.acos(cosB)), left = -Math.min(Math.asin(sinL), Math.acos(cosB));
    items.forEach((li, i) => {
      const t = left + (right - left) * (i / Math.max(1, items.length - 1)), rr = Rt + (i % 2 ? 46 : 0);
      li.style.left = (cx + rr * Math.sin(t)) + 'px';
      li.style.top = (off + cy - rr * Math.cos(t)) + 'px';
      li.style.setProperty('--r', (t * 180 / Math.PI * 0.3).toFixed(1) + 'deg');
    });
    if (pick && items[0]) { const l = parseFloat(items[0].style.left), tp = parseFloat(items[0].style.top); pick.style.left = Math.max(4, l - 150) + 'px'; pick.style.top = (tp - 110) + 'px'; }
  }

  let sel = -1;
  function draw() {
    proj.rotate(rot);
    grat.setAttribute('d', path(graticule) || '');
    if (land) landP.setAttribute('d', path(land) || '');
    routes.forEach((r) => { r.p.setAttribute('d', path(r.line) || ''); r.p.style.opacity = sel < 0 || r.i === sel ? 1 : .25; r.p.setAttribute('stroke-width', r.i === sel ? 3.4 : 2.4); });
    spots.forEach((s) => { const on = visible(s.ll), xy = proj(s.ll); s.g.style.display = on ? '' : 'none'; if (on) s.g.setAttribute('transform', `translate(${xy[0]} ${xy[1]})`); });
  }

  // drag to spin (no drifting on its own: motion only when touched)
  let drag = null;
  svg.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, r: rot.slice() }; svg.setPointerCapture(e.pointerId); anim = null; });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return; const k = 0.28 * (300 / R);
    rot = [drag.r[0] + (e.clientX - drag.x) * k, Math.max(-80, Math.min(80, drag.r[1] - (e.clientY - drag.y) * k)), 0];
    draw();
  });
  svg.addEventListener('pointerup', () => { drag = null; });

  // pick a ticket: turn the globe so the route sits on the visible cap, then fly the plane along it
  let anim = null, flight = null;
  function go(i) {
    sel = i; const r = routes[i], mid = d3.geoInterpolate(r.j.from, r.j.to)(0.5);
    const from = rot.slice(), to = focusRot(mid);
    let dl = to[0] - from[0]; dl = ((dl + 540) % 360) - 180; to[0] = from[0] + dl;
    const t0 = performance.now(), dur = still ? 1 : 900;
    flight = null; plane.style.display = 'none';
    anim = (now) => {
      const k = Math.max(0, Math.min(1, (now - t0) / dur)), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      rot = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e, 0]; draw();
      if (k >= 1) { anim = null; fly(r); }
    };
    list.querySelectorAll('.tk').forEach((t, k) => t.classList.toggle('on', k === i));
    card.innerHTML = `<span class="w">${r.j.what}</span><span class="n">${r.j.note}</span><span class="m">${r.j.when ? r.j.when + ', ' : ''}${r.mi.toLocaleString()} miles ${r.j.mode === 'drive' ? 'by car' : 'by air'}</span>`;
    card.classList.add('on');
    play(r.j.mode === 'drive' ? 'slide' : 'shuffle');
    if (still) draw();
  }
  function fly(r) {
    if (still) return;
    flight = { r, t0: performance.now(), dur: 1500 + Math.min(1600, r.mi * 0.25) };
    plane.style.display = '';
  }
  function tick(now) {
    if (anim) anim(now);
    if (flight) {
      const k = Math.max(0, Math.min(1, (now - flight.t0) / flight.dur)), c = flight.r.line.coordinates, f = k * (c.length - 1), i = Math.min(c.length - 2, Math.floor(f));
      const a = c[i], b = c[i + 1], ll = [a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i)];
      const p = proj(ll) || [0, 0], q = proj(b) || p, ang = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
      const up = Math.sin(k * Math.PI) * (flight.r.j.mode === 'drive' ? 4 : 34);
      plane.setAttribute('transform', `translate(${p[0]} ${p[1] - up}) rotate(${ang}) scale(${flight.r.j.mode === 'drive' ? 1.1 : 1.7})`);
      plane.style.opacity = visible(ll) ? 1 : 0.15;
      if (k >= 1) { flight = null; setTimeout(() => { plane.style.display = 'none'; }, 700); play('place'); }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // the tickets
  JOURNEYS.forEach((j, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" class="tk ${j.mode}" aria-label="${j.what}: ${j.note}. ${routes[i].mi.toLocaleString()} miles">
      <span class="stub"><b>${j.code[0]}</b><i aria-hidden="true">${j.mode === 'drive' ? 'by car' : '&#9992;'}</i><b>${j.code[1]}</b></span>
      <span class="body"><span class="what">${j.what}</span><span class="meta">${j.when ? j.when + ', ' : ''}${routes[i].mi.toLocaleString()} mi</span></span></button>`;
    li.firstChild.addEventListener('click', () => go(i));
    li.firstChild.addEventListener('mouseenter', () => { if (sel !== i && !flight && !anim) { sel = i; draw(); } });
    list.appendChild(li);
  });
  list.addEventListener('mouseleave', () => { if (!flight && !anim && !card.classList.contains('on')) { sel = -1; draw(); } });

  rot = focusRot([-45, 38]);
  addEventListener('resize', layout);
  layout();
})();
