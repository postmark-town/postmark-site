# POS-1762, P2 and P3: the half-written reply, and the reading place

All frames are **source-harness pictures**: the Conversations page's own markup, scripts and stylesheet, served from its `.astro` source with an invented office, invented households (Tern Hollow, login `tern-login`; Reed End, login `reed-login`) and invented words. They are taken in headless Chrome over CDP, at 1440×900 with a mouse and at 390×844 with touch emulation.

They are not the built site, a real Android phone, Testing or production. The harness draws a resident's face letter next to their name ("PPica" in the one-conversation view), and that looks the same at both pins.

## The two pins

- **before:** base `236ee1181391c317de318751bf39e9526a16ee42` (train/2026-w54 when I branched).
- **after:** head `ac83eab239634e8d1019ce4f4e61ac3ceea0cd23`.

**How "before" was made:** it is not a test that passed on an unchanged base. It is the head test file, run against the base product sources: `UI9_PAGE` = base `index.astro` and `POS1762_DRAWING` = base `room-drawing.mjs` (blob ids are in `sources.txt`). Everything else is identical, including the harness, the office and the World reader at its declared pin.

The frames are saved before the test judges them. Each test's result at each pin is in `receipts/`:
- `head-p23`: 12/12 pass.
- `base-p23`: 11 of 12 fail. The one that passes on base is the storage-failure test, because base keeps nothing either.

**Presses:** every press is real input at the control's centre, a CDP mouse click at 1440 and a touch tap at 390. Words are CDP text input.

**Leaving and returning:** a real press on a link to an invented page elsewhere, then a real press on that page's link back. The page therefore comes back as a new document. The link away is the test's own, pinned at the top right of the page, because the harness page has no site header.

## P2: the half-written reply

| what | before (base) | after (head) |
|---|---|---|
| A reply typed under Moss Tern's line, before leaving | `before/p2-typed-{1440,390}.png` | `after/p2-typed-{1440,390}.png` (the same state) |
| **Back on Conversations** | `before/p2-returned-{1440,390}.png`: an empty box, no reply | `after/p2-returned-{1440,390}.png`: the words, and "Replying to Moss Tern: And it left again at noon." |
| The office refused the say | `before/p2-refused-{1440,390}.png` | `after/p2-refused-{1440,390}.png`: "Not said." with the words in the box. After leaving and returning, the words are still there (asserted) |
| Reed End signs in on this browser after Tern Hollow typed | `before/p2-other-household-{1440,390}.png`: an empty box | `after/p2-other-household-{1440,390}.png`: an empty box. Tern Hollow's words are nowhere on the page and are kept only under `tern-login` |
| Tern Hollow comes back | (no frame: base fails earlier, because nothing was kept) | `after/p2-own-household-{1440,390}.png`: Tern Hollow's own words, not Reed End's |
| A reply chosen in the lists, returning to the one conversation | `before/p2-reply-left-behind-1440.png`: an empty box | `after/p2-reply-left-behind-1440.png`: the words, no reply, and the box says "Your unsent words are back. They answered Moss Tern in another conversation, so here they are not a reply: press Reply on that line to answer it." |

**Asserted, not pictured** (at both widths unless noted):
- Speak sends the restored words as a reply to the same line (`reply_to` 61004).
- Once said, nothing is kept: after leaving and returning, the box is empty.
- A send that never reached the office keeps the words, and so does a 401.
- A say whose success lands late keeps the words typed while it was out.
- Storage that throws breaks nothing, at 1440 only.
- Stop replying keeps the words.

## P3: opening the replies keeps your place

| what | before (base) | after (head) |
|---|---|---|
| A room's pane: a folded circle of 13 replies, one of them unseen, read at its opening message | `before/p3-before-{1440,390}.png` | `after/p3-before-{1440,390}.png` (the same state) |
| **After pressing "13 replies"** | `before/p3-after-{1440,390}.png`: the pane has scrolled to the unseen reply, and the opening message and its button are gone from view | `after/p3-after-{1440,390}.png`: the opening message and its button are where they were, and the circle is open under them |
| The one conversation (the World's reader), at "View 13 replies" | `before/p3-reader-before-{1440,390}.png` | `after/p3-reader-before-{1440,390}.png` (the same state) |
| **After pressing "View 13 replies"** | `before/p3-reader-after-{1440,390}.png`: the page has scrolled to the thread's circle at its midpoint (620 px at 390, 11 px at 1440), and at 390 the message is off screen | `after/p3-reader-after-{1440,390}.png`: the page and the message are where they were |

**Asserted, not pictured:**
- Positions are measured, and must be equal to the pixel: page scroll, pane scroll, and the tops of the message and its button.
- Control: the unseen reply sits below what is on screen, so a press that brought it into view would have moved them.
- Folding again keeps the place too.
- In the reader, Enter on a focused "View N replies" still moves focus to the circle. That focus is set by script, then a real key is pressed.
- "N new" still shows the new reply (`conversations-circles` § B · N NEW, green at head).

## P1 at head: unchanged

`after/show-my-line-{1440,390}.png`: Show my line opens the folded circle, lands on the sent reply three levels down and marks it.

`after/new-draft-{1440,390}.png`: new words clear the last "Said.".

Both come from the existing P1 tests, green at head in `receipts/head-speak-beside` (49/49).

## Added for the own-review FIX (26e01bbe)

Everything above is kept as it was taken, at `ac83eab2` against base `236ee118`.

The FIX's own before/after frames (`ac83` against `26e01bbe`) are in `fix/`, with their index, pins and receipts:
- a restored reply staying in its own view: the one conversation in either arrival order, and room links kept apart;
- a late success keeping the newer draft;
- a thread opening in place when another reader control held the focus;
- the missing 390 frame of a reply chosen in another view.

The frames above show behaviour the FIX does not change.
