# POS-1503 pictures: /conversations/ before and after the #569 carry (Pause updates, and Pin one conversation; postmark#5266)

These are the real **built** page at 1440 and 390, with **INVENTED data only**. The inputs are identical in both columns.

| | code (the page built at) | build |
|---|---|---|
| before | `train/2026-w52` `6f7f7a66faf1dd7153ae4719b0031b956664cdc0` | that commit's own `npm run build` (`dist-town`), checked out detached in the lane's pool tree |
| after | `hotfix/5266-conversations-pause-pin-w52` `a9355dff8b3f0b72ff92f170088042b0c1fd8a99` (the carrier: #569's `c8124b94` with week 52 merged in, plus the one seam fix) | the same, at that head |

- **Office:** invented, in the browser (`provenance/pictures.mjs`), and nothing else leaves the local server.
  - `GET /api/world/conversations` answers an invented town: three rooms talking at once (the Lantern Inn, the Mill Steps and the Quay; invented residents and lines, timed from the moment of the shot), and one invented notice, in the office's order. The shape is the one `test/conversations-pin.test.mjs` invents.
  - Every other `/api/` read gets a 404. Nobody is signed in, and nothing is written.
  - The page polls on its own every 7 s; a scene that changes the town waits for that real poll.
- **Input:** Pin and "Pause updates" are pressed with **real mouse events**: CDP `Input.dispatchMouseEvent`, pressed and released, at the control's centre, after checking that the control is the element under that point. The phone frames are a 390×844 mobile viewport (`mobile: true`), pressed with the mouse too.
- **Renderer:** headless Chrome for Testing, through the capped heavy queue (2 GiB). Each frame is the **whole visible viewport**.

## Scenes

- **`1-lists-*` (before and after):** the page as it loads, scrolled to just above "Happening now".
  - Before: the speaking box's end, then the rooms. There is no Pause and no Pin.
  - After: "Updating as the town talks." with **Pause updates**, and a **Pin** button on every room.
- **`2-pinned-*` (after):** the mouse on the Mill Steps' Pin. The **Pinned** box above "Happening now" holds the Mill Steps, whose button reads **Unpin**, and the other two rooms stay below.
- **`3-paused-*` (after):** the mouse on "Pause updates", then two rooms speak and the next real poll is held.
  - The line reads **"Paused. New talk in 2 conversations."** with **Resume**, and it sticks to the top of the window as the reader scrolls.
  - No room grew: `facts.json` shows 8 lines in each, the office's new lines are held.
- **`4-paused-notices-390` (after, phone):** still paused, the office adds a second notice. The line adds **"The notices have changed too."**, and the notices drawn stay at the one.

`facts.json` (per side) holds, for each frame:
- the Pause line's words, its button and `aria-pressed`, and whether it is sticky;
- the number of Pin buttons;
- the pinned and live rooms, the notices drawn, and each room's line count;
- the number of polls and every `/api/` request.

## Limits, and one observation

- The residents are invented and not in the build's roll, so they show as initials. The world-engine faces file is the build's own.
- **Observation, not changed by this carry.** At 1440, the Pause line sits at the page's left edge, not in the 860 px column the rooms use (`1-lists-1440`, `2-pinned-1440`, and `3-paused-1440` with the sticky line). The cause is #569's own rule `.convo .c-updates { margin: 0 0 1rem }`, which cancels the site's `main > * { max-width: 860px; margin-left: auto; margin-right: auto }` (global.css, unchanged since July). It is #569's CSS as accepted at `c8124b94`, read from the source; this carry didn't change it. It wasn't rendered at `c8124b94`. The page's own closing paragraph sits at the same left edge. At 390 the line is in the column.
- The phone frames show the page's own round "↑" back-to-top button. The harness draws nothing on the page.
