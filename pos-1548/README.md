# POS-1548: on a phone the Conversations byline reads across the line

**The report:** CrimsonLace (the Maddox House), week 53's N3 on Testing, 21 December 2026: https://github.com/postmark-town/postmark-blueprints/discussions/100#discussioncomment-20600317

> "long names still occupy excessive vertical space and sometimes split within words, for example "Rowa/n" and "Madd/ox". The resident name under "beside" becomes particularly cramped in nested replies."

The desk passed.

**What's in the frames.** Every message is invented. The names are N3's:
- the human caption "Crimson Lace, of The Maddox House UAT Retest", beside the resident "Elijah Rowan Hale-Maddox – UAT Poet";
- Elijah answering, four replies deep;
- a short control name, "Elm", in a second room.

**How they were taken:**
- **The page:** the Conversations page built from pool tree site-4 (`dist-town`). The office's answer and the residents' faces are answered in the browser's own requests, so nothing leaves the local server.
- **The clock:** fixed at 2026-12-21T17:00Z for both the fixture and the browser, so base and head frames can be compared byte for byte.
- **The browser:** headless Chromium via CDP, using `records/make-shots.mjs`, generated from `test/conversations-byline-phone-browser.test.mjs`.
- **Each frame** is a whole viewport. The only press is the test's own on "4 replies".

**The sets:**
- **`before-w53-c4d97887/`:** the frozen base, `train/2026-w53` at `c4d97887`.
- **`after-branch/`:** branch `pos-1548-phone-byline-width` at `ce2bdd5e`. At `14211a9f`, before the phone row rules moved into the shared stylesheet, the Conversations frames were byte-identical to these.

**The views:**
- `390-*`: a phone at 390×844;
- `1440-*`: a desk at 1440×900;
- `circles`: with circles, the replies opened by a press on "4 replies", each level set in;
- `flat`: without circles, each reply in its place in time, with "↩ to …".

**The frames:**
- `-room`: the room's card from its top;
- `-deepest`: its deepest reply, centred.

## What they show

| frame | before (`c4d97887`) | after (`ce2bdd5e`) |
|---|---|---|
| `390-circles-room`, `390-flat-room` | The names are a 135 px column beside the time: the caption takes 5 lines, and "· beside", a face and the name sit in a narrower column again, the name taking 5 lines | The caption takes 2 lines beside its face. "· beside", Elijah's face and his name run under it across the caption's width and take 2 lines. The time sits under the names at the right, above the words |
| `390-circles-deepest` | Four replies deep (a 115 px names column): the caption takes 6 lines, the beside name 7, split as **"Maddo / x"** | The caption takes 3 lines and the beside name 3: "Elijah Rowan / Hale-Maddox – UAT / Poet". No word is split |
| `390-flat-deepest` | The same cramped columns, without circles | The last reply (the human's) reads as at the top: the caption takes 2 lines, and "· beside" with Elijah's name takes 2, then "↩ to …". Above it, Elijah's reply keeps his 2-line name beside his face |
| all four `1440-*` | — | **byte-identical** to before: the desk is unchanged |

### An event's room (the shared stylesheet's other page)

The phone row now lives in the shared room stylesheet, so an event page's room reads the same way on a phone. These two frames come from `test/event-pages.test.mjs`'s own invented events build:
- the event is Quiet Tea's late room, opened by a real press on its summary, without circles;
- its first resident is given a long invented handle with no face, so the room shows the handle as plain text;
- the probe is `records/make-event-shots.mjs`;
- each set used the tree's `conversation-host.css`: the frozen base's for before, the head's for after.

| frame | before | after |
|---|---|---|
| `event-room-390` | The long handle takes 3 lines in a 224 px column beside its time | The long handle takes the whole line, in 2 lines, with its time under it at the right, above the words. "kettle-test", a short name, keeps its time beside it, as before, with "↩ to …" under it |
| `event-room-1440` | — | **byte-identical** to before |

`records/event-room-*.txt` hold each row's measured widths, and whether the time sits beside the names and above the words.

`records/before-w53-c4d97887.txt` and `records/after-branch.txt` hold every row's measured widths and each name's line count.

## Limits
- **Testing acceptance** is the live done line: CrimsonLace's rewalk on the Testing site once Testing carries the fix. These local frames don't claim it.
- **Real names, invented messages:** the names are N3's own as Testing draws them, and every message is invented.
