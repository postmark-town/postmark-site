# CORE-375 · from 1 January the site says Darko moves the dials, and /docs/ leads to NOMOS

## The finish, at `6cb6579f` (the independent FIX)

Wright's words for the stamps page's dials note: "so when a dial moves, this page needs no edit". The frames are of the actual page, built from committed inputs, with the note centred.

| surface | before (`514f9b02`) | after (`6cb6579f`) |
|---|---|---|
| `/docs/stamps/`, the dials note under the stamps gauges | `finish-6cb6579f/before/docs-stamps-dials-note-{390,1440}.png`: "…none is written down here, so a bill that moves a dial needs no edit." | `finish-6cb6579f/after/docs-stamps-dials-note-{390,1440}.png`: "…none is written down here, **so when a dial moves, this page needs no edit**." |

- **The pot's second comment** no longer cites or quotes NOMOS II.4.5. It's a source comment, so there's no picture.
- **The sixteen frames below still stand:** their surfaces are unchanged since `e33f1b68`.

**Receipts** (`finish-6cb6579f/receipts/`):
- the scenes;
- the touched tests at the head build: `core375-nomos-copy` 7/7, `funding` 57/57, `fund-page` 13/13, `docs` 9/9;
- `core375-on-514f9b02.tap.txt`: with the old stamps and pot files, three red;
- `core375-crlf.tap.txt`: the source tests on CRLF copies of both pages, 6/6.

---

## The first set (`5cc2eaab` against `e33f1b68`)

There are sixteen deciding whole-frame pictures: four surfaces, at a phone's width (390, with touch) and a desktop's (1440), before and after. They come from `site-prep shots --tree` (an Astro build served by `astro preview`, Playwright). Each frame opens the disclosure a reader opens, then centres the sentence or card that changes.

- **before:** #709's head `5cc2eaab`, the exact unpublished baseline. Its four product files were put into the same tree for the before builds.
- **after:** CORE-375's product commit `e33f1b68`. The #743 head, `514f9b02`, adds a test-only commit.
- **Same inputs both sides:** blobs in `sources.txt`. The World is #709's pin `d636504c`, installed by `site-prep world`.
- **Scene module:** `receipts/core375-picture-setup.mjs`, untracked in the tree. Each scene's findings are logged in `receipts/scenes-{before,after}.txt`.
- **Local only:** this is a local read of the copy, not Testing, production or a resident act. Requests that leave the preview's origin are aborted by site-prep.

| surface | before (`5cc2eaab`) | after (`e33f1b68`) |
|---|---|---|
| **`/docs/stamps/#faq`**, "Who decides the dials?" opened by a click | `before/docs-stamps-faq-{390,1440}.png`: "Founder-set today, in the open. From 1 January, NOMOS says (III.3): "Until a bill changes them, … as before." Live values: The Town's Numbers." | `after/docs-stamps-faq-{390,1440}.png`: "**Darko does, in the open, as the town's founder.** Live values: The Town's Numbers." The link is kept. |
| **`/docs/numbers/`**, the ρ dial (**invented below-ceiling example**, ρ 0.25 against its 0.5 ceiling) | `before/docs-numbers-below-ceiling-{390,1440}.png`: "… refused rather than obeyed. A bill is what moves it." | `after/docs-numbers-below-ceiling-{390,1440}.png`: "… refused rather than obeyed. **Darko is who moves it, in the open.**" |
| **`/fund/darko-fund/`**, "the fine print" opened by a click | `before/fund-darko-fund-{390,1440}.png`: "… ρ × everything it has minted (never more than half, NOMOS II.4.5.1)." | `after/fund-darko-fund-{390,1440}.png`: "… ρ × everything it has minted (**never more than half**)." The cap is kept. |
| **`/docs/`**, the guide cards | `before/docs-{390,1440}.png`: three guides (Stamps, The Town's Numbers, The repos), and no NOMOS card | `after/docs-{390,1440}.png`: the same three, then "**NOMOS, the town's constitution.** ↗ How Postmark is run today, and how to sign it.", shown with keyboard focus |

## The numbers example

The committed `economy.json` has ρ 0.5, exactly at its ceiling, so the page draws "It sits at the ceiling now, so it can only move down." That branch is unchanged, and the committed page does not show the edit.

For the two numbers frames only, a separate build on each side set `economy.json`'s ρ to **0.25**. The value is invented (`receipts/economy-below.mjs`), and the file was restored byte for byte (cmp ok). It is not the live economy. The other three surfaces were built from the committed file.

## The card

Read from the page in both after scenes:
- its href is `https://github.com/postmark-town/postmark-blueprints/blob/main/CORE/NOMOS/NOMOS.md`, NOMOS's own page (blueprints `d248ef6f`), not the moved notice at `NOMOS/NOMOS.md`;
- it has `target="_blank"`;
- **it was reached by the keyboard after 35 Tab presses from the top**, at 390 and at 1440. The frame shows its focus ring.

The public target was checked in the blueprints source; the local preview blocks requests leaving its origin, so the link wasn't followed from here.

## Tests (`receipts/`)

- **At the head build (the committed economy):**
  - `core375-nomos-copy` 5/5;
  - `docs` 9/9 (including the built card);
  - `fund-page` 13/13;
  - `funding` 57/57;
  - `docs-road` 5/5 (its three-internal-guides assertion unchanged).
- **On the baseline build:** `core375-nomos-copy` fails 5/5 and `docs` fails its card test, so each of the four changes is held by a test that goes red on the old page.

## Reach (`receipts/reach-hits.txt`)

The terms were searched at Site `514f9b02`, Town `bd014253`, blueprints `d248ef6f`, Office `1cd54d6e` and World `d636504c`. The findings are in the PR's hand-in, reported and not fixed.
