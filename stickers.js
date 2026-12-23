// stickers.js: a sticker hidden on every track. Do the page's one thing (open a folder, pick a ticket,
// flip a card, dial the phone...) and its album-cover sticker peels off and flies into the sticker book
// in the corner. The book shows what's still missing and where to look. Saved in localStorage (sg_stk).
(function () {
  var page = document.documentElement.getAttribute('data-page') || '';
  if (page === 'world' || document.querySelector('.stk-pill')) return;
  var STK = [
    { k: 'research', name: 'the microscope', page: 'research', sel: '.tab, .drb', hint: 'open a folder in research', href: '/research', r: -6 },
    { k: 'cushing', name: 'the case files', page: 'research', sel: '#t-cushing, .tab[data-k="cushing"]', hint: 'find the Cushing files', href: '/research', r: 4 },
    { k: 'travel', name: 'the globe', page: 'travel', sel: '#tickets > *, #tickets button, #tickets a', hint: 'pick a ticket in travel', href: '/travel', r: -3 },
    { k: 'projects', name: 'the eight ball', page: 'projects', sel: '.card-scene', hint: 'flip a card in the card room', href: '/projects', r: 7 },
    { k: 'crossword', name: 'the crossword', page: 'crossword', sel: '#check, #checkw', hint: 'check your answers on the crossword', href: '/crossword', r: -5 },
    { k: 'about', name: 'the record player', page: 'about', sel: '.cell', hint: 'poke the lunch tray on about', href: '/about', r: 3 },
    { k: 'lab', name: 'the flask', page: 'lab', sel: '.tabs [role=tab], main button', hint: 'play a side quest in the lab', href: '/lab/', r: -4 },
    { k: 'contact', name: 'the phone', page: 'contact', sel: '.hole', hint: 'dial the phone on contact', href: '/contact', r: 6 }
  ];
  var got = [];
  try { got = JSON.parse(localStorage.getItem('sg_stk') || '[]'); } catch (e) {}
  function has(k) { return got.indexOf(k) >= 0; }
  function save() { try { localStorage.setItem('sg_stk', JSON.stringify(got)); } catch (e) {} }
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var src = function (k) { return '/img/stk/' + k + '.svg'; };

  var css = document.createElement('style');
  css.textContent = [
    '.stk-pill{position:fixed;z-index:600;left:120px;bottom:0;height:var(--matb,34px);display:flex;align-items:center;gap:8px;margin:0;padding:0 2px;font:400 15px/1 "EB Garamond",Georgia,serif;letter-spacing:.02em;color:#f6e3d8;background:none;border:0;border-radius:0;box-shadow:none;cursor:pointer}',
    '.stk-pill:hover b{text-decoration:underline;text-underline-offset:3px}',
    '.stk-pill:focus-visible{outline:1px solid #f6e3d8;outline-offset:2px}',
    '.stk-pill .ico{position:relative;width:22px;height:18px}',
    '.stk-pill .ico i{position:absolute;width:13px;height:13px;border:1.5px solid #f6e3d8;border-radius:2px;background:#f4b3c9}',
    '.stk-pill .ico i:nth-child(1){left:0;top:4px;transform:rotate(-12deg);background:#d3e0f5}.stk-pill .ico i:nth-child(2){left:7px;top:1px;transform:rotate(9deg)}',
    '.stk-pill b{font:inherit;font-weight:400}',
    '.stk-pill.bump{animation:stkBump .5s cubic-bezier(.34,1.56,.64,1)}',
    '@keyframes stkBump{0%{transform:scale(1)}40%{transform:scale(1.15)}100%{transform:scale(1)}}',
        '.stk-fly{position:fixed;z-index:700;width:92px;height:92px;margin:-46px 0 0 -46px;pointer-events:none;background:#fff;padding:5px;border:2.5px solid #1d1b1a;border-radius:6px;box-shadow:0 1px 1px rgba(60,20,30,.12),0 7px 18px -3px rgba(110,26,36,.32)}',
    '.stk-fly img{display:block;width:100%;height:100%}',
    '.stk-book{margin:auto;border:0;padding:0;background:transparent;max-width:min(760px,calc(100vw - 32px));width:100%;overflow:visible}',
    '.stk-book::backdrop{background:rgba(110,26,36,.38)}',
    '.stk-sheet{position:relative;background:#fdeaf1 linear-gradient(rgba(219,93,146,.16) 1px,transparent 1px) 0 0/30px 30px,linear-gradient(90deg,rgba(219,93,146,.16) 1px,transparent 1px) 0 0/30px 30px;background-color:#fdeaf1;border:2.5px solid #1d1b1a;border-radius:8px;box-shadow:0 1px 1px rgba(60,20,30,.12),0 12px 28px -6px rgba(110,26,36,.32);padding:26px 30px 28px;color:#1d1b1a}',
    '.stk-sheet h2{font:400 clamp(40px,6vw,62px)/.9 "EB Garamond",Georgia,serif;letter-spacing:.02em;margin:0}',
    '.stk-sheet h2 i{display:block;font:400 .55em/1.15 "Pinyon Script",cursive;letter-spacing:0;margin-left:1.4em}',
    '.stk-close{position:absolute;right:18px;top:16px;font:400 20px/1 "Sofia Hand",cursive;background:#fffdf8;border:2px solid #1d1b1a;border-radius:999px;box-shadow:0 1px 1px rgba(60,20,30,.12),0 5px 14px -2px rgba(110,26,36,.32);padding:5px 12px 6px;cursor:pointer;color:#1d1b1a}',
    '.stk-grid{list-style:none;margin:22px 0 0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:22px 20px}',
    '.stk-grid li{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}',
    '.stk-slot{width:100%;max-width:128px;aspect-ratio:1;border-radius:8px}',
    '.stk-grid li.got .stk-slot{background:#fff;padding:6px;border:2.5px solid #1d1b1a;box-shadow:0 1px 1px rgba(60,20,30,.12),0 7px 18px -3px rgba(110,26,36,.32);transform:rotate(var(--r))}',
    '.stk-grid li.got .stk-slot img{display:block;width:100%;height:100%}',
    '.stk-grid li.new .stk-slot{animation:stkIn .6s cubic-bezier(.34,1.56,.64,1)}',
    '@keyframes stkIn{from{transform:rotate(-25deg) scale(.3)}to{transform:rotate(var(--r)) scale(1)}}',
    '.stk-grid li.miss .stk-slot{border:2px dashed rgba(29,27,26,.45);background:rgba(255,253,248,.55);display:flex;align-items:center;justify-content:center;font:400 34px/1 "EB Garamond",serif;color:rgba(29,27,26,.35)}',
    '.stk-grid .lb{font:400 16px/1.15 "Sofia Hand",cursive;letter-spacing:-.02em}',
    '.stk-grid li.miss .lb a{color:#6e1a24;text-decoration:underline;text-underline-offset:3px}',
    '.stk-done{margin:22px 0 0;font:400 20px/1.2 "Sofia Hand",cursive;letter-spacing:-.02em;color:#6e1a24;text-align:center}',
    '@media (max-width:640px){.stk-pill{left:104px}.stk-pill .w{display:none}.stk-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 16px}.stk-sheet{padding:20px 18px 22px;max-height:calc(100vh - 40px);overflow:auto}}',
    '@media (prefers-reduced-motion:reduce){.stk-pill.bump,.stk-grid li.new .stk-slot{animation:none}}'
  ].join('');
  document.head.appendChild(css);

  var pill = document.createElement('button');
  pill.type = 'button'; pill.className = 'stk-pill'; pill.setAttribute('aria-haspopup', 'dialog');
  pill.innerHTML = '<span class="ico" aria-hidden="true"><i></i><i></i></span><b></b>';
  document.body.appendChild(pill);
  function label() {
    pill.querySelector('b').innerHTML = '<span class="w">stickers </span>' + got.length + ' of ' + STK.length;
    pill.setAttribute('aria-label', 'Sticker book: ' + got.length + ' of ' + STK.length + ' found');
  }
  label();

  var dlg = document.createElement('dialog'); dlg.className = 'stk-book'; dlg.setAttribute('aria-labelledby', 'stk-h');
  document.body.appendChild(dlg);
  var fresh = null;
  function render() {
    var n = got.length, all = n === STK.length;
    var h = '<div class="stk-sheet"><button type="button" class="stk-close">close</button>' +
      '<h2 id="stk-h">STICKERS<i>' + (n ? 'found ' + n + ' of ' + STK.length : 'one on every page') + '</i></h2><ul class="stk-grid">';
    STK.forEach(function (s) {
      if (has(s.k)) h += '<li class="got' + (s.k === fresh ? ' new' : '') + '" style="--r:' + s.r + 'deg"><span class="stk-slot"><img src="' + src(s.k) + '" alt=""></span><span class="lb">' + s.name + '</span></li>';
      else h += '<li class="miss"><span class="stk-slot" aria-hidden="true">?</span><span class="lb">' + (s.page === page ? s.hint : '<a href="' + s.href + '">' + s.hint + '</a>') + '</span></li>';
    });
    h += '</ul>' + (all ? '<p class="stk-done">you found every one. thanks for poking around! \u2665 sofia</p>' : '') + '</div>';
    dlg.innerHTML = h;
    dlg.querySelector('.stk-close').addEventListener('click', function () { dlg.close(); });
    fresh = null;
  }
  pill.addEventListener('click', function () { render(); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); if (window.sfx) window.sfx.play('paper'); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });

  function say(t) {
    var bub = document.querySelector('.sg-bub'); if (!bub) return;
    bub.textContent = t; bub.classList.add('on');
    clearTimeout(bub._stk); bub._stk = setTimeout(function () { bub.classList.remove('on'); }, 2800);
  }
  function award(s, x, y) {
    if (has(s.k)) return;
    got.push(s.k); save(); fresh = s.k;
    if (window.sfx) window.sfx.play('place');
    var done = function () {
      label(); try { document.dispatchEvent(new CustomEvent('sg:sticker', { detail: { all: got.length === STK.length } })); } catch (e) {} pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
      if (window.sfx) window.sfx.play('paperdown');
      say(got.length === STK.length ? 'that\u2019s all ' + STK.length + '! open the sticker book' : 'a sticker! ' + got.length + ' of ' + STK.length);
    };
    if (still || !document.body.animate) { done(); return; }
    var f = document.createElement('div'); f.className = 'stk-fly'; f.innerHTML = '<img src="' + src(s.k) + '" alt="">';
    x = x || innerWidth / 2; y = y || innerHeight / 2;
    x = Math.max(60, Math.min(innerWidth - 60, x)); y = Math.max(70, Math.min(innerHeight - 70, y - 40));
    f.style.left = x + 'px'; f.style.top = y + 'px'; document.body.appendChild(f);
    var pr = pill.getBoundingClientRect(), tx = pr.left + 16 - x, ty = pr.top + pr.height / 2 - y;
    var a = f.animate([
      { transform: 'scale(.2) rotate(-30deg)', opacity: 0 },
      { transform: 'scale(1.12) rotate(' + (s.r + 4) + 'deg)', opacity: 1, offset: .22 },
      { transform: 'scale(1) rotate(' + s.r + 'deg)', opacity: 1, offset: .55 },
      { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(.22) rotate(' + (s.r - 20) + 'deg)', opacity: .9 }
    ], { duration: 1500, easing: 'cubic-bezier(.5,0,.4,1)' });
    a.onfinish = function () { f.remove(); done(); };
  }
  var mine = STK.filter(function (s) { return s.page === page; });
  if (mine.length) {
    document.addEventListener('pointerdown', function (e) {
      if (!e.target || !e.target.closest) return;
      var x = e.clientX, y = e.clientY, n = 0;
      mine.forEach(function (s) { if (!has(s.k) && e.target.closest(s.sel)) setTimeout(function () { award(s, x + n * 0, y); }, 450 * n++); });
    }, true);
    // keyboard users: the same things count when activated with Enter or Space
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = document.activeElement; if (!t || !t.closest) return;
      var r = t.getBoundingClientRect(), n = 0;
      mine.forEach(function (s) { if (!has(s.k) && t.closest(s.sel)) setTimeout(function () { award(s, r.left + r.width / 2, r.top + r.height / 2); }, 450 * n++); });
    }, true);
  }
  window.sgStickers = { reset: function () { got = []; save(); label(); } };
})();
