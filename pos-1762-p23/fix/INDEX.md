# POS-1762 · the own-review FIX: before (ac83) and after (26e01bbe)

These are source-harness pictures, as in `../INDEX.md`: the page's own source, an invented office and invented households, in headless Chrome at 1440×900 (mouse) and 390×844 (touch emulation). They are not the built site, a real Android phone or Testing.

The tests in this folder set the page's stylesheet, viewport and site-like `<body>` as the document is made (`EARLY_SITE`), because they restore a reply while the page is still arriving.

## The two pins

- **before:** `ac83eab239634e8d1019ce4f4e61ac3ceea0cd23` (the reviewed pin).
- **after:** `26e01bbe6dc7b798c11f405fb1a8a53ce9e934b8`.

**How "before" was made:** the head test file, run against the `ac83` page and draft helper (`UI9_PAGE`, `POS1762_LIB`; blob ids in `sources.txt`). It is not an unchanged-base run. `receipts/` holds each run's TAP summary.

**Input:** presses are real CDP mouse or touch input at the control's centre, and words are CDP text input. Leaving and returning is a real press on a link to an invented page and a real press back.

**Gates:** the invented office holds `/me`, the circle read or a room link's read, so a test decides which arrives first. A focus set by script is labelled as such.

## 1 · A restored reply stays in its own view

| case | before (ac83) | after |
|---|---|---|
| **The one conversation**: reply to Pica's line, leave, return. The circle read is held, so the words come back before the reader mounts | `before/fix1-words-first-{1440,390}.png`: once the reader mounts, the reply row is gone. The words remain, but as a plain say | `after/fix1-words-first-{1440,390}.png`: "Replying to Pica" stays, with the box under Pica's line |
| The other order (`/me` held until the reader has mounted) | (asserted only) | (asserted only) The reply comes back, and Speak sends it as `reply_to` 61001 |
| **Another room link**: a reply in the Reed Quay's link view, returning to the Far Pier's (`/me` held until that view is open) | `before/fix1-other-room-link-{1440,390}.png`: the Reed Quay's reply comes back in the Far Pier's room, because every link shared the key `room:null` | `after/fix1-other-room-link-{1440,390}.png`: words only, and the note "Your unsent words are back. They answered Pica in another conversation…" |
| **Its own room link again** (the room's read held, so the reply comes back before the view opens) | (no frame: `ac83` stops at the step above) | `after/fix1-own-room-link-{1440,390}.png`: the reply is back and stays as the link's view opens, with the box under the Reed Quay's line |
| **A reply from the lists, returning to the one conversation** (the 390 frame was missing) | `before/p2-reply-left-behind-{1440,390}.png`: words only, with the note (ac83 already did this) | `after/p2-reply-left-behind-{1440,390}.png`: the same |

A real move inside the one conversation (the reader's Back to the room) still clears the reply and keeps the words. That is asserted at both widths, passes on `ac83` and at head, and serves as a guard rather than a falsifier.

## 2 · A late success keeps the newer draft

| case | before (ac83) | after |
|---|---|---|
| A say to Moss Tern is out when Rowan's line is chosen; the words stay the same | `before/fix2-same-words-new-reply-{1440,390}.png`: the box has left Rowan's line and gone home, out of this view. That it was emptied and the new reply cleared is asserted, not pictured | `after/fix2-same-words-new-reply-{1440,390}.png`: the same words, "Replying to Rowan", and the box under Rowan's line |

**Asserted only:**
- A say to Rowan is out when the opening line is chosen and more is typed. The newer words stay, still a reply to the opening line, and are kept that way.
- An ordinary say then removes its draft and its reply.

## 3 · Opening a thread keeps the place when another control held the focus

| case | before (ac83) | after |
|---|---|---|
| The eleventh answer's thread circle holds the focus (set by script), far below. The reader is at the first answer | `before/fix3-prior-focus-before-{1440,390}.png` | `after/fix3-prior-focus-before-{1440,390}.png` (the same state) |
| **After pressing the first answer's "View 2 replies"** | `before/fix3-prior-focus-after-{1440,390}.png`: the page has scrolled to the eleventh answer's circle | `after/fix3-prior-focus-after-{1440,390}.png`: the page and the first answer stand where they were |

A focus on another thread's "View N replies" doesn't cause this: the reader moves that focus to the thread being opened.
