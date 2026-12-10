# Site584 FIX-1 pictures (appended): unreadable non-OK answers, and Truey's pending frame

This is an **append commit** on `pictures/site559-w52-carry-d0f11569`. Every earlier file stays as it was, at `b34539e56208d029a832a84350a89fd480a3f25c`. Those frames are pinned to the code they were built from, the carrier at **`d0f11569`**; their `README.md` and folders are unchanged.

## 1. Truey's pending frame, at `d0f11569` (`after-d0f11569-pending-truey/`)

- **`7-pending-390.png`** (sha256 `7c103a4a4eb624ebef04294f19c26c2de93f07cf1726eb20d3e0f48e7ffca8a9`): the cancel's "pending" line, "asking the office to cancel this event as **R Reader**…", with the host drawn as the mention.
- Made by Truey (the independent reviewer) at `d0f11569`, with the same fixture and with this branch's `pictures.mjs` holding the cancel's answer (`make-pending.mjs`, `pictures-pending.mjs`).
- Copied from `/var/tmp/t584-probe/` unchanged. The hash above matches the brief. `facts.json` is that run's own output (`pics3.out`).
- It fills the one gap the first set named: the cancel's "pending" line wasn't pictured. Facet opened it: the pending mention fits.

## 2. FIX-1 at `78a2e118b9eb0ea2305ca4d65a7d53f6018d072d` (`after-78a2e118/`)

- **The fix:** an answer whose body isn't the office's JSON is unsure **whatever its status**. A gateway's 502 or 504 is no longer said as "refused", and the unsure announcement now points to the page's real section.
- **How it was built:** `provenance/pictures-fix1.mjs`, which is `pictures.mjs` with the changes listed in its header. The office answers `announce` with an HTML **502** and `cancel-event` with an HTML **504**. The fixture build, the invented host and the input methods are as before; the build is the carrier at `78a2e118`.
- **Input:** mouse presses at checked centres, and `Input.insertText` for the words. Headless Chrome, capped heavy queue, whole viewport.

| scene | 1440 | 390 |
|---|---|---|
| words typed, Send, **502**: "the office answered, but its answer could not be read (502)", and **the words still in the box** | `8-announce-502-kept-1440.png` | `8-announce-502-kept-390.png` |
| the same moment on the phone, scrolled to the receipt: the revised guidance whole ("…look under **Announcements** for your words (labelled **From the host**)…") | (whole in the 1440 frame) | `8b-announce-502-guidance-390.png` |
| Cancel, Yes, **504**: unsure, the cancel's own guidance, the confirmation closed, Cancel offered again, and the host line **not** "This event is cancelled." | `9-cancel-504-unsure-1440.png` | `9-cancel-504-unsure-390.png` |
| the same page at RSVP: **the form still offered** (an unreadable answer closes nothing) | `9b-rsvp-still-open-1440.png` | `9b-rsvp-still-open-390.png` |

`facts.json` records, for each frame:
- the receipt's kind, title and text, and the draft;
- the confirmation and the Cancel button;
- the host line and the RSVP form;
- every `/api/` request (one `announce`, one `cancel-event`).

## Reused, unaffected by FIX-1 (pinned to `d0f11569`, at `b34539e5`)

`before-2ff23d03/*`, and `after-d0f11569/` scenes 1 (open), 2 (confirm), 3 (kept), 4 (cancelled, readable success) and 5 (sending). FIX-1 changes only how an unreadable answer is read, and the unsure announcement's words. Scene 6 (`6-unsure-kept-*`, an unreadable **200**) shows the **old** announcement guidance ("…look under From the host…"). It is superseded by `8b-announce-502-guidance-390` and `8-announce-502-kept-1440` above, and kept as it was.
