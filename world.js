// world.js: a walled race track you roll a cue ball around, past little models of the places in Sofia's life.
// Arrows / WASD / drag to roll, space to hop, R to go back to the last place, enter to open a page.
import * as THREE from '/vendor/three.module.min.js';

const $ = (id) => document.getElementById(id);
const canvas = $('world');
const isTouch = matchMedia('(pointer: coarse)').matches;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const play = (n) => { if (window.sfx) window.sfx.play(n); };
// fonts first, so every painted word and sign uses them
try { await Promise.race([Promise.all(['400 40px "EB Garamond"', '600 40px "EB Garamond"', 'italic 400 40px "EB Garamond"', '400 40px "Pinyon Script"', '400 40px "Sofia Hand"', '500 40px Jost', '700 40px Jost'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]); } catch (e) {}

// ---------- renderer ----------
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { document.documentElement.classList.add('no-gl'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const BG = 0xfdf6ee;
const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 60, 120);
const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 260);
const CAM = new THREE.Vector3(0, 24, 19);
scene.add(new THREE.AmbientLight(0xffffff, 1.15));
const sun = new THREE.DirectionalLight(0xffffff, 1.7);
sun.position.set(-8, 22, 10); sun.castShadow = true;
sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 70 });
sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.8 ? 50 : 34; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- the cartoon look: three flat tones and an ink outline ----------
const grad = new THREE.DataTexture(new Uint8Array([155, 155, 155, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 3, 1);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const tcache = {};
const toon = (c) => tcache[c] || (tcache[c] = new THREE.MeshToonMaterial({ color: c, gradientMap: grad }));
const toonMap = (map) => new THREE.MeshToonMaterial({ map, gradientMap: grad });
const INK = new THREE.MeshBasicMaterial({ color: 0x1d1b1a, side: THREE.BackSide });
const _b = new THREE.Vector3(), _c = new THREE.Vector3();
function ink(m, t = 0.06) {
  m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox; bb.getSize(_b); bb.getCenter(_c);
  const h = new THREE.Mesh(m.geometry, INK); h.userData.hull = true;
  const sx = _b.x > 0.01 ? (_b.x + 2 * t) / _b.x : 1, sy = _b.y > 0.01 ? (_b.y + 2 * t) / _b.y : 1, sz = _b.z > 0.01 ? (_b.z + 2 * t) / _b.z : 1;
  h.scale.set(sx, sy, sz); h.position.set(_c.x * (1 - sx), _c.y * (1 - sy), _c.z * (1 - sz));
  m.add(h); return m;
}
function mesh(geo, mat, parent, x = 0, y = 0, z = 0, opts = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast !== false; m.receiveShadow = true;
  if (opts.ink !== false) ink(m, opts.t || 0.06);
  (parent || scene).add(m); return m;
}
const box = (w, h, d, c, p, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'number' ? toon(c) : c, p, x, y + h / 2, z, o);
const cyl = (rt, rb, h, c, p, x, y, z, seg = 20, o) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof c === 'number' ? toon(c) : c, p, x, y + h / 2, z, o);
const cone = (r, h, c, p, x, y, z, seg = 4, o) => mesh(new THREE.ConeGeometry(r, h, seg), toon(c), p, x, y + h / 2, z, o);
const sph = (r, c, p, x, y, z, o) => mesh(new THREE.SphereGeometry(r, 20, 14), toon(c), p, x, y, z, o);
function prism(len, w, h, c, p, x, y, z) {
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2);
  return mesh(g, toon(c), p, x, y, z);
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// a wall face with drawn windows: 'gothic' (pointed), 'grid', 'x' (braced), 'brick' (piers)
const fcache = {};
function facade(bg, kind, cols, rows, door) {
  const k = [bg, kind, cols, rows, door].join('|'); if (fcache[k]) return fcache[k];
  const t = canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (kind === 'brick') { g.fillStyle = 'rgba(120,50,40,.22)'; for (let i = 0; i < 8; i++) g.fillRect(i * 32, 0, 9, H); }
    g.strokeStyle = '#1d1b1a'; g.lineWidth = 4; g.fillStyle = '#d7e8f7';
    const mx = 26, my = 30, cw = (W - 2 * mx) / cols, ch = (H - 2 * my - (door ? 50 : 0)) / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = mx + c * cw + cw * 0.22, y = my + r * ch + ch * 0.15, w = cw * 0.56, h = ch * 0.7;
      g.beginPath();
      if (kind === 'gothic') { g.moveTo(x, y + h); g.lineTo(x, y + w * 0.5); g.quadraticCurveTo(x, y, x + w / 2, y - w * 0.15); g.quadraticCurveTo(x + w, y, x + w, y + w * 0.5); g.lineTo(x + w, y + h); g.closePath(); }
      else g.rect(x, y, w, h);
      g.fill(); g.stroke();
      if (kind === 'gothic') { g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.lineWidth = 2; g.stroke(); g.lineWidth = 4; }
    }
    if (kind === 'x') { g.lineWidth = 3; g.strokeStyle = '#fffaf3'; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 90, H); g.lineTo(i * 90 + H, 0); g.stroke(); g.beginPath(); g.moveTo(i * 90 + H, H); g.lineTo(i * 90, 0); g.stroke(); } }
    if (door) { g.fillStyle = '#4a1631'; g.strokeStyle = '#1d1b1a'; g.lineWidth = 4; g.beginPath(); g.moveTo(W / 2 - 24, H); g.lineTo(W / 2 - 24, H - 46); g.quadraticCurveTo(W / 2, H - 76, W / 2 + 24, H - 46); g.lineTo(W / 2 + 24, H); g.closePath(); g.fill(); g.stroke(); }
    g.strokeStyle = '#1d1b1a'; g.lineWidth = 6; g.strokeRect(0, 0, W, H);
  });
  return (fcache[k] = toonMap(t));
}
function building(w, h, d, bg, kind, cols, rows, p, x, y, z, door) {
  const side = facade(bg, kind, Math.max(1, Math.round(cols * d / w)), rows, false), front = facade(bg, kind, cols, rows, door);
  const top = toon(new THREE.Color(bg).multiplyScalar(0.92).getHex());
  return mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, top, front, front], p, x, y + h / 2, z);
}
function crenels(w, d, y, c, p, x = 0, z = 0) {
  const n = Math.max(2, Math.round(w / 0.7));
  for (let i = 0; i < n; i++) { const xx = x - w / 2 + (i + 0.5) * w / n; if (i % 2 === 0) { box(w / n, 0.4, 0.3, c, p, xx, y, z - d / 2 + 0.15); box(w / n, 0.4, 0.3, c, p, xx, y, z + d / 2 - 0.15); } }
}
// a flat label painted on the ground
function paint(text, font, color, unitsHigh, x, z, rot = 0) {
  const px = 140, c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = font.replace('$', px + 'px'); const lines = String(text).split('\n');
  c.width = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + 40; c.height = Math.ceil(px * 1.25 * lines.length) + 20;
  g.font = font.replace('$', px + 'px'); g.fillStyle = color; g.textBaseline = 'top';
  lines.forEach((l, i) => g.fillText(l, 20, 10 + i * px * 1.2));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const hU = unitsHigh * lines.length * 1.25, wU = hU * c.width / c.height;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wU, hU), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, 0.03, z); m.renderOrder = 2; scene.add(m); return m;
}

