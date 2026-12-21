# sofiagrimm.com design thesis

Read this before changing how any page looks. Every visual choice should trace back to a line here.

## Thesis

A library card catalog of Sofia's work. She does archival research, and she already filed her
projects with real Library of Congress call numbers (QP 360 for the Higley Lab, R 489 for the
Cushing registry). So the main pages are a catalog drawer: typed index cards with call numbers,
her own hand-drawn cat playing cards as illustrations, real photos taped down, and her pencil
notes in the margins. Nothing on these pages should look like it came from a template.

The playful, animated pieces (the 3D orbit, the research globe, the pool hall, the letter, the
notes and the rest) live in the Lab, where they can be as wild as they like.

## Type

| Role | Font | Notes |
|---|---|---|
| Her name, page titles, card titles | Libre Caslon Display | sentence case, never all caps |
| Reading text | Libre Caslon Text | 16-20px, line length under ~36em |
| Call numbers and typed card lines | Courier Prime | only on cards: it is the typewriter |
| Pencil notes | Reenie Beanie | one line, in the margins, never for paragraphs |

Never use Cormorant Garamond. No em dashes or en dashes in visible text. No all-caps labels,
no middle-dot strings, no arrows after link text.

## Color

- Drawer (page): `#e6eaee`, cool grey steel, not cream
- Card stock: `#fffefb`, with blue rules `#b8cbe6` and one red heading rule `#c9473d`
- Ink: `#1c2232`
- Stamp violet `#4a3f9a`: links, the current page, the "current" stamp
- Pencil `#555b69`: notes and metadata
- Pink `#f4c3d3`: highlighter only, once per page at most

## Components

- `.card`: an index card. Ruled lines, a red rule under the heading, a punched hole at the
  bottom. Call number top left, cat drawing top right when one exists.
- `.photo`: a real photograph, taped, slightly tilted, with a pencil caption that only
  describes what is in the picture.
- `.drawer`: a grid of cards.
- `.stamp`: a violet library stamp. Use it for real status only ("current").

## Rules

- Copy comes from Sofia. Don't invent facts, numbers or anecdotes, not even in a pencil note.
- Motion: none on the main pages beyond hover underlines. The Lab is where things move.
- Menu, on every page, in this order: about, research, projects, lab, contact. Her name, top
  left, is the way home.
- A new experiment gets a thumbnail in `img/lab/` and a polaroid on `lab/index.html`.
