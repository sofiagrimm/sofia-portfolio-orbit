// world.js: a little paper world you roll a cue ball through, one object per page.
// Arrows / WASD / drag to roll, space to hop, enter to open the page you're parked at.
import * as THREE from '/vendor/three.module.min.js';

const $ = (id) => document.getElementById(id);
const canvas = $('world');
const isTouch = matchMedia('(pointer: coarse)').matches;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- renderer, scene, camera ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) { document.documentElement.classList.add('no-gl'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const BG = 0xf3e7e1;
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 42, 85);

const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 200);
const CAM = new THREE.Vector3(0, 23, 20);

scene.add(new THREE.HemisphereLight(0xffffff, 0xcbc6be, 1.25));
const sun = new THREE.DirectionalLight(0xfff4e6, 2.1);
sun.position.set(-8, 20, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
const sc = sun.shadow.camera; sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 60;
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 48 : 34;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- helpers ----------
const loader = new THREE.TextureLoader();
function tex(url, repeat) {
  const t = loader.load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function loadImg(src) {
  return new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
}
function mat(color, rough = 0.8, metal = 0) { return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }); }
function mesh(geo, m, cast = true, receive = true) {
  const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = receive; return o;
}
// a flat label painted on the paper
function paint(text, font, color, unitsHigh, x, z, rot = 0, opts = {}) {
  const px = 140;
  const c = document.createElement('canvas'); const g = c.getContext('2d');
  g.font = font.replace('$', px + 'px');
  const lines = String(text).split('\n');
  const w = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + 40;
  c.width = w; c.height = Math.ceil(px * 1.25 * lines.length) + 20;
  g.font = font.replace('$', px + 'px'); g.fillStyle = color; g.textBaseline = 'top';
  lines.forEach((l, i) => g.fillText(l, 20, 10 + i * px * 1.2));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const hU = unitsHigh * lines.length * 1.25, wU = hU * c.width / c.height;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wU, hU),
    new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 1, opacity: opts.opacity || 1 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, 0.012 + (opts.lift || 0), z);
  m.receiveShadow = true; m.renderOrder = 1;
  scene.add(m); return m;
}
// a photo cut out with alpha, lying flat
function flatPic(src, w, x, z, rot = 0, y = 0.02) {
  const t = tex(src);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.08, roughness: 0.9 }));
  t.onUpdate = null;
  loadImg(src).then((im) => { if (im) m.scale.y = im.height / im.width; });
  m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, y, z);
  m.receiveShadow = true; scene.add(m); return m;
}

// ---------- the paper ground ----------
const paperT = tex('/img/favs/paper.webp', 7);
const ground = mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: paperT, color: 0xfff1ea, roughness: 1, emissive: 0x3a2a26, emissiveIntensity: 0.35 }), false, true);
ground.rotation.x = -Math.PI / 2; scene.add(ground);

// ---------- physics ----------
const bodies = [];      // moving circles on the floor
const walls = [];       // static boxes {x,z,hw,hd}
const posts = [];       // static circles {x,z,r}
function body(o) {
  const b = Object.assign({ vx: 0, vz: 0, y: 0, vy: 0, m: 1, e: 0.9, fr: 1.1, roll: true, alive: true }, o);
  bodies.push(b); return b;
}
const WORLD = 40;

// ---------- the player: a cue ball ----------
const cueTex = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#d6435f'; g.beginPath(); g.arc(w * .25, h * .5, 9, 0, 7); g.fill();
  g.beginPath(); g.arc(w * .75, h * .5, 9, 0, 7); g.fill();
});
const cueMesh = mesh(new THREE.SphereGeometry(0.55, 40, 24), new THREE.MeshStandardMaterial({ map: cueTex, roughness: 0.25, metalness: 0.02 }));
scene.add(cueMesh);
const START = { x: 0, z: 3.2 };
const cue = body({ mesh: cueMesh, r: 0.55, x: START.x, z: START.z, m: 1, e: 0.85, fr: 1.5, player: true });

// ---------- stations: one object per page ----------
const STATIONS = [
  { id: 'research', x: -15, z: -8, r: 7.2, href: '/research', word: 'researcher', title: 'research', note: 'eight covers on a string' },
  { id: 'projects', x: 15.5, z: -8.5, r: 7.4, href: '/projects', word: 'builder', title: 'projects', note: 'break the rack, pot a ball' },
  { id: 'crossword', x: 0, z: -17, r: 4.6, href: '/crossword', word: 'puzzler', title: 'crossword', note: 'the Grimm crossword' },
  { id: 'about', x: -14, z: 10, r: 6.4, href: '/about', word: 'all of the above', title: 'about', note: "Sofia's typical combo" },
  { id: 'lab', x: 14, z: 10, r: 6.4, href: '/lab/', word: 'tinkerer', title: 'the lab', note: 'a box of side quests' },
  { id: 'contact', x: 0, z: 16.5, r: 5.2, href: '/contact', word: 'phone call away', title: 'contact', note: 'ready to pick up?' },
];

// a purple string joining them, like the books & moods pin
(function string() {
  const pts = [[0, 1.2], [-7, -3], [-15, -8], [-9, -14], [0, -17], [9, -14], [15.5, -8.5], [16, 1], [14, 10], [7, 15], [0, 16.5], [-7, 15], [-14, 10], [-11, 3], [0, 1.2]]
    .map(([x, z]) => new THREE.Vector3(x, 0.03, z));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 400, 0.045, 6, true), mat(0x5b3fb0, 0.6));
  tube.receiveShadow = true; scene.add(tube);
  STATIONS.forEach((s) => {
    const pin = mesh(new THREE.SphereGeometry(0.16, 16, 12), mat(0x5b3fb0, 0.35));
    const p = curve.getPoint(0); let best = 1e9;
    for (let i = 0; i <= 400; i++) { const q = curve.getPoint(i / 400); const d = Math.hypot(q.x - s.x, q.z - s.z); if (d < best) { best = d; p.copy(q); } }
    pin.position.set(p.x, 0.12, p.z); scene.add(pin);
  });
})();