// ---------- the ground: the same notebook grid as every page ----------
const gridT = canvasTex(256, 256, (g, W) => { g.fillStyle = '#fdf6ee'; g.fillRect(0, 0, W, W); g.strokeStyle = 'rgba(224,122,162,.28)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, W); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(W, i * 64); g.stroke(); } });
gridT.wrapS = gridT.wrapT = THREE.RepeatWrapping; gridT.repeat.set(70, 70);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), toonMap(gridT)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

// ---------- the track: a closed loop with walls ----------
const CTRL = [[0, 30], [-18, 31], [-31, 24], [-37, 8], [-35, -9], [-25, -22], [-10, -28], [6, -31], [21, -26], [31, -13], [33, 3], [26, 17], [13, 26]];
const curve = new THREE.CatmullRomCurve3(CTRL.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
const N = 520;
const TP = curve.getSpacedPoints(N); TP.pop();
const TAN = [], NRM = [], LEN = [0];
for (let i = 0; i < N; i++) {
  const a = TP[(i - 1 + N) % N], b = TP[(i + 1) % N], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz);
  TAN.push([tx / l, tz / l]); NRM.push([-tz / l, tx / l]);
  if (i) LEN.push(LEN[i - 1] + TP[i].distanceTo(TP[i - 1]));
}
const TOTAL = LEN[N - 1] + TP[N - 1].distanceTo(TP[0]);
const near = (x, z) => { let bi = 0, bd = 1e9; for (let i = 0; i < N; i++) { const d = (TP[i].x - x) ** 2 + (TP[i].z - z) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; };
const wrap = (i) => ((i % N) + N) % N;
const idist = (a, b) => { const d = Math.abs(a - b) % N; return Math.min(d, N - d); };

// the places along the way, in order
const PLACES = [
  { id: 'hk', at: [-8, 30.6], title: 'Hong Kong', note: 'where she grew up', word: 'Hong Kong kid', fact: 'grew up in Hong Kong' },
  { id: 'chi', at: [-37, 7], title: 'Chicago', note: 'the windy part. hold on.', word: 'Chicagoan', fact: 'finished school in Chicago' },
  { id: 'fermi', at: [-34.5, -10], title: 'Fermilab', note: 'Einstein rings, and bison', word: 'physicist, briefly', fact: 'trained CNNs at Fermilab' },
  { id: 'old', at: [-13, -27], title: 'Old Campus', note: 'Yale, year one', word: 'Yalie', fact: 'Yale, class of 2029' },
  { id: 'say', at: [6, -31], title: 'Saybrook', note: 'her college, and the about page', word: 'Saybrugian', href: '/about', fact: 'lives in Saybrook College' },
  { id: 'research', at: [20, -26.5], title: 'the archive', note: 'research. 420 case files.', word: 'researcher', href: '/research', fact: 'read all 420 Cushing case files' },
  { id: 'lab', at: [31.4, -12], title: 'Science Hill', note: 'the lab: side quests', word: 'tinkerer', href: '/lab/', fact: 'designed a brick set: A House Like Yours' },
  { id: 'crossword', at: [33, 3], title: 'crossword', note: 'hop the clue', word: 'puzzler', href: '/crossword', fact: 'speaks four languages' },
  { id: 'projects', at: [26, 17], title: 'pool hall', note: 'projects. smash the rack.', word: 'builder', href: '/projects', fact: 'Best Solo Hack at YHack' },
  { id: 'contact', at: [12, 26.2], title: 'phone booth', note: 'contact. ring ring.', word: 'phone call away', href: '/contact', fact: 'draws her own playing cards' },
];
PLACES.forEach((p) => { p.i = near(p.at[0], p.at[1]); });
const START_I = 0;

// width: wider in the Saybrook courtyard and the pool hall
const bump = (i, c, r) => { const d = idist(i, c); return d < r ? 0.5 + 0.5 * Math.cos(Math.PI * d / r) : 0; };
const P = Object.fromEntries(PLACES.map((p) => [p.id, p]));
const HW = (i) => 3.1 + 1.6 * bump(i, wrap(P.say.i + 10), 22) + 1.8 * bump(i, P.projects.i, 26);
const at = (i, s = 0) => { i = wrap(Math.round(i)); return [TP[i].x + NRM[i][0] * s, TP[i].z + NRM[i][1] * s]; };   // +s is toward the infield
const faceTrack = (i, s) => Math.atan2(-NRM[wrap(i)][0] * Math.sign(s || 1), -NRM[wrap(i)][1] * Math.sign(s || 1));
const along = (i) => { const t = TAN[wrap(i)]; return Math.atan2(t[0], t[1]); };

// ribbon floors
function ribbon(i0, i1, mat, uLen, y = 0.02, extra = 0.15) {
  const pos = [], uv = [], idx = [];
  const n = ((i1 - i0) % N + N) % N;
  let u = 0;
  for (let k = 0; k <= n; k++) {
    const i = wrap(i0 + k), hw = HW(i) + extra;
    if (k) u += TP[i].distanceTo(TP[wrap(i - 1)]) / uLen;
    pos.push(TP[i].x + NRM[i][0] * hw, y, TP[i].z + NRM[i][1] * hw, TP[i].x - NRM[i][0] * hw, y, TP[i].z - NRM[i][1] * hw);
    uv.push(u, 1, u, 0);
    if (k) { const a = (k - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  mat.side = THREE.DoubleSide; const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
}
const repeatTex = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const trackT = repeatTex(canvasTex(256, 256, (g, W) => { g.fillStyle = '#fffaf3'; g.fillRect(0, 0, W, W); g.fillStyle = '#f6c3d6'; g.fillRect(0, W / 2 - 5, W / 2, 10); }));
ribbon(0, N, toonMap(trackT), 3, 0.02);
const runwayT = repeatTex(canvasTex(256, 256, (g, W) => { g.fillStyle = '#c9d3de'; g.fillRect(0, 0, W, W); g.fillStyle = '#fffaf3'; g.fillRect(0, W / 2 - 7, W / 2, 14); g.fillStyle = '#f6d36b'; g.fillRect(0, 18, W, 8); g.fillRect(0, W - 26, W, 8); }));
ribbon(wrap(P.hk.i - 36), wrap(P.hk.i + 30), toonMap(runwayT), 4, 0.03, 0.05);
const feltT = repeatTex(canvasTex(128, 128, (g, W) => { g.fillStyle = '#f2a7bf'; g.fillRect(0, 0, W, W); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(W / 2, W / 2, 5, 0, 7); g.fill(); }));
ribbon(wrap(P.projects.i - 30), wrap(P.projects.i + 30), toonMap(feltT), 2.4, 0.03, 0.05);
const cwT = repeatTex(canvasTex(448, 448, (g, W) => {
  const c = W / 7; g.fillStyle = '#fffdf8'; g.fillRect(0, 0, W, W);
  const blk = [[1, 0], [3, 1], [5, 0], [0, 4], [2, 3], [4, 5], [6, 3], [1, 6], [5, 6]]; g.fillStyle = '#1d1b1a'; blk.forEach(([x, y]) => g.fillRect(x * c, y * c, c, c));
  g.strokeStyle = '#1d1b1a'; g.lineWidth = 3; for (let i = 0; i <= 7; i++) { g.beginPath(); g.moveTo(i * c, 0); g.lineTo(i * c, W); g.stroke(); g.beginPath(); g.moveTo(0, i * c); g.lineTo(W, i * c); g.stroke(); }
  g.fillStyle = '#2346a8'; g.font = '40px "Sofia Hand"'; g.textAlign = 'center'; [['L', 0, 0], ['A', 1, 1], ['T', 2, 2], ['I', 3, 3], ['N', 4, 4]].forEach(([ch, x, y]) => g.fillText(ch, x * c + c / 2, y * c + c * 0.72));
}));
ribbon(wrap(P.crossword.i - 22), wrap(P.crossword.i + 22), toonMap(cwT), 6.5, 0.03, 0.05);
const cobT = repeatTex(canvasTex(256, 256, (g, W) => { g.fillStyle = '#efe2c8'; g.fillRect(0, 0, W, W); g.strokeStyle = 'rgba(29,27,26,.35)'; g.lineWidth = 3; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.ellipse(x * 64 + 32 + (y % 2) * 32, y * 64 + 32, 26, 22, 0, 0, 7); g.stroke(); } }));
ribbon(wrap(P.old.i - 26), wrap(P.say.i + 34), toonMap(cobT), 3, 0.03, 0.05);
const chkT = repeatTex(canvasTex(128, 128, (g, W) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#1d1b1a' : '#fffaf3'; g.fillRect(x * 32, y * 32, 32, 32); } }));
ribbon(wrap(START_I - 2), wrap(START_I + 2), toonMap(chkT), 1.6, 0.04, 0.05);

// candy-stripe walls, one continuous strip each side
const wallT = repeatTex(canvasTex(128, 64, (g) => { g.fillStyle = '#fffaf3'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#f4b3c9'; g.fillRect(64, 0, 64, 64); g.fillStyle = '#1d1b1a'; g.fillRect(0, 20, 128, 3); g.fillRect(0, 41, 128, 3); }));
const WT = 0.42, WH = 0.75;
function wallGeo(side, grow) {
  const pos = [], uv = [], idx = []; let u = 0;
  for (let k = 0; k <= N; k++) {
    const i = wrap(k), hw = HW(i), n = NRM[i], s = side;
    if (k) u += TP[i].distanceTo(TP[wrap(i - 1)]) / 4;
    const p = (o, y) => [TP[i].x + n[0] * s * o, y, TP[i].z + n[1] * s * o];
    const inn = hw - grow, out = hw + WT + grow, top = WH + grow;
    pos.push(...p(inn, 0), ...p(inn, top), ...p(out, top), ...p(out, 0));
    uv.push(u, 0, u, 0.33, u, 0.66, u, 1);
    if (k) for (let f = 0; f < 3; f++) { const a = (k - 1) * 4 + f, b = k * 4 + f; side > 0 ? idx.push(a, b, a + 1, a + 1, b, b + 1) : idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
[1, -1].forEach((s) => {
  const w = new THREE.Mesh(wallGeo(s, 0), new THREE.MeshToonMaterial({ map: wallT, gradientMap: grad, side: THREE.DoubleSide })); w.castShadow = w.receiveShadow = true; scene.add(w);
});

// ---------- physics: segment walls (bucketed), posts, bodies ----------
const segs = [], CELL = 4, grid = new Map();
const cellKey = (cx, cz) => cx + ',' + cz;
function addSeg(ax, az, bx, bz, r, extra = {}) {
  const s = Object.assign({ ax, az, bx, bz, r }, extra); segs.push(s);
  const x0 = Math.floor((Math.min(ax, bx) - 1.5) / CELL), x1 = Math.floor((Math.max(ax, bx) + 1.5) / CELL), z0 = Math.floor((Math.min(az, bz) - 1.5) / CELL), z1 = Math.floor((Math.max(az, bz) + 1.5) / CELL);
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = cellKey(x, z); (grid.get(k) || grid.set(k, []).get(k)).push(s); }
  return s;
}
for (let i = 0; i < N; i++) for (const s of [1, -1]) { const j = wrap(i + 1), a = at(i, s * HW(i)), b = at(j, s * HW(j)); addSeg(a[0], a[1], b[0], b[1], 0.06); }
const posts = [], bodies = [];
function body(o) { const b = Object.assign({ vx: 0, vz: 0, y: 0, vy: 0, m: 1, e: 0.85, fr: 1.1, roll: true, alive: true }, o); bodies.push(b); return b; }

// ---------- the player ----------
const cueTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#fffaf3'; g.fillRect(0, 0, w, h); g.fillStyle = '#ef7fb4'; g.beginPath(); g.arc(w * .25, h * .5, 12, 0, 7); g.fill(); g.beginPath(); g.arc(w * .75, h * .5, 12, 0, 7); g.fill(); });
const cueMesh = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 20), toonMap(cueTex)); cueMesh.castShadow = true; ink(cueMesh, 0.06); scene.add(cueMesh);
const spawn = at(START_I - 10, 0);
const cue = body({ mesh: cueMesh, r: 0.55, x: spawn[0], z: spawn[1], fr: 1.5, player: true });

// ---------- the places, modelled ----------
const fades = [];   // tall things that go see-through when the ball is behind them
function group(x, z, rotY = 0, fade = true) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; scene.add(g); if (fade) fades.push(g); return g; }
const STONE = 0xefe2c8, PINK = 0xf4b3c9, HOT = 0xef7fb4, BLUE = 0xbcd9ef, COB = 0x2a4fa8, CREAM = 0xfffaf3, YEL = 0xf6d36b, GREEN = 0xb9d7a0, INKC = 0x1d1b1a, BRICK = 0xd98a7a;
function tree(p, x, z, s = 1) { cyl(0.18 * s, 0.24 * s, 1.2 * s, 0x8a6248, p, x, 0, z, 8); sph(1.05 * s, GREEN, p, x, 1.9 * s, z); sph(0.7 * s, 0xa8cc8c, p, x + 0.5 * s, 2.5 * s, z - 0.2 * s); }
function sign(p, text, x, z, rot = 0, w = 3.6, bg = '#fffaf3') {
  const t = canvasTex(512, 160, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = '#1d1b1a'; g.lineWidth = 10; g.strokeRect(0, 0, W, H); g.fillStyle = '#4a1631'; g.font = '92px "Pinyon Script"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 6); });
  const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = rot; p.add(s);
  cyl(0.07, 0.07, 1.2, INKC, s, 0, 0, 0, 6);
  mesh(new THREE.BoxGeometry(w, w * 160 / 512, 0.12), [toon(CREAM), toon(CREAM), toon(CREAM), toon(CREAM), toonMap(t), toonMap(t)], s, 0, 1.2 + w * 80 / 512, 0);
  return s;
}
function placeAt(id, k, s, d) { const i = wrap(P[id].i + k), side = s * (HW(i) + WT + d); const [x, z] = at(i, side); return { x, z, i, rot: faceTrack(i, s) }; }

// HONG KONG: skyline across the harbour, a junk boat, the peak, and a departures gate over the start
const hkLoc = placeAt('hk', 4, 1, 6.5);
const hk = group(hkLoc.x, hkLoc.z, hkLoc.rot);
mesh(new THREE.SphereGeometry(7, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon(GREEN), hk, 0, 0, -6).scale.set(1.5, 0.75, 0.7);
[[-8, 6, 2, PINK], [-5.6, 9, 2.2, BLUE], [-3, 7, 1.8, CREAM], [3.2, 8, 2, PINK], [5.6, 6, 1.8, BLUE], [8, 7.5, 2, CREAM]].forEach(([x, h, w, c]) => building(w, h, w, '#' + c.toString(16).padStart(6, '0'), 'grid', 3, Math.round(h / 1.6), hk, x, 0, -1 + (x % 2)));
building(2.2, 11, 2.2, '#bcd9ef', 'x', 2, 4, hk, 0, 0, -1.4); cone(1.6, 2.6, BLUE, hk, 0, 11, -1.4).rotation.y = Math.PI / 4; cyl(0.05, 0.05, 2.2, INKC, hk, -0.5, 13, -1.4, 6); cyl(0.05, 0.05, 2.2, INKC, hk, 0.5, 13, -1.4, 6);
const water = new THREE.Mesh(new THREE.PlaneGeometry(22, 3), toon(0x9cc5e6)); water.rotation.x = -Math.PI / 2; water.position.set(0, 0.02, 2.5); hk.add(water);
const junk = new THREE.Group(); junk.position.set(-4, 0, 2.6); hk.add(junk);
box(2.6, 0.5, 0.9, 0x8a5a3c, junk, 0, 0, 0);
[[-0.5, 1.6], [0.6, 1.3]].forEach(([x, h]) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1.1, 0.2); sh.lineTo(0.9, h); sh.lineTo(-0.1, h * 0.9); sh.closePath(); const sail = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false }), toon(0xe0707a), junk, x - 0.5, 0.5, 0); sail.rotation.y = 0.2; });
// departures gate across the start line
(function () {
  const i = START_I, hw = HW(i) + WT + 0.6, g = group(TP[i].x, TP[i].z, along(i) + Math.PI / 2);
  const t = canvasTex(1024, 160, (c, W, H) => { c.fillStyle = '#f6d36b'; c.fillRect(0, 0, W, H); c.strokeStyle = '#1d1b1a'; c.lineWidth = 12; c.strokeRect(0, 0, W, H); c.fillStyle = '#1d1b1a'; c.font = '700 64px Jost'; c.textBaseline = 'middle'; c.fillText('\u2708 DEPARTURES', 36, H / 2); c.textAlign = 'right'; c.font = '400 56px "Sofia Hand"'; c.fillText('start / finish', W - 36, H / 2 + 4); });
  [-1, 1].forEach((s) => box(0.4, 3.6, 0.4, CREAM, g, s * hw, 0, 0));
  mesh(new THREE.BoxGeometry(hw * 2 + 0.6, 1.1, 0.3), [toon(YEL), toon(YEL), toon(YEL), toon(YEL), toonMap(t), toonMap(t)], g, 0, 3.6, 0);
})();
// a plane looping overhead
const plane = new THREE.Group(); scene.add(plane);
(function () {
  const body = cyl(0.42, 0.42, 4.4, CREAM, plane, 0, -2.2, 0, 14); body.rotation.z = Math.PI / 2; body.position.set(0, 0, 0);
  sph(0.42, CREAM, plane, 2.2, 0, 0); box(1.1, 0.1, 5.4, CREAM, plane, 0.1, -0.05, 0); box(0.6, 0.08, 2.2, CREAM, plane, -1.9, 0, 0); box(0.7, 1.1, 0.08, PINK, plane, -1.9, 0, 0);
  box(3.6, 0.1, 0.06, HOT, plane, 0, 0.2, 0.43);
})();

// CHICAGO: two black towers and a little skyline, and gusts of wind across the track
const chiLoc = placeAt('chi', 0, -1, 8);
const chi = group(chiLoc.x, chiLoc.z, chiLoc.rot);
[[0, 0, 2.8, 9], [-0.7, 0.7, 1.8, 12], [0.6, -0.6, 1.6, 14]].forEach(([x, z, w, h]) => building(w, h, w, '#2b2b2e', 'grid', 2, Math.round(h / 1.5), chi, x - 3, 0, z));
cyl(0.05, 0.05, 2.6, CREAM, chi, -2.6, 14, -0.6, 6); cyl(0.05, 0.05, 2.6, CREAM, chi, -2.1, 14, -0.6, 6);
const han = mesh(new THREE.CylinderGeometry(0.9, 1.6, 11, 4), facade('#2b2b2e', 'x', 2, 3), chi, 3.2, 5.5, -0.4); han.rotation.y = Math.PI / 4;
[[6, 5, PINK], [-6.6, 4, BLUE], [0.4, 4, CREAM]].forEach(([x, h, c]) => building(2, h, 2, '#' + c.toString(16).padStart(6, '0'), 'grid', 2, 3, chi, x, 0, 2.5));
const wind = { on: false, t: 0, dir: [-NRM[P.chi.i][0], -NRM[P.chi.i][1]], lines: [] };
for (let k = 0; k < 6; k++) {
  const t = canvasTex(256, 64, (g) => { g.strokeStyle = '#7fa6cc'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(10, 40); g.bezierCurveTo(80, 10, 150, 60, 200, 30); g.arc(214, 30, 14, Math.PI, 0); g.stroke(); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.75), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.8 + k * 0.12; scene.add(m); wind.lines.push({ m, k });
}

// FERMILAB: the two leaning towers, the ring, and bison
const feLoc = placeAt('fermi', 0, -1, 9.5);
const fe = group(feLoc.x, feLoc.z, feLoc.rot);
[-1, 1].forEach((s) => { const t = building(1.3, 10, 4.2, '#f6efe2', 'grid', 2, 6, fe, s * 1.3, 0, -1); t.rotation.z = -s * 0.07; });
box(3.6, 1, 4.2, 0xf6efe2, fe, 0, 9.4, -1);
const ring = mesh(new THREE.TorusGeometry(6.2, 0.22, 8, 80), toon(BLUE), fe, 0, 0.25, -1); ring.rotation.x = Math.PI / 2;
const bison = [];
[[-4, 2.4], [3.6, 3], [5, -4]].forEach(([x, z], k) => {
  const b = new THREE.Group(); b.position.set(x, 0, z); fe.add(b);
  box(1.3, 0.8, 0.75, 0x6b4a3a, b, 0, 0.5, 0); box(0.7, 0.55, 0.85, 0x5a3c2e, b, 0.35, 1.05, 0); box(0.5, 0.55, 0.55, 0x5a3c2e, b, 0.85, 0.55, 0);
  [[-0.45, -0.25], [-0.45, 0.25], [0.45, -0.25], [0.45, 0.25]].forEach(([lx, lz]) => box(0.16, 0.5, 0.16, 0x4a3226, b, lx, 0, lz));
  cone(0.08, 0.25, CREAM, b, 1.0, 1.05, -0.24, 6); cone(0.08, 0.25, CREAM, b, 1.0, 1.05, 0.24, 6);
  sph(0.05, INKC, b, 1.11, 0.92, -0.16, { ink: false }); sph(0.05, INKC, b, 1.11, 0.92, 0.16, { ink: false });
  bison.push({ g: b, k, x, z });
});

// OLD CAMPUS: Phelps Gate over the track, Harkness Tower behind, elms, bollards to weave through
(function () {
  const i = P.old.i, hw = HW(i), g = group(TP[i].x, TP[i].z, along(i));
  const W = hw + WT + 1.6;
  [-1, 1].forEach((s) => { building(2.2, 6.4, 2.2, '#efe2c8', 'gothic', 1, 3, g, s * (W - 0.6), 0, 0); cone(0.32, 1.2, STONE, g, s * (W + 0.3), 6.4, 0.9); cone(0.32, 1.2, STONE, g, s * (W - 1.5), 6.4, 0.9); });
  building(2 * W, 2.4, 2.2, '#efe2c8', 'gothic', 4, 1, g, 0, 4, 0);
  crenels(2 * W, 2.2, 6.4, STONE, g);
  const L = placeAt('old', 16, -1, 8), hT = group(L.x, L.z, L.rot);
  building(3, 7, 3, '#efe2c8', 'gothic', 2, 3, hT, 0, 0, 0, true);
  building(2.5, 3.4, 2.5, '#efe2c8', 'gothic', 2, 1, hT, 0, 7, 0);
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { cone(0.28, 1.6, STONE, hT, a * 1.35, 7, b * 1.35); cone(0.24, 1.4, STONE, hT, a * 1.1, 10.4, b * 1.1); });
  const clock = canvasTex(128, 128, (c) => { c.fillStyle = '#fffaf3'; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.fill(); c.strokeStyle = '#1d1b1a'; c.lineWidth = 8; c.stroke(); c.beginPath(); c.moveTo(64, 64); c.lineTo(64, 24); c.moveTo(64, 64); c.lineTo(92, 64); c.stroke(); });
  const cm = new THREE.Mesh(new THREE.CircleGeometry(0.8, 24), new THREE.MeshBasicMaterial({ map: clock })); cm.position.set(0, 8.7, 1.26); hT.add(cm);
  building(2, 3, 2, '#efe2c8', 'gothic', 2, 1, hT, 0, 10.4, 0);
  mesh(new THREE.CylinderGeometry(0.5, 0.9, 2.4, 8), toon(STONE), hT, 0, 14.6, 0); cone(0.5, 2, STONE, hT, 0, 15.8, 0, 8);
  [[-5, 2], [5, 1.5], [-7, -3], [7, -2.5]].forEach(([x, z]) => tree(hT, x, z, 1.1));
  // bollards to weave through
  [-1.3, 1.3, -1.3].forEach((s, k) => { const [x, z] = at(P.old.i + 12 + k * 6, s); cyl(0.32, 0.36, 0.9, CREAM, scene, x, 0, z, 14); posts.push({ x, z, r: 0.36 }); });
})();

// SAYBROOK: its gate over the track, a courtyard with bumpers, and the college behind
(function () {
  const i = P.say.i, hw = HW(i), g = group(TP[i].x, TP[i].z, along(i));
  const W = hw + WT + 1.2;
  [-1, 1].forEach((s) => building(1.8, 5, 1.8, '#f3e6cf', 'gothic', 1, 2, g, s * (W - 0.4), 0, 0));
  building(2 * W, 1.8, 1.8, '#f3e6cf', 'gothic', 3, 1, g, 0, 3.6, 0); prism(1.9, 2 * W + 0.4, 1.4, 0x9b4a52, g, 0, 5.4, 0).rotation.y = Math.PI / 2;
  const L = placeAt('say', 12, -1, 7), c = group(L.x, L.z, L.rot);
  building(13, 4.6, 3.6, '#f3e6cf', 'gothic', 7, 2, c, 0, 0, 0, true);
  const roof = prism(13.2, 3.8, 2, 0x9b4a52, c, 0, 4.6, 0); roof.rotation.y = Math.PI / 2;
  [-4, 0.5, 4.5].forEach((x) => box(0.6, 1.4, 0.6, 0xd9c7a8, c, x, 5.2, -0.6));
  building(2.6, 8, 2.6, '#f3e6cf', 'gothic', 2, 3, c, 7.2, 0, 0.4); crenels(2.6, 2.6, 8, 0xf3e6cf, c, 7.2, 0.4);
  const fl = new THREE.Group(); fl.position.set(7.2, 8.4, 0.4); c.add(fl); cyl(0.05, 0.05, 2.2, INKC, fl, 0, 0, 0, 6); box(1.1, 0.6, 0.05, HOT, fl, 0.56, 1.5, 0);
  [-3, 3].forEach((x) => tree(c, x, 3.2, 0.8));
})();
const bumpers = [];
[[16, 0], [22, -2.2], [22, 2.2], [28, 0]].forEach(([k, s]) => {
  const [x, z] = at(P.say.i + k, s);
  const b = cyl(0.62, 0.7, 0.7, new THREE.MeshToonMaterial({ color: PINK, gradientMap: grad, emissive: 0xef6f9f, emissiveIntensity: 0 }), scene, x, 0, z, 24);
  const p = { x, z, r: 0.7, bump: true, m: b, flash: 0 }; posts.push(p); bumpers.push(p);
});

// THE ARCHIVE: Sterling's nave and tower
(function () {
  const L = placeAt('research', 0, -1, 7.5), g = group(L.x, L.z, L.rot);
  building(5, 6, 9, '#efe2c8', 'gothic', 2, 2, g, 0, 0, -2, true);
  prism(9.2, 5.2, 2.8, 0x8f8a84, g, 0, 6, -2);
  building(3.2, 13, 3.2, '#efe2c8', 'gothic', 2, 5, g, 0, 0, -7.8);
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => cone(0.3, 2, STONE, g, a * 1.45, 13, -7.8 + b * 1.45));
  cone(1.2, 2.6, STONE, g, 0, 13, -7.8);
  // a stack of case files out front
  [0, 1, 2, 3].forEach((k) => box(1.6, 0.28, 1.1, k % 2 ? 0xf3dfb6 : 0xe9cf9b, g, -3.6 + (k % 2) * 0.08, k * 0.3, 2.4));
})();

// SCIENCE HILL: the brick tower, and a big flask with a face, bubbling
const bubbles = [];
let flask;
(function () {
  const L = placeAt('lab', 2, -1, 9), g = group(L.x, L.z, L.rot);
  building(3.8, 15, 3.8, '#d98a7a', 'brick', 3, 8, g, 0, 0, -1.5, true);
  const F = placeAt('lab', -6, -1, 3.6), f = group(F.x, F.z, F.rot, false); flask = f;
  cyl(1.6, 1.8, 0.5, 0xdcdfe4, f, 0, 0, 0, 24); cyl(1.4, 1.4, 0.1, 0xff8b7a, f, 0, 0.5, 0, 24, { ink: false });
  const glass = sph(1.7, 0xe6f1fa, f, 0, 2.3, 0); glass.material = new THREE.MeshToonMaterial({ color: 0xe6f1fa, gradientMap: grad, transparent: true, opacity: 0.75 });
  mesh(new THREE.SphereGeometry(1.5, 20, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), toon(PINK), f, 0, 2.3, 0, { ink: false });
  cyl(0.45, 0.5, 1.6, 0xe6f1fa, f, 0, 3.8, 0, 16);
  [[-0.5, 0.6], [0.5, 0.6]].forEach(([x]) => sph(0.13, INKC, f, x, 2.6, 1.58, { ink: false }));
  [-1, 1].forEach((s) => { const c = sph(0.2, HOT, f, s * 0.9, 2.3, 1.38, { ink: false }); c.scale.set(1.3, 0.6, 0.5); });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 16, Math.PI), new THREE.MeshBasicMaterial({ color: INKC })); smile.position.set(0, 2.3, 1.62); smile.rotation.z = Math.PI; f.add(smile);
  for (let k = 0; k < 6; k++) { const b = sph(0.16 + (k % 3) * 0.05, CREAM, f, 0, 5, 0); bubbles.push({ m: b, k }); }
})();

// CROSSWORD: a newsstand with a giant paper
(function () {
  const L = placeAt('crossword', 0, -1, 4.5), g = group(L.x, L.z, L.rot);
  box(3, 2.4, 2, GREEN, g, 0, 0, 0); box(3.6, 0.25, 2.6, 0x7fae6c, g, 0, 2.4, 0.2);
  const t = canvasTex(512, 640, (c, W, H) => { c.fillStyle = '#fffdf8'; c.fillRect(0, 0, W, H); c.strokeStyle = '#1d1b1a'; c.lineWidth = 10; c.strokeRect(0, 0, W, H); c.fillStyle = '#1d1b1a'; c.font = '600 58px "EB Garamond"'; c.textAlign = 'center'; c.fillText('THE GRIMM', W / 2, 80); c.font = 'italic 44px "EB Garamond"'; c.fillText('crossword', W / 2, 132);
    const s = 56, ox = (W - s * 7) / 2, oy = 170; for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) { c.fillStyle = (x * 3 + y * 5) % 7 === 0 ? '#1d1b1a' : '#fffdf8'; c.fillRect(ox + x * s, oy + y * s, s, s); c.lineWidth = 3; c.strokeRect(ox + x * s, oy + y * s, s, s); } });
  const paper = mesh(new THREE.BoxGeometry(2.2, 2.8, 0.06), [toon(CREAM), toon(CREAM), toon(CREAM), toon(CREAM), toonMap(t), toonMap(t)], g, 0, 2.6 + 1.4, 1.2); paper.rotation.x = -0.25;
})();

// POOL HALL: a rack of her letters to smash, a spinning cue, a neon sign
const rack = [];
(function () {
  const labels = ['s', 'o', 'f', 'i', 'a', 'g', 'r', 'i', 'm', 'm'];
  const colors = ['#e8c33c', '#2a4fa8', '#c8333b', '#7a4bb0', '#e97c2a', '#2f8a4e', '#7d2433', '#e8c33c', '#2a4fa8', '#c8333b'];
  const i0 = wrap(P.projects.i + 8), t = TAN[i0], n = NRM[i0], r = 0.42;
  let k = 0;
  for (let row = 0; row < 4; row++) for (let j = 0; j <= row; j++) {
    const tx = canvasTex(256, 128, (g, w, h) => { g.fillStyle = colors[k]; g.fillRect(0, 0, w, h); g.fillStyle = '#fbf7ee'; g.beginPath(); g.arc(w * .25, h / 2, 26, 0, 7); g.fill(); g.fillStyle = '#1d1b1a'; g.font = '700 30px Jost'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(labels[k], w * .25, h / 2 + 1); });
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), toonMap(tx)); m.castShadow = true; ink(m, 0.05); scene.add(m);
    const along_ = row * r * 1.75, across = (j - row / 2) * r * 2.05;
    const x = TP[i0].x + t[0] * along_ + n[0] * across, z = TP[i0].z + t[1] * along_ + n[1] * across;
    const b = body({ mesh: m, r, x, z, e: 0.92, fr: 0.9, ball: true }); b.home = [x, z]; rack.push(b); k++;
  }
  const L = placeAt('projects', 0, 1, 4), g = group(L.x, L.z, L.rot);
  const neon = canvasTex(512, 200, (c, W, H) => { c.fillStyle = '#2b2b2e'; c.fillRect(0, 0, W, H); c.strokeStyle = '#1d1b1a'; c.lineWidth = 12; c.strokeRect(0, 0, W, H); c.shadowColor = '#ff7fb4'; c.shadowBlur = 24; c.fillStyle = '#ffd1e3'; c.font = '110px "Pinyon Script"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('pool hall', W / 2, H / 2 + 8); });
  [-1.6, 1.6].forEach((x) => cyl(0.08, 0.08, 1.4, INKC, g, x, 0, 0, 6));
  mesh(new THREE.BoxGeometry(4.2, 1.64, 0.14), [toon(0x2b2b2e), toon(0x2b2b2e), toon(0x2b2b2e), toon(0x2b2b2e), new THREE.MeshBasicMaterial({ map: neon }), new THREE.MeshBasicMaterial({ map: neon })], g, 0, 2.2, 0);
})();
// dice on the felt
(function () {
  const pip = (n) => canvasTex(128, 128, (g) => { g.fillStyle = '#c8333b'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; const P_ = { 1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[30, 30], [64, 64], [98, 98]], 4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[30, 30], [98, 30], [64, 64], [30, 98], [98, 98]], 6: [[34, 28], [94, 28], [34, 64], [94, 64], [34, 100], [94, 100]] }; P_[n].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); }); });
  const faces = [1, 6, 2, 5, 3, 4].map((n) => toonMap(pip(n)));
  [[-16, 1.6], [-12, -2]].forEach(([k, s]) => { const [x, z] = at(P.projects.i + k, s); const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), faces); m.castShadow = true; ink(m, 0.05); scene.add(m); m.rotation.set(0.3, 0.7, 0); body({ mesh: m, r: 0.46, x, z, m: 1.4, e: 0.5, fr: 2.6, dice: true, half: 0.4 }); });
})();

