# POS-1666 FIX round: a room the office adds after the build brings the view choice

**Every name, room and line here is invented.** These are builder-owned fixtures: the invented events fixture (`test/fixtures/events.sample.json`) staged for one local build and then restored, with `rig-` speakers. The setup is `records/pos1666-shots-setup.mjs`, scene `late`.

**Source commits:**
- **Before:** the reviewed head `7c9661ec`.
- **After:** `7f53a68a`.

**The events:**
- **Quiet Tea** (`/events/teakeeper-test/quiet-tea-test/`): its build baked no room (known none).
- **Lost Read** (`/events/lostkeeper-test/lost-read-test/`): its read failed at the build (unknown).

In both, the page's own refresh read (`/api/calendar/<host>/<slug>`) answers with one room, The Late Kettle (`t1792000000000-latecomer-test`). The room is opened by a real press on its head (a tap at 390, a click at 1440).

**What the frames show:**

| | first view (nothing kept) | circles kept |
|---|---|---|
| **before, 7c9661ec** | `before/before-<event>-late-<size>-late-flat.png`: the late room is drawn without circles, and **there is no choice**. | `before/before-<event>-late-circles-<size>-late-circles.png`: circled, and **no choice to leave circles**. |
| **after, 7f53a68a** | `after/after-<event>-late-<size>-late-flat.png`: "Show circles" in the head, then `-late-circles.png` after a real press. | `after/after-<event>-late-circles-<size>-late-circles.png`: pressed, then `-late-flat.png` after a real press. |

Here `<event>` is `quiet-tea` or `lost-read`, and `<size>` is `390` or `1440`. In each record (`records/*.json`):
- `toggles` lists every `data-view-toggle` on the page, each with whether it is shown and pressed: exactly one, shown, after; none before.
- `toggle.onIt` says the real press landed on the control.
- The steps give the room's view before and after the press, with no horizontal scroll.
