// lego.js: a little brick table under the crossword. Click to place, drag to turn the table,
// and see if you can build the house from her brick set, "A House Like Yours".
import * as THREE from '/vendor/three.module.min.js';

const root = document.getElementById('bricks');
if (root) start();

function start() {
  const canvas = root.querySelector('canvas');
  const $ = (s) => root.querySelector(s);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play = (n) => { if (window.sfx) window.sfx.play(n); };

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
  catch (e) { root.classList.add('no-gl'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xfdf6ee);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 200);
  scene.add(new THREE.AmbientLight(0xffffff, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-10, 22, 12); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
  sun.shadow.bias = -0.001;
  scene.add(sun);

  // flat cartoon shading: three tones and an ink outline
  const grad = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 3, 1);
  grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
  const toonCache = {};
  const toon = (c) => toonCache[c] || (toonCache[c] = new THREE.MeshToonMaterial({ color: c, gradientMap: grad }));
  const INK = new THREE.MeshBasicMaterial({ color: 0x1d1b1a, side: THREE.BackSide });

  const N = 16, H = 1.2, LEVELS = 12;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(N, 0.4, N), toon(0xb9d7a0));
  plate.position.y = -0.2; plate.receiveShadow = true; scene.add(plate);
  const plateInk = new THREE.Mesh(plate.geometry, INK); plateInk.scale.set(1 + 0.12 / N, 1 + 0.12 / 0.4, 1 + 0.12 / N); plate.add(plateInk);
  // studs, all of them in one instanced mesh
  const studGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 16);
  const MAXS = 4000;
  const studs = new THREE.InstancedMesh(studGeo, new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }), MAXS);
  studs.castShadow = true; studs.receiveShadow = true; scene.add(studs);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  let studN = 0;
  const plateStuds = [];
  for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) plateStuds.push([x - N / 2 + 0.5, 0.1, z - N / 2 + 0.5, 0xa9cb8c]);

  // occupancy: cell -> brick
  const occ = new Map();
  const key = (x, z, l) => x + ',' + z + ',' + l;
  const bricks = [];
  const history = [];

  // the goal: a little gabled house with a door and two windows
  const target = new Set();
  (function house() {
    const x0 = 4, x1 = 11, z0 = 5, z1 = 10;
    for (let l = 0; l < 4; l++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const edge = x === x0 || x === x1 || z === z0 || z === z1;
      if (!edge) continue;
      if (z === z1 && (x === 7 || x === 8) && l < 2) continue;             // the door
      if (z === z1 && (x === 5 || x === 10) && l === 2) continue;          // windows
      target.add(key(x, z, l));
    }
    for (let x = x0; x <= x1; x++) { for (let z = z0 + 1; z <= z1 - 1; z++) target.add(key(x, z, 4)); for (let z = z0 + 2; z <= z1 - 2; z++) target.add(key(x, z, 5)); }
  })();
  const tcells = [...target].map((k) => k.split(',').map(Number));
  const ghost = new THREE.InstancedMesh(new THREE.BoxGeometry(0.94, H * 0.94, 0.94),
    new THREE.MeshBasicMaterial({ color: 0x2346a8, transparent: true, opacity: 0.07, depthWrite: false }), tcells.length);
  scene.add(ghost);
  let goalOn = true;

  function cellPos(x, z, l) { return [x - N / 2 + 0.5, l * H + H / 2, z - N / 2 + 0.5]; }

  function refreshStuds() {
    studN = 0;
    const put = (x, y, z, c) => { if (studN >= MAXS) return; m4.makeTranslation(x, y, z); studs.setMatrixAt(studN, m4); studs.setColorAt(studN, col.set(c)); studN++; };
    plateStuds.forEach(([x, y, z, c]) => { const cx = Math.floor(x + N / 2), cz = Math.floor(z + N / 2); if (!occ.has(key(cx, cz, 0))) put(x, y, z, c); });
    for (const b of bricks) for (let i = 0; i < b.w; i++) for (let j = 0; j < b.d; j++) {
      if (occ.has(key(b.x + i, b.z + j, b.l + 1))) continue;
      const [x, , z] = cellPos(b.x + i, b.z + j, b.l); put(x, (b.l + 1) * H + 0.1, z, b.c);
    }
    studs.count = studN; studs.instanceMatrix.needsUpdate = true; if (studs.instanceColor) studs.instanceColor.needsUpdate = true;
  }
  function refreshGoal() {
    let got = 0;
    tcells.forEach(([x, z, l], i) => {
      const filled = occ.has(key(x, z, l)); if (filled) got++;
      const [px, py, pz] = cellPos(x, z, l);
      m4.makeScale(filled || !goalOn ? 0 : 1, filled || !goalOn ? 0 : 1, filled || !goalOn ? 0 : 1).setPosition(px, py, pz);
      ghost.setMatrixAt(i, m4);
    });
    ghost.instanceMatrix.needsUpdate = true;
    const pct = Math.round(100 * got / tcells.length);
    $('.bk-prog b').textContent = pct + '%';
    $('.bk-bar i').style.width = pct + '%';
    if (pct === 100 && goalOn && !done) { done = true; play('done'); say('you built it. that is the house from my brick set.'); cheer(); }
    if (pct < 100) done = false;
  }
  let done = false;

  function makeBrick(x, z, l, w, d, c) {
    const g = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, H - 0.02, d - 0.04), toon(c));
    g.castShadow = g.receiveShadow = true;
    const ink = new THREE.Mesh(g.geometry, INK); ink.scale.set(1 + 0.1 / w, 1 + 0.1 / H, 1 + 0.1 / d); g.add(ink);
    const [px, , pz] = cellPos(x, z, l);
    g.position.set(px + (w - 1) / 2, l * H + H / 2, pz + (d - 1) / 2);
    const b = { x, z, l, w, d, c, mesh: g };
    g.userData.brick = b; scene.add(g); bricks.push(b);
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) occ.set(key(x + i, z + j, l), b);
    if (!still) { g.scale.set(1, 0.01, 1); pops.push({ g, t: 0 }); }
    return b;
  }
  function removeBrick(b) {
    scene.remove(b.mesh); b.mesh.geometry.dispose();
    bricks.splice(bricks.indexOf(b), 1);
    for (let i = 0; i < b.w; i++) for (let j = 0; j < b.d; j++) occ.delete(key(b.x + i, b.z + j, b.l));
  }
  function fits(x, z, l, w, d) {
    if (x < 0 || z < 0 || x + w > N || z + d > N || l < 0 || l >= LEVELS) return false;
    let support = l === 0;
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
      if (occ.has(key(x + i, z + j, l))) return false;
      if (l > 0 && occ.has(key(x + i, z + j, l - 1))) support = true;
    }
    return support;
  }

  // ---- the controls ----
  const state = { w: 2, d: 2, c: 0xf4b3c9, erase: false };
  root.querySelectorAll('[data-size]').forEach((b) => b.addEventListener('click', () => {
    const [w, d] = b.dataset.size.split('x').map(Number); state.w = w; state.d = d; state.erase = false;
    root.querySelectorAll('[data-size],[data-tool]').forEach((o) => o.setAttribute('aria-pressed', o === b)); play('key'); preview(); need();
  }));
  root.querySelectorAll('[data-color]').forEach((b) => b.addEventListener('click', () => {
    state.c = parseInt(b.dataset.color.slice(1), 16); state.erase = false;
    root.querySelectorAll('[data-color]').forEach((o) => o.setAttribute('aria-pressed', o === b));
    root.querySelector('[data-tool="erase"]').setAttribute('aria-pressed', 'false'); play('key'); preview(); need();
  }));
  $('[data-tool="turn"]').addEventListener('click', turn);
  $('[data-tool="erase"]').addEventListener('click', (e) => { state.erase = !state.erase; e.currentTarget.setAttribute('aria-pressed', state.erase); play('toggle'); preview(); need(); });
  $('[data-tool="undo"]').addEventListener('click', undo);
  $('[data-tool="reset"]').addEventListener('click', () => { [...bricks].forEach(removeBrick); history.length = 0; refreshStuds(); refreshGoal(); play('shuffle'); say('fresh table'); need(); });
  $('[data-tool="goal"]').addEventListener('click', (e) => { goalOn = !goalOn; e.currentTarget.setAttribute('aria-pressed', goalOn); root.classList.toggle('free', !goalOn); refreshGoal(); need(); });
  function turn() { [state.w, state.d] = [state.d, state.w]; play('click'); preview(); need(); }
  function undo() {
    const h = history.pop(); if (!h) return;
    if (h.add) removeBrick(h.add); else if (h.del) { const b = h.del; makeBrick(b.x, b.z, b.l, b.w, b.d, b.c); }
    refreshStuds(); refreshGoal(); play('paper'); need();
  }
  addEventListener('keydown', (e) => {
    if (!root.matches(':hover') && !root.contains(document.activeElement)) return;
    if (e.key === 'r' || e.key === 'R') { e.preventDefault(); turn(); }
    if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); undo(); }
  });

  // ---- pointer: drag turns the table, a tap places or removes ----
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  const view = { th: 0.62, ph: 0.92, r: 30 };
  let drag = null;
  const ghostOne = new THREE.Mesh(new THREE.BoxGeometry(1, H, 1), new THREE.MeshBasicMaterial({ color: 0xef7fb4, transparent: true, opacity: 0.45, depthWrite: false }));
  ghostOne.visible = false; scene.add(ghostOne);
  let aim = null;
  function pick(ev) {
    const r = canvas.getBoundingClientRect();
    mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects([plate, ...bricks.map((b) => b.mesh)], false)[0];
    if (!hit) return null;
    const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    if (state.erase) return hit.object.userData.brick ? { brick: hit.object.userData.brick } : null;
    const p = hit.point.clone().addScaledVector(n, 0.05);
    const cx = Math.floor(p.x + N / 2), cz = Math.floor(p.z + N / 2), l = Math.max(0, Math.floor(p.y / H));
    const x = cx - Math.floor((state.w - 1) / 2), z = cz - Math.floor((state.d - 1) / 2);
    return { x: Math.max(0, Math.min(N - state.w, x)), z: Math.max(0, Math.min(N - state.d, z)), l };
  }
  function preview(ev) {
    if (ev) aim = pick(ev);
    if (!aim) { ghostOne.visible = false; return; }
    if (aim.brick) {
      const b = aim.brick; ghostOne.visible = true; ghostOne.material.color.set(0xb0243a);
      ghostOne.scale.set(b.w + 0.1, 1.08, b.d + 0.1); ghostOne.position.copy(b.mesh.position); return;
    }
    if (aim.x == null) { ghostOne.visible = false; return; }
    const ok = fits(aim.x, aim.z, aim.l, state.w, state.d);
    const [px, , pz] = cellPos(aim.x, aim.z, aim.l);
    ghostOne.visible = true; ghostOne.material.color.set(ok ? state.c : 0x8a8580);
    ghostOne.scale.set(state.w, 1, state.d);
    ghostOne.position.set(px + (state.w - 1) / 2, aim.l * H + H / 2, pz + (state.d - 1) / 2);
  }
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, th: view.th, ph: view.ph, moved: false, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 6) drag.moved = true;
      if (drag.moved) { view.th = drag.th - dx * 0.008; view.ph = Math.max(0.25, Math.min(1.35, drag.ph - dy * 0.006)); ghostOne.visible = false; need(); return; }
    }
    preview(e); need();
  });
  canvas.addEventListener('pointerup', (e) => {
    const was = drag; drag = null; if (!was || was.moved) return;
    aim = pick(e);
    if (aim && aim.brick) { const b = aim.brick; removeBrick(b); history.push({ del: b }); play('paper'); }
    else if (aim && aim.x != null && fits(aim.x, aim.z, aim.l, state.w, state.d)) { const b = makeBrick(aim.x, aim.z, aim.l, state.w, state.d, state.c); history.push({ add: b }); play('place'); }
    else { play('wrong'); }
    refreshStuds(); refreshGoal(); preview(e); need();
  });
  canvas.addEventListener('pointerleave', () => { ghostOne.visible = false; need(); });
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault(); const was = state.erase; state.erase = true; const a = pick(e); state.erase = was;
    if (a && a.brick) { removeBrick(a.brick); history.push({ del: a.brick }); play('paper'); refreshStuds(); refreshGoal(); need(); }
  });

  // ---- a tiny cheer when the house is done ----
  const pops = [], confetti = [];
  function cheer() {
    if (still) return;
    const cols = [0xf4b3c9, 0xef7fb4, 0xbcd9ef, 0x2a4fa8, 0xf6d36b, 0xb9d7a0];
    for (let i = 0; i < 70; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 0.4), new THREE.MeshBasicMaterial({ color: cols[i % 6] }));
      m.position.set((Math.random() - 0.5) * 4, 9, (Math.random() - 0.5) * 4); scene.add(m);
      confetti.push({ m, vx: (Math.random() - 0.5) * 9, vy: 4 + Math.random() * 6, vz: (Math.random() - 0.5) * 9, t: 0 });
    }
  }
  function say(t) { const s = $('.bk-say'); s.textContent = t; s.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => s.classList.remove('on'), 2600); }

  // ---- render only when something changed ----
  let dirty = true, last = performance.now();
  function need() { dirty = true; }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; view.r = camera.aspect < 1.2 ? 30 + (1.2 - camera.aspect) * 34 : 30; camera.updateProjectionMatrix(); need();
  }
  new ResizeObserver(size).observe(canvas);
  let visible = true;
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) need(); }).observe(canvas);
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (pops.length) { for (const p of pops) { p.t += dt * 5; const k = Math.min(1, p.t); const c1 = 1.70158, e = 1 + (c1 + 1) * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); p.g.scale.y = k >= 1 ? 1 : Math.max(0.01, e); } for (let i = pops.length - 1; i >= 0; i--) if (pops[i].t >= 1) pops.splice(i, 1); dirty = true; }
    if (confetti.length) {
      for (const c of confetti) { c.t += dt; c.vy -= 14 * dt; c.m.position.x += c.vx * dt; c.m.position.y += c.vy * dt; c.m.position.z += c.vz * dt; c.m.rotation.x += dt * 6; c.m.rotation.z += dt * 4; }
      for (let i = confetti.length - 1; i >= 0; i--) if (confetti[i].m.position.y < 0) { scene.remove(confetti[i].m); confetti.splice(i, 1); }
      dirty = true;
    }
    if (dirty && visible) {
      const r = view.r, s = Math.sin(view.ph);
      camera.position.set(Math.sin(view.th) * s * r, Math.cos(view.ph) * r + 1, Math.cos(view.th) * s * r);
      camera.lookAt(0, 2, 0);
      renderer.render(scene, camera); dirty = false;
    }
    requestAnimationFrame(frame);
  }
  refreshStuds(); refreshGoal(); size(); requestAnimationFrame(frame);
}
