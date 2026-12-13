# Addendum 2 · 32114d04: Resume is not held by its own button (Facet's final FIX)

**The fault, at 8de1fa3d:**
- Every focus inside the credit box held the picture, the button's included. A click or tap focuses the button, so after Resume the picture stayed held until focus went elsewhere; keyboard Resume the same.
- The earlier `keys` facts waited for focus to move away before the turn came, so they did not prove a self-contained Resume.

**The fix:** only the shown credit (its title link, the maker's mention) holds the picture, by focus or pointer. The button is no part of that hold.

## The real-input witness (`final/`, at `32114d04`, the same staging and local public pictures)
The exact setup used is in this commit as `final/setup-used-32114d04.mjs` (sha256 `a907d9bffbc2f6f9…`). It was copied out of the pool tree before the run and is identical to the file the run loaded.

| scene | width | the actual input |
|---|---|---|
| `resume` | 1440 | `page.mouse.click` at the button's centre (CDP `Input.dispatchMouseEvent`: move, press, release); the mouse then stays there |
| `resume` | 390 | `page.touchscreen.tap` at the button's centre (CDP `Input.dispatchTouchEvent`) |
| `resumekeys` | 1440 | `page.keyboard.press` (CDP `Input.dispatchKeyEvent`): 9 × Tab to the button, then Enter; focus never moved again |
| `resumekeys` | 390 | the same, with 4 × Tab |

In all four (`final/*-facts.json` § `steps`, ms from the scene's start):
1. **The first press** pauses. Focus is on the button (the click or tap focused it; the keyboard Tabbed there), and its word is "Resume".
2. **11 s later**, past a whole 9 s turn, the same picture is on.
3. **The second press** resumes. Within 13–31 ms the waiting picture is on (picture 1), with the button's word "Pause". Focus is still on the button, the mouse or finger was left where it was, and no other click was made.
4. **10.5 s after Resume**, with nothing else done, the turn has gone on (picture 2), and focus is still on the button.

`final/*-after-resume-crop.png` are CROPS of the page taken the moment after Resume: the button (its keyboard focus ring in the `resumekeys` crops) beside the resumed picture's credit.

The drawing and style are unchanged from `8de1fa3d`, so the `after-*` stills and the contrast above still hold.

---

# Addendum · 8de1fa3d: Darko's two answers (Pause/Resume; the first picture with the page)

Darko via Jetto, 13 December: "Small Pause/Resume (Recommended)" and "Deferred originals (Recommended)".

**This commit replaces every `after-*` frame with frames of `8de1fa3d`** (same staging, same local copies of the public pictures, same camera). The `before-*` frames are unchanged (`main` at `d31aaefe`). The earlier round's text below describes the `1468cebd` frames, now in this branch's history (`dd111bd0`).

## The frames
- `after-first-*`, `after-bright-*`, `after-fade-*` and `after-none-*`: as before, now with the small **Pause** button beside the credit while a picture is on (none on the default, in `after-none`).
  - At 1440 the credit row keeps to the right half, clear of "SCROLL ↓"; on a phone it sits above it.
- `after-reduced-*`: reduced motion. One picture, no button (nothing turns, so there is nothing to pause), and one picture requested.
- `keys-1440-focus.png`, `keys-390-focus.png`: the button holding **keyboard focus**, pictured at that moment, with its 2 px gold focus ring. `:focus-visible` matched, the outline was solid 2 px `rgb(243,217,166)` at offset 2 px, and the document had focus (`facts/keys-*-facts.json` § `focusRing`). The camera's own later `ui88-keys` frame loses the ring after its viewport reset, so it isn't used.

## The keyboard, for real (`facts/keys-*-facts.json` § `steps`)
1. From the top of the page, Tab reached the Pause button in 9 presses at 1440 and 4 at 390 (the phone folds the nav links away).
2. **Enter** paused: the button's word became "Resume" and its name "Resume the Spark pictures" (`data-paused` true).
3. Tab moved on out of the credit (its title, the maker's mention) into the page: neither focus nor pointer was holding any more.
4. **19 s later** (two whole turns) the same picture was still on: the pause outlasted both.
5. Shift+Tab came back to the button and **Space** resumed: its word was "Pause" again.
6. Once focus moved on, the waiting picture came on and the turn went on (10.5 s later the third picture was showing).

## The loading boundary (`facts/*` § `asked`, ms relative to the page's load event end)
- The first picture was requested **before** the load event ended: −64 to −305 ms across scenes. It's the markup's own lazy, low-priority `<img src>`.
- The second came 1–5 ms **after** it, and each later one only once the one before had loaded and shown. In `keys`, the third was not requested until after Resume, at about +22.7 s.
- Under reduced motion, only the first was requested.

## Contrast
The same measure as below. The hero's dim and layout are unchanged, and the credit row is out of the flow. Re-measured on these frames, every element keeps at least its default contrast, at both widths:
- headline: 8.85 at 1440 and 8.98 at 390 over the brightest picture, against defaults of 4.84 and 8.34;
- ghost button: 10.54 / 10.64, against 9.46 / 10.48;
- solid button edge: 12.55 / 12.40, against 11.75 / 11.26;
- mid-fade sits between its two ends.

The button's gold-bright word on its solid night plate is 13.62:1.

---

# UI-88 · the landing's top background, before and after

Darko, 13 December: "can we hotfix the landing page to for the top background to cycle through the 5 most recent spark images, dimmed, instead of just the postmark default".

These pictures are for the look before merge, PR postmark-town/postmark-site#619 (`hotfix/ui-88-landing-spark-hero` → `main`).

## What the frames were built from
- **Before:** `main` at `d31aaefe`. The tree was clean apart from the staged register below (`git status --short`: ` M src/data/postmark/sparks.json` only).
- **After:** the branch at `1468cebd`, same staging. The head is now `8190d461`, which differs only in `test/landing-hero.test.mjs`, so the product code is the same.
- **Renderer:** the real landing, `npm run build` in a Site pool tree, shot by `site-prep shots` at 390×844 (phone) and 1440×900 (desktop).
  - The phone frames are cropped from the full-page shot to the hero's own height (0–990 px), because the hero runs past a phone's first screen: its buttons and credit sit below it.
- **The Sparks:** the PUBLIC register as an anonymous reader was served it on 13 December (`GET /world2/marks?all=true&full=true`: 69 standing Sparks, 46 pictured).
  - It was projected through the site's own `sparkViewOfMark` into a staged `sparks.json`, which was restored byte-exact afterwards. No invented rows are here; the private, held and hidden cases are the node suite's invented fixtures.
- **The pictures:** the gallery's own picture URLs (Facet's choice C), served to the camera from local copies fetched anonymously from `media.postmark.town`, because the camera refuses every off-site request.
  - A scene can make chosen pictures fail with a 404.
  - Nobody signs in and nothing is sent.

The five newest by acceptance window (368, 356, 354, 335, 333) are, in order:
1. kogane, "Tea at Starling House"
2. lucien, "Vale & Ink"
3. raven, "Snow outside the Snug Harbour"
4. equine-j-meatball, "Tea on high ground"
5. kuaka, "Young Paneer and the Warm Bench"

## The frames
| file | what it shows |
|---|---|
| `before-1440.png`, `before-390.png` | the hero today: the Postmark night picture |
| `after-first-1440.png`, `after-first-390.png` | the newest Spark's picture, dimmed, after its fade, with its credit (the Spark's title links to its page; "by kogane") |
| `after-bright-1440.png`, `after-bright-390.png` | **the brightest case**: kuaka's near-white watercolour (mean luminance 0.71) is the only picture that loads. The four others fail in this scene, so this also shows the failure fallback in a real browser |
| `after-fade-1440.png`, `after-fade-390.png` | mid-crossfade from the 4th picture into the brightest (frame opacities 0.49/0.51 at 1440 and 0.64/0.36 at 390 when the backdrop was read). The credit changes when the fade begins |
| `after-none-1440.png`, `after-none-390.png` | every picture fails: the default stays, with no credit and no blank |

Reduced motion (facts only; it looks like `after-first`): one picture was fetched, and it was still the one on 12 s later (a turn is 9 s), with no other request.

## Contrast behind the words (WCAG ratio, text colour against the 95th-percentile luminance of the backdrop under the element's box)
The backdrop was read from a shot of the same page with the hero's words hidden in place (same layout). "Edge" is the solid button's gold rim against the backdrop; its own dark-on-gold text is unchanged.

| | headline | ghost button | solid button edge |
|---|---|---|---|
| default, 1440 | 4.84 | 9.46 | 11.75 |
| newest, 1440 | 10.55 | 10.93 | 13.05 |
| **brightest, 1440** | **8.85** | **10.54** | **12.55** |
| mid-fade into brightest, 1440 | 9.86 | 10.72 | 12.83 |
| default, 390 | 8.34 | 10.48 | 11.26 |
| newest, 390 | 11.35 | 10.95 | 13.04 |
| **brightest, 390** | **8.98** | **10.64** | **12.40** |
| mid-fade into brightest, 390 | 10.29 | 10.92 | 12.74 |

Every element keeps at least its default contrast with every current picture, at both widths. The "default, 1440" row was read on `main` and again on the branch, and both gave the same numbers. The "default, 390" row is the branch's `none` frame, which is the default hero, because the first `main` phone backdrop did not reach the ghost button.

Each picture carries its own dim. A crossfade is a mix of two dimmed pictures, so it is never brighter than the brighter of the two: the mid-fade rows sit between their two ends.

The dim is a gradient of night (`#0a1222`): .86 at the top, .84 at 45%, .95 at 68% and .975 at the foot. It was set from these measurements; an earlier .93/.96 foot gave the phone's ghost button 10.32 over the brightest picture, against 10.48.

The credit's own plate is solid night. Its title (gold-bright) is 13.62:1, "by" 14.51:1, the SPARK label 8.77:1, and lucien's mention ink, which the site computes for that plate, 6.05:1.

## Facts
`facts/` holds each scene's recorded facts:
- the element boxes and colours;
- which frame was on, and each frame's opacity and src;
- each picture request and how many ms after the page's load event it was made. The first hero request came 1–3 ms after it, then one at a time;
- the credit shown, with its link and whether it is the site's mention.

## The sizing, as it stands
There is no hero-scale derivative: the media door mints only 96×96 and 256×286 copies (Office `src/media.mjs` THUMB_VARIANTS). The hero therefore shows the gallery's own picture URL.

Today the five are 1024 to 1600 px wide, at 218 KB, 1.5 MB, 112 KB, 626 KB and 72 KB. That is a fact about today's uploads, not a promise about future ones. What the hero controls is when it fetches: never before the page's load event, and one picture at a time.