// ---------- RESEARCH: covers standing on the paper ----------
async function research() {
  const S = STATIONS[0];
  const covers = [
    { img: '/img/photos/lab-desk.webp', bg: '#1a224a', t: 'Locus Coeruleus', s: 'HIGLEY LAB', f: 'script', fg: '#fff' },
    { img: '/img/desk/case-files.webp', bg: '#6c1b2b', t: 'The Cushing Registry', s: '420 case files', f: 'italic', fg: '#e9cf9b', contain: true },
    { img: '/img/photos/pipette.webp', bg: '#f4c3d6', t: 'Activated Carbon', s: 'a drug deactivation device', f: 'jost', fg: '#1d1b1a', band: true },
    { img: '/img/photos/atrium.webp', bg: '#111', t: 'Einstein Rings', s: 'FERMILAB', f: 'serif', fg: '#fff', ring: true, dark: true },
    { img: '/img/photos/chalkboard.webp', bg: '#222', t: 'top-down proteomics', s: 'Sun Lab', f: 'hand', fg: '#f5f3ea', dark: true },
    { bg: '#f2d64b', t: 'Enhancer Trap', s: 'in Drosophila', f: 'serif', fg: '#1d1b1a', gfp: true },
    { bg: '#f3ede0', t: 'Low-Emission Routes', s: 'a model in Julia', f: 'jost', fg: '#1d1b1a', route: true },
    { bg: '#1f4f9c', t: 'Clínica Santa Isabel', s: 'Sevilla', f: 'serif', fg: '#1f4f9c', tile: true },
  ];
  const fonts = { script: (p) => `400 ${p}px "Pinyon Script"`, italic: (p) => `italic 400 ${p}px "EB Garamond"`, serif: (p) => `400 ${p}px "EB Garamond"`, jost: (p) => `700 ${p}px Jost`, hand: (p) => `400 ${p}px "Sofia Hand"` };
  const imgs = await Promise.all(covers.map((c) => (c.img ? loadImg(c.img) : null)));
  const W = 360, H = 480;
  const pos = [[-19.5, -12], [-16.5, -12.8], [-13.4, -12.2], [-10.6, -11], [-19, -6.2], [-16, -5.6], [-12.8, -6.4], [-17.3, -2.2]];
  covers.forEach((c, i) => {
    const t = canvasTex(W, H, (g) => {
      g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, W, H);                 // white polaroid border
      const ix = 18, iy = 18, iw = W - 36, ih = H - 36;
      g.save(); g.beginPath(); g.rect(ix, iy, iw, ih); g.clip();
      g.fillStyle = c.bg; g.fillRect(ix, iy, iw, ih);
      if (c.tile) {
        for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) {
          g.fillStyle = (x + y) % 2 ? '#f6f1e2' : '#1f4f9c';
          g.save(); g.translate(ix + x * 60 + 30, iy + y * 60 + 30); g.rotate(Math.PI / 4); g.fillRect(-24, -24, 48, 48); g.restore();
        }
      }
      const im = imgs[i];
      if (im) {
        if (c.contain) { const s = (iw * .84) / im.width; g.drawImage(im, ix + iw * .08, iy + ih - im.height * s - 20, im.width * s, im.height * s); }
        else { const s = Math.max(iw / im.width, ih / im.height); g.drawImage(im, ix + (iw - im.width * s) / 2, iy + (ih - im.height * s) / 2, im.width * s, im.height * s); }
        if (c.dark) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(ix, iy, iw, ih); }
      }
      if (c.ring) { const gr = g.createRadialGradient(W / 2, H * .42, 8, W / 2, H * .42, 100); gr.addColorStop(0, 'rgba(255,246,214,1)'); gr.addColorStop(.12, 'rgba(255,246,214,0)'); gr.addColorStop(.62, 'rgba(255,246,214,0)'); gr.addColorStop(.72, 'rgba(255,214,150,.95)'); gr.addColorStop(.86, 'rgba(255,246,214,0)'); g.fillStyle = gr; g.fillRect(ix, iy, iw, ih); }
      if (c.gfp) { const gr = g.createRadialGradient(W / 2, H * .58, 6, W / 2, H * .58, 120); gr.addColorStop(0, '#b9ff7a'); gr.addColorStop(.4, '#3fcf4a'); gr.addColorStop(1, 'rgba(30,140,40,0)'); g.fillStyle = gr; g.fillRect(ix, iy, iw, ih); }
      if (c.route) { g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#b23a48'; g.beginPath(); g.moveTo(40, 400); g.lineTo(130, 400); g.lineTo(130, 300); g.lineTo(230, 300); g.lineTo(230, 210); g.lineTo(320, 210); g.stroke(); g.strokeStyle = '#1f4f9c'; g.beginPath(); g.moveTo(40, 250); g.lineTo(170, 250); g.lineTo(170, 370); g.lineTo(320, 370); g.stroke(); }
      if (c.band) { g.fillStyle = '#f4c3d6'; g.save(); g.translate(0, H * .72); g.rotate(-.05); g.fillRect(-10, 0, W + 20, 92); g.restore(); }
      if (c.tile) { g.fillStyle = '#fbf7ec'; g.fillRect(56, 170, W - 112, 140); g.strokeStyle = '#1f4f9c'; g.lineWidth = 4; g.strokeRect(64, 178, W - 128, 124); }
      g.restore();
      g.fillStyle = c.fg; g.textAlign = c.band || c.tile || c.ring ? 'center' : 'left';
      const tx = g.textAlign === 'center' ? W / 2 : 38;
      const ty = c.band ? H * .72 + 52 : c.tile ? 236 : c.ring ? H - 110 : c.f === 'script' ? H - 120 : 70;
      const size = c.f === 'script' ? 58 : c.f === 'jost' ? 34 : 42;
      g.font = fonts[c.f](size);
      wrap(g, c.t, tx, ty, W - 76, size * 1.02);
      g.font = (c.f === 'jost' ? 'italic 400 22px "EB Garamond"' : c.f === 'hand' ? '400 26px "Sofia Hand"' : '500 18px Jost');
      g.fillStyle = c.tile ? '#b23a48' : c.fg;
      g.fillText(c.s, tx, c.band ? ty + 34 : c.tile ? 290 : c.ring ? H - 62 : c.f === 'script' ? H - 46 : ty + size * 2.3);
    });
    const book = new THREE.Group();
    const geo = new THREE.BoxGeometry(2.1, 2.8, 0.22);
    const side = mat(0xf3f1ea, 0.9);
    const front = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 });
    const m = mesh(geo, [side, side, side, side, front, side]);
    m.position.y = 1.4; book.add(m);
    book.position.set(pos[i][0], 0, pos[i][1]);
    book.rotation.y = (i % 2 ? 1 : -1) * (0.06 + (i % 3) * 0.04);
    book.rotation.x = -0.18; // leaning back so you can read them
    scene.add(book);
    walls.push({ x: pos[i][0], z: pos[i][1], hw: 1.1, hd: 0.35 });
  });
  paint('research', '400 $ "Pinyon Script"', '#4a1631', 1.5, S.x + 2.5, S.z + 6.8, 0.04);
  paint('where I\'ve been', '400 $ "Sofia Hand"', '#1d1b1a', 0.62, S.x + 2.8, S.z + 8.3, 0.02);
  paint('I read every one.', '400 $ "Sofia Hand"', '#1d1b1a', 0.5, -15.8, -15.4, -0.06);
}
function wrap(g, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, yy); line = w; yy += lh; } else line = t; }
  g.fillText(line, x, yy);
}

