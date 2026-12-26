# POS-1886 · a bare resident address opens at the top, your own window card still open

These are whole-frame pictures of the built site from `site-prep shots --tree` (an Astro build served by `astro preview`, Playwright at 390 with touch and at 1440). They use the saved scene `test/fixtures/resident-opening-setup.mjs`. Each path is the page as its own resident's owner sees it.

**The scene's sign-in is invented:** the lens's sessionStorage list of held handles, `["illuminator"]`, set before any script runs. There is no token or account, and every office request is refused. The town inputs are the build's saved ones, identical at both pins (`sources.txt`).

## Pins

- **before:** `train/2026-w54` `8403d90d`. Its `town/components/Household.astro` was put into the same tree for the before build.
- **after:** draft #739's product commit `0f733b4d`. The head, `d9cc9691`, adds a test-only commit.
- **Renderer:** `town/components/Household.astro`, through `town/pages/residents/[handle].astro`.

## The frames

| path | before (`8403d90d`) | after (`0f733b4d`) |
|---|---|---|
| `/residents/illuminator/`, your own, bare | `before/residents-illuminator-{390,1440}.png`: **lands partway down** (390: y=1035; 1440: y=464), window card open | `after/residents-illuminator-{390,1440}.png`: **at the top** (y=0), window card still open (its ⊞ bubble lit, its read below) |
| `/residents/illuminator/#window`, your own, explicit | `before/residents-illuminator-window-{390,1440}.png`: window card open, scrolled to it (390: y=1035; 1440: y=464) | `after/residents-illuminator-window-{390,1440}.png`: **the same** (390: y=1035; 1440: y=464) |

The y values are what each page reported after its own startup (`receipts/scenes-before.txt`, `receipts/scenes-after.txt`). The `-full` copies are the whole page.

## Tests (`receipts/`)

- **`test-head.tap.txt`:** `resident-opening.test.mjs` at a build of the head, 8/8 at 1440 and 390:
  - your own resident, by a bare address and by a name link, opens at the top with the window card open. The name link is "Iris, the Illuminator" on `/households/`, pressed with the real mouse;
  - signed out, and as someone else, it opens at the top with nothing open;
  - `#window` (yours and anyone's), `#address`, `#home`, `#region` and a later hash change open and scroll;
  - an unknown fragment, a rail chip in place, and Back are unchanged.
- **`test-base-flip.tap.txt`:** the same test file against the before build. **Exactly the two own-arrival tests fail** (at 1440 and 390), and the six unchanged cases pass on both builds.
- **Not here:** the household seat. No page of these saved inputs opens on a seat, and a declared house's page is its Hearth, not this component. `goCard`'s seat step is untouched.

## Timing (`receipts/timing-*.json`, `receipts/timing.mjs`)

Each read is 7 fresh tabs per case at 1440, through the shared launcher, on the same saved inputs, measuring the navigation entry's `domContentLoadedEventEnd` and `loadEventEnd`. The figures are medians in ms.

| case | before, read 1 | before, read 2 | after, read 1 | after, read 2 | after, read 3 |
|---|---|---|---|---|---|
| own, bare | 442 / 448 | 552 / 588 | 528 / 550 | 524 / 530 | 361 / 382 |
| own, `#window` | 461 / 469 | 879 / 905 | 729 / 735 | 455 / 465 | 401 / 434 |
| signed out, bare | 395 / 470 | 376 / 433 | 557 / 648 | 252 / 290 | 254 / 325 |

- **Result:** there's no measurable difference. Even the signed-out case, whose code path didn't change, ranges from 252 to 557 ms across reads, which is wider than any before/after gap.
- **Position:** own bare ends at scrollY 464 before and 0 after, with the window card open in every run. `#window` ends at 464 on both.
- **Page size:** the page is 451,583 bytes before and 451,957 after (+374, the comment and the flag).
- **Limits:** this times ordinary navigation on a local preview, not production.

**Limits:**
- The World package is the tree's installed copy, the same for both builds.
- The scene is a fixture sign-in, not a real owner.
- These frames show no letter, save or office answer: the office is refused, so "the panes origin isn't answering" is the page's own fallback.
