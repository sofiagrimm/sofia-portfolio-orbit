# gen_research.py: research as a filing cabinet. Direction in DESIGN.md ("the research file").
# Drawers = where the work happened; folders = projects, tabs staggered like the folder-tab UI pins;
# the front folder holds the riso cover under a paperclip, an index card, and a red-marker margin note.
import re, sys, html
sys.path.insert(0, '/home/claude/work')
from research_covers import COVERS
P = '/home/claude/sofia-portfolio-orbit/research.html'

DRAWERS = [
  ('yale', 'now, at Yale', ['higley', 'cushing', 'pcdd']),
  ('summers', 'summers', ['fermi', 'sun', 'stanx']),
  ('abroad', 'abroad', ['ccir', 'sevilla']),
]
# folder colour (measured from the folder-tab UI pins, softened to sit with the riso covers), tab name, place line, margin note
F = {
  'higley':  ('#c8e3e9', 'Higley Lab', 'New Haven, now', 'confocal, IHC, a lot of mice'),
  'cushing': ('#e8cfd2', 'Cushing Registry', 'New Haven, now', 'I read every one.'),
  'pcdd':    ('#ecd896', 'Activated Carbon', 'Yale SEAS, now', '14 carbons, 5 suppliers'),
  'fermi':   ('#cfd0ec', 'Fermilab', 'Batavia, IL, 2023', '40,000 lenses, zero telescopes'),
  'sun':     ('#c4dfb0', 'Sun Lab', 'East Lansing, MI', '30x more sample in'),
  'stanx':   ('#f1e6d6', 'Stan-X', 'Palo Alto, CA', 'now living in Bloomington'),
  'ccir':    ('#e9bea8', 'CCIR', 'Cambridge, UK, 2023', 'written in Julia'),
  'sevilla': ('#dcd8d1', 'Sevilla', 'Sevilla, Spain', 'todo en español'),
}
INK = '#1d1b1a'

def cabinet():
    # a mint steel cabinet in the riso recipe: ink lines, flat mint, a faint second pass off register.
    # each drawer is its own group so the open one can slide out.
    d = []
    import random; random.seed(5)
    for k, (key, label, _) in enumerate(DRAWERS):
        y = 40 + k * 108 + random.uniform(-1.5, 1.5); j = lambda: round(random.uniform(-2.2, 2.2), 1)
        d.append(f'''<g class="dr" data-d="{key}" transform="translate(0 0)">
  <path d="M{26+j()} {y+j()} L{234+j()} {y+j()} L{234+j()} {y+96+j()} L{26+j()} {y+96+j()} Z" fill="#cfe5d6"/>
  <path d="M34 {y+8} L226 {y+8} L226 {y+88} L34 {y+88} Z" fill="none" stroke="{INK}" stroke-width="1.6" opacity=".55"/>
  <path d="M{26+j()} {y+j()} L{234+j()} {y+j()} L{234+j()} {y+96+j()} L{26+j()} {y+96+j()} Z" fill="none" stroke="{INK}" stroke-width="2.6"/><path d="M{40+j()} {y+90} l{30+j()} 0 M{170+j()} {y+12} l{24+j()} 0" stroke="#fff" stroke-width="2" opacity=".55" stroke-linecap="round"/>
  <rect x="78" y="{y+18}" width="104" height="32" rx="3" fill="#f6efe0" stroke="#a07a2c" stroke-width="2.4"/>
  <text x="130" y="{y+41}" text-anchor="middle" font-family="'Sofia Hand',cursive" font-size="17" fill="{INK}">{html.escape(label)}</text>
  <path d="M104 {y+66} Q104 {y+60} 112 {y+60} L148 {y+60} Q156 {y+60} 156 {y+66}" fill="none" stroke="#a07a2c" stroke-width="4" stroke-linecap="round"/>
  <path d="M104 {y+66} Q104 {y+60} 112 {y+60} L148 {y+60} Q156 {y+60} 156 {y+66}" fill="none" stroke="{INK}" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
</g>''')
    body = f'''<svg class="cab" viewBox="0 0 260 420" role="group" aria-label="A filing cabinet with three drawers">
  <g filter="url(#cwob)">
  <path d="M14 26 Q14 18 22 18 L238 18 Q246 18 246 26 L246 402 L14 402 Z" fill="#b9d6c2" stroke="{INK}" stroke-width="2.8"/>
  <path d="M20 404 L20 414 M240 404 L240 414" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>
  {''.join(d)}
  </g></svg>'''
    return body

