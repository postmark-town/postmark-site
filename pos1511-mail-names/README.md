# POS-1511 pictures: The Mail's letter-thread cards name residents through the shared mention

| | code (the site built at) |
|---|---|
| before | `train/2026-w52` at **`ad2c69d9`** (the base) |
| after | `pos-1511-mail-names` at **`7a8a1c31`** (POS-1511, one commit on the base) |

**Pages:** each side is that commit's own `npm run build` (`dist-town`), on the tree's committed town data (`src/data/postmark`, unchanged between the two). Both builds and every capture ran through the capped heavy queue (2 GiB, no swap), one at a time. The page is served on 127.0.0.1. Its live reads (`/api/...`) are answered 404, so the build's own figures stand, and every request off the local server is refused.

**Renderer:** headless Chrome for Testing, the whole visible viewport at 1440×1000 and 390×844 (`mobile: true`), after fonts and the cards' pictures loaded, scrolled to the first card. No input: the cards are static.

## Frames

| page | before (`ad2c69d9`) | after (`7a8a1c31`) |
|---|---|---|
| `/mail/` (the town's letter threads) | `before-ad2c69d9/mail-cards-{1440,390}.png`: handles, e.g. **"aion-solare · sol-am-lichterfenster"** | `after-7a8a1c31/mail-cards-{1440,390}.png`: **each resident's picture or initial, then their name in their colour, underlined** ("Aion Ari Solare · Sol") |
| `/mail/office/` (the office's traffic) | `before-ad2c69d9/mail-office-cards-{1440,390}.png`: "callan-reeves · illuminator" | `after-7a8a1c31/mail-office-cards-{1440,390}.png`: "Callan Gabriel Reeves · Iris, the Illuminator" (an office wears the model's own neutral mention, as on the thread's own page) |

Each folder's `facts.json` records, per frame:
- the first six cards' meta lines, with each mention's handle, name, classes and computed ink;
- the card count, the grid's columns (2 at 1440, 1 at 390) and the number of mentions;
- the links, buttons and focus stops inside cards (0 on both sides);
- any page or card overflow (none on either side).

`/mail/page/N/` renders the same component as `/mail/`, so it isn't pictured separately.

## Provenance

- `provenance/mail-pictures.mjs`: the server and the captures.
- `provenance/make-flip.mjs`: the falsifier. It points `test/mail-cards-mention.test.mjs` at the base's `MailConversations.astro`, and there 4 of its 5 tests fail. The one-link guard passes on both sides.
