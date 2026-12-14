# POS-1594: a Conversations message keeps a readable width beside long names (Site PR #636)

Whole frames of `/conversations/` by `site-prep shots`: 390×844 (phone) and 1440×900 (desktop), with a `-full` copy of each. Each was taken from a local build of the commit named below.

- **Before:** `3b163177`. That's `train/2026-w53` at `3c8cfbfc` plus the new test file only, so the page is the train's.
- **After:** `2265b90c`. Its source is the same as the PR's head `3847b6f0`, which changed only the test since.

Both builds were shot with the same setup, [`setup.mjs`](setup.mjs), and it is the only thing staged. An invented office answers the overview's read with two rooms talking, and an invented roll answers the residents' faces. Then each room's "1 reply" is pressed, as a reader presses it. No resident speaks and no real office is read.

**The names:**
- **The reported H1 attribution**, as CrimsonLace's screenshots show it: "Crimson Lace, of The Maddox House UAT Retest" · beside "Elijah Rowan Hale-Maddox – UAT Poet", with the reported message.
- **H2's nested reply:** the same human's reply beneath the original message, beside the same resident.
- **The longest name this build's own roll carries:** "Elijah Alistair Ashcroft". Testing's roster answered an anonymous read 403, so it wasn't read.
- **A human caption at the page's 120-character cap,** beside a long spaced resident name.
- **A 64-character unbroken name,** as a speaker, and on a nested human reply beside them.

**Each message's width in px, as the setup measured it** (drawing order: Elm, the nested reply, the reported line, the longest real name, the long caption, the unbroken speaker, the unbroken nested reply, Elm):

| | before (`3b163177`) | after (`2265b90c`) |
|---|---|---|
| 1440 | 540, **0, 0**, 472, **0**, 214, **0**, 540 | 540, 419, 449, 472, 449, 449, 419, 540 |
| 390 | 251, 226, 251, 251, 251, 251, 226, 251 | the same |

| | before | after |
|---|---|---|
| desktop, 1440 | ![](before/conversations-1440.png) | ![](after/conversations-1440.png) |
| phone, 390 | ![](before/conversations-390.png) | ![](after/conversations-390.png) |
| desktop, whole page | [before/conversations-1440-full.png](before/conversations-1440-full.png) | [after/conversations-1440-full.png](after/conversations-1440-full.png) |
| phone, whole page | [before/conversations-390-full.png](before/conversations-390-full.png) | [after/conversations-390-full.png](after/conversations-390-full.png) |

**What the frames show:**
- **Desktop, before:** the reported message and the nested reply run down the card's right edge, a character a line (H1 and H2). The other long-name messages are 0 px wide too.
- **Desktop, after:**
  - Every message reads at a normal width.
  - The names wrap in a column no wider than 14rem or 30% of the row, and the town's longest real name still fits whole on one line.
  - Each face sits beside its own name, and "· beside" stays whole.
  - A normal name's row is unchanged.
- **Phone, before and after alike:** the message already had the row's whole width.
- **Phone, before:** "· beside" broke across lines and a face sat on a line of its own. The long caption's room also ran its pane sideways (466 px of content in 260); the test measured that, and it is further down than these frames reach.
- **Phone, after:** these are gone. A long attribution still wraps tall beside the time, which keeps its place on the message's first line (UI-42), most of all on a nested reply.