def clip():
    return ('<svg class="clip" viewBox="0 0 30 80" aria-hidden="true"><path d="M10 70 L10 14 Q10 6 17 6 Q24 6 24 14 L24 60 Q24 66 18 66 Q12 66 12 60 L12 22" '
            'fill="none" stroke="#7d8a94" stroke-width="3.2" stroke-linecap="round"/><path d="M10 70 L10 14 Q10 6 17 6 Q24 6 24 14 L24 60 Q24 66 18 66 Q12 66 12 60 L12 22" '
            'fill="none" stroke="#1d1b1a" stroke-width="1" stroke-linecap="round" opacity=".6"/></svg>')

def folders(R):
    out = []
    for key, label, keys in DRAWERS:
        tabs = []; panels = []
        for i, k in enumerate(keys):
            col, tab, place, note = F[k]; title, where, summary = R[k]
            tabs.append(f'<button type="button" role="tab" class="tab" id="t-{k}" aria-controls="f-{k}" aria-selected="{"true" if i == 0 else "false"}" data-k="{k}" style="--c:{col};--i:{i}" data-sfx-click="paper">{html.escape(tab)}</button>')
            panels.append(f'''<article class="folder" id="f-{k}" role="tabpanel" aria-labelledby="t-{k}" data-k="{k}" style="--c:{col};--i:{i}">
  <div class="in">
    <figure class="pic">{clip()}<span class="cv">{COVERS[k]}</span></figure>
    <div class="idx"><h2>{html.escape(title)}</h2><p class="where">{html.escape(where)}</p><p class="sum">{html.escape(summary)}</p></div>
    <p class="note" aria-hidden="true">{html.escape(note)}</p>
  </div>
</article>''')
        out.append(f'''<div class="drawer" id="d-{key}" data-d="{key}" {'hidden' if key != 'yale' else ''}>
  <div class="tabs" role="tablist" aria-label="{html.escape(label)}">{''.join(tabs)}</div>
  <div class="stack">{''.join(panels)}</div>
</div>''')
    return ''.join(out)

s = open(P).read()
R = {}
for m in re.finditer(r"(\w+): \['(.*?)', '(.*?)', '(.*?)'\]", s[s.index('var R = {'):s.index('};', s.index('var R = {'))]):
    R[m.group(1)] = (m.group(2), m.group(3), m.group(4))
assert len(R) == 8, R.keys()

main = f'''<main id="main" class="file">
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="cwob" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter><filter id="rwob" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
<div class="side">
  <h1 class="ttl" id="t">RESEARCH<i>where I've been</i></h1>
  <div class="cabwrap">{cabinet()}
    <div class="drs" role="group" aria-label="Drawers">{''.join(f'<button type="button" class="drb" data-d="{k}" aria-pressed="{"true" if k == "yale" else "false"}" aria-controls="d-{k}" data-sfx-click="slide">{html.escape(l)}</button>' for k, l, _ in DRAWERS)}</div>
  </div>
</div>
<section class="files" aria-labelledby="t">{folders(R)}</section>
<p class="globe">the spinning globe version is in <a href="/research-globe">the lab</a></p>
</main>'''