// PHONE BOOTH
(function () {
  const L = placeAt('contact', 0, 1, 2.8), g = group(L.x, L.z, L.rot);
  const pane = canvasTex(256, 512, (c, W, H) => { c.fillStyle = '#ef7fb4'; c.fillRect(0, 0, W, H); c.fillStyle = '#d7e8f7'; c.strokeStyle = '#1d1b1a'; c.lineWidth = 8; for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) { c.fillRect(30 + x * 104, 120 + y * 88, 88, 72); c.strokeRect(30 + x * 104, 120 + y * 88, 88, 72); } c.fillStyle = '#fffaf3'; c.fillRect(20, 30, W - 40, 60); c.strokeRect(20, 30, W - 40, 60); c.fillStyle = '#1d1b1a'; c.font = '700 40px Jost'; c.textAlign = 'center'; c.fillText('TELEPHONE', W / 2, 74); c.strokeRect(0, 0, W, H); });
  mesh(new THREE.BoxGeometry(1.8, 3.6, 1.8), [toonMap(pane), toonMap(pane), toon(HOT), toon(HOT), toonMap(pane), toonMap(pane)], g, 0, 1.8, 0);
  box(2.1, 0.3, 2.1, HOT, g, 0, 3.6, 0); prism(2.1, 2.1, 0.5, HOT, g, 0, 3.9, 0);
  sph(0.18, YEL, g, 0, 4.55, 0);
})();

