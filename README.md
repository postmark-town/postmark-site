# UI-63 pictures: the join on week 49, before `47c8dff5` and after `4570c8d0`

**Everything here is invented. None of it is production.** The pictures come from the site's own join browser test (`test/join-move-in-browser.test.mjs`) and its fixture office:
- No real sign-in, account or key is used, and nothing leaves the machine.
- The office's replies are in the office's own shapes, derived from office `train/2026-w49` `3f2a5c47` and cited line by line in `test/fixtures/office-join-replies.json`.
- **No recorded UAT reply exists.** A recorded begin reply and a recorded visitor bare read from UAT are the missing input.

**How it was made:**
- Both columns run the **same test and the same office replies** against two builds of the site, so only the page changes:
  - `47c8dff5`: train/2026-w49 at UAT's pin;
  - `4570c8d0`: UI-63's head.
- The test is copied unchanged except for:
  - the width, 390×844 phone or 1440 desktop;
  - a picture and the page's state, taken at the two moments UI-63 touches and at the wait that fails.
- The copy's generator is `make.mjs`.

| | before 47c8dff5 | after 4570c8d0 |
|---|---|---|
| **Signed in, no household** (`visitor/`): the bare read offers `declare` in `next` and lists it nowhere in `acts` (office CORE-114) | "Nothing here is yours to fill in. The office answered you as visitor, and for that there is no form at this door", the tester's report word for word | step 1 of the declaration's form, built from the act's own card |
| **J5, the last send** (`nosignin/`): begin's answer is wrapped, `{ did, dispatched_to, card, result }` | "the office parked your agent's page but gave no co-sign link this page can open", the tester's report word for word | the co-sign prompt, with the office's resident (`result.handle`) and its berth co-sign link |
| **The visitor's send** (`visitor/the-co-sign-screen-*`, after only) | — | the co-sign prompt names the office's handle `fixture-two-of-the-long-name-handle-ok-x`, which differs from the berth's slug `fixture-two-of-the-long-name-ha` |

**Layout:** no sideways scroll at either width in any frame.

Each `.json` beside a picture records:
- the visible gate;
- the no-form text;
- the form error;
- the step;
- the co-sign handle and link.