// ---------- PROJECTS: a pink pool table you can actually break ----------
const potted = { n: 0, total: 15 };
const pockets = [];
const TABLE = { x: 15.5, z: -9.5, hw: 6.2, hd: 3.6 };
function projects() {
  const { x, z, hw, hd } = TABLE;
  const felt = mesh(new THREE.BoxGeometry(hw * 2, 0.06, hd * 2), mat(0xe9a6bd, 0.95), false, true);
  felt.position.set(x, 0.03, z); scene.add(felt);
  const rail = mat(0x6b2a3a, 0.5);
  const R = 0.45, H = 0.42, gap = 1.7;
  const segs = [
    [x, z - hd - R / 2, hw + R, R / 2],                    // far
    [x - hw - R / 2, z, R / 2, hd],                         // left
    [x + hw + R / 2, z, R / 2, hd],                         // right
    [x - (hw + gap) / 2 - R / 4, z + hd + R / 2, (hw - gap) / 2 + R / 2, R / 2], // near, left of the gap
    [x + (hw + gap) / 2 + R / 4, z + hd + R / 2, (hw - gap) / 2 + R / 2, R / 2], // near, right of the gap
  ];
  segs.forEach(([cx, cz, a, b]) => {
    const m = mesh(new THREE.BoxGeometry(a * 2, H, b * 2), rail); m.position.set(cx, H / 2, cz); scene.add(m);
    walls.push({ x: cx, z: cz, hw: a, hd: b });
  });
  [[x - hw, z - hd], [x, z - hd - 0.1], [x + hw, z - hd], [x - hw, z + hd], [x + hw, z + hd]].forEach(([px, pz]) => {
    const p = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 24), mat(0x1a1214, 0.9), false, false);
    p.position.set(px, 0.065, pz); scene.add(p); pockets.push({ x: px, z: pz });
  });
  // the lamp shade above it, just the light pool
  const pool = new THREE.SpotLight(0xffe7c9, 30, 16, 0.6, 0.7, 1.2);
  pool.position.set(x, 9, z); pool.target.position.set(x, 0, z); scene.add(pool, pool.target);
  // the rack: her letters and a few numbers, like the pool page
  const labels = ['8', 's', 'o', 'f', 'i', 'a', 'g', 'r', 'i', 'm', 'm', '4', '6', '13', '15'];
  const colors = ['#141414', '#e8c33c', '#2a4fa8', '#c8333b', '#7a4bb0', '#e97c2a', '#2f8a4e', '#7d2433', '#e8c33c', '#2a4fa8', '#c8333b', '#7a4bb0', '#2f8a4e', '#e97c2a', '#7d2433'];
  const order = [1, 2, 3, 0, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
  let k = 0; const r = 0.42, ax = x + 2.2;
  for (let row = 0; row < 5; row++) for (let j = 0; j <= row; j++) {
    const idx = order[k++];
    const t = canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = colors[idx]; g.fillRect(0, 0, w, h);
      const stripe = idx >= 11;
      if (stripe) { g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, w, 30); g.fillRect(0, h - 30, w, 30); }
      g.fillStyle = '#fbf7ee'; g.beginPath(); g.arc(w * .25, h / 2, 24, 0, 7); g.fill();
      g.fillStyle = '#1d1b1a'; g.font = '700 26px Jost'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(labels[idx], w * .25, h / 2 + 1);
    });
    const m = mesh(new THREE.SphereGeometry(r, 32, 20), new THREE.MeshStandardMaterial({ map: t, roughness: 0.22 }));
    m.rotation.set(0, -Math.PI / 2, 0); scene.add(m);
    body({ mesh: m, r, x: ax + row * r * 1.74, z: z + (j - row / 2) * r * 2.02, e: 0.92, fr: 0.9, ball: true });
  }
  paint('projects', '400 $ "Pinyon Script"', '#4a1631', 1.5, x - 1.5, z + hd + 3.0, -0.03);
  paint('break the rack. pot a few.', '400 $ "Sofia Hand"', '#1d1b1a', 0.55, x - 0.6, z + hd + 4.6, -0.02);
}

// ---------- CROSSWORD: a big printed grid you can roll across ----------
function crossword() {
  const S = STATIONS[2];
  const grid = ['PYTORCH', '#U#A#L#', 'SEVILLA', '#L#I#T#', 'BODONI#'];
  const t = canvasTex(700, 520, (g, w, h) => {
    g.fillStyle = '#f6f2e8'; g.fillRect(0, 0, w, h);
    const cs = 84, ox = (w - cs * 7) / 2, oy = 40;
    grid.forEach((row, r) => [...row].forEach((ch, c) => {
      g.fillStyle = ch === '#' ? '#111' : '#fdfbf5'; g.fillRect(ox + c * cs, oy + r * cs, cs, cs);
      g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(ox + c * cs, oy + r * cs, cs, cs);
      if (ch !== '#') { g.fillStyle = '#111'; g.font = '500 46px Jost'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, ox + c * cs + cs / 2, oy + r * cs + cs / 2 + 4); }
    }));
  });
  const m = mesh(new THREE.BoxGeometry(7, 0.08, 5.2), [mat(0xece6d8), mat(0xece6d8), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), mat(0xece6d8), mat(0xece6d8), mat(0xece6d8)], false, true);
  m.position.set(S.x, 0.04, S.z); m.rotation.y = 0.05; scene.add(m);
  paint('The Grimm Crossword', 'italic 400 $ "EB Garamond"', '#111', 0.7, S.x, S.z - 3.8, 0.05);
}

// ---------- ABOUT: the steel lunch tray ----------
function about() {
  const S = STATIONS[3];
  const tray = new THREE.Group(); tray.position.set(S.x, 0, S.z); tray.rotation.y = -0.06; scene.add(tray);
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.32, metalness: 0.75 });
  const W = 7.2, D = 5, T = 0.16, Hh = 0.5;
  const base = mesh(new THREE.BoxGeometry(W, 0.12, D), steel); base.position.y = 0.06; tray.add(base);
  const wall = (x, z, w, d) => { const m = mesh(new THREE.BoxGeometry(w, Hh, d), steel); m.position.set(x, Hh / 2, z); tray.add(m); };
  wall(0, -D / 2 + T / 2, W, T); wall(0, D / 2 - T / 2, W, T); wall(-W / 2 + T / 2, 0, T, D); wall(W / 2 - T / 2, 0, T, D);
  wall(-0.6, 0, T, D - 0.2); wall(1.9, 0, T, D - 0.2); wall(1.95, 0, 5.1 - 1.9, T); wall(0.65, 0, 2.5, T);
  walls.push({ x: S.x, z: S.z, hw: W / 2, hd: D / 2 });
  const lay = (src, w, x, z, rot) => { const m = flatPic(src, w, 0, 0, rot, 0.14); tray.attach(m); m.position.set(x, 0.14, z); return m; };
  lay('/img/stickers/headshot-cut.webp', 3.0, -2.1, 0.2, 0.04);
  lay('/img/stickers/me-bench.webp', 1.9, 0.65, -1.25, -0.1);
  lay('/img/desk/case-files.webp', 1.9, 2.85, -1.2, 0.06);
  lay('/img/stickers/cKspade.webp', 1.3, 0.65, 1.25, 0.12);
  const scrap = canvasTex(300, 300, (g) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 300, 300); g.fillStyle = '#1d1b1a'; g.font = '400 52px "Sofia Hand"'; ['hello', 'hola', 'salve'].forEach((s, i) => g.fillText(s, 30, 70 + i * 62)); g.font = '400 52px sans-serif'; g.fillText('你好', 30, 70 + 3 * 62 - 4); });
  const sm = mesh(new THREE.BoxGeometry(1.5, 0.02, 1.5), new THREE.MeshStandardMaterial({ map: scrap, roughness: 1 }), true, true);
  tray.add(sm); sm.position.set(2.9, 0.15, 1.2); sm.rotation.y = -0.12;
  paint("Sofia's\nTypical Combo", '400 $ "Pinyon Script"', '#3c2a33', 0.95, S.x + 0.3, S.z - 4.4, 0.03);
  paint('is this all of me?', '400 $ "Sofia Hand"', '#4a1631', 0.55, S.x + 1.5, S.z + 3.4, -0.04);
}

