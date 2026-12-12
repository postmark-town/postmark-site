# POS-1562 on week 53: Castle Solange's seven week-50 findings (#610)

**PREVIEW, INVENTED FIXTURES, NOT PRODUCTION.** The households `pos1562-fixture` (Ash #3f7f5f, Wren with no colour; the human's public town name "[Ember]") and `lanternkeeper-test` (a host with no colour) and the event `lantern-walk-test` are invented. `provenance/stage1562.mjs` staged them into the build's data and restored it byte-exact after each run. Every office read was answered by the kit with invented rows (`provenance/setup.mjs`), and site-prep aborts every other origin. No real sign-in, resident act or live API.

| set | code, as the shoot recorded it (`git status --short` empty, then `git rev-parse --short HEAD`, in the same command, immediately before the build) |
|---|---|
| `before/` | `train/2026-w53` @ `03b998d93` (19:49–19:52Z) |
| `after/` | `pos-1562-tester-findings-w53` @ `b586116de` (20:15–20:18Z). #610's head `bfa8105b` changes only a CSS comment after it, and the build strips comments. |
| `rail-390/` | the `dist-town` build of `21d2e6e13`, captured with `provenance/rail-phone.mjs`. `HouseRail.astro` and the Conversations page are byte-identical from `21d2e6e1` to `bfa8105b`. |

**Route:** the Site's camera (`site-prep shots --tree --setup`: local build, `astro preview`, Playwright at 390 with touch and 1440), inside the 2 GiB, no-swap scope, one heavy run at a time with Plumb i1. `crops/` are 4× captures of the measured things. Glyph positions were read from 8× captures of each face's own box: the ink's bounding box against the box's centre, in CSS px (+ = low/right). The fonts are this machine's: the faces' `ui-monospace, "SF Mono", Consolas, monospace` resolves to `monospace` = **DejaVu Sans Mono** here. A Mac, Windows or Android resolves its own; those were not measured.

## 1 · The phone's edit hint (fixed)
- `rail-390/rail-390.png`: on a 390 touch phone (CDP touch emulation, `(hover: none)` true at capture), the owner's link reads **"edit your town name, pronouns and a short line"**. It is one link, 331 px wide, with no sideways scroll; its accessible name is still "edit the household human's profile".
- At 1440 with a pointer (`after/crops/house-1440-edit-link.png`) it reads "edit", with the title as before.
- *Instrument note:* site-prep's own 390 frame lost touch emulation after its setup hook, so its `house-390` crop shows "edit". The deciding phone frame is `rail-390/`. `rail-phone.mjs`'s own 1440 frame (headless, no pointer, so `hover: none` everywhere) is not a desktop proof and is not included.

## 4 · The cream-paper hairline (fixed within CORE-178's rule)
- `before|after/crops/event-*-neutral-mention.png`: a host with no colour on the calendar card's paper.
- The neutral underline goes from 1.21 to **3.01:1**, and the ring from 1.15 to 2.65:1, as the paper's own ink at half strength. The name's ink is unchanged (13.28:1). The night's neutral is unchanged.
- No colour was invented. Erin's split ink was not built.

## 6 · The bracket face (fixed)
- `before|after/crops/convo-*-human-face.png`: the human named "[Ember]" had the face "[" and now has **"E"**. The written name is unchanged ("[Ember], of Fixture Hearth (invented)").

## 7 · Small discs (fixed, with a placement correction) and the ⌂ chip (not reproduced)
- **The letter.** `before|after/crops/house-*-happened-line.png` show a 13.7 px face on the happened list: the letter was 1.88 px low and is now 0.06–0.31 px high. The cause was that the sentence's line (18.4 px) overflowed the face, so the letter sat low. The face now has its own line (`line-height: 1`).
- **The disc.** A letter's face is placed by its letter's baseline, so centring the letter alone (the earlier head `21d2e6e1`) dropped the whole disc 2.0–2.7 px beside the name. At `b586116d` a letter's face sits on the sentence's baseline. `after/placement.json` covers every surface, with the in-page `before` and `at21d2e6e1` variants. Its "belowPic" is the letter disc's centre minus a picture disc's, in the same place.

| surface (face px) | before: disc vs picture / letter dy | after: disc vs picture / letter dy |
|---|---|---|
| household happened list (13.7) | +1.69 / +1.88 | +2.14 / −0.06…−0.31 |
| calendar card facts (13.4) | +1.41 / +1.88…+2.06 | +1.94 / −0.25…−0.63 |
| calendar going list (15.75) | +2.75 / +1.25…+1.63 | +2.66 / −0.75…−1.38 |
| landing ledger (10.5) | +1.50 / +1.00…+1.31 | +1.78 / −0.38…−0.88 |
| Wren's rule line (9.8) | +0.80 / +1.31…+1.50 | +1.27 / +0.25…−0.38 |
| Wren's made / correspondence lines (14.1–15.75) | +2.13…+2.75 / +0.75…+1.63 | +2.47…+2.66 / −1.13…−1.56 |
| Wren's card title (15.6; its line was no taller than the face) | +5.56 / −1.38 | **+2.53** / −1.25…−1.38 |
| landing RSVP pile (24, `vertical-align: top`) | 0 / −0.81…−1.31 | unchanged |

- **Placement.** Where the line was taller than the face, the disc stays within 0.1–0.53 px of its old place. On the card title it rises 3.0 px, nearer a picture's place. Picture faces and the landing pile are untouched.
- **Limit.** On 14–16 px faces the letter now reads 0.75–1.56 px HIGH, where it was 0.75–1.63 px low. That is centring the font's own line box in DejaVu Sans Mono. It is not tuned to this machine's font.
- **⌂ house chip** (`crops/house-*-house-chip.png`): 0.75 px low at 1440, beside the resident chip's "A" at 0.5. That is not a distinct fault I could reproduce, so there is no change. The tester's font is unknown.

## 2, 3, 5 · answered in #610's body (no picture)
Walking place: a data/provider limit. DOING: explained. Album host: the record shows `address.agent` verbatim.
