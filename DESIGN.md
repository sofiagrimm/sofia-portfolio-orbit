# Title page, take 2 (Dec 20, 2026): from Sofia's own Pinterest

/taste study of her boards "grokathon" and "hackprinceton" (notes kept outside the repo: pinterest-fashionabledreamer.md). Her pins share one recipe: one real photographed container (lunch tray, wire basket, vinyl record, box on gingham) holding cut-out photos, rotated and numbered; a calligraphic script mixed with typewriter type; a numbered list on crumpled paper; a few thin pen doodles; nothing drawn that could be photographed.

The title page is her "My Recent Favs" pin: "SOFIA" in Courier Prime, "is a" in Pinyon Script, the rotating word in mauve outlined script; a real vinyl record (Brett Jordan, Unsplash License) with five sleeves fanned on it, numbered 1-5; a crumpled-paper sleeve holding the tracklist 01-05, each track a link; "the lab + contact" in a dashed box; kalakar pen doodles. Paper is generated.

This replaces the cover strip below.

# Title page (Dec 20, 2026): built from /taste

Two /taste studies, full notes kept outside the repo (system-magazine.com.md, susanalexandra.com.md).

- From System Magazine: one serif family for everything (Newsreader standing in for Times Eighteen), cover lines set straight on the picture, stacked flush-left at 0.95 leading and -1.9% tracking, one accent (#fee800), square 1px hairline chrome, 9:16 covers edge to edge that scroll sideways, expo-out cubic-bezier(.19,1,.22,1) on transform only.
- From Susan Alexandra: one object on one flat color, no gutters (hot pink #fb017b, cobalt #003399, oxblood #6b0000, olive #7a6c00, white).
- The strip finishes one sentence: "Sofia is a" / researcher. / archivist. / builder. / puzzler. Each cover links to its room.
- Rules kept: no second typeface, no drop shadows, no rounded corners, no decorative doodles on this page.

# sofiagrimm.com design thesis

Read this before changing how any page looks. Every visual choice should trace back to a line here.

## Thesis

Sofia's desk. The site is a tabletop, in the same spirit as the pool hall: real objects under a
warm lamp, and each object is a door. On the home page you can pick everything up and drag it;
clicking an object opens it.

| Object | Opens | Lives at |
|---|---|---|
| marbled lab notebook | research, as the notebook opened flat | research.html |
| her hand-drawn cat playing cards | projects, each card paperclipped to a slip | projects.html |
| polaroid of her at the bench, hello-my-name-is sticker | about: a letter, polaroids, index cards, a receipt of honors | about.html |
| kraft envelope with a wax seal and cherub stamp | contact, the envelope opened | contact.html |
| 8-ball and dice | the Lab, her toys and experiments | lab/index.html |

Her name is on label-maker tape. Section labels are masking tape with her handwriting. The
current page's tape is pink.

## Materials (all drawn in CSS and SVG, no stock textures)

- Walnut desk: `#6e4a31` with an SVG fractal-noise wood grain; a warm lamp pool top left
- Paper `#fbfaf5`, ruled notebook paper with a red margin, index cards with a red heading rule
- Sticky note `#f6e27a`, masking tape `rgba(240,228,196,.95)`, kraft `#d8b98a`, wax `#9e2330`
- Ink: navy pen `#24306b`, pencil `#4f4a44`, her pink `#f3b6c8` as tape or highlighter only

## Type

| Role | Font |
|---|---|
| Her handwriting: titles, notes, tape labels | Gochi Hand (titles), Reenie Beanie (notes and tape) |
| Reading text | Libre Caslon Text |
| Typed things: label maker, call numbers, receipts, index card headings | Courier Prime |

Never use Cormorant Garamond. No em dashes or en dashes in visible text. No glassmorphism,
no glows, no gradient text, no stock "AI" card grids: if it isn't an object you could find on a
desk, it doesn't go on the page.

## Rules

- Copy comes from Sofia. Don't invent facts, numbers or anecdotes, not even in a caption.
- Objects lift on hover and when picked up; nothing moves on its own on the main pages.
- Every object is also a plain link, and the home page keeps a typed "plain way" menu card.
- Phones: the desk becomes a column of the same objects, no dragging.
- The Lab (lab/index.html) is a separate world: night sky, polaroids, anything goes.

## Sofia's own marks
img/hand/flower1-5.webp are cut from a photo of her own annotated page (the "Alice and Jean" draft, Sept 2026): pen flowers she drew in the margins. Use these instead of generated doodles.

## Pinterest recipe, page by page (Dec 2026)

Every main page is one object from her own boards, set on the same crumpled paper, with her handwriting font (Sofia Hand) for the notes.

| Page | Pin it comes from | Object |
|---|---|---|
| Title | hackprinceton: "My Recent Favs" | a record with five sleeves and a tracklist |
| Research | hackprinceton: "Books & Moods" | book covers joined by a purple string, dates and asides in her hand |
| About | grokathon: "Typical Combo" lunch tray | a steel tray of her parts, honors as a cafeteria receipt, a letter, a menu |
| Contact | grokathon board idea: pink rotary phone | a dial whose holes 1, 2, 3 dial email, LinkedIn, GitHub |
| The lab | grokathon: the shoebox on gingham | a kraft box of polaroids on a gingham cloth |
| Projects | (kept) the pool hall and card room | header now matches the paper pages |

Shared pieces live in `paper.css`: the name (SOFIA in Garamond + Grimm in Pinyon), the numbered handwritten menu, the paper background, tape, footer.
Type: EB Garamond for titles and body, Pinyon Script for one accent per page, Jost only for tiny labels, Sofia Hand for anything a person would write by hand.

## The look, as of Dec 21, 2026: one notebook, inked

Every page sits on the same paper: cream `#fdf6ee` with a pink 30px lab-notebook grid.
Everything placed on it is drawn like a sticker: a 2.5px ink line (`#1d1b1a`) and a flat offset
shadow in pink `#f6c3d6` or blue `#bcd9ef`, never a soft blur. Drawings are single-ink line art
that "boils" (an feTurbulence seed changes every ~130ms; off for reduced motion). 3D scenes
(the world, the brick table) use toon shading with three tones and an ink hull outline, so they
read as the same clipart.

Type: EB Garamond for titles and body, Pinyon Script for one flourish per heading, Sofia Hand
(her own handwriting) for notes, menus and labels, Jost only for tiny numbers.

Sound: Kenney CC0 effects (sfx/), one quiet public-domain piano piece per section (music/),
previewed when hovering a menu link. See sfx/CREDITS.txt and music/CREDITS.txt.

Tracks on the title page: 01 researcher, 02 archivist, 03 traveller, 04 builder, 05 puzzler,
06 all of the above. Site menu: research, projects, travel, crossword, about, the lab, contact, the world.

## Direction: the card room (projects), Dec 21 2026

The rule (antislop-ui): direction is not optional. This page's direction, written before building.

**Purpose.** Eight projects dealt as Sofia's own cat playing cards. The room exists to make you pick one up.
The cards are the subject and are never restyled; everything else is the table they lie on.

**References** (her Pinterest, measured with design-dna / extract-taste k-means on the pin pixels):
- suit-woven casino fabric pin: felt #873327, deep #6f2e2b, lattice tone #a0443d
- top-down "hands on red felt" painting: chips green #5f8a68 with cream #f1e4c9 edge spots
- Lucky Las Vegas poster: gold #ebab15; poker-room pendant: brass #ce8648; wood #8d5a35 / #672e18
- Queen-of-hearts line-art card: card red #9d1f21, cream #f6ead2
- pool table top-down painting: green felt #4f7d5a, rails wood

**Palette, capped.** Felt red (base) + cream (text, ivory) + one accent, gold, used only for the printed layout
(rules, betting rings, the house rule) and the pressed toggle. Chips and drinks keep their own object colours.

**Hand, not vector.** Nothing on this page is a clean vector shape any more:
- the felt is one drawn image (work/felt.py): every lattice line pushed by an Ornstein-Uhlenbeck wobble
  (claudedraw), pen lifts, a suit per diamond each with its own size and tilt, fibre grain, no tiling, no glow;
- the drinks and matchbook are drawn stroke by stroke (drawing-skill method: fills stage checked, then ink,
  then a correction pass) with the illustration-trial ink engine, colour laid with kalakar (hand-drawn-svg);
- the printed gold rules wobble through an SVG displacement, like ink on cloth.

**Light.** From the material, not a lamp glow (taste-skill): no vignette, no spotlight pool, no dust motes.

**Motion.** Only when touched: a drink sloshes, the ice clinks, the matchbook flips open on a lit match.
Nothing loops on its own.

## Direction: the research file (research), Dec 21 2026

**Purpose.** Eight pieces of research, grouped by where they happened, opened one at a time.
**Idea.** Sofia's filing cabinet. A mint steel cabinet with three drawers (now at Yale, the summers before,
abroad); the open drawer's folders stand in a stack with staggered tabs, the front one open.
**References** (her Pinterest, measured): the folder-tab website pins (salmon #d0997a, stone #d4d0c9, pale aqua
#c8e3e9, mauve-grey #bfb0ae, manila #f1e6d6, green #88c985, periwinkle #8f95ca, butter #e9d48d, rose #e1cbcd),
the mint line-art filing cabinet pin, and her own saved red-marker quote cards for the margin notes.
**Covers.** No photos. Each project's cover is redrawn in the title page's riso recipe: one ink colour of line
art, a flat tint shape, a pastel ground, a faint second pass off register, the same wobble filter.
**Motion.** Only on touch: a drawer slides, a folder lifts out and drops to the front.

## Direction: the lab's box of old versions, Dec 21 2026

The screenshots of earlier site versions are real records, so they stay, but print as two-colour riso
(after her risograph pins): dark tones in one ink (cobalt #2346a8, berry #9c1f33 or green #28603a, rotating),
light tones in the pastel paper, the same inks as the research covers. No dark photographic patches on the page.

## One site, not eight (Dec 21 2026)
Sofia: "not cohesive". A fresh critic and her saved framed-portfolio pins (Yasmeen Afifi on the grokathon board; measured cream #ebe4d1, olive #7f8a40, rose #d8929f, powder #c0d0df) agreed: every track had its own paper, two pages had no header, and titles used five systems.
- One sheet: the home page's blush grid (#fdeaf1, pink 30px grid) on every page. Track colours live only in objects.
- One mat: a 14px oxblood (#6e1a24) frame around the viewport on every page (8px on phones), with a wobbled ink edge. Oxblood comes from the card backs and the felt. The card room's felt sits inside it.
- One header: "SOFIA Grimm" centred, four tracks left, four right, no numbers. The card room uses it in cream; the home page keeps SOFIA as the hero and shows the right half (about, the lab, contact, the world) in the same spot.
- One title system: serif caps + script subtitle (RESEARCH / where I've been, ABOUT / all of the above). Crossword keeps its small centred caps by request.

## Sticker book (Dec 21 2026)
A reason to visit every track: each page hides one sticker (research has two), earned by doing that page's one thing. Open a folder, find the Cushing files, pick a ticket, flip a card, check the crossword, poke the lunch tray, play a lab game, dial the phone. The sticker art is the home page's album-cover drawings (img/stk/*.svg), plus a new flask and a new phone in the same riso recipe. It peels up where you clicked and flies into the "stickers n/8" pill beside the cat. The book shows what's missing, with a hint and a link. Saved in localStorage sg_stk. Motion only on touch; with reduced motion, the pill just counts.

## Type and layout rules (Dec 21 2026, from the research)
Sources: hypertype's hierarchy guide, Butterick's Practical Typography (via the practical-typography skill), the ux-skill anti-slop list, NN/g eye-tracking (F-pattern, attention leans left).
Measured before: 4-5 typefaces and 10-14 font sizes per page, many 1px apart; 9-60 tilted elements; every control a pill with a hard offset shadow.
- Controls are type, not stickers. Sound, stickers, list/table and the song sit as small cream Garamond on a bottom-weighted mat (34px bottom edge, 14px sides; real mats are bottom-weighted because the optical centre sits above true centre).
- The nav is set in Garamond 18px, not the hand font. Her handwriting is kept for what a person would write by hand: margin notes, folder tabs, the message slip, the cat.
- One left edge. The nav, page titles and content all start at the same x (the 1320px column plus 32px padding). Every title has the same size and top position.
- Paper casts a soft tinted shadow (0 1px 1px plus a long blur in oxblood), not a hard offset block.
- Hand-font sizes snap to 16 / 20 / 26.
- No exclamation marks in page copy.

## Print grain and her hand (Dec 21 2026)
- Every drawn object (home covers, cabinet, folder covers, globe, phone, lab glassware, stickers) runs through one riso grain filter (#sgGrain in alive.js): flat fills speckle so the paper shows through, dark ink lines are rebuilt on top so they stay solid. From the crayon-phone pin; flat vector fill was the giveaway.
- Instructions are her handwriting with a drawn arrow pointing at the thing (Yagozasha pin), not boxed labels. Contact first: "drag a hole round to the stop" to the dial, "or lift me" to the handset.

## Dec 22: hand, dopamine, world
- hand.js redraws every dark-bordered box as a pen drawing (wobble, overshoot, second pass). Don't hand-draw new cards in CSS; give them a 2-2.5px #1d1b1a border and hand.js does the rest.
- delight.js: clicks squirt riso doodles in the page's lead colour (LEAD map), stickers around each h1.ttl, washi patterns on .tape. Pencil and paw cursors in grounds.css.
- Script (Pinyon) only in page titles. Everything else Garamond italic.
- Logo: the O of SOFIA is the cat (lg-o in grounds.css), favicon matches.
- The world is a 2D board game (world2.js); the 3D world.js is retired.
- Lab ends with the "In print" flipbook of publications. Add new pieces to the pubs list in lab/index.html.