// ---------- LAB: a kraft box of polaroids on gingham ----------
function lab() {
  const S = STATIONS[4];
  const ging = canvasTex(256, 256, (g) => {
    g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(43,84,170,.5)';
    for (let i = 0; i < 8; i += 2) { g.fillRect(i * 32, 0, 32, 256); g.fillRect(0, i * 32, 256, 32); }
  });
  ging.wrapS = ging.wrapT = THREE.RepeatWrapping; ging.repeat.set(3, 2.4);
  const cloth = mesh(new THREE.PlaneGeometry(10.5, 8.2), new THREE.MeshStandardMaterial({ map: ging, roughness: 1 }), false, true);
  cloth.rotation.x = -Math.PI / 2; cloth.rotation.z = -0.08; cloth.position.set(S.x + 0.4, 0.015, S.z + 0.2); scene.add(cloth);
  const box = new THREE.Group(); box.position.set(S.x, 0, S.z); box.rotation.y = 0.05; scene.add(box);
  const kraft = mat(0xb8875a, 0.95), inner = mat(0xa8794d, 1);
  const W = 7, D = 5, Hh = 1.1, T = 0.14;
  const fl = mesh(new THREE.BoxGeometry(W, 0.1, D), inner); fl.position.y = 0.05; box.add(fl);
  const wall = (x, z, w, d) => { const m = mesh(new THREE.BoxGeometry(w, Hh, d), kraft); m.position.set(x, Hh / 2, z); box.add(m); };
  wall(0, -D / 2, W, T); wall(0, D / 2, W, T); wall(-W / 2, 0, T, D); wall(W / 2, 0, T, D);
  walls.push({ x: S.x, z: S.z, hw: W / 2, hd: D / 2 });
  ['orbit', 'research-globe', 'pool-hall', 'letter', 'cards', 'notes', 'skills', 'wonderland', 'flipbook'].forEach((n, i) => {
    const t = tex('/img/lab/' + n + '.webp');
    const pm = mesh(new THREE.BoxGeometry(1.75, 0.02, 1.35), [mat(0xfbfbf8), mat(0xfbfbf8), new THREE.MeshStandardMaterial({ map: t, roughness: .8 }), mat(0xfbfbf8), mat(0xfbfbf8), mat(0xfbfbf8)]);
    const c = i % 3, r = Math.floor(i / 3);
    pm.position.set(-2.1 + c * 2.1 + Math.sin(i * 7) * .25, 0.13 + i * 0.012, -1.45 + r * 1.45 + Math.cos(i * 5) * .2);
    pm.rotation.y = Math.sin(i * 3.1) * 0.25; box.add(pm);
  });
  paint('the lab', '400 $ "Pinyon Script"', '#3c2a33', 1.1, S.x - 1.8, S.z - 4.6, -0.03);
  paint('handle with care', '400 $ "Sofia Hand"', '#4a1631', 0.55, S.x + 1.8, S.z + 4.6, 0.03);
}

// ---------- CONTACT: the pink rotary dial ----------
let dialRing;
function contact() {
  const S = STATIONS[5];
  const pink = new THREE.MeshStandardMaterial({ color: 0xf0a3c0, roughness: 0.35, metalness: 0.05 });
  const base = mesh(new THREE.CylinderGeometry(2.9, 3.1, 0.7, 64), pink); base.position.set(S.x, 0.35, S.z); scene.add(base);
  posts.push({ x: S.x, z: S.z, r: 3.1 });
  dialRing = new THREE.Group(); dialRing.position.set(S.x, 0.72, S.z); scene.add(dialRing);
  const ring = mesh(new THREE.CylinderGeometry(2.55, 2.55, 0.08, 64), new THREE.MeshStandardMaterial({ color: 0xf7c3d6, roughness: 0.3, transparent: true, opacity: 0.9 }));
  dialRing.add(ring);
  const white = mat(0xfffaf2, 0.6);
  for (let i = 0; i < 10; i++) {
    const a = (60 - i * 30) * Math.PI / 180;
    const h = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 28), white);
    h.position.set(Math.sin(a) * 1.85, 0.03, -Math.cos(a) * 1.85); dialRing.add(h);
    const d = paint(String((i + 1) % 10), '500 $ Jost', '#6a2943', 0.3, 0, 0);
    scene.remove(d); dialRing.add(d); d.position.set(Math.sin(a) * 1.85, 0.09, -Math.cos(a) * 1.85);
  }
  const face = canvasTex(400, 400, (g) => {
    g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(200, 200, 196, 0, 7); g.fill();
    g.strokeStyle = '#f2c4d4'; g.lineWidth = 10; g.stroke();
    g.fillStyle = '#6a2943'; g.font = '500 30px Jost'; g.textAlign = 'center'; g.fillText('NEW HAVEN', 200, 170);
    g.fillStyle = '#3c2a33'; g.font = '400 74px "Pinyon Script"'; g.fillText('call Sofia', 200, 250);
  });
  const f = mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 48), [mat(0xfffdf6), new THREE.MeshStandardMaterial({ map: face, roughness: .7 }), mat(0xfffdf6)]);
  f.position.set(S.x, 0.8, S.z); scene.add(f);
  const stop = mesh(new THREE.BoxGeometry(0.9, 0.16, 0.2), new THREE.MeshStandardMaterial({ color: 0xd8dadd, metalness: 0.8, roughness: 0.3 }));
  stop.position.set(S.x + 2.0, 0.85, S.z + 1.5); stop.rotation.y = -0.8; scene.add(stop);
  paint('contact', '400 $ "Pinyon Script"', '#4a1631', 1.4, S.x - 5.6, S.z - 3.4, 0.05);
  paint('ready to pick up?', '400 $ "Sofia Hand"', '#1d1b1a', 0.55, S.x - 5.2, S.z - 1.9, 0.03);
}

