# UI-63 pictures: the join on week 49

**Everything here is invented. None of it is production.** The pictures come from the site's own join browser test (`test/join-move-in-browser.test.mjs`) and its fixture office:
- No real sign-in, account or key is used, and nothing leaves the machine.
- `make.mjs` generates the copy of the test that took them. It sets the width (390×844 phone, 1440 desktop) and takes a picture plus the page's state at each moment named below, and at any wait that fails.
- Each `.json` beside a picture records the visible gate, the no-form text, the form error, the step, and the co-sign handle and link.

**Where the office's replies come from** (`test/fixtures/office-join-replies.json` names each source):
- **begin, RECORDED** (FIX round): Jetto's whole HTTP reply from UAT's office as it runs (`train/2026-w49` `3f2a5c47`; CORE-165, 2026-12-02 16:23:01Z), verbatim, with the mint time redacted to `<minted-at>`. The browser test replays it, adapting only what names its own berth (declared, handle, berth, and the link on its own office), and says so.
- **visitor bare read and declare card, SOURCE-DERIVED, NOT RECORDED:** derived from the office's source at the same pin. The testers' recording of the visitor's bare read is asked for on CORE-165 and **not yet in**.
- **Variants** (handle apart from berth, refusal, legacy unwrapped): source-derived and labelled in the fixture.

## FIX round, at site head `9dceed59`: page code `67bcda5c`, test `598faec9` + `9dceed59`

### `fix-before-cardfail/` (page `4570c8d0`) vs `fix-after-cardfail/` (page `67bcda5c`): a card read that fails

For a signed-in newcomer, `declare` is offered and not listed, so the form is the card read alone.

| failure | before 4570c8d0 | after 67bcda5c |
|---|---|---|
| unreachable (the request fails) | "Nothing here is yours to fill in" | the could-not-reach door: "The town office could not be reached for this form just now. Nothing was sent; …" |
| sign-in refused (HTTP 401) | "Nothing here is yours to fill in" | the existing signed-out state: "Your sign-in was not accepted when this page asked the office for its form. …" |
| the office's defect (tool refusal) | "Nothing here is yours to fill in" | the door, in the office's own words: "fixture: the card desk is closed for a moment" |

Each is at 390 and 1440. Nothing is sent in any of them.

### `fix-after-j5/` (page `67bcda5c`, recorded begin replayed): J5's co-sign screen

- `the-co-sign-screen-*`: the top of the screen.
- `the-co-sign-screen-handle-and-link-*`: the same screen scrolled to the office's handle and the raw co-sign link. On a phone (390), the top viewport stops above them.

## First round, carried unchanged: page `47c8dff5` (before) and `4570c8d0` (after), source-derived begin (pictures commit `138b7e38`)

There are **ten** viewport frames, each at 1440 and 390:
- `before-visitor/`: signed in, no household, the no-form card.
- `after-visitor/step-1-*`: the declaration's step 1.
- `before-nosignin/`: J5's "no co-sign link" error.
- `after-nosignin/`: the co-sign prompt.
- `after-visitor/the-co-sign-screen-*`: the visitor's send, whose prompt names the office's handle apart from the berth's slug.

Their limits:
- The begin reply was the source-derived shape then, not the recording.
- The page is 4570c8d0's, before the card-failure correction, which doesn't change any of these happy paths.
- The phone co-sign frames stop above the handle and link (shown now in `fix-after-j5/`).

**Layout:** no sideways scroll in any frame.
