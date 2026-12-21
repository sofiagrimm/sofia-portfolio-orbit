/* Sound effects for sofiagrimm.com. All sounds are Kenney (kenney.nl), CC0; see sfx/CREDITS.txt.
   Usage: data-sfx-hover="slide" / data-sfx-click="shove" on any element, or window.sfx.play('key').
   Sound is on by default but only starts after the visitor's first click or key press; the toggle remembers the choice. */
(function () {
  var base = (document.currentScript && document.currentScript.src.replace(/sfx\.js.*$/, '')) || '/';
  var groups = { slide: ['slide1', 'slide2', 'slide3'], paper: ['paper1', 'paper2'], key: ['key1', 'key2'], chip: ['chip1', 'chip2'] };
  var vol = { slide: .45, paper: .5, key: .35, chip: .6, shove: .55, place: .55, shuffle: .5, fan: .5, click: .4, done: .5, wrong: .4, toggle: .4, paperdown: .5, drop: .6, rattle: .5 };
  var cache = {}, unlocked = false, on = true, sync = function () {};
  try { on = localStorage.getItem('sg_sound') !== 'off'; } catch (e) {}
  function file(name) { var g = groups[name]; return g ? g[Math.floor(Math.random() * g.length)] : name; }
  function play(name) {
    if (!on || !unlocked) return;
    var f = file(name), a = cache[f];
    if (!a) { a = cache[f] = new Audio(base + 'sfx/' + f + '.mp3'); a.preload = 'auto'; }
    try { var b = a.cloneNode(); b.volume = vol[name] != null ? vol[name] : .5; b.play().catch(function () {}); } catch (e) {}
  }
  function unlock() { unlocked = true; removeEventListener('pointerdown', unlock, true); removeEventListener('keydown', unlock, true); }
  addEventListener('pointerdown', unlock, true); addEventListener('keydown', unlock, true);
  document.addEventListener('mouseover', function (e) {
    var t = e.target.closest && e.target.closest('[data-sfx-hover]');
    if (t && !t.contains(e.relatedTarget)) play(t.getAttribute('data-sfx-hover'));
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-sfx-click]');
    if (!t) return;
    unlocked = true; play(t.getAttribute('data-sfx-click'));
    if (on && t.tagName === 'A' && t.href && !e.metaKey && !e.ctrlKey && !e.shiftKey && t.target !== '_blank') {
      e.preventDefault(); var href = t.href; setTimeout(function () { location.href = href; }, 170);
    }
  });
  function button() {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'sfx-toggle';
    var set = function () { b.textContent = on ? 'sound on' : 'sound off'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); };
    set(); sync = set;
    b.addEventListener('click', function () { on = !on; try { localStorage.setItem('sg_sound', on ? 'on' : 'off'); } catch (e) {} set(); unlocked = true; play('toggle'); });
    var css = document.createElement('style');
    css.textContent = '.sfx-toggle{position:fixed;z-index:50;left:14px;bottom:12px;font:inherit;font-size:13px;line-height:1;padding:6px 8px;background:rgba(255,255,255,.7);color:#1a1a1a;border:1px solid rgba(0,0,0,.25);border-radius:2px;cursor:pointer}.sfx-toggle:hover{background:#fff}.sfx-toggle[aria-pressed=false]{opacity:.6}';
    document.head.appendChild(css); document.body.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', button); else button();
  window.sfx = { play: play, set: function (v) { on = !!v; try { localStorage.setItem('sg_sound', on ? 'on' : 'off'); } catch (e) {} sync(); } };
})();