// the infield: her record, her name
let record;
(function () {
  const grooves = canvasTex(1024, 1024, (g) => {
    g.fillStyle = '#1d1b1a'; g.beginPath(); g.arc(512, 512, 512, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 3; for (let r = 470; r > 230; r -= 22) { g.beginPath(); g.arc(512, 512, r, Math.random() * 6, Math.random() * 6 + 4.5); g.stroke(); }
    g.fillStyle = '#f4b3c9'; g.beginPath(); g.arc(512, 512, 190, 0, 7); g.fill(); g.strokeStyle = '#1d1b1a'; g.lineWidth = 8; g.stroke();
    g.fillStyle = '#1d1b1a'; g.font = '62px "Sofia Hand"'; g.textAlign = 'center'; g.fillText('\u2665 side a \u2665', 512, 420); g.save(); g.translate(512, 512); g.rotate(Math.PI); g.fillText('\u2665 side b \u2665', 0, -92); g.restore();
    g.fillStyle = '#fdf6ee'; g.beginPath(); g.arc(512, 512, 14, 0, 7); g.fill();
  });
  record = mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.14, 72), [toon(INKC), toonMap(grooves), toon(INKC)], scene, -2, 0.07, 3, { cast: false });
  posts.push({ x: -2, z: 3, r: 0, ghost: true });
  paint('SOFIA', '400 $ "EB Garamond"', '#1d1b1a', 2.6, -1, -8.5);
  paint('is a', '400 $ "Pinyon Script"', '#1d1b1a', 1.6, 0.5, -5.2);
  paint(isTouch ? 'drag anywhere to roll' : 'arrows or WASD to roll, space to hop', '400 $ "Sofia Hand"', '#5d5852', 0.55, -1, 9.5);
  [[-12, -10], [10, -12], [14, 6], [-14, 12], [-20, -4], [18, -2]].forEach(([x, z], k) => tree(scene, x, z, 0.8 + (k % 3) * 0.15));
})();

