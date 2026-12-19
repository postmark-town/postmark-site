# POS-1620: at a phone's width the calendar opens at the reader's today

**Every event here is invented.** These are builder-owned fixtures: rig-keeper-test's December, each labelled invented in its invitation. They were staged by `records/stage-calendar.mjs` into one local build of pool tree site-4, then restored. It is the same December as `test/calendar-phone-browser.test.mjs`.

**The reader:**
- Their clock is fixed at **12:00 on Tuesday 15 December 2026 in Los Angeles** (20:00 UTC), through Playwright's `clock.setFixedTime`.
- Their zone is **America/Los_Angeles** (a CDP override), so their day is not the UTC day the page bakes.
- The office's `as_of` is 04:00 PST on the 15th.

The setup (`records/pos1620-shots-setup.mjs`) neither scrolls nor focuses anything: **each frame is where the page itself opens.** Frames are whole viewport screenshots taken with site-prep shots.

**Source commits:**
- **Before:** `train/2026-w53` at `74716ca6`, which the branch is cut from.
- **After:** branch `pos-1620-phone-calendar-opens-at-today` at `3a58c2c9`.

| frame | before (74716ca6) | after (3a58c2c9) |
|---|---|---|
| `calendar-390.png` (/calendar/, phone) | opens at the page's top. The list begins at 1 December ("An early December gathering (the 1st)"), a fortnight of past events before today. | **opens at today:** "Tue, Dec 15, 01:00 PM PST · Afternoon tea on the green" is the first line on the screen. The 14th's late supper and the past sit above; the 18th, 22nd and 28th follow. |
| `calendar-2026-12-390.png` (/calendar/2026-12/, phone) | the same: it opens at the top | the same as /calendar/: it opens at today's line |
| `calendar-2026-11-390.png` (November, phone) | opens at its top | **unchanged** (byte-identical): another month opens where it always did |
| `calendar-1440.png`, `calendar-2026-12-1440.png` (desk) | the grid, with today marked on the 15th | **unchanged** (byte-identical) |

**The records** (`records/<tag>-<page>-<size>.json`) give, for each frame:
- the page's scroll;
- whether the list is the view;
- the first list line on the screen;
- the grid's today;
- what has focus (nothing, in every frame);
- the zone line ("Times are in your time zone (PST).").

The day is the reader's: the late supper at 02:30 UTC on the 15th was the 14th's evening in Los Angeles, so it sits above today.
