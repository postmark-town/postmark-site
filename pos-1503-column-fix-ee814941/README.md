# POS-1503 FIX pictures: the Pause line in the page's column (postmark-site#583, at `ee814941`)

These are the refreshed AFTER frames, taken only where the column fix changes what is drawn, plus one settled replacement. Each is the real **built** page (`dist-town` from `npm run build`) at `hotfix/5266-conversations-pause-pin-w52` **`ee8149419e64835a33c45fc131d225033648257d`**. The input is the same invented office as before.

| | |
|---|---|
| script | `provenance/pictures-fix.mjs`. It is `pictures.mjs` from `36f9a767` with the changes listed in its header: only these frames are shot, and each waits until it is **settled** (the same scroll and boxes on two reads 400 ms apart), with those bounds recorded in `facts.json`. |
| office | Invented, in the browser. `GET /api/world/conversations` answers three talking rooms and one notice; everything else is refused, and nothing is written. |
| input | Pin and "Pause updates" are pressed with real mouse events (CDP `Input.dispatchMouseEvent`) at the control's centre, after checking that the control is the element under that point. |
| renderer | Headless Chrome for Testing, through the capped heavy queue (2 GiB). Whole visible viewport: 1440×1000, and 390×844 (`mobile: true`). |

## The map (before, after)

| scene | 1440 | 390 |
|---|---|---|
| before · `train/2026-w52` `6f7f7a66` (unchanged target, reused) | [`36f9a767` before/1-lists-1440](https://github.com/postmark-town/postmark-site/blob/36f9a767aaf7d5d2d6bd149c3e6fc182bf3a16b8/pos-1503-conversations-pause-pin-a9355dff/before-6f7f7a66/1-lists-1440.png) | [`36f9a767` before/1-lists-390](https://github.com/postmark-town/postmark-site/blob/36f9a767aaf7d5d2d6bd149c3e6fc182bf3a16b8/pos-1503-conversations-pause-pin-a9355dff/before-6f7f7a66/1-lists-390.png) |
| after · lists, running line | **refreshed**: `after-ee814941/1-lists-1440.png` | reused, untouched by the fix: [`a9355dff` 1-lists-390](https://github.com/postmark-town/postmark-site/blob/36f9a767aaf7d5d2d6bd149c3e6fc182bf3a16b8/pos-1503-conversations-pause-pin-a9355dff/after-a9355dff/1-lists-390.png) |
| after · pinned | **refreshed**: `after-ee814941/2-pinned-1440.png` | **replaced, settled**: `after-ee814941/2-pinned-390.png` (`a9355dff`'s frame was a capture tear) |
| after · paused, sticky | **refreshed**: `after-ee814941/3-paused-1440.png` | reused, untouched: [`a9355dff` 3-paused-390](https://github.com/postmark-town/postmark-site/blob/36f9a767aaf7d5d2d6bd149c3e6fc182bf3a16b8/pos-1503-conversations-pause-pin-a9355dff/after-a9355dff/3-paused-390.png) |
| after · paused, notices changed | | reused, untouched: [`a9355dff` 4-paused-notices-390](https://github.com/postmark-town/postmark-site/blob/36f9a767aaf7d5d2d6bd149c3e6fc182bf3a16b8/pos-1503-conversations-pause-pin-a9355dff/after-a9355dff/4-paused-notices-390.png) |

The reused frames keep their own pin, `a9355dff`, and aren't relabelled.

**Why the phone frames are untouched.** At 390 the column fills the page's content box, so `margin: 0 auto` resolves to 0, and the paused band's `max(-0.6rem, …)` resolves to −0.6rem, exactly as before. `test/conversations-pause-column-browser.test.mjs` asserts that geometry at 390 on the built page: running, paused and stuck. It passes on `a9355dff`'s build and on this one.

## What the refreshed frames measure (`facts.json` → `bounds`, CSS px; the rooms' column is x 290 to 1150 at 1440)

- **`1-lists-1440`:** the running line spans x 290 to 1150, **exactly the column**. At `a9355dff` it began at x 45.
- **`2-pinned-1440`:** the running line is in the column (x 290 to 1150) above the Pinned box, and the card is x 290 to 1150.
- **`3-paused-1440`:** the sticky band, stuck at the top of the window (top 0), spans x 280 to 1160: **the column plus 0.6rem each side**. At `a9355dff` it was x 35 to 895.
- **`2-pinned-390`:** settled on its second read. The pinned card is y 98 to 798, its messages pane y 258 to 781 (scrolled 429 of 952, showing 523), and the last line y 668 to 780, **inside the pane and the card**. The card is whole.

## Limits

- The residents are invented and not in the build's roll, so they show with initials.
- The phone frames show the page's own round "↑" back-to-top button. The harness draws nothing on the page.
- On the torn frame: Truey measured containment in his source harness, which has no global CSS and no viewport meta. That remains his measurement. This replacement is the built page, settled, and its bounds are recorded. No Pin code was changed for it.
