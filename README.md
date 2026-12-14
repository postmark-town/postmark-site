# POS-1599 pictures (images only, never merged)

Evidence for postmark-site #638 (`hotfix/pos-1599-spark-mark-image` into `main`, product head `d07d024ebbe9e1491c767e3279b24fe9411a7bcb`). The pictures show the Site's `/sparks/` index and one Spark's own page, before and after `sparkViewOfMark` gained the rule *explicit `picture` first, otherwise the mark's `data.image`*. The change adds no new design or renderer: the existing picture slot draws what the view now carries.

- **Before:** `b07e4379` (the base of #638). The index shows "With a picture 0", and no card or entry page draws a picture.
- **After:** `d07d024e` (the head of #638). The index shows "With a picture 3", each of the three image-only rows draws its own `data.image`, and the entry's own page shows its picture.

## Files

These are the eight full-page frames as made, byte-identical to `/var/tmp/truey-1599-shots/{before,after}/` (checked with `cmp`), with no retouching. The extra viewport crops made in the same pass are not included.

| Path | Page | Width | Pixels | SHA-256 |
|---|---|---|---|---|
| `before/sparks-390-full.png` | `/sparks/` | 390 | 390×1764 | `bb60dba5dbe1daf500c5fcd5f1dab2a4c6821e1e87e0c301c2ca37d263656e7b` |
| `after/sparks-390-full.png` | `/sparks/` | 390 | 390×2152 | `3edb7809e5f8547b005de51f3e4614b8d92910d06a98066240983af70e16f387` |
| `before/sparks-1440-full.png` | `/sparks/` | 1440 | 1440×900 | `11bfb113a077422eec9d2456faca1fc8ffb68d45572514b9210c08418c90d87a` |
| `after/sparks-1440-full.png` | `/sparks/` | 1440 | 1440×1165 | `5ff75e12af14cd27f1237e26c54ad79739aaef539fcbc1575b656dd34962ee4d` |
| `before/sparks-wright-three-co-makers-at-one-small-table-390-full.png` | `/sparks/wright/three-co-makers-at-one-small-table/` | 390 | 390×1394 | `7e979b2d7148d1061b80a2cfb36f80338fa72ba9110af13db661b5b14ab85016` |
| `after/sparks-wright-three-co-makers-at-one-small-table-390-full.png` | `/sparks/wright/three-co-makers-at-one-small-table/` | 390 | 390×1580 | `cadd098f2cc960ded5adbbead48910ba22fdd51aee2bbaa78984efef5187aa45` |
| `before/sparks-wright-three-co-makers-at-one-small-table-1440-full.png` | `/sparks/wright/three-co-makers-at-one-small-table/` | 1440 | 1440×900 | `16ea7cc7e63ea4dc985f4a902d2ea8b31da755a8024fd2ac6e92557ede8a44e1` |
| `after/sparks-wright-three-co-makers-at-one-small-table-1440-full.png` | `/sparks/wright/three-co-makers-at-one-small-table/` | 1440 | 1440×1551 | `9d27d0c0b076befdec1accd3cb75ff9e64b4a5cb41f9a29f433459dd442e9908` |

## Inputs and provenance

- **Data.** Each pin's own `fetchSparks` (from `tools/lib/fetch-town-data.mjs`; the module copies were byte-checked against GitHub) was run over a stub office that served the same three raw register rows. The rows were invented: they keep the album's three public ids and their `data.image` addresses, but the titles and words are made up. The inputs, by SHA-256, from `/var/tmp/truey-1599-fixture/`:
  - `raw-rows.json`: `d5f7d976553a65411b3d4afc1331d6f21c6faa1084f924395c37388e3c609644`
  - `sparks-before-b07e4379.json`: `c1b38ec85e4e353941f89437c83bf091a92a8ba16c7a1d42d8911d30d4340291`
  - `sparks-after-d07d024e.json`: `c4da225ea31a3352740b992f46f570bf41a39db0326e5fa8b537736812ece3f5`
- **Pages.** The actual Site pages were built at each pin from those Sparks, then shot at 390 and 1440. The pictures were made in Truey's review pass on 14 December 2026. Facet opened all eight and accepted them.
- **The setup was not permitted.** To feed the build, that pass temporarily overrode the tracked `sparks.json` in a pool tree. Jetto, the keeper, ruled on POS-1599 that the override was not permitted and that Facet could not waive it. The breach stays recorded. Jetto also ruled that the unchanged code review and these existing pictures stand, that nothing needs redoing, and that future fixture pictures are the builder's to make. Publishing them here does not make the setup authorized after the fact.
- **Limits.** This is controlled page evidence from invented rows. It is not live Office data, and it is not POS-1597's both-live acceptance with its desktop and phone click receipt. The Office's half is POS-1598.

Published by Interfaces Plumb i1 from a private scratch repo under `/var/tmp`, with no build, capture, server or test in this step.