css = '''<style>
/* the research file: a mint cabinet, folders with staggered tabs (folder-tab UI pins), the front one open */
main.file{display:grid;grid-template-columns:minmax(260px,330px) 1fr;gap:20px 56px;align-items:start;padding-bottom:40px}
.side .ttl{font-size:clamp(50px,5.6vw,86px);margin-bottom:22px}
.side .ttl i{white-space:nowrap}
.cabwrap{position:relative;max-width:300px}
.cab{display:block;width:100%;height:auto;overflow:visible}
.cab .dr{transition:transform .45s cubic-bezier(.34,1.3,.64,1)}
.cab .dr.open{transform:translate(0,10px)}
.cab .dr.open rect{fill:#f4b3c9}
.drs{position:absolute;inset:0;display:grid;grid-template-rows:repeat(3,1fr);padding:4.3% 5.4% 4.6%}
.drb{all:unset;cursor:pointer;border-radius:4px;color:transparent;font-size:1px;overflow:hidden}
.drb:hover~.x{}
.drb:focus-visible{outline:2px solid var(--plum);outline-offset:-6px}
.files{position:relative;margin-top:clamp(40px,7vw,120px)}
.drawer[hidden]{display:none}
.tabs{position:relative;height:44px;z-index:20}
.tab{all:unset;position:absolute;bottom:-2px;left:calc(4% + var(--i) * 31%);width:27%;height:40px;box-sizing:border-box;padding:9px 16px 0;cursor:pointer;
  background:var(--c);border:2.5px solid #1d1b1a;border-bottom:0;border-radius:12px 12px 0 0;font:400 clamp(17px,1.5vw,22px)/1 var(--hand);letter-spacing:-.02em;color:#1d1b1a;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:transform .25s cubic-bezier(.34,1.56,.64,1);transform:translateY(calc(var(--back,0) * -1px))}
.tab:hover{transform:translateY(calc(var(--back,0) * -1px - 5px))}
.tab:focus-visible{outline:2px solid var(--plum);outline-offset:3px}
.tab[aria-selected="true"]{z-index:4}
.stack{position:relative;z-index:1;min-height:clamp(420px,40vw,520px)}
.folder{position:absolute;inset:0;background:var(--c);border:2.5px solid #1d1b1a;border-radius:0 14px 14px 14px;box-shadow:7px 8px 0 rgba(29,27,26,.14);
  transform:translateY(calc(var(--back,0) * -1px)) rotate(calc(var(--tilt,0) * 1deg));transition:transform .4s cubic-bezier(.34,1.3,.64,1)}
.folder:not(.front) .in{visibility:hidden}
.folder.front{z-index:3}
.folder.front.flip{animation:pull .45s cubic-bezier(.34,1.3,.64,1)}
@keyframes pull{0%{transform:translateY(-46px) rotate(-1.5deg)}100%{transform:none}}
.in{display:grid;grid-template-columns:minmax(170px,40%) 1fr;gap:22px 34px;padding:clamp(22px,3vw,40px) clamp(22px,3vw,44px);height:100%;box-sizing:border-box;position:relative}
.pic{position:relative;margin:0;transform:rotate(-3deg);align-self:start}
.pic{width:100%}.pic .cv{display:block;aspect-ratio:3/4;border:2.5px solid #1d1b1a;box-shadow:5px 6px 0 rgba(29,27,26,.16);background:#fff;overflow:hidden}
.pic .cv svg{display:block;width:100%;height:100%}
.pic .clip{position:absolute;left:18%;top:-26px;width:22px;height:60px;z-index:2;transform:rotate(6deg)}
.idx{background:#fbfaf6;border:2px solid #1d1b1a;padding:20px 24px 22px;align-self:start;transform:rotate(.8deg);
  background-image:repeating-linear-gradient(transparent 0 27px,#cfe0f1 27px 28px);border-left:6px double #e7a0a8}
.idx h2{font:500 clamp(22px,2vw,30px)/1.1 var(--serif);margin:0 0 4px}
.idx .where{font:400 clamp(16px,1.35vw,19px)/1.2 var(--hand);letter-spacing:-.02em;color:#4a1631;margin:0 0 14px}
.idx .sum{font:400 clamp(16px,1.25vw,18px)/1.55 var(--serif);margin:0;max-width:52ch}
.note{position:absolute;right:clamp(18px,3vw,40px);bottom:clamp(14px,2vw,26px);margin:0;max-width:16ch;text-align:right;
  font:400 clamp(20px,1.9vw,28px)/1.05 var(--hand);letter-spacing:-.02em;color:#c23a35;transform:rotate(-4deg)}
.globe{grid-column:2;font:400 18px/1.3 var(--hand);letter-spacing:-.02em;color:var(--soft);text-align:right;margin:8px 0 0}
@media (max-width:860px){
  main.file{grid-template-columns:1fr}
  .side{display:grid;grid-template-columns:1fr 120px;align-items:end;gap:12px}
  .side .ttl{font-size:clamp(36px,11vw,46px);margin:0;min-width:0}
  .side{min-width:0}
  .cabwrap{max-width:120px}
  .files{margin-top:10px}
  .tab{width:31%;left:calc(1% + var(--i) * 33%);padding:10px 8px 0;font-size:16px}
  .in{grid-template-columns:1fr;padding:20px}
  .pic{max-width:180px}
  .stack{min-height:0}
  .folder{position:relative;inset:auto}
  .folder:not(.front){display:none}
  .note{position:static;text-align:left;margin-top:6px}
  .globe{grid-column:1}
}
@media (prefers-reduced-motion:reduce){.folder,.tab,.cab .dr{transition:none}.folder.front.flip{animation:none}}
</style>'''