// ---------- obstacles: hurdles, sweepers ----------
const sweepers = [];
function sweeper(k) {
  const i = wrap(P.projects.i + k), hw = HW(i), L = hw - 0.25, g = new THREE.Group(); g.position.set(TP[i].x, 0, TP[i].z); scene.add(g);
  cyl(0.35, 0.45, 0.5, 0x6b2a3a, g, 0, 0, 0, 16);
  const arm = new THREE.Group(); arm.position.y = 0.34; g.add(arm);
  const shaft = mesh(new THREE.CylinderGeometry(0.08, 0.13, L * 2, 12), toon(0xe2c08f), arm); shaft.rotation.z = Math.PI / 2;
  const tip = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.14, 10), toon(COB), arm, L, 0, 0); tip.rotation.z = Math.PI / 2;
  sweepers.push({ x: TP[i].x, z: TP[i].z, L, w: 1.2, a: 0, arm });
}
sweeper(-14);
(function () { const i = wrap(P.fermi.i + 26), hw = HW(i); const g = new THREE.Group(); g.position.set(TP[i].x, 0, TP[i].z); scene.add(g); cyl(0.35, 0.45, 0.5, 0x2a4fa8, g, 0, 0, 0, 16); const arm = new THREE.Group(); arm.position.y = 0.34; g.add(arm); const s = mesh(new THREE.CylinderGeometry(0.1, 0.1, (hw - 0.3) * 2, 12), toon(BLUE), arm); s.rotation.z = Math.PI / 2; sweepers.push({ x: TP[i].x, z: TP[i].z, L: hw - 0.3, w: -1.4, a: 1, arm }); })();
function hurdle(i) {
  i = wrap(i); const hw = HW(i), g = new THREE.Group(); g.position.set(TP[i].x, 0, TP[i].z); g.rotation.y = along(i); scene.add(g);
  box(hw * 2, 0.16, 0.24, 0xc8333b, g, 0, 0.32, 0); [-1, 1].forEach((s) => box(0.12, 0.34, 0.12, CREAM, g, s * (hw - 0.2), 0, 0));
  const a = at(i, hw), b = at(i, -hw); addSeg(a[0], a[1], b[0], b[1], 0.14, { hurdle: true });
  paint('hop!', '400 $ "Sofia Hand"', '#c8333b', 0.6, ...at(i - 4, 0), along(i) + Math.PI);
}
hurdle(P.crossword.i); hurdle(P.hk.i + 26);

