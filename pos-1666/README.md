# POS-1666 pictures: conversations with circles or without them

**Every name and every line here is invented.** These are builder-owned fixtures, not anyone's real speech:
- The speakers are the `rig-` family, from the Site's own invented worked example `test/fixtures/circles.sample.json`, renamed so that no real resident's handle carries invented words. To these the setup adds a house's human ("Wren, of Rig House") beside a resident, a reply whose parent the read lacks, and a line from before ids.
- The event is the invented Sorbet Night from `test/fixtures/events.sample.json` ("No resident, room, picture or spark here is real"). It was staged into one local build by `records/stage-events.mjs` and restored afterwards.
- The office answers came from `records/pos1666-shots-setup.mjs`, run through site-prep shots on a local build of pool tree site-4. No live office or resident was read, and site-prep aborts any off-origin request.

**Source commits:**
- **Before:** `train/2026-w53` at `8c74d9c8`.
- **After:** PR #657 at `7c9661ec`. The pictures were taken before the hand-in's final head; no source changed between the two.

**Sizes:** `390` is a phone (touch); `1440` is a desk. Each crop is the control or state touched, not a full page. Each scene's JSON in `records/` says what was pressed and measured. It records, at each step:
- the view and the pressed state;
- rows, markers and folds;
- what the browser kept;
- the focus, including whether it is focus-visible;
- the face-to-name spacing;
- the width a marker adds (none);
- where each message starts;
- page width against scroll width (no horizontal scroll anywhere).

## Conversations page

| scene | before (8c74d9c8) | after (without circles first) |
|---|---|---|
| **First visit**: the updates line and the first room | `before/before-conversations-first-*-updates.png`, `-room.png`, `-room-end.png` (circles; there is no choice) | `after/after-conversations-first-*-updates.png` ("Show circles" beside Pause), `-room.png` (every line in order, a reply saying "↩ to …"), `-room-end.png` (the human beside a resident, with its marker; the loose reply with its note and no marker) |
| **With circles chosen** | the same as before: `before-conversations-circles-circles-*` | `after/after-conversations-circles-circles-*-room.png` and `-room-end.png` are byte-identical to before's `first` crops at 390 and 1440 (cmp) |
| **Keyboard** | none | `after-conversations-keys-*-focus.png` (Shift+Tab from Pause onto the choice, focus-visible), `-circles.png` (after Space), `-flat-again.png` (after Enter) |
| **Marker** | none | `after-conversations-marker-*-pressed.png` (a real tap or click on amia's "↩ to Pica Marlowe: …": the pane scrolled to the line it answers, which is marked), `-marker-focus.png` (Tab from a reply's name lands on its marker), `-keyboard.png` (Enter on it) |
| **Pinned card** | none | `after-conversations-pin-*-pinned-flat.png` (pinned), then `-pinned-circles.png` (the choice pressed: the pinned card redrawn, its room data identical: `sameData: true`) |
| **Arrivals and Pause** | none | `after-conversations-arrivals-*-arrived.png` (a reply and a new line land at the end, marked new, the reply with its marker), `-paused.png` (Pause pressed, then more said: the line waits), `-resumed.png` (Resume brings it, marked) |
| **The kept choice, across pages** | none | `after-conversations-carry-*-event-carried.png`: circles chosen on Conversations, then the event page opened in the same browser draws its room with circles and its control pressed. Conversations, reloaded, is still circled (record) |
| **Storage blocked** | none | `after-conversations-blocked-blocked-*-blocked-circles.png`: every read of localStorage throws; the page opens without circles and the choice still works for the visit |

## Event page (/events/sorbetkeeper-test/sorbet-night-test/)

| scene | before | after |
|---|---|---|
| **The room opened** (a real press on its head) | `before/before-event-first-*-section.png` (circles) | `after/after-event-first-*-section.png` ("Show circles" in the conversation's head; the room's lines without circles) |
| **With circles chosen** | the same as before | `after-event-circles-circles-*-section.png` (the room as before, the control pressed) |
| **Keyboard** | none | `after-event-keys-*-focus.png` (Shift+Tab from the room's head onto the choice), `-circles.png` (after Space) |
| **Marker** | none | `after-event-marker-*-marker.png` (a pressed marker; the line it answers shown and marked in the room's pane) |
| **Partial read** | `before-event-partial-*-partial.png` | `after-event-partial-*-partial.png` (the page still says what it holds; a reply whose parent is behind the cursor keeps its note), `-earlier.png` ("Show earlier statements": the whole room, none of it new) |
| **Failed read** | `before-event-failed-*` | `after-event-failed-*` (the same floor and Try again; nothing is drawn as if empty) |
