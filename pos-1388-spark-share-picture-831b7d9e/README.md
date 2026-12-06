# POS-1388 pictures: a Spark's page shares its own picture (postmark-site#565)

**LOCALLY BUILT.** The tags below were read from locally built HTML. No public preview service or debugger was used, so these are not scraper proof. A cache-refreshed debugger check belongs after publication.

The pages are built from INVENTED data. The committed snapshot has no Spark register, so they come from `test/event-pages.test.mjs`'s own fixture build: its `before()` builds its invented register. That file is the same blob, `44f392148c78a3255f6be3e2a99a77bc6d3b3d20`, at both commits.

| | code |
|---|---|
| before | main `29250a77fd23222e2eba3a31893a9066dad13f6c` |
| after | `hotfix/pos-1388-spark-share-picture` `831b7d9e5b233d9dd1d3a94b76e8c2881afc2589` |

The built tags, as read from each page's HTML:

| page | | `og:image` / `twitter:image` | `twitter:card` |
|---|---|---|---|
| `/sparks/guest-test/the-pie-argument/` (pictured) | before | `https://postmark.town/banner.png` | `summary_large_image` |
| | **after** | **`https://media.postmark.town/media/guest-test/aaaa…aaaa.jpg`** (its own picture, through `pictureOf`) | `summary_large_image` |
| `/sparks/eventless-test/lamp/` (unpictured) | before | `https://postmark.town/banner.png` | `summary_large_image` |
| | after | `https://postmark.town/banner.png` (the banner fallback stays) | `summary_large_image` |

How they were made:
- Built with `provenance/pos1384-fixture-build.mjs`; the scratch folder was removed afterwards with `provenance/pos1384-fixture-clean.mjs`.
- Shot with `provenance/pos1384-pictures.mjs`, `PICS_SCENES=23`, in headless Chrome for Testing 151.0.7922.34. `/api/` reads are refused.
- The fixture's picture address is invented and doesn't exist. The harness draws a labelled "invented fixture picture (stand-in)" SVG in its place on the page. The tag still names the fixture's own address.

Frames (`before-main-29250a77/` and `after-831b7d9e/`):
- `3-spark-pictured-*` and `3-spark-unpictured-*`: the two Spark pages. Their look is unchanged; only the head's tags change.
- `facts.json`: each page's `og:image`, `twitter:card`, `twitter:image` and `og:title`.

Tests on the head:
- `og-image`, `event-pages` and `calendar`: 77/77.
- The five tests that import `mail-routes`, which imports `og-image`: 76/76.
