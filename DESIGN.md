# sofiagrimm.com design thesis

Read this before changing how any page looks. Every visual choice should trace back to a line here.

## Thesis

Science as an explorable universe. The site is one night sky, and Sofia's work orbits in it.
Each page is a place you visit from that sky (the pool hall, the garden letter, Wonderland),
but you always arrive the same way: her name in italic serif on the left, her handwritten
`./menu` on the right, the New Haven coordinates underneath.

The visitor should learn who Sofia is within one screen (home card, about), and only then be
invited to play (planets, pool table, Lab).

## One hand, three voices

| Voice | Font | Used for | Never for |
|---|---|---|---|
| Her name and headlines | Bodoni Moda, italic | the brand, page titles, the home card title | body text |
| Her handwriting | Reenie Beanie | the `./menu`, captions, notes, small labels like "at Yale" | anything over two lines |
| Reading text | Inter | paragraphs, descriptions, buttons, metadata | display titles |

Sticker titles (DM Serif Display italic with a pink die-cut outline, `night.css .sticker`) are
for the playful Lab pages only.

Never use Cormorant Garamond anywhere. No em dashes or en dashes in visible text.

## Color

- Sky: `#0b1633` (ground), `#06101f` (deep)
- Ink on sky: `#dfe7ff` (text), `#c9d6ff` (menu), `#8e9cc4` (quiet metadata, still AA on the sky)
- Paper: `#fbf6ee` and `#f4efe1` (cards, polaroids, letters)
- Ink on paper: `#2b2620`, `#24306b` (navy pen)
- Sticker pink: `#f3b6c8`; links on the sky use it, hover goes to white
- Planet accents (cyan, violet, mint, gold, rose, blue, orange, purple) belong to specific
  research entries and stay with them across pages

Text on the sky never drops below about 0.7 opacity of its color. Faint text is a tell, not a mood.

## Shape and motion

- Paper is square-cornered (2px) and taped; panels on the sky are rounded (14px).
- Motion is orbit and drift: slow, continuous, and it stops for `prefers-reduced-motion`.
- Hover lifts paper by a few pixels and straightens its tilt. Every hover has a transition.

## Allowed patterns

These are deliberate and are not to be "cleaned up" by an audit:
the starfield and nebula backgrounds; perpetual planet orbits and the slow card ring on home;
the handwritten `./` menu; pink sticker titles on Lab pages; tape and slight rotation on paper;
the coordinates line `41.3083° N 72.9279° W`.

## Structure

Menu, on every page, in this order: about, research, projects, lab, contact. Five items, no more
(Impeccable's working-memory rule). Her name, top left, is the way home.
Experiments live under `/lab/` and are listed on `lab/index.html`. A new experiment gets a
thumbnail in `img/lab/` and a polaroid on that page, never its own top-level menu item.
