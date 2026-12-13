# UI-83: the landing's section 02 ends with a link to the whole World (postmark-site #615, hotfix into main)

**PREVIEW of a local build, not production.** The site's camera (`site-prep shots --tree --setup`: local build, `astro preview`, Playwright at 390 with touch and at 1440), run inside run-heavy under the 2 GiB, no-swap scope, one heavy phase at a time with Plumb i1. The page is the real signed-out front page. No token is seeded, and every `/api/` call is answered "signed out" (`provenance/setup.mjs`), so the build's visitor landing shows (`signedOut: true`, `landingShown: true` in the facts). Its content is the build's committed data snapshot, so the count here is **91**. The live page read 265 the same morning, so the number differs and the place and words are the same. No fixture was needed or added.

| set | code, as the shoot recorded it (`git status --short` empty, then `git rev-parse --short HEAD`, in the same command, immediately before each build) |
|---|---|
| `before/` | site `main` @ `c23649025` (05:44:03–05:45:25Z, 13 December) |
| `after/` | `hotfix/ui-83-section-02-world-link` @ `343bd65d4` (05:45:25–05:46:43Z) |

**The frames.** The viewport at each width, scrolled (instantly, since the landing scrolls smoothly for a visitor) so the end of section 02 (`section#homes.chapter`: "02 · Your parcel and marks") sits at the frame's bottom (`sectionEndInFrame: true`). The facts read the frame as it was taken.

| | before | after |
|---|---|---|
| section 02's links | `/residents/rei/`, `/residents/rei/#home` (the home's card) | the same, then **`/world/`** |
| the World link | none | "see the full World of **91** households" (arrow hidden from its name), IBM Plex Mono 12 px, gold `rgb(232, 196, 139)`: the section's own `.go` style, as "visit this home →" |
| section 01's household figure | 91 | 91 (the same number in both places) |
| where | | 1440: its own line under the map, 28 px below the atlas, box 176,769 277×15. 390: under the map (which follows the card on a phone), box 16,751 277×15. In frame at both widths. |
| sideways scroll | none | none |

The link's box is in frame and visible (this kit's `inFrame` checks a box with a real width and height inside the viewport). On the phone it sits clear of the page's fixed "↑" button.

**What these frames are not.** They show the place and the words. That it is reached and works is the browser test (`test/visitor-landing-browser.test.mjs`, UI-83). At 375 (touch) and 1440 against this after build, the link is shown, last in section 02 and after the atlas, with section 01's number. The page has no sideways scroll. Tab reaches the link from the home's link, and Enter opens `/world/`, as does a real touch (375) or mouse press (1440). Run in the same heavy phase: 47/47, 0 skipped. The no-number case (an unread count) is pinned by the pure suite; this build's count is read, so no frame shows it.

**Falsifiers** (`provenance/falsify.mjs`): this head's `test/visitor-landing.test.mjs` goes red against `main` (no link) and against this head with one fault each: the link to `/households/`, a literal `265`, and `households ?? 0` in place of the guard. The unmutated head passes 32/32.
