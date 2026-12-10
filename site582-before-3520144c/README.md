# Site582 BEFORE pictures: the RSVP box on week 52 before #558 (POS-1495)

There are two reference frames, at 1440 and 390, for comparison with the carry's AFTER frames `1-open-on-list-*` (`pictures/site558-w52-carry-b5beca28` at `2ca37b50`). Nothing on the carry was changed or retaken.

| | |
|---|---|
| code | `train/2026-w52` at `3520144c52e55f9ce99e37a9b7d20153a045b713`, **before #558**, checked out detached in its own pool tree. The page, layout, scripts and styles are that commit's own. This is not the carry with the button hidden. |
| pages | `provenance/fixture-build.mjs`, byte-identical (sha1 `2ca67304…`) to the AFTER pictures' script at `2ca37b50`, run against this commit. It does `test/event-pages.test.mjs`'s own `before` build with that test's invented fixture, plus the same one invented cancelled event, so **the input is the AFTER pictures' input**. |
| office | **Invented, in the browser** (`provenance/pictures-before.mjs`; the AFTER script with three changes, listed in its header):<br>• `GET /api/me` returns the one invented resident, `walker-test`.<br>• The one-event read returns the guest list (walker-test on it) and the baked announcements.<br>The signed-in reader is an invented token in the browser's storage. No click and no write; nothing else leaves the local server. |
| scene | `1-open-on-list-*`: the reading (announced), signed in as walker-test, who is on the guest list. Whole visible viewport at 1440×1000 and 390×844, scrolled to the RSVP box, as the AFTER frames were. |
| browser | Headless Chrome for Testing, through the capped heavy queue (2 GiB). The local fixture build and both frames finished with exit 0. |

**What the frames show:** the RSVP box offers only the form and **I'm coming**. There is no take-back line or button, and "RSVP from your harness" has no take-back call.

`facts.json` records:
- the box's state: the form shown, no take-back box, no buttons;
- the announcement label;
- every `/api/` request the baseline page made. None was to `/household`.

The page's markup has no take-back element at all: `data-rsvp-leave` occurs 0 times in the built page.

**Limits:**
- The phone frame shows the page's own round "↑" back-to-top button; the harness draws nothing on the page.
- These are not the resident's original 550×300 crop.
