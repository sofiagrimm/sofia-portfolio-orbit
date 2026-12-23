/* Sound effects for sofiagrimm.com. All sounds are Kenney (kenney.nl), CC0; see sfx/CREDITS.txt.
   Usage: data-sfx-hover="slide" / data-sfx-click="shove" on any element, or window.sfx.play('key').
   Sound is on by default but only starts after the visitor's first click or key press; the toggle remembers the choice. */
(function () {
  var base = (document.currentScript && document.currentScript.src.replace(/sfx\.js.*$/, '')) || '/';
  var groups = { slide: ['slide1', 'slide2', 'slide3'], paper: ['paper1', 'paper2'], key: ['key1', 'key2'], chip: ['chip1', 'chip2'] };
  var vol = { slide: .45, paper: .5, key: .35, chip: .6, shove: .55, place: .55, shuffle: .5, fan: .5, click: .4, done: .5, wrong: .4, toggle: .4, paperdown: .5, drop: .6, rattle: .5, ring: .3 };
  var cache = {}, unlocked = false, on = true, sync = function () {};
  try { on = localStorage.getItem('sg_sound') !== 'off'; } catch (e) {}
  function file(name) { var g = groups[name]; return g ? g[Math.floor(Math.random() * g.length)] : name; }
  function play(name) {
    if (name === 'done') { try { document.dispatchEvent(new CustomEvent('sg:win')); } catch (e) {} }
    if (!on || !unlocked) return;
    var f = file(name), a = cache[f];
    if (!a) { a = cache[f] = new Audio(base + 'sfx/' + f + '.mp3'); a.preload = 'auto'; }
    try { var b = a.cloneNode(); b.volume = vol[name] != null ? vol[name] : .5; b.play().catch(function () {}); } catch (e) {}
  }

  /* ---- one quiet song per section; hovering a menu link previews that section's song ---- */
  var SONG = {
    research: 'Prelude in C, J. S. Bach', projects: 'Maple Leaf Rag, Scott Joplin', crossword: 'Sonata in C, K. 545, Mozart',
    about: 'Prayer of a Tired Child, Amy Beach', lab: 'Mazurka Op. 6 No. 2, Chopin', contact: "Aloha 'Oe, Lili'uokalani", world: "Alexander's Ragtime Band, Irving Berlin", travel: 'Jeanie with the Light Brown Hair, Stephen Foster'
  };
  var MVOL = .16;
  function trackOf(href) {
    var p; try { p = new URL(href, location.href).pathname.replace(/\.html$/, '').replace(/\/index$/, '/'); } catch (e) { return null; }
    if (/^\/lab(\/|$)/.test(p)) return 'lab';
    if (/^\/(research|research-globe|orbit)$/.test(p)) return 'research';
    var m = p.match(/^\/(projects|crossword|about|contact|world|letter|travel)$/);
    if (!m) return null; return m[1] === 'letter' ? 'contact' : m[1];
  }
  var here = trackOf(location.href), want = here, players = {}, label;
  function player(t) {
    var a = players[t];
    if (!a) {
      a = players[t] = new Audio(base + 'music/' + t + '.mp3'); a.loop = true; a.preload = 'none'; a.volume = 0; a._v = 0;
      try { var pos = +sessionStorage.getItem('sg_mpos_' + t); if (pos) a.currentTime = pos; } catch (e) {}
    }
    return a;
  }
  var fading = null;
  function mix() {
    if (fading) return;
    fading = setInterval(function () {
      var busy = false;
      Object.keys(players).forEach(function (t) {
        var a = players[t], goal = (on && unlocked && t === want) ? MVOL : 0;
        a._v += Math.max(-.012, Math.min(.012, goal - a._v)); if (Math.abs(goal - a._v) > .001) busy = true; else a._v = goal;
        a.volume = Math.max(0, Math.min(1, a._v));
        if (a._v === 0 && !a.paused) a.pause();
      });
      if (!busy) { clearInterval(fading); fading = null; }
    }, 40);
  }
  function tune(t) {
    want = t;
    if (t && on && unlocked) { var a = player(t); if (a.paused) a.play().catch(function () { if (!gest) unlocked = false; }); }
    if (label) { label.textContent = (t && on) ? '\u266A ' + SONG[t] : ''; }
    mix();
  }
  var back;
  document.addEventListener('mouseover', function (e) {
    var a = e.target.closest && e.target.closest('nav a[href], .trk a[href], .tracks a[href], a.cover[href], .tag a[href], .places a[href]');
    if (!a) return; var t = trackOf(a.href); if (!t) return;
    clearTimeout(back); if (t !== want) tune(t);
  });
  document.addEventListener('mouseout', function (e) {
    var a = e.target.closest && e.target.closest('nav a[href], .trk a[href], .tracks a[href], a.cover[href], .tag a[href], .places a[href]');
    if (!a || a.contains(e.relatedTarget)) return;
    clearTimeout(back); back = setTimeout(function () { if (want !== here) tune(here); }, 350);
  });
  addEventListener('pagehide', function () { Object.keys(players).forEach(function (t) { try { sessionStorage.setItem('sg_mpos_' + t, players[t].currentTime); } catch (e) {} }); });
  var gest = false;
  function unlock() { unlocked = true; gest = true; try { sessionStorage.setItem('sg_live', '1'); } catch (e) {} removeEventListener('pointerdown', unlock, true); removeEventListener('keydown', unlock, true); tune(want); }
  // if music was already playing on the last page, try to carry on straight away (some browsers allow it)
  try { if (sessionStorage.getItem('sg_live') && here) setTimeout(function () { if (!gest) { unlocked = true; tune(want); } }, 300); } catch (e) {}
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
    b.addEventListener('click', function () { on = !on; try { localStorage.setItem('sg_sound', on ? 'on' : 'off'); } catch (e) {} set(); unlocked = true; play('toggle'); tune(want); });
    var css = document.createElement('style');
    css.textContent = '.sfx-toggle{position:fixed;z-index:600;left:30px;bottom:0;height:var(--matb,34px);display:flex;align-items:center;margin:0;padding:0 2px;font:400 15px/1 "EB Garamond",Georgia,serif;letter-spacing:.02em;color:#f6e3d8;background:none;border:0;border-radius:0;box-shadow:none;cursor:pointer}.sfx-toggle:hover{text-decoration:underline;text-underline-offset:3px}.sfx-toggle:focus-visible{outline:1px solid #f6e3d8;outline-offset:2px}.sfx-toggle[aria-pressed=false]{color:#d6a9a2}';
    document.head.appendChild(css); document.body.appendChild(b);
    label = document.createElement('span'); label.className = 'sfx-song'; label.setAttribute('aria-live', 'polite'); document.body.appendChild(label);
    var c2 = document.createElement('style'); c2.textContent = '.sfx-song{position:fixed;z-index:600;right:30px;bottom:0;height:var(--matb,34px);display:flex;align-items:center;font:italic 400 15px/1 "EB Garamond",Georgia,serif;color:#dcaea6;pointer-events:none;white-space:nowrap}.sfx-song:empty{display:none}@media (max-width:640px){.sfx-song{display:none}}'; document.head.appendChild(c2);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', button); else button();
  window.sfx = { play: play, set: function (v) { on = !!v; try { localStorage.setItem('sg_sound', on ? 'on' : 'off'); } catch (e) {} sync(); tune(want); } };
})();