// ---------- START: the record, her name painted on the paper ----------
let record;
function start() {
  const grooves = canvasTex(1024, 1024, (g) => {
    g.fillStyle = '#121111'; g.beginPath(); g.arc(512, 512, 512, 0, 7); g.fill();
    for (let r = 470; r > 200; r -= 4) { g.strokeStyle = r % 12 ? 'rgba(255,255,255,.035)' : 'rgba(255,255,255,.07)'; g.lineWidth = 1.2; g.beginPath(); g.arc(512, 512, r, 0, 7); g.stroke(); }
    g.fillStyle = '#efa0c0'; g.beginPath(); g.arc(512, 512, 190, 0, 7); g.fill();
    g.fillStyle = '#3c2a33'; g.font = '400 92px "Pinyon Script"'; g.textAlign = 'center'; g.fillText('my recent favs', 512, 500);
    g.font = '500 30px Jost'; g.fillText('SIDE A', 512, 580);
    g.fillStyle = '#ddd'; g.beginPath(); g.arc(512, 512, 14, 0, 7); g.fill();
  });
  record = mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.1, 96), [mat(0x111111, .4), new THREE.MeshStandardMaterial({ map: grooves, roughness: 0.35, metalness: 0.1 }), mat(0x111111)], false, true);
  record.position.set(0, 0.05, 0.4); scene.add(record);
  paint('SOFIA', '400 $ "EB Garamond"', '#1d1b1a', 2.2, -0.3, -5.4, 0, {});
  paint('is a', '400 $ "Pinyon Script"', '#1d1b1a', 1.4, 1.2, -3.1, 0);
  paint(isTouch ? 'drag anywhere to roll' : 'arrows or WASD to roll, space to hop', '400 $ "Sofia Hand"', '#5d5852', 0.5, 0.2, 5.7, 0.01);
  // her own flowers
  [['/img/hand/flower3.webp', 4.6, -4.4, 1.3, .2], ['/img/hand/flower1.webp', -5.2, 1.2, 1.1, -.3], ['/img/hand/flower4.webp', 22, -1, 1.3, .1], ['/img/hand/flower3.webp', -22, 2.5, 1.2, -.2], ['/img/hand/flower1.webp', 6, 22, 1.2, .3], ['/img/hand/flower4.webp', -6.5, -21, 1.2, .5]]
    .forEach(([src, x, z, w, r]) => flatPic(src, w, x, z, r, 0.016));
}

// ---------- loose things to knock around ----------
function props() {
  const pip = (n) => canvasTex(128, 128, (g) => {
    g.fillStyle = '#c8333b'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff';
    const P = { 1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[30, 30], [64, 64], [98, 98]], 4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[30, 30], [98, 30], [64, 64], [30, 98], [98, 98]], 6: [[34, 28], [94, 28], [34, 64], [94, 64], [34, 100], [94, 100]] };
    P[n].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); });
  });
  const faces = [1, 6, 2, 5, 3, 4].map((n) => new THREE.MeshStandardMaterial({ map: pip(n), roughness: 0.35 }));
  const dgeo = new THREE.BoxGeometry(0.8, 0.8, 0.8);
  [[6, -2], [7.2, -1.2], [-6, 6], [3, 9], [9, 3.6], [-9, -2]].forEach(([x, z]) => {
    const m = mesh(dgeo, faces); scene.add(m); m.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    body({ mesh: m, r: 0.46, x, z, m: 1.4, e: 0.5, fr: 2.6, dice: true, half: 0.4 });
  });
  const chipC = [0xc8333b, 0x111111, 0xf3efe6, 0x2a4fa8];
  for (let i = 0; i < 12; i++) {
    const m = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 28), mat(chipC[i % 4], 0.45));
    scene.add(m);
    const a = i * 2.4, rr = 1 + (i % 4) * 0.35;
    body({ mesh: m, r: 0.36, x: 8 + Math.cos(a) * rr, z: -2.5 + Math.sin(a) * rr, m: 0.4, e: 0.6, fr: 3, chip: true, roll: false, h: 0.12 });
  }
  // a few of her hand-drawn cards dropped on the floor
  [['card-joker', 5.5, 6.2, .5], ['card-3-diamonds', -8.5, 4.2, -.4], ['card-9-hearts', 21, 3.2, .3], ['card-7-spades', -21, -14, -.2], ['card-5-spades', 7.5, -15.5, .6]]
    .forEach(([n, x, z, r]) => flatPic('/img/stickers/' + n + '.webp', 1.5, x, z, r, 0.018));
}