// ---------- coins that tell you something ----------
const coins = [];
const coinFace = canvasTex(256, 256, (g) => { g.fillStyle = '#f6d36b'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#1d1b1a'; g.lineWidth = 10; g.stroke(); g.beginPath(); g.arc(128, 128, 96, 0, 7); g.lineWidth = 5; g.stroke(); g.fillStyle = '#4a1631'; g.font = '150px "Pinyon Script"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('S', 128, 140); });
PLACES.forEach((p, k) => {
  const off = p.id === 'crossword' ? 0 : 8, s = p.id === 'crossword' ? 0 : (k % 2 ? 1.3 : -1.3);
  const [x, z] = at(p.i + off, s);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 32), [toon(YEL), toonMap(coinFace), toonMap(coinFace)]); m.castShadow = true; ink(m, 0.04);
  m.rotation.order = 'YXZ'; m.rotation.x = Math.PI / 2; m.position.set(x, 1.2, z); scene.add(m);
  coins.push({ x, z, m, text: p.fact, high: p.id === 'crossword', got: false, spin: 0 });
});

// ---------- laps, places, ghost ----------
const C = { on: false, next: 0, t: 0, lap: [], best: null, ghost: null, cur: wrap(START_I - 10), last: wrap(START_I - 10) };
try { C.best = JSON.parse(localStorage.getItem('sg_world_best2') || 'null'); } catch (e) {}
const ghost = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14), new THREE.MeshBasicMaterial({ color: 0xc9b6ff, transparent: true, opacity: 0.4 })); ghost.visible = false; scene.add(ghost);
const fmt = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); };
let coinsGot = 0;
function progress() {
  // track the nearest centre-line point, searching near the last one
  let bi = C.cur, bd = 1e9;
  for (let k = -24; k <= 24; k++) { const i = wrap(C.cur + k), d = (TP[i].x - cue.x) ** 2 + (TP[i].z - cue.z) ** 2; if (d < bd) { bd = d; bi = i; } }
  const prev = C.cur; C.cur = bi;
  const crossed = prev > N * 0.8 && bi < N * 0.2, back = prev < N * 0.2 && bi > N * 0.8;
  if (crossed) {
    if (!C.on) { startLap(); }
    else if (C.next >= PLACES.length) finish();
    else { toast('missed ' + PLACES[C.next].title + '. keep going'); }
  }
  if (back && C.on && C.next === 0) { C.on = false; }
  if (C.on && C.next < PLACES.length && idist(bi, PLACES[C.next].i) < 6) { C.last = PLACES[C.next].i; C.next++; play('chip'); }
  if (!C.on && idist(bi, START_I) > 30) C.last = C.last;
  $('next').textContent = C.on ? (C.next < PLACES.length ? 'next: ' + PLACES[C.next].title : 'next: the finish') : 'roll through departures to start';
}
function startLap() {
  C.on = true; C.next = 0; C.t = 0; C.lap = []; C.rec = 0; C.last = START_I; play('shuffle'); toast('go! all the way round');
  rack.forEach((b) => { b.alive = true; b.mesh.visible = true; b.x = b.home[0]; b.z = b.home[1]; b.vx = b.vz = 0; });
}
function finish() {
  C.on = false; const t = C.t, isBest = !C.best || t < C.best.t;
  if (isBest) { C.best = { t, path: C.lap }; try { localStorage.setItem('sg_world_best2', JSON.stringify(C.best)); } catch (e) {} }
  toast(isBest ? 'all the way round my life in ' + fmt(t) + '. new best!' : 'lap ' + fmt(t) + '. best is ' + fmt(C.best.t)); play(isBest ? 'done' : 'place');
  if (!still) { const cols = [PINK, HOT, BLUE, COB, YEL, GREEN]; for (let k = 0; k < 80; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.5), new THREE.MeshBasicMaterial({ color: cols[k % 6], side: THREE.DoubleSide })); m.position.set(cue.x + (Math.random() - .5) * 3, 6 + Math.random() * 3, cue.z + (Math.random() - .5) * 3); scene.add(m); confetti.push({ m, vx: (Math.random() - .5) * 8, vy: Math.random() * 4, vz: (Math.random() - .5) * 8, r: Math.random() * 6 }); } }
}
const confetti = [];

