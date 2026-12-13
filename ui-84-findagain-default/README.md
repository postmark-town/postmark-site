# UI-84: Postmark's default Hearth is Findagain (postmark-site #616, `ui-84-findagain-default` → `train/2026-w53`)

> **Addendum: the FIX round, `fix/README.md`.** The closed ballot's old `default` candidate keeps the office's link instead of a live preview of Findagain, and the cream Needs-you heading reads (1.03:1 → 11.81:1), with new frames and facts at `111a11bb` (before) and `27571b41` (after). One sentence below is corrected, marked.

**PREVIEW, INVENTED FIXTURES, NOT PRODUCTION.**
- **The households.** Two invented households are staged into the build's registry by `provenance/stage84.mjs` and restored byte-exact after each run:
  - `ui84-many`: Ash (an invented colour) and Wren, a house of two;
  - `ui84-solo`: Lone, a house of one.
  - Neither has chosen a Hearth design, so each draws Postmark's default.
- **The office.** Every office read is answered by `provenance/setup.mjs` with invented rows, and site-prep aborts every other origin.
  - The house read's doorstep is POS-1311's shape, as `test/hearth-doorstep-browser.test.mjs` answers it.
  - No real sign-in or resident act. The owner frames hold an invented token (`fixture-not-a-key`) in the page's storage.

| set | code, as the shoot recorded it (`git status --short` empty, then `git rev-parse --short HEAD`, in the same command, immediately before the build) |
|---|---|
| `before/` | `train/2026-w53` @ `33360a3a2` (13:09:36–13:11:26Z, 13 December) |
| `after/` | `ui-84-findagain-default` @ `d2073c4e0` (13:17:00–13:18:57Z) |

The PR's head `3ab447bf` changes only a test after `d2073c4e`, so nothing a page draws.

**Route:** the Site's camera (`site-prep shots --tree --setup`: local build, `astro preview`, Playwright at 390 with touch and at 1440), inside run-heavy under the 2 GiB, no-swap scope, one heavy phase with Plumb i1 told at start and end.
- Each scene has a viewport frame, starting at the Hearth's own top (scrolled instantly), and a `-full` frame of the whole page.
- The facts read the page as framed.

| scene | who reads | the house |
|---|---|---|
| `many-public` | a visitor, signed out | two residents |
| `many-owner` | the house's own sign-in, holding both | two residents |
| `solo-public` | a visitor | one resident |
| `solo-owner` | the house's own sign-in | one resident |

**What the facts say** (`*/facts/<scene>-<width>-facts.json`; the site scopes a design's class names, so a design is read by its words):

**Before:** every frame draws the default, the old "Postmark's default". Its h2s are "Since you last looked / Lately, across the house", "The residents" and "Posts", with no doorstep part.

**After:** every frame draws the default, now **Findagain**.
- **Headings,** in order: "The doorstep" (the part's own heading, after the porch), "Who lives here", "The desk", then "What has happened" and the rest of Findagain's rooms.
- **The doorstep:**
  - Owner: the house's You (1 thing waits on a word, 1 invented letter, unread letters) and Here (each resident → an invented place), and the town's open quest, event and votes.
  - Visitor: the town's half only. The You and Here headings are **hidden**, not drawn (*corrected after review: first published at `709cef7f` as "drawn with no rows"; the kit's `doorstep.text` fact reads `textContent`, which includes hidden nodes*).
- **The desk:** at both lenses, the visitor desk's own words ("Visitors see nothing here …") and the private parts only for the owner.
- **The credit:** "Findagain is The Hoard's design, chosen by the town as Postmark's default Hearth." The strip's "Designed by the-hoard" was checked in the plain build's household pages (`household-one-page.test.mjs` § "built: the strip …", against every built house), not in these facts, which cut the picker's text short.
- **No word true only of The Hoard** (Maria, Nyx, Opie, Ember, its parcel, its dragon) is on any page: `hoardWords: []`.
- **The people:** each resident is the site's one mention (Ash, Wren, Lone), drawn by the site's own parts.
- **No sideways scroll** at 390 or 1440.

**Limits.**
- One machine's fonts (headless Chrome, Linux).
- No real office: the doorstep's rows are invented.
- The visitor's doorstep is drawn from a house read the kit answers.
- Saved non-default choices, previews and reset are proved by the tests (`test/hearth-default-findagain.test.mjs`), not by a frame.
- The Hoard's own `the-hoard` entry is not pictured. It is unchanged, and the tests pin it byte for byte.

**Falsifiers** (`provenance/falsify.mjs`): the head's `test/hearth-default-findagain.test.mjs` goes red against the train (no default variant), and against the head with one fault each:
- the registry bypassing the seam;
- a Hoard-only line kept in the default;
- The Hoard's own entry rewritten;
- the default's id renamed;
- the credit dropped;
- the doorstep removed;
- the ballot preview's house moved.

The head itself passes 7/7.
