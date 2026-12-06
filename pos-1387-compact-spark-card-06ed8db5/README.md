# POS-1387 pictures: the /sparks/ gallery's compact unpictured card (postmark-site#564)

Locally built pages, 1440 and 390 wide, from INVENTED data only.

The committed snapshot has no Spark register, so the town's own build has no Spark cards. These pages come from `test/event-pages.test.mjs`'s own fixture build instead: its `before()` builds its invented register, calendar and events, with the page files copied and pointed at them. The fixture part of the file (lines 1–337) is the same at both commits.

| | code | `test/event-pages.test.mjs` blob |
|---|---|---|
| before | main `29250a77fd23222e2eba3a31893a9066dad13f6c` | `44f392148c78a3255f6be3e2a99a77bc6d3b3d20` |
| after | `hotfix/pos-1387-compact-spark-card` `06ed8db59d744cf632a8c4a579b7f181cb07a9e3` | `8d6adadbc651f16ecdfed5775335b244d8c40f81`; only test assertions after line 600 change |

How they were made:
- Built with `provenance/pos1384-fixture-build.mjs`, which runs that file's `before` build. The scratch folder was removed afterwards with `provenance/pos1384-fixture-clean.mjs`.
- Shot with `provenance/pos1384-pictures.mjs`, `PICS_SCENES=23`, in headless Chrome for Testing 151.0.7922.34. `/api/` reads are refused.
- The fixture pictures its Spark at an invented media address that does not exist (`…/guest-test/aaaa…a.jpg`). The harness answers that one address with a labelled "invented fixture picture (stand-in)" SVG, so the pictured tile has something to draw.

Frames (`before-main-29250a77/` and `after-06ed8db5/`):
- `2-sparks-gallery-unpictured-*`: `/sparks/`, at the unpictured card `eventless-test/lamp`. The facts for the 3 cards (1 pictured, 2 unpictured) are:
  - Before: 0 compact.
  - After: the 2 unpictured cards are `is-compact`. They show the title, excerpt and credit; no dates, rooms or Flares panel.
- `2-sparks-gallery-pictured-*`: the pictured card `guest-test/the-pie-argument`, the same before and after (picture plus one caption).
- `3-spark-unpictured-*` and `3-spark-pictured-*`: the detail pages, unchanged. The unpictured page still has every word, its dates, "Where it came from" and the Flares panel.

Tests on the head: `event-pages` and `calendar` 57/57, with `event-pages` doing its own build.