// ---------- input ----------
const keys = {};
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,textarea')) return;
  keys[e.key.toLowerCase()] = true;
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase())) e.preventDefault();
  if (e.key === ' ') hop();
  if (e.key === 'Enter' && here && here.href) go(here);
  if (e.key.toLowerCase() === 'r') respawn();
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
const stick = { on: false, x0: 0, y0: 0, dx: 0, dy: 0 }, knob = $('stick');
canvas.addEventListener('pointerdown', (e) => { stick.on = true; stick.x0 = e.clientX; stick.y0 = e.clientY; stick.dx = stick.dy = 0; canvas.setPointerCapture(e.pointerId); knob.style.left = e.clientX + 'px'; knob.style.top = e.clientY + 'px'; knob.classList.add('on'); hint(false); });
canvas.addEventListener('pointermove', (e) => { if (!stick.on) return; stick.dx = e.clientX - stick.x0; stick.dy = e.clientY - stick.y0; const l = Math.hypot(stick.dx, stick.dy), m = 60, k = l > m ? m / l : 1; knob.style.setProperty('--kx', stick.dx * k + 'px'); knob.style.setProperty('--ky', stick.dy * k + 'px'); });
const up = () => { stick.on = false; knob.classList.remove('on'); knob.style.setProperty('--kx', '0px'); knob.style.setProperty('--ky', '0px'); };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('dblclick', hop);
$('hop') && $('hop').addEventListener('click', hop);
function hop() { if (cue.y < 0.02) { cue.vy = 8.5; play('click'); } }
function respawn() { const [x, z] = at(C.last, 0); cue.x = x; cue.z = z; cue.vx = cue.vz = 0; cue.y = 2.5; cue.vy = 0; C.cur = C.last; }

// ---------- HUD ----------
const card = $('here'), cardT = $('here-t'), cardN = $('here-n'), cardA = $('here-a'), word = $('word');
let here = null, lastHere = null;
function go(p) { play('paper'); setTimeout(() => { location.href = p.href; }, 160); }
cardA.addEventListener('click', (e) => { if (here && here.href) { e.preventDefault(); go(here); } });
let hinted = true; function hint(on) { if (hinted === on) return; hinted = on; $('hint').classList.toggle('gone', !on); }
let toastT; function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

// ---------- physics step ----------
const tmpQ = new THREE.Quaternion(), axis = new THREE.Vector3();
function collideSeg(b, s) {
  if (s.hurdle && b.y > 0.3) return;
  const ex = s.bx - s.ax, ez = s.bz - s.az, l2 = ex * ex + ez * ez;
  let t = ((b.x - s.ax) * ex + (b.z - s.az) * ez) / l2; t = Math.max(0, Math.min(1, t));
  const cx = s.ax + ex * t, cz = s.az + ez * t, dx = b.x - cx, dz = b.z - cz, d = Math.hypot(dx, dz), m = b.r + s.r;
  if (d < m && d > 1e-6) {
    const nx = dx / d, nz = dz / d; b.x = cx + nx * m; b.z = cz + nz * m;
    const vn = b.vx * nx + b.vz * nz; if (vn < 0) { b.vx -= (1 + b.e * 0.7) * vn * nx; b.vz -= (1 + b.e * 0.7) * vn * nz; if (-vn > 3) play(b.player || b.ball ? 'chip' : 'place'); }
  }
}
function sweepHit(b) {
  if (b.y > 0.6) return;
  for (const sw of sweepers) {
    const ex = Math.cos(sw.a), ez = Math.sin(sw.a), ax = sw.x - ex * sw.L, az = sw.z - ez * sw.L;
    let t = ((b.x - ax) * ex + (b.z - az) * ez) / (2 * sw.L); t = Math.max(0, Math.min(1, t));
    const cx = ax + ex * 2 * sw.L * t, cz = az + ez * 2 * sw.L * t, dx = b.x - cx, dz = b.z - cz, d = Math.hypot(dx, dz), m = b.r + 0.12;
    if (d < m && d > 0) { const nx = dx / d, nz = dz / d; b.x = cx + nx * m; b.z = cz + nz * m; const lever = (t * 2 - 1) * sw.L, vx = -sw.w * lever * ez, vz = sw.w * lever * ex, rel = (b.vx - vx) * nx + (b.vz - vz) * nz; if (rel < 0) { b.vx -= 1.6 * rel * nx; b.vz -= 1.6 * rel * nz; if (-rel > 2) play('shove'); } }
  }
}
function step(dt) {
  let ix = 0, iz = 0;
  if (keys.arrowleft || keys.a) ix -= 1; if (keys.arrowright || keys.d) ix += 1;
  if (keys.arrowup || keys.w) iz -= 1; if (keys.arrowdown || keys.s) iz += 1;
  if (stick.on) { const l = Math.hypot(stick.dx, stick.dy); if (l > 8) { ix = stick.dx / Math.max(l, 60); iz = stick.dy / Math.max(l, 60); } }
  const il = Math.hypot(ix, iz);
  if (il > 0) { ix /= Math.max(1, il); iz /= Math.max(1, il); cue.vx += ix * 28 * dt; cue.vz += iz * 28 * dt; hint(false); }
  const sp = Math.hypot(cue.vx, cue.vz), MAX = 13; if (sp > MAX) { cue.vx *= MAX / sp; cue.vz *= MAX / sp; }
  for (const sw of sweepers) sw.a += sw.w * dt;
  for (const b of bodies) {
    if (!b.alive) continue;
    const f = Math.exp(-b.fr * dt); b.vx *= f; b.vz *= f; if (Math.hypot(b.vx, b.vz) < 0.02) b.vx = b.vz = 0;
    if (wind.on && idist(b.player ? C.cur : near(b.x, b.z), P.chi.i) < 26) { b.vx += wind.dir[0] * 16 * dt; b.vz += wind.dir[1] * 16 * dt; }
    b.x += b.vx * dt; b.z += b.vz * dt;
    if (b.y > 0 || b.vy > 0) { b.vy -= 24 * dt; b.y += b.vy * dt; if (b.y <= 0) { if (b.vy < -4) play('place'); b.y = 0; b.vy = -b.vy * 0.25; if (Math.abs(b.vy) < 1) b.vy = 0; } }
    const list = grid.get(cellKey(Math.floor(b.x / CELL), Math.floor(b.z / CELL)));
    if (list) for (const s of list) collideSeg(b, s);
    for (const p of posts) {
      if (p.ghost) continue;
      const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), m = b.r + p.r;
      if (d < m && d > 0 && b.y < 0.8) { const nx = dx / d, nz = dz / d; b.x = p.x + nx * m; b.z = p.z + nz * m; const vn = b.vx * nx + b.vz * nz; if (vn < 0) { b.vx -= 1.7 * vn * nx; b.vz -= 1.7 * vn * nz; if (p.bump) { b.vx += nx * 7; b.vz += nz * 7; p.flash = 1; play('chip'); } else if (-vn > 2) play('chip'); } }
    }
    sweepHit(b);
  }
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i]; if (!a.alive) continue;
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j]; if (!b.alive || Math.abs(a.y - b.y) > 0.8) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = a.r + b.r; if (d >= m || d === 0) continue;
      const nx = dx / d, nz = dz / d, over = m - d, tm = a.m + b.m;
      a.x -= nx * over * (b.m / tm); a.z -= nz * over * (b.m / tm); b.x += nx * over * (a.m / tm); b.z += nz * over * (a.m / tm);
      const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (rv >= 0) continue;
      const e = Math.min(a.e, b.e), jimp = -(1 + e) * rv / (1 / a.m + 1 / b.m);
      a.vx -= jimp * nx / a.m; a.vz -= jimp * nz / a.m; b.vx += jimp * nx / b.m; b.vz += jimp * nz / b.m;
      if (-rv > 1.5) play(a.dice || b.dice ? 'place' : 'chip');
    }
  }
}
function sync(dt) {
  for (const b of bodies) {
    if (!b.alive) continue;
    const onRec = Math.hypot(b.x - record.position.x, b.z - record.position.z) < 4.2 ? 0.14 : 0;
    b.mesh.position.set(b.x, (b.dice ? b.half : b.r) + b.y + onRec, b.z);
    const sp = Math.hypot(b.vx, b.vz);
    if (sp > 0.01 && b.roll) { axis.set(b.vz, 0, -b.vx).normalize(); const ang = sp * dt / (b.dice ? b.half * 1.6 : b.r); tmpQ.setFromAxisAngle(axis, b.dice ? ang * 0.6 : ang); b.mesh.quaternion.premultiply(tmpQ); }
    if (b.dice && sp < 0.05) { const e = new THREE.Euler().setFromQuaternion(b.mesh.quaternion), snap = (v) => Math.round(v / (Math.PI / 2)) * (Math.PI / 2); b.mesh.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(snap(e.x), e.y, snap(e.z))), Math.min(1, dt * 6)); }
  }
}

