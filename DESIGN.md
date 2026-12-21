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
