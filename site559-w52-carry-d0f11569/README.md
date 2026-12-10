# Site559 carry pictures: the host's own section on an event page (postmark#5192), week-52 target and carrier

These are the real event page, built locally at 1440 and 390 with **INVENTED data only**.

| | code (the page built at) |
|---|---|
| before | `train/2026-w52` `2ff23d0325652e2b4331efd0ce7a79cccd3dd7ee` (the target: no host section) |
| after | `hotfix/5192-host-cancel-w52` `d0f1156946ed2536e26b6bc6dcd46af35b1f82a3` (the carrier: #559's `31723f18` merged into week 52, plus the host mention, the RSVP-pin bound and the section's padding) |

- **Pages:** `provenance/fixture-build.mjs`, the same for both sides. It is `test/event-pages.test.mjs`'s own `before` build at each commit: the event pages are compiled from that commit's own page, layout and scripts, with the test's invented calendar.
  - One addition: the build's resident roll is the real roll **plus one invented resident, `readerkeeper-test`** (shown as "Reader", household "Lamp House (invented)"), the host of the fixture's reading. The host then has a public face, and the page's mention can be drawn without any real resident.
  - It is a Vite `load` hook (enforce "pre") on the roll's file, so no page code or tracked file changes. A plain alias was tried first and passed by, because Astro's own path alias resolves first.
- **Office:** invented, in the browser (`provenance/pictures.mjs`); nothing else leaves the local server.
  - `/api/me` returns the host's household, readerkeeper-test.
  - The one-event read returns the reading (announced), cancelled once the act lands.
  - `cancel-event` gets a readable invented receipt.
  - `announce` is **held** for the "sending" frame, then answered with a 200 whose body isn't JSON.
  - The signed-in reader is an invented token in the browser's storage. No resident act and no real key.
- **Input** (each frame's is in `facts.json`):
  - "Cancel this event", "Yes, cancel it" and "Send to the guests": a **real mouse press** (CDP `Input.dispatchMouseEvent`) at the control's centre, after checking that the control is under that point.
  - "Keep it": the **keyboard**. The page puts focus on it after the Cancel press, then a real Enter key event (CDP `Input.dispatchKeyEvent`) presses it.
  - The announcement's words: CDP `Input.insertText` into the textarea, focused by a mouse press on it.
- **Renderer:** headless Chrome for Testing, through the capped heavy queue (2 GiB). Each frame is the whole visible viewport, scrolled to the host section; the before frames are scrolled to just above Announcements, where it would be.

## Frames

| scene | 1440 | 390 |
|---|---|---|
| **before** · signed in as the host's household: no host section, only the RSVP form | `before-2ff23d03/0-signed-in-host-1440.png` | `…-390.png` |
| 1 open: "You're hosting this", the open line naming the host as **the mention** ("R Reader"), the word to the guests, Cancel | `after-d0f11569/1-open-1440.png` | `…-390.png` |
| 2 confirm (mouse on Cancel): "Cancel it for everyone?…", Yes and Keep it; **focus on Keep it**; nothing sent | `2-confirm-1440.png` | `…-390.png` |
| 3 kept (Enter on Keep it): the confirmation closed, **focus back on Cancel this event**; nothing sent | `3-kept-1440.png` | |
| 5 sending (words typed, mouse on Send, the answer held): "asking the office to announce this as **R Reader**…" | `5-sending-1440.png` | |
| 6 unsure, draft kept (the held answer lands unreadable): "the office answered, but its answer could not be read", the announce act's own guidance, **the words still in the box** | `6-unsure-kept-1440.png` | `…-390.png` |
| 4 cancelled (mouse on Cancel, then Yes): the office's receipt, "This event is cancelled.", and the RSVP form given way to "Cancelled: there is nothing to RSVP to." | `4-cancelled-1440.png` | `…-390.png` |

`facts.json` (per side) records, for each frame:
- the host section's line and receipt title node by node (where the mention span is), the confirmation, the focused control and the draft;
- the RSVP form and its lines;
- every `/api/` request, with each POST's body: the one `announce` and the one `cancel-event`, and none before Yes.

## Limits

- The cancel's **"pending"** line isn't pictured: the invented office answers the cancel at once. It is drawn by the same call as "sending", which is pictured, and `test/event-host.test.mjs` pins both.
- The host is an invented resident added to the build's roll for these pictures. On the real town, the host is whoever the office names, drawn from the build's public faces.
- These aren't the author's three original UI pictures; those were inspected, not re-used.