// ---------- THE COURSE: gates in order, sweepers, bumpers, hurdles, facts to collect, a ghost of your best run ----------
const GATES = [[-4.8, 0.4], [-9, -14], [0, -21.2], [9, -14.5], [24.5, -14], [23.5, 1], [7, 15.5], [0, 21.8], [-7.5, 15.5], [-20.5, 3]];
const sweepers = [], bumpers = [], facts = [];
const C = { on: false, next: 0, t: 0, lap: [], best: null, ghost: null, gi: 0 };
try { C.best = JSON.parse(localStorage.getItem('sg_world_best') || 'null'); } catch (e) {}
const gateMeshes = [];
const pinkGlow = new THREE.MeshStandardMaterial({ color: 0xef8fb3, roughness: 0.35, emissive: 0xef6f9f, emissiveIntensity: 0.0 });
function course() {
  const postMat = mat(0xfbf7ee, 0.5);
  GATES.forEach(([x, z], i) => {
    const prev = GATES[(i - 1 + GATES.length) % GATES.length], next = GATES[(i + 1) % GATES.length];
    const tx = i === 0 ? -1 : next[0] - prev[0], tz = i === 0 ? 0 : next[1] - prev[1], tl = Math.hypot(tx, tz);
    const nx = -tz / tl, nz = tx / tl;              // across the path
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const W = 1.7, Hh = 2.2;
    const m = i === 0 ? mat(0x1d1b1a, 0.5) : pinkGlow.clone();
    [-1, 1].forEach((sgn) => {
      const p = mesh(new THREE.CylinderGeometry(0.14, 0.16, Hh, 16), postMat); p.position.set(nx * W * sgn, Hh / 2, nz * W * sgn); g.add(p);
      posts.push({ x: x + nx * W * sgn, z: z + nz * W * sgn, r: 0.16 });
    });
    const bar = mesh(new THREE.CylinderGeometry(0.11, 0.11, W * 2 + 0.3, 16), m);
    bar.position.y = Hh; bar.rotation.z = Math.PI / 2; bar.rotation.y = Math.atan2(nz, -nx); g.add(bar);
    const flag = mesh(new THREE.ConeGeometry(0.28, 0.6, 4), m); flag.position.y = Hh + 0.55; flag.rotation.x = Math.PI; g.add(flag);
    scene.add(g); gateMeshes.push({ g, bar: m, x, z, nx, nz });
    if (i === 0) paint('start / finish', '400 $ "Sofia Hand"', '#1d1b1a', 0.45, x - 0.4, z + 2.4, 0.02);
  });
  // sweepers: long pool cues spinning on a pivot
  [[4.6, -19.2, 3.3, 1.3], [13.2, 18.4, 3.1, -1.5], [-15.2, 12.4, 3.2, 1.15]].forEach(([x, z, L, w]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const hub = mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.5, 20), mat(0x6b2a3a, 0.5)); hub.position.y = 0.25; g.add(hub);
    const cue = new THREE.Group(); cue.position.y = 0.32; g.add(cue);
    const shaft = mesh(new THREE.CylinderGeometry(0.07, 0.12, L * 2, 14), mat(0xe2c08f, 0.45)); shaft.rotation.z = Math.PI / 2; cue.add(shaft);
    const tip = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 12), mat(0x2a4fa8, 0.6)); tip.rotation.z = Math.PI / 2; tip.position.x = L; cue.add(tip);
    const butt = mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.6, 14), mat(0x1d1b1a, 0.4)); butt.rotation.z = Math.PI / 2; butt.position.x = -L + 0.3; cue.add(butt);
    sweepers.push({ x, z, L, w, a: Math.random() * 6, cue });
  });
  // bumpers: pink and springy
  [[-6.2, -17.2], [-4.4, -19.6], [-3.4, -16.6]].forEach(([x, z]) => {
    const b = mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.7, 28), new THREE.MeshStandardMaterial({ color: 0xf4b3c9, roughness: 0.3, emissive: 0xef6f9f, emissiveIntensity: 0 }));
    b.position.set(x, 0.35, z); scene.add(b);
    const ring = mesh(new THREE.TorusGeometry(0.66, 0.08, 10, 30), mat(0xfbf7ee, 0.4)); ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.72, z); scene.add(ring);
    const p = { x, z, r: 0.7, bump: true, m: b, flash: 0 }; posts.push(p); bumpers.push(p);
  });
  // hurdles: hop over them (space, or the hop button)
  [[23.8, -6.5, 1.9, 0.12], [-3.6, 18.9, 0.16, 1.9, 0.62]].forEach(([x, z, hw, hd, rot = 0]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    const bar = mesh(new THREE.BoxGeometry(hw * 2, 0.16, hd * 2 > 0.4 ? 0.24 : hd * 2), new THREE.MeshStandardMaterial({ color: 0xc8333b, roughness: 0.5 }));
    if (hd > hw) { bar.geometry = new THREE.BoxGeometry(0.24, 0.16, hd * 2); }
    bar.position.y = 0.36; g.add(bar);
    [-1, 1].forEach((sgn) => { const leg = mesh(new THREE.BoxGeometry(0.1, 0.36, 0.1), mat(0xfbf7ee)); if (hd > hw) leg.position.set(0, 0.18, sgn * hd); else leg.position.set(sgn * hw, 0.18, 0); g.add(leg); });
    walls.push({ x, z, hw: hd > hw ? 0.3 : hw, hd: hd > hw ? hd : 0.3, hurdle: true });
  });
  paint('hop!', '400 $ "Sofia Hand"', '#c8333b', 0.55, 25.6, -6.4, 0);
  paint('hop!', '400 $ "Sofia Hand"', '#c8333b', 0.55, -1.8, 20.4, 0);
  // facts about her, as little spinning stickers
  const FACTS = [
    [-8.2, -8.8, 'grew up in Hong Kong'], [-1.4, -23.2, 'Yale, class of 2029'], [16.5, -16.2, 'trained CNNs at Fermilab'],
    [24.6, -10.4, 'read all 420 Cushing case files'], [18.5, 4.2, 'Best Solo Hack at YHack'], [3.6, 19.2, 'speaks four languages'],
    [-12.5, 16.8, 'designed a LEGO set: A House Like Yours'], [-19.2, -3.8, 'draws her own playing cards'],
  ];
  FACTS.forEach(([x, z, text]) => {
    const t = canvasTex(256, 256, (g) => {
      g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
      g.strokeStyle = '#efa0c0'; g.lineWidth = 12; g.stroke();
      g.fillStyle = '#4a1631'; g.font = '400 120px "Pinyon Script"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('S', 128, 140);
    });
    const m = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 32), [mat(0xefa0c0), new THREE.MeshStandardMaterial({ map: t, roughness: .5 }), new THREE.MeshStandardMaterial({ map: t, roughness: .5 })]);
    m.rotation.x = Math.PI / 2; m.position.set(x, 1.1, z); scene.add(m);
    facts.push({ x, z, text, m, got: false });
  });
  const ghostM = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), new THREE.MeshStandardMaterial({ color: 0xc9b6ff, transparent: true, opacity: 0.35, roughness: 0.3 }));
  ghostM.visible = false; scene.add(ghostM); C.ghost = ghostM;
  gateGlow();
}
function gateGlow() { gateMeshes.forEach((gm, i) => { if (i === 0) return; gm.bar.emissiveIntensity = (C.on && i === C.next) ? 0.9 : 0.0; gm.bar.color.set(C.on && i < C.next && i > 0 ? 0xbfb3c9 : 0xef8fb3); }); }
const fmt = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); };
let factsGot = 0;
function crossed(gm, px, pz, x, z) {
  // passed between the posts: we were on one side of the gate line and now on the other, within its width
  const tx = gm.nz, tz = -gm.nx; // along the path
  const s0 = (px - gm.x) * tx + (pz - gm.z) * tz, s1 = (x - gm.x) * tx + (z - gm.z) * tz;
  const across = Math.abs((x - gm.x) * gm.nx + (z - gm.z) * gm.nz);
  return s0 * s1 <= 0 && s0 !== s1 && across < 1.6;
}
let prevX = 0, prevZ = 0;
function courseStep(dt) {
  for (const sw of sweepers) sw.a += sw.w * dt;
  if (C.on) { C.t += dt; C.rec = (C.rec || 0) + dt; if (C.rec >= 0.1) { C.rec = 0; C.lap.push([+cue.x.toFixed(2), +cue.z.toFixed(2)]); } }
  const gm = gateMeshes[C.on ? C.next : 0];
  if (gm && crossed(gm, prevX, prevZ, cue.x, cue.z)) {
    if (!C.on) { C.on = true; C.next = 1; C.t = 0; C.lap = []; C.rec = 0; play('shuffle'); toast('go! through the pink gates'); C.gi = 0; }
    else if (C.next === 0) { finish(); }
    else { play('chip'); C.next = (C.next + 1) % GATES.length; }
    gateGlow();
  }
  prevX = cue.x; prevZ = cue.z;
  for (const f of facts) if (!f.got && Math.hypot(cue.x - f.x, cue.z - f.z) < 1.1) {
    f.got = true; f.m.visible = false; factsGot++; play('done'); toast('Sofia ' + f.text);
    $('facts').textContent = 'facts ' + factsGot + ' of ' + facts.length; $('facts').hidden = false;
  }
}
function finish() {
  C.on = false; const t = C.t;
  const isBest = !C.best || t < C.best.t;
  if (isBest) { C.best = { t, path: C.lap }; try { localStorage.setItem('sg_world_best', JSON.stringify(C.best)); } catch (e) {} }
  toast(isBest ? 'new best: ' + fmt(t) + '!' : 'lap ' + fmt(t) + '. best is ' + fmt(C.best.t));
  play(isBest ? 'done' : 'place'); C.next = 0; gateGlow();
}
function courseDraw(t0) {
  for (const sw of sweepers) sw.cue.rotation.y = -sw.a;
  for (const b of bumpers) { b.flash = Math.max(0, b.flash - 0.05); b.m.material.emissiveIntensity = b.flash; }
  for (const f of facts) if (!f.got) { f.m.rotation.z = t0 * 2; f.m.position.y = 1.1 + Math.sin(t0 * 2 + f.x) * 0.15; }
  gateMeshes.forEach((gm, i) => { if (C.on && i === C.next && i > 0) gm.g.position.y = Math.abs(Math.sin(t0 * 4)) * 0.15; else gm.g.position.y = 0; });
  // ghost of the best lap
  if (C.on && C.best && C.best.path.length) {
    const k = Math.min(C.best.path.length - 1, C.t / 0.1), i = Math.floor(k), f = k - i, a = C.best.path[i], b = C.best.path[Math.min(i + 1, C.best.path.length - 1)];
    C.ghost.visible = true; C.ghost.position.set(a[0] + (b[0] - a[0]) * f, 0.55, a[1] + (b[1] - a[1]) * f);
  } else C.ghost.visible = false;
  $('timer').textContent = (C.on ? fmt(C.t) : 'roll through the black gate to start') + (C.best ? '   best ' + fmt(C.best.t) : '');
}
// sweepers and springy bumpers in the physics
function sweepHit(b) {
  if (b.y > 0.6) return;
  for (const sw of sweepers) {
    const ex = Math.cos(sw.a), ez = Math.sin(sw.a);
    const ax = sw.x - ex * sw.L, az = sw.z - ez * sw.L;
    let t = ((b.x - ax) * ex + (b.z - az) * ez) / (2 * sw.L); t = Math.max(0, Math.min(1, t));
    const cx = ax + ex * 2 * sw.L * t, cz = az + ez * 2 * sw.L * t;
    const dx = b.x - cx, dz = b.z - cz, d = Math.hypot(dx, dz), m = b.r + 0.12;
    if (d < m && d > 0) {
      const nx = dx / d, nz = dz / d; b.x = cx + nx * m; b.z = cz + nz * m;
      const lever = (t * 2 - 1) * sw.L, vx = -sw.w * lever * ez, vz = sw.w * lever * ex; // the bar's own speed there
      const rel = (b.vx - vx) * nx + (b.vz - vz) * nz;
      if (rel < 0) { b.vx -= 1.6 * rel * nx; b.vz -= 1.6 * rel * nz; if (-rel > 2) play('shove'); }
    }
  }
}

