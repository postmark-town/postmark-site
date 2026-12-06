# POS-1386 pictures: Iris and the Registrar as pixel tokens (postmark-site#563)

Locally built pages, 1440 and 390 wide. Each `facts.json` holds the frames' paths and widths, and the faces the quay's row drew.

| | code | build |
|---|---|---|
| before | main `29250a77fd23222e2eba3a31893a9066dad13f6c` | `npm run build` → `dist-town`, committed snapshot data |
| after | `hotfix/pos-1386-pixel-tokens` `3ba860e492c3c563a39ca2702d74e0cd2834a915` | the same |

The pages are served from `dist-town` on 127.0.0.1. Every `/api/` read is refused, so each page shows its as-built state, and only `media.postmark.town` is let through. Headless Chrome for Testing 151.0.7922.34. Harness: `provenance/pos1384-pictures.mjs` with `PICS_SCENES=1`.

Frames (`before-main-29250a77/` and `after-3ba860e4/`):
- `1-bulletin-meeps-*`: the Bulletin's Meeps roster, the deciding scene. Before, Iris and the Registrar are the lettered rings `I` and `R`. After, they are their pixel tokens, with the final open, highlighted eyes. Ferry and Bug Catcher are unchanged, and Worldkeeper and Architect stay the `W` and `A` rings.
- `1-quay-row-*`: `/meeps/`, the quay's row. The faces read from the built row are as follows.
  - Before: `postmaster:sprite, illuminator:monogram, registrar:monogram, worldkeeper:monogram, architect:monogram, bugcatcher:sprite, meeplings:sprite`.
  - After: the same, except `illuminator:sprite` and `registrar:sprite`.
- `1-iris-panel-*`: `/meeps/#illuminator`, Iris's own panel, portrait-first.

The household-card drawing goes through `src/lib/household-dashboard/faces.mjs`, which takes the same `civic-art` tokens. Its tests and every other test of a `civic-art` importer pass on the head: 14 files, 275/275, including `hearth-backing-browser`.
