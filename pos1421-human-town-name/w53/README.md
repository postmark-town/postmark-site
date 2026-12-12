# POS-1421 on week 53: the greeting, the home door, the brand's gap and the scroll cue (append commit; everything earlier is unchanged)

**PREVIEW, INVENTED FIXTURES, NOT PRODUCTION.** Every request off the local preview was aborted; `/api/` was answered by the kit (greeting) or refused (landing). No real sign-in.

| | code |
|---|---|
| before | `train/2026-w53` @ `03b998d9` (the target #607 was retargeted to) |
| after | `hotfix/pos-1421-human-town-name` @ `20c73622` (= merge `c20456a9` of #607's `d903cb1c` with `03b998d9`, then `20c73622` for items 1, 2 and 5) |

**Route:** the Site's camera, `site-prep shots --tree --setup` (local build, `astro preview`, Playwright), inside run-heavy under the 2 GiB, no-swap scope, one run at a time.
- 19:14–19:23Z: the greeting.
- 19:29–19:38Z: the landing, after Plumb i1's phase ended 19:29:27Z.

## `w53/greeting/`: item 4, signed in (setup `provenance/setup.mjs`, staging `provenance/stage1421.mjs`)

The invented households are `pos1421-fixture-named` (Ash and Birch; public town name "Marigold Vane") and `pos1421-fixture-plain` (Wren, no name).
- **Before:** "Welcome back, Ash's human", then "Birch's human" as the cycle turns.
- **After:** "Welcome back, Marigold Vane", plain text, unchanged through the cycle.
- **Fallback:** "Wren's human", drawn with week 53's own CORE-178 mention, on both sides.
- **Sign-out** resets to the town's hero, and nothing of the name is kept.
- **Phone frames are `-full`:** at 390 the greeting is below the first screen on week 53's page (facts `inFrame: false`).

## `w53/landing/`: items 1, 2 and 5, signed out (setup `provenance/landing.mjs`)

- `vl-rest`: the hero at rest.
- `vl-tap`: a REAL press on "See how it works ↓" (a touch at 390, a mouse press at 1440, at the button's centre, checked to be the button). The frame is where the press left the page.

| | before (`03b998d9`) | after (`20c73622`) |
|---|---|---|
| 1 · the home card's link | `/residents/rei/` | `/residents/rei/#home` |
| 2 · brand → "The World" at 1440 | 0 px | 32 px (the links fold away at 390, as before) |
| 5 · "See how it works ↓", real touch at 390 | the Letters to 12 px from the top (`#letters`) | the same |
| 5 · the same, mouse at 1440 | the Letters to 12 px | the same |
| 5 · the cue | "SCROLL ↓", user-select auto, pointer-events auto, a touch lands on it | "scroll down ↓", user-select none, pointer-events none, a touch lands on the hero behind it; aria-hidden, no role or tab stop, its own style |

**Not reproduced, honestly labelled:** headless Chrome at 390×844 with touch emulation did not reproduce "Tapping See how it works ↓ didn't move the page". The tap scrolled to the Letters before the change too. At rest, the button's centre is at y 831 of 844, the bottom edge of this frame. On a real Android Chrome, whose toolbars shorten the visible height, it would sit at or under the fold or the bottom bar, which may matter; no real device was used. A held touch on the cue selected nothing in emulation either, so the text selection is not reproduced here. The fix makes it unselectable regardless.
