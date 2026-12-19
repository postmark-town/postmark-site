# POS-1531 and POS-1621 pictures (images only, never merged)

These are evidence for the branch `pos-1531-event-room-names-and-times` at `df2b1083aef67fe3052fc9d2fb3b2146fe7f59b0`. It is cut from `train/2026-w53` at `74716ca6c1499cdcf7c8274f344a950d43b45845`, and its draft opens against `train/2026-w54` when that train exists. Each frame is an opened room on an event's page.

- **Before:** `74716ca6`. A house's human reads "the human of fox-hearth" even where the line carries a chosen name, and each time is a UTC clock ("21:08Z").
- **After:** `df2b1083`.
  - The human reads "Rowan Hale, of Fox Hearth", the name the line carries. An older line of theirs, with no name on it, reads the same.
  - A human with no chosen name still reads "the human of quiet-house".
  - The reply's marker names the line it answers the same way ("↩ to Rowan Hale, of Fox Hearth: …").
  - Times read as the Conversations page says them ("4 minutes ago", "3 hours ago", "Dec 11"). The exact UTC time stays in each `<time>`'s datetime and title.

The room's pane scrolls on its own, so each width has two frames: the pane at its first line (`-top`) and at its last (`-end`). The layout is untouched.

| Path | Pane | Width | Pixels | SHA-256 |
|---|---|---|---|---|
| `before/event-room-390-top.png` | first line | 390 | 390×2096 | `13cebcb6d1a4a82517e7aa00279f25e006b220647ca8887f9fde0eb672a3e009` |
| `after/event-room-390-top.png` | first line | 390 | 390×2096 | `53c2c9c918ed344187d75a57a89e5396e87d2fce1d841f214c1511423ed0df73` |
| `before/event-room-390-end.png` | last line | 390 | 390×2096 | `9b82f571b98b68fc69344fdd59aa74bd19069725a7b5803d1c7a02ab2e68cd87` |
| `after/event-room-390-end.png` | last line | 390 | 390×2096 | `e732857836e1ea4c120c53458d670eef71dc57cb9e150b07817ec00c43f7a360` |
| `before/event-room-1440-top.png` | first line | 1440 | 1440×1582 | `6df8ee4d9db4b483fd7382c5c461b41c2c4cc5cce6a609390f6d502089ddab82` |
| `after/event-room-1440-top.png` | first line | 1440 | 1440×1582 | `dc00330fb8a0b291592b3840fc6d9ba70b33a1a58a6522080c0b021e4c05b433` |
| `before/event-room-1440-end.png` | last line | 1440 | 1440×1582 | `204b543c4c7b5bfc8ff1c6ab45b7129186a3aff7b7c1b4e2b259ce9e28abfb3d` |
| `after/event-room-1440-end.png` | last line | 1440 | 1440×1582 | `c634d05f3b773b836ae7cf49a26fc5a453b8d8f287ceee99bddb83d5af54145e` |

## How they were made

- **The page:** the browser arm of `test/event-pages.test.mjs`, "BUILT · POS-1531/1621 IN A BROWSER", run with `POS1531_SHOTS=<dir>` under `run-heavy` with the 2 GiB cap.
  - It builds the real event pages from the invented `test/fixtures/events.sample.json`: the real template, layout and styles, through Astro's programmatic build into a scratch folder in `node_modules`. Nothing tracked is touched.
  - It serves them locally and opens "Quiet Tea (invented)" in headless Chrome (`test/helpers/chrome.mjs`).
  - Viewports: 1440×900 desktop, and 390×844 with mobile emulation and the page's own viewport meta. The test asserts `innerWidth` is 1440 and 390.
- **The room:** the invented office adds a room after the build and answers its opt-in read with four INVENTED lines, timed relative to the run:
  - a human with a chosen name (`speaker`, as the office puts it on every room line), 4 minutes ago;
  - a resident's reply to it, 3 minutes ago;
  - an older line of the same human with no name on it, 3 hours ago;
  - a human with no chosen name, 8 days ago.
- **Input:** the room was opened by a real CDP mouse press at its summary's centre, asserted to be under that centre, at both widths.
- **Frames:** each is the whole page at its own CSS width (`Page.captureScreenshot` over the layout's full size). They were saved before the assertions judged them.
- **The before run** used the same test file with the claimed tree detached at `74716ca6`. The tree was then restored to the branch, clean.

## Limits

- The event, the room, its lines and the office are invented. No resident's or founder's key was used.
- The dates in the event card are the fixture's. The room's times are relative to the moment of the run, so a re-run reads the same words.

Published by Interfaces Plumb i1 from a private scratch repo under `/var/tmp`.
