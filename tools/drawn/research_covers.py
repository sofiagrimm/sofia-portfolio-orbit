# research_covers.py: the eight research covers, redrawn in the title page's riso recipe:
# one ink colour of line art over a flat tinted shape on a pastel ground, a second pass of the same
# lines a hair off register at low opacity, the whole thing through the same wobble filter.
import re, json
P = '/home/claude/sofia-portfolio-orbit/research.html'

def cover(bg, tint_shape, tint, ink, art, k=1.0, cx=45, cy=56):
    tf = f' transform="translate({cx} {cy}) scale({k}) translate({-cx} {-cy})"' if k != 1 else ''
    g = f'<g{tf} fill="none" stroke="{ink}" stroke-width="{1.25 / k:.2f}" stroke-linecap="round" stroke-linejoin="round">{art}</g>'
    tint_shape = f'<g{tf}>' + tint_shape + '</g>'
    return (f'<svg class="riso" viewBox="0 0 90 120" aria-hidden="true"><rect width="90" height="120" fill="{bg}"/>'
            f'<g filter="url(#rwob)">{tint_shape.format(t=tint)}{g}<g transform="translate(.6 .45)" opacity=".42">{g}</g></g></svg>')

COVERS = {
  # a locus coeruleus neuron reaching out, and one of the many mice
  'higley': cover('#eef2fb', '<circle cx="46" cy="46" r="30" fill="{t}"/>', '#cddcf5', '#2346a8',
    '<path d="M40 44 q4 -6 10 -2 q5 5 0 10 q-6 4 -10 -2 q-2 -3 0 -6z"/><circle cx="45" cy="46" r="1.6"/>'
    '<path d="M50 50 Q60 58 64 70 Q67 79 75 84 M64 70 q6 -2 9 2 M69 78 q-1 5 3 8"/>'
    '<path d="M41 42 Q34 32 24 30 M34 33 q-2 -6 -8 -8 M40 51 Q32 58 26 56 M32 56 q-4 4 -2 9 M48 41 Q50 30 58 24 M53 31 q6 -2 8 2"/>'
    '<path d="M18 92 Q20 84 30 84 Q40 84 42 90 Q43 94 38 95 L22 95 Q17 95 18 92z"/><circle cx="21" cy="84" r="3.2"/><circle cx="25" cy="83" r="2.6"/>'
    '<path d="M42 92 q8 2 10 -4"/><circle cx="20.5" cy="88" r=".5"/>', 1.1, 45, 58),
  # the registry: a stack of case files tied with string, one patient card on top
  'cushing': cover('#fbeaea', '<path d="M12 108 L12 44 Q12 16 45 16 Q78 16 78 44 L78 108Z" fill="{t}"/>', '#f1c4cc', '#9c1f33',
    '<path d="M18 92 L70 92 L76 86 L24 86 Z M18 92 L18 98 L70 98 L70 92 M70 98 L76 92 L76 86"/>'
    '<path d="M20 86 L22 78 L74 78 L76 86 M22 78 L26 71 L74 71 L74 78 M26 71 L24 64 L72 64 L74 71"/>'
    '<path d="M24 64 L27 60 L40 60 L42 64"/><path d="M46 60 Q45 78 44 98 M20 82 Q48 80 76 82"/>'
    '<path d="M46 66 Q37 57 41 54 Q45 53 46 62 Q47 53 51 54 Q55 57 46 66"/>'
    '<path d="M30 30 L60 26 L62 48 L32 52 Z M35 34 L55 31.5 M35.6 39 L56 36.5 M36.2 44 L48 42.5"/>'
    '<path d="M22 98 l-1.2 -5 M28 98 l-1.2 -5 M34 98 l-1.2 -5 M40 98 l-1.2 -5 M52 98 l-1.2 -5 M58 98 l-1.2 -5 M64 98 l-1.2 -5"/>'),
  # activated carbon: a vial of charcoal granules, a pipette dropping in, a pill going quiet
  'pcdd': cover('#e8f3ef', '<rect x="16" y="22" width="58" height="72" rx="29" fill="{t}"/>', '#c3e3d8', '#1d6458',
    '<path d="M34 40 L34 84 Q34 92 42 92 L48 92 Q56 92 56 84 L56 40 M31 40 L59 40"/>'
    '<path d="M36 64 q2 -2 4 0 q2 -2 4 0 q2 -2 4 0 q2 -2 4 0 q2 -2 3 0"/>'
    '<circle cx="39" cy="72" r="1.8"/><circle cx="45" cy="70" r="2"/><circle cx="51" cy="73" r="1.7"/><circle cx="41" cy="79" r="2.1"/><circle cx="48" cy="80" r="1.9"/><circle cx="53" cy="84" r="1.6"/><circle cx="43" cy="86" r="1.8"/>'
    '<path d="M60 10 L60 26 Q60 30 57 33 L54 36 M64 10 L64 26 Q64 30 61 33 L56 38 M58 10 L66 10 L66 6 L58 6 Z"/><path d="M54 41 q-1 3 1 4 q2 -1 1 -4z"/>'
    '<path d="M14 100 q0 -6 6 -6 l10 0 q6 0 6 6 q0 6 -6 6 l-10 0 q-6 0 -6 -6z M25 94 L25 106"/>', 1.1, 45, 60),
  # Einstein rings: a lensing galaxy bending a background one into a ring
  'fermi': cover('#efecfa', '<circle cx="45" cy="50" r="31" fill="{t}"/>', '#d8d0f3', '#3b2b8f',
    '<ellipse cx="45" cy="50" rx="7" ry="4.5" transform="rotate(-25 45 50)"/><path d="M38 50 q7 -3 14 0" transform="rotate(-25 45 50)"/>'
    '<path d="M45 30 A20 20 0 0 1 65 50" stroke-width="2.6"/><path d="M65 54 A20 20 0 0 1 49 70" stroke-width="2"/>'
    '<path d="M42 70 A20 20 0 0 1 25 52" stroke-width="2.4"/><path d="M25 46 A20 20 0 0 1 39 31" stroke-width="1.8"/>'
    '<path d="M14 16 l1 2.2 2.4 .3 -1.8 1.6 .5 2.3 -2.1 -1.2 -2.1 1.2 .5 -2.3 -1.8 -1.6 2.4 -.3z M74 88 l.8 1.8 2 .3 -1.5 1.3 .4 1.9 -1.7 -1 -1.7 1 .4 -1.9 -1.5 -1.3 2 -.3z"/>'
    '<circle cx="72" cy="22" r=".8"/><circle cx="18" cy="84" r=".8"/><circle cx="62" cy="100" r=".8"/><circle cx="24" cy="104" r=".8"/><circle cx="78" cy="64" r=".8"/>'
    '', 1.15, 45, 52),
  # top-down proteomics: a mass spectrum, peaks drawn the way they come off the instrument
  'sun': cover('#e9f2e6', '<path d="M10 96 Q10 24 45 24 Q80 24 80 96Z" fill="{t}"/>', '#c9e2c3', '#28603a',
    '<path d="M14 92 L78 92 M16 92 L16 28"/><path d="M14 40 l4 0 M14 56 l4 0 M14 72 l4 0"/>'
    '<path d="M22 92 L23 86 L24 92 M28 92 L29.5 74 L31 92 M35 92 L36 64 L37 92 M41 92 L42.4 40 L44 92 M48 92 L49 58 L50 92 M54 92 L55 78 L56 92 M60 92 L61 52 L62 92 M66 92 L67 84 L68 92 M72 92 L72.6 88 L73 92"/>'
    '', 1.12, 46, 60),
  # the enhancer trap: a fruit fly with its glowing green tissue
  'stanx': cover('#fbf3cf', '<circle cx="45" cy="54" r="16" fill="{t}"/><circle cx="45" cy="54" r="26" fill="{t}" opacity=".45"/>', '#a8dc85', '#1d1b1a',
    '<ellipse cx="45" cy="58" rx="7" ry="11"/><circle cx="45" cy="44" r="5"/><circle cx="41.5" cy="42.5" r="2" fill="#c23a35" stroke="none"/><circle cx="48.5" cy="42.5" r="2" fill="#c23a35" stroke="none"/>'
    '<path d="M38 52 Q24 40 22 50 Q22 60 38 58 M52 52 Q66 40 68 50 Q68 60 52 58"/><path d="M41 56 l8 0 M40 61 l10 0 M41 66 l8 0"/>'
    '<path d="M39 52 l-8 -4 -4 2 M39 58 l-9 2 -3 4 M40 64 l-7 6 -1 4 M51 52 l8 -4 4 2 M51 58 l9 2 3 4 M50 64 l7 6 1 4"/>'
    '<path d="M43 39 q-3 -6 -7 -7 M47 39 q3 -6 7 -7"/>', 1.55, 45, 54),
  # low-emission routes: a bus and the two route lines a model chose between
  'ccir': cover('#f6f1e6', '<rect x="12" y="26" width="66" height="58" rx="6" fill="{t}"/>', '#f2d9d0', '#b23a48',
    '<path d="M16 76 L32 76 L32 56 L54 56 L54 36 L74 36" stroke-width="2.4"/><path d="M16 46 L40 46 L40 68 L74 68" stroke-dasharray="3 3"/>'
    '<circle cx="16" cy="76" r="2.6" fill="#f6f1e6"/><circle cx="74" cy="36" r="2.6" fill="#f6f1e6"/><circle cx="16" cy="46" r="2.6" fill="#f6f1e6"/><circle cx="74" cy="68" r="2.6" fill="#f6f1e6"/>'
    '<path d="M24 96 L64 96 Q68 96 68 100 L68 106 L22 106 L22 100 Q22 96 24 96z M26 100 l8 0 0 3 -8 0z M38 100 l8 0 0 3 -8 0z M50 100 l8 0 0 3 -8 0z"/>'
    '<circle cx="30" cy="107" r="2.2" fill="#f6f1e6"/><circle cx="60" cy="107" r="2.2" fill="#f6f1e6"/><path d="M14 104 q-4 -1 -6 1 M12 100 q-5 -1 -6 0"/>'),
  # Sevilla: azulejo tiles and a stethoscope
  'sevilla': cover('#eef3fb', '<rect x="14" y="16" width="62" height="52" fill="{t}"/>', '#cfdcf3', '#1f4f9c',
    '<path d="M14 16 L76 16 L76 68 L14 68 Z M35 16 L35 68 M55 16 L55 68 M14 42 L76 42"/>'
    '<path d="M24.5 22 l5 7 -5 7 -5 -7z M45 22 l5 7 -5 7 -5 -7z M65.5 22 l5 7 -5 7 -5 -7z M24.5 48 l5 7 -5 7 -5 -7z M45 48 l5 7 -5 7 -5 -7z M65.5 48 l5 7 -5 7 -5 -7z"/>'
    '<circle cx="24.5" cy="29" r="1.2"/><circle cx="45" cy="29" r="1.2"/><circle cx="65.5" cy="29" r="1.2"/><circle cx="24.5" cy="55" r="1.2"/><circle cx="45" cy="55" r="1.2"/><circle cx="65.5" cy="55" r="1.2"/>'
    '<path d="M30 76 Q28 92 42 96 Q56 98 58 84 Q60 76 66 76 M30 76 l-4 -2 M30 76 l3 -3 M42 96 Q44 106 54 106 Q62 106 62 98"/><circle cx="62" cy="96" r="3.5"/>'),
}

if __name__ == '__main__':
    s = open(P).read()
    # swap each cover's photo or old drawing for the riso cover, keeping its title span
    def swap(cls, key):
        global s
        m = re.search(r'(<span class="cv ' + cls + r'">)(.*?)(<span class="t">.*?</span>)(.*?)(</span>\s*<span class="cap">)', s, re.S)
        assert m, cls
        s = s[:m.start()] + m.group(1) + COVERS[key] + m.group(3) + m.group(5) + s[m.end():]
    for cls, key in [('c-higley', 'higley'), ('c-cushing', 'cushing'), ('c-pcdd', 'pcdd'), ('c-fermi', 'fermi'), ('c-sun', 'sun'), ('c-stanx', 'stanx'), ('c-ccir', 'ccir'), ('c-sev', 'sevilla')]:
        swap(cls, key)
    # the wobble filter, once
    if 'id="rwob"' not in s:
        s = s.replace('<section', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="rwob" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter></svg>\n<section', 1)
    open(P, 'w').write(s)
    print('ok')