// ---------- input ----------
const keys = {};
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,textarea')) return;
  keys[e.key.toLowerCase()] = true;
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase())) e.preventDefault();
  if (e.key === ' ') hop();
  if (e.key === 'Enter' && here) { go(here); }
  if (e.key.toLowerCase() === 'r') respawn();
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
const stick = { on: false, x0: 0, y0: 0, dx: 0, dy: 0 };
const knob = $('stick');
canvas.addEventListener('pointerdown', (e) => {
  stick.on = true; stick.x0 = e.clientX; stick.y0 = e.clientY; stick.dx = stick.dy = 0;
  canvas.setPointerCapture(e.pointerId);
  knob.style.left = e.clientX + 'px'; knob.style.top = e.clientY + 'px'; knob.classList.add('on'); hint(false);
});
canvas.addEventListener('pointermove', (e) => {
  if (!stick.on) return;
  stick.dx = e.clientX - stick.x0; stick.dy = e.clientY - stick.y0;
  const l = Math.hypot(stick.dx, stick.dy), m = 60;
  const k = l > m ? m / l : 1; knob.style.setProperty('--kx', stick.dx * k + 'px'); knob.style.setProperty('--ky', stick.dy * k + 'px');
});
const up = () => { stick.on = false; knob.classList.remove('on'); knob.style.setProperty('--kx', '0px'); knob.style.setProperty('--ky', '0px'); };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('dblclick', hop);
$('hop') && $('hop').addEventListener('click', hop);

function hop() { if (cue.y < 0.02) { cue.vy = 8.5; play('click'); } }
function respawn() { cue.x = START.x; cue.z = START.z; cue.vx = cue.vz = 0; cue.y = 3; cue.vy = 0; }
function play(n) { if (window.sfx) window.sfx.play(n); }

// ---------- HUD ----------
const card = $('here'), cardT = $('here-t'), cardN = $('here-n'), cardA = $('here-a'), word = $('word'), score = $('score');
let here = null, lastHere = null;
function go(s) { play('paper'); setTimeout(() => { location.href = s.href; }, 160); }
cardA.addEventListener('click', (e) => { if (here) { e.preventDefault(); go(here); } });
let hinted = true;
function hint(on) { if (hinted === on) return; hinted = on; $('hint').classList.toggle('gone', !on); }

