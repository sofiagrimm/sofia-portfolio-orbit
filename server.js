// Serves the site behind a password. Visitors without the password only see an
// "under construction" page. No dependencies, just Node's built-ins.
//
// The password itself is never stored here, only its SHA-256 hash. To change it,
// set SITE_PASSWORD_SHA256 in Railway's variables (or replace the hash below).
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const GZ = new Map();

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;
const PASS_HASH = (process.env.SITE_PASSWORD_SHA256 ||
  '0129ebd36a54347011b5ef7521e5e55402331f7c0048e4f3efe7631761385f38').toLowerCase();
// the cookie proves you knew the password without containing it
const TOKEN = crypto.createHash('sha256').update(PASS_HASH + ':sg-site-session').digest('hex');
const COOKIE = 'sg_site';
const BLOCKED = new Set(['server.js', 'package.json', 'package-lock.json']);

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.md': 'text/plain; charset=utf-8',
  '.heic': 'image/heic', '.txt': 'text/plain; charset=utf-8', '.webp': 'image/webp', '.woff': 'font/woff', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.pdf': 'application/pdf'
};

const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');
const safeEqual = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

function cookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
  return out;
}

function gatePage(wrong) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sofia Grimm</title><meta name="robots" content="noindex">
<meta name="description" content="Yale student in Molecular Biophysics &amp; Biochemistry and Ethics, Politics &amp; Economics. Research in neurodegeneration, the history of medicine, and biomedical engineering.">
<meta property="og:type" content="website"><meta property="og:site_name" content="Sofia Grimm">
<meta property="og:title" content="Sofia Grimm"><meta property="og:description" content="Yale student in Molecular Biophysics &amp; Biochemistry and Ethics, Politics &amp; Economics. Research in neurodegeneration, the history of medicine, and biomedical engineering.">
<meta property="og:url" content="https://www.sofiagrimm.com/"><meta property="og:image" content="https://www.sofiagrimm.com/og.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0b1633">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400..800;1,400..800&family=Jost:wght@400;500&family=Pinyon+Script&display=swap">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{height:100%}
  body{display:grid;place-items:center;padding:24px;color:#2b2620;font-family:'Jost',monospace;
    background:radial-gradient(1px 1px at 12% 18%,#fff9 50%,transparent 51%),radial-gradient(1px 1px at 78% 12%,#fff8 50%,transparent 51%),
      radial-gradient(1.5px 1.5px at 33% 70%,#fff7 50%,transparent 51%),radial-gradient(1px 1px at 88% 60%,#fff8 50%,transparent 51%),
      radial-gradient(1px 1px at 60% 40%,#fff6 50%,transparent 51%),linear-gradient(180deg,#0a1530,#163566 70%,#1b4a6e)}
  .note{width:min(440px,100%);background:#f4efe1;padding:34px 30px 30px;transform:rotate(-1.5deg);box-shadow:0 24px 50px rgba(0,0,0,.5);position:relative;
    background-image:repeating-linear-gradient(to bottom,transparent 0 27px,#cdd6e6 27px 28px);background-position:0 70px}
  .note::before{content:"";position:absolute;top:-14px;left:50%;width:110px;height:28px;margin-left:-55px;background:rgba(236,226,198,.75);transform:rotate(-3deg)}
  h1{font-family:'EB Garamond',Georgia,serif;font-style:italic;font-style:italic;font-weight:400;font-size:40px;line-height:1;color:#24306b}
  p{font-family:'EB Garamond',Georgia,serif;font-size:26px;line-height:28px;color:#24306b;margin-top:14px}
  form{margin-top:22px;display:flex;gap:8px;flex-wrap:wrap}
  input{flex:1;min-width:0;font:15px 'Jost',monospace;padding:10px 12px;border:1px solid #b9b2a2;background:#fffdf7;border-radius:4px}
  button{font:15px 'Jost',monospace;padding:10px 16px;border:0;border-radius:4px;background:#24306b;color:#fff;cursor:pointer}
  input:focus-visible,button:focus-visible{outline:3px solid #9cc0ff;outline-offset:2px}
  .wrong{font-family:'Jost',monospace;font-size:13px;color:#a1243a;margin-top:10px;line-height:1.4}
  .sig{text-align:right;margin-top:18px}
</style></head><body>
<main class="note">
  <h1>under construction</h1>
  <p>sofia's site is getting a few finishing touches. check back soon!</p>
  <form method="post" action="/__login">
    <label for="pw" style="position:absolute;left:-9999px">password</label>
    <input id="pw" name="password" type="password" autocomplete="current-password" placeholder="password" required autofocus>
    <button type="submit">let me in</button>
  </form>
  ${wrong ? '<p class="wrong" role="alert">that\'s not quite it. try again?</p>' : ''}
  <p class="sig">sofia</p>
</main></body></html>`;
}

function send(res, code, body, headers = {}) {
  res.writeHead(code, Object.assign({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }, headers));
  res.end(body);
}

const ART = {
  mona: 'Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg',
  pearl: 'Johannes_Vermeer_(1632-1675)_-_The_Girl_With_The_Pearl_Earring_(1665).jpg',
  starry: 'Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg',
  shalott: 'John_William_Waterhouse_-_The_Lady_of_Shalott_-_Google_Art_Project_edit.jpg',
  vitruve: 'Da_Vinci_Vitruve_Luc_Viatour.jpg'
};
const ART_CACHE = new Map(), ART_DIR = path.join(require('os').tmpdir(), 'sg-art');
try { fs.mkdirSync(ART_DIR, { recursive: true }); } catch (e) {}
async function getArt(key) {
  if (ART_CACHE.has(key)) return ART_CACHE.get(key);
  const file = path.join(ART_DIR, key + '.jpg');
  if (fs.existsSync(file)) { const b = fs.readFileSync(file); ART_CACHE.set(key, b); return b; }
  const u = 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(ART[key]) + '?width=1600';
  const r = await fetch(u, { redirect: 'follow', headers: { 'User-Agent': 'sofiagrimm.com gallery (sofia.grimm@yale.edu)' } });
  if (!r.ok) throw new Error('wikimedia ' + r.status);
  const b = Buffer.from(await r.arrayBuffer());
  ART_CACHE.set(key, b); try { fs.writeFileSync(file, b); } catch (e) {}
  return b;
}
function serveArt(key, res) {
  if (!ART[key]) return notFound(res);
  getArt(key).then(b => { res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': b.length, 'Cache-Control': 'private, max-age=604800', 'X-Robots-Tag': 'noindex' }); res.end(b); },
    () => send(res, 502, 'could not fetch the painting', { 'Content-Type': 'text/plain' }));
}

const PUBLIC = new Set(['/og.jpg', '/favicon.svg']);
const isFile = f => { try { return fs.statSync(f).isFile(); } catch (e) { return false; } };

function notFoundPage() {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Track not found | Sofia Grimm</title><meta name="robots" content="noindex"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400..800;1,400..800&family=Jost:wght@400;500&family=Pinyon+Script&display=swap">
<link rel="stylesheet" href="/paper.css">
<style>.lost{display:grid;grid-template-columns:auto 1fr;gap:20px 50px;align-items:center;max-width:980px;margin:50px auto 0}
.lost .rec{width:min(320px,70vw);transform:rotate(-8deg);filter:drop-shadow(0 11px 16px rgba(110,26,36,.3))}
.lost p{font:400 24px/1.3 var(--hand);letter-spacing:-.02em;margin-top:18px}
.lost a{text-underline-offset:4px}
@media (max-width:720px){.lost{grid-template-columns:1fr}}</style>
</head><body>
<header class="top"><a class="name" href="/">SOFIA<i>Grimm</i></a>
<nav aria-label="Site"><ul class="trk"><li><a href="/research"><b>01</b>research</a></li><li><a href="/projects"><b>02</b>projects</a></li><li><a href="/travel"><b>03</b>travel</a></li><li><a href="/crossword"><b>04</b>crossword</a></li><li><a href="/about"><b>05</b>about</a></li><li><a href="/lab/"><b>06</b>the lab</a></li><li><a href="/contact"><b>07</b>contact</a></li><li><a href="/world"><b>08</b>the world</a></li></ul></nav></header>
<main id="main"><div class="lost"><svg class="rec" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96" fill="#1d1b1a"/><g fill="none" stroke="#6b6567" stroke-width="1"><path d="M100 18 A82 82 0 0 1 182 100"/><path d="M30 140 A72 72 0 0 1 60 40"/><path d="M160 150 A64 64 0 0 1 110 164"/><path d="M48 88 A54 54 0 0 1 90 47"/></g><path d="M40 66 C48 48 60 36 78 28" stroke="#fdf6ee" stroke-width="3.4" stroke-linecap="round" fill="none" opacity=".8"/><circle cx="100" cy="100" r="36" fill="#f4b3c9" stroke="#1d1b1a" stroke-width="2"/><path d="M84 92 l6 6 M90 92 l-6 6 M110 92 l6 6 M116 92 l-6 6 M88 114 Q100 106 112 114" stroke="#1d1b1a" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cx="100" cy="100" r="2.6" fill="#fdf6ee"/></svg>
<div><h1 class="ttl">404<i>this track skipped</i></h1><p>nothing plays at this address. put the needle back on <a href="/">the title page</a>.</p></div></div></main>
</body></html>`;
}
const notFound = res => send(res, 404, notFoundPage(), { 'Content-Type': 'text/html; charset=utf-8' });

function serveFile(file, req, res) {
  file = path.normalize(file);
  if (!file.startsWith(ROOT) || BLOCKED.has(path.basename(file)) || path.basename(file).startsWith('.')) return notFound(res);
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return notFound(res);
    const ext = path.extname(file).toLowerCase(), type = TYPES[ext] || 'application/octet-stream';
    // a cheap fingerprint so browsers can ask "has this changed?" and get a tiny 304 back
    const etag = 'W/"' + st.size.toString(16) + '-' + Math.floor(st.mtimeMs).toString(16) + '"';
    const headers = { 'Content-Type': type, 'ETag': etag, 'X-Robots-Tag': 'noindex', 'Vary': 'Accept-Encoding',
      // pages and scripts check back every time (so edits show up), pictures are reused for an hour
      'Cache-Control': /\.(html|js|css|md|txt|json)$/.test(ext) ? 'private, no-cache' : 'private, max-age=3600' };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers); return res.end(); }
    // text is gzipped (a page like projects.html shrinks to about a quarter), kept in memory until it changes
    const textual = /^(text\/|application\/json|image\/svg)/.test(type) || ext === '.js';
    if (textual && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      const hit = GZ.get(file);
      const out = buf => { headers['Content-Encoding'] = 'gzip'; headers['Content-Length'] = buf.length; res.writeHead(200, headers); res.end(buf); };
      if (hit && hit.etag === etag) return out(hit.buf);
      return fs.readFile(file, (e, data) => { if (e) return res.end(); const buf = zlib.gzipSync(data, { level: 9 }); GZ.set(file, { etag, buf }); out(buf); });
    }
    // byte ranges, so songs can loop and pick up where they left off
    headers['Accept-Ranges'] = 'bytes';
    const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (r && (r[1] || r[2])) {
      let a = r[1] ? +r[1] : st.size - +r[2], b = r[1] && r[2] ? +r[2] : st.size - 1;
      if (a >= st.size || a > b) { res.writeHead(416, { 'Content-Range': 'bytes */' + st.size }); return res.end(); }
      b = Math.min(b, st.size - 1);
      headers['Content-Range'] = 'bytes ' + a + '-' + b + '/' + st.size; headers['Content-Length'] = b - a + 1;
      res.writeHead(206, headers); return fs.createReadStream(file, { start: a, end: b }).pipe(res);
    }
    headers['Content-Length'] = st.size; res.writeHead(200, headers);
    fs.createReadStream(file).pipe(res);
  });
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');

  if (url.pathname === '/__login' && req.method === 'POST') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 4096) req.destroy(); });
    req.on('end', () => {
      const pw = new URLSearchParams(body).get('password') || '';
      if (safeEqual(sha256(pw), PASS_HASH)) {
        send(res, 303, '', { Location: '/', 'Set-Cookie': `${COOKIE}=${TOKEN}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}` });
      } else send(res, 401, gatePage(true), { 'Content-Type': 'text/html; charset=utf-8' });
    });
    return;
  }

  // the link-preview picture and the tab icon are public, so a shared link shows a card
  // even while the rest of the site is behind the password
  if (PUBLIC.has(url.pathname)) return serveFile(path.join(ROOT, url.pathname), req, res);

  const ok = safeEqual(cookies(req)[COOKIE] || '', TOKEN);
  if (!ok) return send(res, 401, gatePage(false), { 'Content-Type': 'text/html; charset=utf-8' });

  // the gallery's public-domain paintings, fetched from Wikimedia once and then served from here.
  // Serving them from our own address is what lets the browser read their pixels (for the 3D face
  // effects); straight from Wikimedia the browser refuses.
  const art = /^\/lab\/art\/([a-z]+)\.jpg$/.exec(url.pathname);
  if (art) return serveArt(art[1], res);

  // serve the site. Clean addresses work too: /about finds about.html, /lab finds lab/index.html.
  let p;
  try { p = decodeURIComponent(url.pathname); } catch (e) { return notFound(res); }
  const base = path.normalize(path.join(ROOT, p));
  if (!base.startsWith(ROOT)) return notFound(res);
  if (!p.endsWith('/') && !path.extname(p)) {
    if (isFile(base + '.html')) return serveFile(base + '.html', req, res);
    if (isFile(path.join(base, 'index.html'))) return send(res, 301, '', { Location: p + '/' + url.search });
  }
  serveFile(p.endsWith('/') ? path.join(base, 'index.html') : base, req, res);
}).listen(PORT, () => console.log('listening on ' + PORT));