js = '''<script>
// the cabinet: a drawer opens to its folders; a tab brings its folder to the front
(function () {
  var drs = document.querySelectorAll('.drb'), cab = document.querySelectorAll('.cab .dr');
  function order(dw, k) {
    var tabs = dw.querySelectorAll('.tab'), fs = dw.querySelectorAll('.folder'), n = fs.length, ai = 0;
    tabs.forEach(function (t, i) { if (t.dataset.k === k) ai = i; });
    fs.forEach(function (f, i) {
      // folders behind the front one sit a little higher, so their tabs show, each at its own angle
      var back = (i - ai + n) % n;
      f.classList.toggle('front', back === 0); f.style.zIndex = 10 - back;
      f.style.setProperty('--back', back * 16); f.style.setProperty('--tilt', back ? (i % 2 ? .6 : -.5) : 0);
      tabs[i].style.setProperty('--back', back * 16); tabs[i].style.zIndex = 10 - back;
      tabs[i].setAttribute('aria-selected', String(back === 0)); tabs[i].tabIndex = back === 0 ? 0 : -1;
    });
  }
  document.querySelectorAll('.drawer').forEach(function (dw) {
    var tabs = [].slice.call(dw.querySelectorAll('.tab'));
    order(dw, tabs[0].dataset.k);
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () {
        if (t.getAttribute('aria-selected') === 'true') return;
        order(dw, t.dataset.k); var f = dw.querySelector('#f-' + t.dataset.k); f.classList.remove('flip'); void f.offsetWidth; f.classList.add('flip');
      });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
        e.preventDefault(); var nt = tabs[(i + d + tabs.length) % tabs.length]; nt.click(); nt.focus();
      });
    });
  });
  function openDrawer(key) {
    drs.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.d === key)); });
    cab.forEach(function (g) { g.classList.toggle('open', g.dataset.d === key); });
    document.querySelectorAll('.drawer').forEach(function (dw) { dw.hidden = dw.dataset.d !== key; });
  }
  drs.forEach(function (b) { b.addEventListener('click', function () { openDrawer(b.dataset.d); }); });
  openDrawer('yale');
})();
</script>'''

a = s.index('<main id="main">'); b = s.index('</main>') + len('</main>')
s = s[:a] + main + s[b:]
# old board script and dialog go; the folders hold everything now
a = s.index('<script>\n(function () {\n  var R = {'); b = s.index('</script>', a) + len('</script>')
s = s[:a] + js + s[b:]
s = re.sub(r'<style>\n/\* the board:.*?</style>', css, s, flags=re.S)
s = re.sub(r'\n<dialog id="card".*?</dialog>', '', s, flags=re.S)
open(P, 'w').write(s)
print('ok', len(s))
