# Site561 carry pictures (week 52): the host moves an event to another time (postmark#5192)

These show the real event page, built locally at 1440 and 390 wide, with **invented data only**.

| | code (the page built at) |
|---|---|
| before | `train/2026-w52` `ad2c69d9d30e9cee0f6d7e932be40122b68a3cd1`: #584 merged, so the host section has no Move control |
| after | `carry/site-561-move-w52` `14ba725e9a86d6101e3fe36e9606946cb559fc17`: #561's Move, carried on top of #584 |

- **Pages:** `provenance/fixture-build.mjs`, the same for both sides.
  - It is Facet's fixture build from `pictures/site559-w52-carry-d0f11569`, changed only for Windows paths. That build is `test/event-pages.test.mjs`'s own `before` build at each commit.
  - The resident roll is the real roll plus one invented host, `readerkeeper-test` ("Reader"), added through a Vite `load` hook. No tracked file changes.
- **Office:** invented in the browser (`provenance/pictures-move.mjs`). Nothing else leaves the local server.
  - `/api/me` returns the host's household.
  - The one-event read returns the baked reading.
  - The first `host` with `event:` (the move) is held for the "moving" frame, then answered with an HTML 502. The second gets a readable invented receipt.
  - The token is invented, in the browser's own storage.
- **Input:** "Move it" is a real mouse press (CDP `Input.dispatchMouseEvent`) at the button's checked centre.
  - The new time, a week after the run at the same clock time, is set by script on the `datetime-local` field (its value plus an `input` event). A `datetime-local` field takes no reliable typed text over CDP.
  - Each frame's input and the page's state are in `facts.json`, including every POST body.
- **Renderer:** headless Chrome on Windows, from `CHROME_BIN`, through the pool's heavy queue (`run-heavy.mjs`). Each frame is the whole viewport.

| scene | 1440 | 390 |
|---|---|---|
| **before** · the section open: the word to the guests, then Cancel | `before-ad2c69d9/0-open-1440.png` | `…-390.png` |
| 1 open · the word to the guests, then **Or move it to another time** (prefilled with the event's start), the hint, **Move it**, then Cancel | `after-14ba725e/1-open-1440.png` | `…-390.png` |
| 11 moving · a new time, mouse on Move it, the answer held: "asking the office to move this event as **Reader**…" (the mention) | `11-moving-1440.png` | `…-390.png` |
| 12 unsure · the held answer lands as an HTML 502: "…could not be read (502)", then the move's own words, "the office may or may not have moved it…" | `12-move-unsure-1440.png` | `…-390.png` |
| 13 moved · Move it again, a readable receipt: "moved", the receipt, and "The office has it now, and it tells your guests…" | `13-moved-1440.png` | `…-390.png` |

**Limits:**
- The fixture reading's baked time is in November, so the prefilled field shows that date. The gate reads the event's phase, which is "announced".
- The host is an invented resident.
- These are not the author's own pictures.