// see-through when the ball is behind something tall
fades.forEach((g) => {
  g.updateMatrixWorld(true); g.userData.box = new THREE.Box3().setFromObject(g); g.userData.mats = []; g.userData.a = 1;
  g.userData.hulls = []; g.userData.casters = []; g.traverse((o) => { if (o.isMesh && o.castShadow) g.userData.casters.push(o); if (o.isMesh && o.userData.hull) { g.userData.hulls.push(o); return; } if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.transparent = true; g.userData.mats.push(m); }); } });
});
function fadeStep() {
  for (const g of fades) {
    const b = g.userData.box, h = b.max.y;
    const inX = cue.x > b.min.x - 1 && cue.x < b.max.x + 1, inZ = cue.z < b.max.z + 1 && cue.z > b.min.z - h * 0.85 - 1;
    const target = inX && inZ && h > 2.5 ? 0.22 : 1; const a = g.userData.a + (target - g.userData.a) * 0.15;
    if (Math.abs(a - g.userData.a) > 0.002) { g.userData.a = a; g.userData.mats.forEach((m) => { m.opacity = a; m.depthWrite = a > 0.95; }); g.userData.hulls.forEach((h) => { h.visible = a > 0.7; }); g.userData.casters.forEach((o) => { o.castShadow = a > 0.7; }); }
  }
}

// ---------- the loop ----------
const camPos = new THREE.Vector3(), look = new THREE.Vector3();
let last = performance.now(), acc = 0, t0 = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; acc += dt; t0 += dt;
  const STEP = 1 / 120; let n = 0; while (acc >= STEP && n < 8) { step(STEP); acc -= STEP; n++; }
  sync(dt); progress();
  if (C.on) { C.t += dt; C.rec = (C.rec || 0) + dt; if (C.rec >= 0.1) { C.rec = 0; C.lap.push([+cue.x.toFixed(2), +cue.z.toFixed(2)]); } }
  if (C.on && C.best && C.best.path.length) { const k = Math.min(C.best.path.length - 1, C.t / 0.1), i = Math.floor(k), f = k - i, a = C.best.path[i], b = C.best.path[Math.min(i + 1, C.best.path.length - 1)]; ghost.visible = true; ghost.position.set(a[0] + (b[0] - a[0]) * f, 0.55, a[1] + (b[1] - a[1]) * f); } else ghost.visible = false;
  $('timer').textContent = (C.on ? fmt(C.t) : 'lap') + (C.best ? '   best ' + fmt(C.best.t) : '');
  // wind: two seconds of gusts every five
  const wt = t0 % 5; wind.on = wt > 3; wind.lines.forEach((l) => { const i = wrap(P.chi.i - 18 + l.k * 7), u = wind.on ? ((wt - 3) / 2) : 0; const [x, z] = at(i, (u * 2 - 1) * -4 + (l.k % 2) * 0.6); l.m.position.x = x; l.m.position.z = z; l.m.rotation.z = Math.atan2(-wind.dir[1], wind.dir[0]); l.m.material.opacity = wind.on ? Math.sin(u * Math.PI) : 0; });
  // little motions
  if (!still) {
    if (record) record.rotation.y += dt * 0.35;
    plane.position.set(Math.cos(t0 * 0.18) * 24, 10, Math.sin(t0 * 0.18) * 20); plane.rotation.y = -t0 * 0.18 - Math.PI / 2; plane.rotation.z = 0.15;
    junk.position.y = Math.sin(t0 * 1.6) * 0.06; junk.rotation.z = Math.sin(t0 * 1.3) * 0.05;
    bison.forEach((b) => { b.g.position.x = b.x + Math.sin(t0 * 0.3 + b.k) * 0.8; b.g.rotation.y = Math.cos(t0 * 0.3 + b.k) > 0 ? 0 : Math.PI; });
    bubbles.forEach((b) => { const u = (t0 * 0.6 + b.k / 6) % 1; b.m.position.set(Math.sin(b.k * 2 + t0) * 0.3, 4.6 + u * 3, 0); b.m.scale.setScalar(0.6 + u); });
  }
  for (const sw of sweepers) sw.arm.rotation.y = -sw.a;
  for (const b of bumpers) { b.flash = Math.max(0, b.flash - 0.05); b.m.material.emissiveIntensity = b.flash; }
  for (const c of coins) {
    if (c.got) { if (c.spin < 1) { c.spin += dt * 1.6; c.m.position.y = 1.2 + c.spin * 3; c.m.rotation.y += dt * 18; c.m.scale.setScalar(Math.max(0.01, 1 - c.spin)); if (c.spin >= 1) c.m.visible = false; } continue; }
    c.m.rotation.y = t0 * 2; c.m.position.y = 1.2 + Math.sin(t0 * 2 + c.x) * 0.15 + (c.high ? 0.6 : 0);
    if (Math.hypot(cue.x - c.x, cue.z - c.z) < 1.1 && (!c.high || cue.y > 0.35)) { c.got = true; coinsGot++; play('done'); toast('Sofia ' + c.text); $('facts').textContent = 'coins ' + coinsGot + ' of ' + coins.length; $('facts').hidden = false; }
  }
  for (let k = confetti.length - 1; k >= 0; k--) { const c = confetti[k]; c.vy -= 9 * dt; c.m.position.x += c.vx * dt; c.m.position.y += c.vy * dt; c.m.position.z += c.vz * dt; c.m.rotation.x += c.r * dt; c.m.rotation.y += c.r * dt * .7; if (c.m.position.y < 0) { scene.remove(c.m); confetti.splice(k, 1); } }
  fadeStep();
  // camera
  look.set(cue.x + cue.vx * 0.35, 0, cue.z + cue.vz * 0.35); camPos.copy(look).add(CAM);
  camera.position.lerp(camPos, 1 - Math.exp(-dt * 4)); camera.lookAt(camera.position.x - CAM.x, 0, camera.position.z - CAM.z);
  sun.position.set(cue.x - 8, 22, cue.z + 10); sun.target.position.set(cue.x, 0, cue.z);
  // where am I
  let best = null; for (const p of PLACES) if (idist(C.cur, p.i) < 22) { best = p; break; }
  here = best;
  if (here !== lastHere) {
    lastHere = here;
    if (here) { cardT.textContent = here.title; cardN.textContent = here.note; cardA.hidden = !here.href; if (here.href) cardA.href = here.href; card.classList.add('on'); word.textContent = here.word; play('paper'); hint(false); }
    else { card.classList.remove('on'); word.textContent = '___'; }
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

(function () {
  camera.position.set(cue.x + CAM.x, CAM.y + 6, cue.z + CAM.z + 6);
  document.documentElement.classList.add('ready');
  requestAnimationFrame(frame);
})();
window.__world = { cue, C, PLACES, TP, N, at };
