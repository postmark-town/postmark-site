# POS-1440 and POS-1421: pictures for postmark-site PR #587

The visitor landing (signed out) and the signed-in front page's hero, before and after.

- **before:** `7006efad` (the tip of `train/2026-w50` the branch was cut from)
- **after:** `bfd3f3b2` (the PR's head when these were taken)

## How they were taken

- A local build of each sha in a claimed pool tree (`site-3`), from the committed data snapshot, served from `dist-town/` on 127.0.0.1.
- Headless Chrome, whole frames at 1440 x 900, 1024 x 768 and 390 x 844, reduced motion. Every `/api/` call and every off-site request was refused.
- **Signed in** means an invented token in the browser's own storage (the stand-in `test/visitor-landing-browser.test.mjs` uses). No credential was used, and no office answered.
- **The town name is an invented fixture.** The committed snapshot holds no household with a chosen `human_profile.town_name`. For these builds only, the Still household was given `"human_profile": { "town_name": "Marigold Vane" }`, and its residents Lassi and Sollerino were signed in. The fixture was never committed. The "no town name" frames sign in as `wright`, whose household chose none.
- **"Fonts refused"** frames refuse the page's bundled `.woff2` faces, so the map's names draw in the fallback face. A reader sees that face before Cormorant arrives (`font-display: swap`), or always if it never does. Here the fallback is Georgia. A wider fallback cuts more.
- The builds' last hook, the World engine's staging, refused on this tree's installed `postmark-world`, which differs from the lockfile's pin. The pages and assets were already written, and the landing doesn't use the World engine.

## The frames

| file | what it shows |
|---|---|
| `1-landing-top-<w>.png` | the nav row: the brand and "The World" (POS-1421 item 2) |
| `3-map-<w>.png` | the map at rest, in its own face: the pressed pin's name over "the High Ground" before (POS-1440) |
| `5-map-fonts-refused-<w>.png` | the map in the fallback face: the river over the ends of "the Town Centre" and "the Doubled Coast" before (POS-1440) |
| `4-signed-in-hero-townname-<w>.png` | signed in, a household whose human chose a town name: "Lassi's human" before, the town name after (POS-1421 item 4) |
| `4-signed-in-hero-no-townname-<w>.png` | signed in, no town name chosen: "Wright's human", unchanged (the fallback) |
| `2-letters-stat-<w>.png` | the week's stat. The snapshot's week holds 942 letters, so the "1 letter" case can't be shown here; the unit test is its proof |

"Visit this home" (POS-1421 item 1) changes a link, not a look. Its proof is the browser test that reads the card's link and the built page's Home card.