// ---------- step ----------
const tmpQ = new THREE.Quaternion(), axis = new THREE.Vector3();
function step(dt) {
  // player input, relative to the screen (camera looks toward -z)
  let ix = 0, iz = 0;
  if (keys.arrowleft || keys.a) ix -= 1; if (keys.arrowright || keys.d) ix += 1;
  if (keys.arrowup || keys.w) iz -= 1; if (keys.arrowdown || keys.s) iz += 1;
  if (stick.on) { const l = Math.hypot(stick.dx, stick.dy); if (l > 8) { ix = stick.dx / Math.max(l, 60); iz = stick.dy / Math.max(l, 60); } }
  const il = Math.hypot(ix, iz);
  if (il > 0) { ix /= Math.max(1, il); iz /= Math.max(1, il); cue.vx += ix * 26 * dt; cue.vz += iz * 26 * dt; hint(false); }
  const sp = Math.hypot(cue.vx, cue.vz), MAX = 12;
  if (sp > MAX) { cue.vx *= MAX / sp; cue.vz *= MAX / sp; }

  for (const b of bodies) {
    if (!b.alive) continue;
    const onFelt = Math.abs(b.x - TABLE.x) < TABLE.hw && Math.abs(b.z - TABLE.z) < TABLE.hd;
    const fr = b.fr * (onFelt && b.ball ? 0.8 : 1);
    const f = Math.exp(-fr * dt); b.vx *= f; b.vz *= f;
    if (Math.hypot(b.vx, b.vz) < 0.02) { b.vx = b.vz = 0; }
    b.x += b.vx * dt; b.z += b.vz * dt;
    // hop
    if (b.y > 0 || b.vy > 0) { b.vy -= 24 * dt; b.y += b.vy * dt; if (b.y <= 0) { if (b.vy < -4) play('place'); b.y = 0; b.vy = -b.vy * 0.25; if (Math.abs(b.vy) < 1) b.vy = 0; } }
    // world edge
    if (Math.abs(b.x) > WORLD) { b.x = Math.sign(b.x) * WORLD; b.vx *= -0.6; }
    if (Math.abs(b.z) > WORLD) { b.z = Math.sign(b.z) * WORLD; b.vz *= -0.6; }
    // walls (only when low enough to hit them)
    for (const w of walls) {
      if (b.y > (w.hurdle ? 0.3 : 0.35)) continue;
      const cx = Math.max(w.x - w.hw, Math.min(b.x, w.x + w.hw)), cz = Math.max(w.z - w.hd, Math.min(b.z, w.z + w.hd));
      let dx = b.x - cx, dz = b.z - cz, d = Math.hypot(dx, dz);
      if (d < b.r) {
        if (d < 1e-6) { // centre inside the box: push out the short way
          const ox = w.hw - Math.abs(b.x - w.x), oz = w.hd - Math.abs(b.z - w.z);
          if (ox < oz) { dx = Math.sign(b.x - w.x) || 1; dz = 0; } else { dz = Math.sign(b.z - w.z) || 1; dx = 0; } d = 1;
          b.x += dx * (ox + b.r); b.z += dz * (oz + b.r);
        } else { const nx = dx / d, nz = dz / d; b.x = cx + nx * b.r; b.z = cz + nz * b.r; dx = nx; dz = nz; }
        const vn = b.vx * dx + b.vz * dz;
        if (vn < 0) { b.vx -= (1 + b.e * 0.8) * vn * dx; b.vz -= (1 + b.e * 0.8) * vn * dz; if (-vn > 2) play(b.ball || b.player ? 'chip' : 'place'); }
      }
    }
    for (const p of posts) {
      const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), m = b.r + p.r;
      if (d < m && d > 0 && b.y < 0.8) { const nx = dx / d, nz = dz / d; b.x = p.x + nx * m; b.z = p.z + nz * m; const vn = b.vx * nx + b.vz * nz; if (vn < 0) { b.vx -= 1.7 * vn * nx; b.vz -= 1.7 * vn * nz; if (p.bump) { b.vx += nx * 7; b.vz += nz * 7; p.flash = 1; play('chip'); } else if (-vn > 2) play('chip'); } }
    }
    sweepHit(b);
    // pockets
    if (onFelt || (Math.abs(b.x - TABLE.x) < TABLE.hw + 0.6 && Math.abs(b.z - TABLE.z) < TABLE.hd + 0.6)) for (const p of pockets) {
      if (Math.hypot(b.x - p.x, b.z - p.z) < 0.62 && (b.ball || b.player)) {
        play('drop');
        if (b.player) { respawn(); toast('scratch! back to the record'); }
        else { b.alive = false; b.mesh.visible = false; potted.n++; score.textContent = 'potted ' + potted.n + ' of ' + potted.total; score.hidden = false; if (potted.n === potted.total) toast('you cleared the table'); }
        break;
      }
    }
  }
  // body vs body
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i]; if (!a.alive) continue;
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j]; if (!b.alive) continue;
      if (Math.abs(a.y - b.y) > 0.8) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = a.r + b.r;
      if (d >= m || d === 0) continue;
      const nx = dx / d, nz = dz / d, over = m - d, tm = a.m + b.m;
      a.x -= nx * over * (b.m / tm); a.z -= nz * over * (b.m / tm); b.x += nx * over * (a.m / tm); b.z += nz * over * (a.m / tm);
      const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      if (rv >= 0) continue;
      const e = Math.min(a.e, b.e), jimp = -(1 + e) * rv / (1 / a.m + 1 / b.m);
      a.vx -= jimp * nx / a.m; a.vz -= jimp * nz / a.m; b.vx += jimp * nx / b.m; b.vz += jimp * nz / b.m;
      if (-rv > 1.5) play((a.ball && b.ball) || (a.player && b.ball) || (b.player && a.ball) ? 'chip' : a.dice || b.dice ? 'place' : 'chip');
    }
  }
}

// ---------- draw ----------
function sync(dt) {
  for (const b of bodies) {
    if (!b.alive) continue;
    const lift = (b.dice ? b.half : b.chip ? b.h / 2 : b.r);
    const onRecord = Math.hypot(b.x - record.position.x, b.z - record.position.z) < 3.4 ? 0.1 : 0;
    b.mesh.position.set(b.x, lift + b.y + onRecord, b.z);
    const sp = Math.hypot(b.vx, b.vz);
    if (sp > 0.01 && b.roll) {
      axis.set(b.vz, 0, -b.vx).normalize();
      const ang = sp * dt / (b.dice ? b.half * 1.6 : b.r);
      tmpQ.setFromAxisAngle(axis, b.dice ? ang * 0.6 : ang); b.mesh.quaternion.premultiply(tmpQ);
    }
    if (b.dice && sp < 0.05) { // settle flat
      const e = new THREE.Euler().setFromQuaternion(b.mesh.quaternion);
      const snap = (v) => Math.round(v / (Math.PI / 2)) * (Math.PI / 2);
      const tq = new THREE.Quaternion().setFromEuler(new THREE.Euler(snap(e.x), e.y, snap(e.z)));
      b.mesh.quaternion.slerp(tq, Math.min(1, dt * 6));
    }
  }
}

// ---------- the loop ----------
const camPos = new THREE.Vector3(), look = new THREE.Vector3();
let last = performance.now(), acc = 0, t0 = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; acc += dt; t0 += dt;
  const STEP = 1 / 120; let n = 0;
  while (acc >= STEP && n < 8) { step(STEP); acc -= STEP; n++; }
  sync(dt);
  courseStep(dt); courseDraw(t0);
  if (record && !still) record.rotation.y += dt * 0.35;
  if (dialRing && !still) dialRing.rotation.y = Math.sin(t0 * 0.5) * 0.06;
  // camera follows with a little look-ahead
  const ahead = 0.35;
  look.set(cue.x + cue.vx * ahead, 0, cue.z + cue.vz * ahead);
  camPos.copy(look).add(CAM);
  camera.position.lerp(camPos, 1 - Math.exp(-dt * 4));
  camera.lookAt(camera.position.x - CAM.x, 0, camera.position.z - CAM.z);
  sun.position.set(cue.x - 8, 20, cue.z + 10); sun.target.position.set(cue.x, 0, cue.z);
  // where am I
  let best = null, bd = 1e9;
  for (const s of STATIONS) { const d = Math.hypot(cue.x - s.x, cue.z - s.z); if (d < s.r && d < bd) { bd = d; best = s; } }
  here = best;
  if (here !== lastHere) {
    lastHere = here;
    if (here) { cardT.textContent = here.title; cardN.textContent = here.note; cardA.href = here.href; card.classList.add('on'); word.textContent = here.word; play('paper'); }
    else { card.classList.remove('on'); word.textContent = '___'; }
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

let toastT;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }

// ---------- build once the fonts are in, so the painted words use them ----------
(async function () {
  try { await Promise.race([Promise.all(['400 40px "EB Garamond"', 'italic 400 40px "EB Garamond"', '400 40px "Pinyon Script"', '400 40px "Sofia Hand"', '500 40px Jost', '700 40px Jost'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]); } catch (e) {}
  start(); projects(); crossword(); about(); lab(); contact(); props(); course(); await research();
  camera.position.set(cue.x + CAM.x, CAM.y + 6, cue.z + CAM.z + 6);
  document.documentElement.classList.add('ready');
  requestAnimationFrame(frame);
})();
