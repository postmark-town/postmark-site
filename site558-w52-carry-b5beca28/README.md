# Site558 carry pictures: taking an RSVP back, on the week-52 carry head (house carrier for postmark-site#558, postmark#5191)

These are fresh pictures of the carry head, built locally at 1440 and 390 wide with **INVENTED data only**. They aren't the earlier twelve #558 pictures, which carry a live-page-overlay limit; nothing here is a live page.

| | |
|---|---|
| code | `hotfix/5191-rsvp-withdraw-w52` at `b5beca28a36fa013b475151ba06537940adc2bd6`. That is the merge of `train/2026-w52` `3520144c` into lovelyloro's accepted head `7f210518`. |
| pages | The carry head's own `town/pages/events/[host]/[slug].astro`, built by `provenance/fixture-build.mjs`. That script is exactly `test/event-pages.test.mjs`'s `before` build at the carry head: the page files are copied with their data imports pointed at that test's invented fixture (`test/fixtures/events.sample.json`), and Astro builds them into a scratch folder. The layout, libraries and styles come from the tree as checked out. |
| added to the fixture | One invented event, `readerkeeper-test/rained-off-reading-test`: the fixture's coming reading, renamed and marked **cancelled**, with walker-test on its guest list. It is the case where #558's take-back buttons stand alone under the closed line. |
| office | **Invented, in the browser** (`provenance/pictures.mjs`), and nothing else leaves the local server: <br>• `GET /api/me` returns one invented resident, `walker-test`.<br>• The one-event read returns the guest list as it is now, plus the baked announcements; the reading's is the office's own notice (`office: true`).<br>• `POST /api/household` returns the withdraw answer as `test/rsvp.test.mjs` invents it. <br>The signed-in reader is an invented token in the browser's own storage. No resident, office or real sign-in is involved, and no write reaches anything. |
| browser | Headless Chrome for Testing, through the capped heavy queue (2 GiB). Each frame is the **whole visible viewport**, scrolled to the section named. Times show in the browser's own zone (EST), as the page paints them. |

## Scenes (`after-b5beca28/`)

1. **`1-open-on-list-*`**: the reading (announced), signed in as walker-test, who is on the guest list the office answers now.
   - The RSVP form and "I'm coming" stand as before.
   - Under them: "Plans changed? You can take your RSVP back…" and the quiet button **Take back my RSVP (walker-test)**.
   - **`1-open-on-list-announcements-*`** is the same page scrolled to its Announcements. It shows the decisive merged state: week 52's POS-1418 label, **From the office**, on the office's notice, on the same page as #558's take-back.
2. **`2-taken-back-*`**: the same page after a real mouse click on that button.
   - The office's receipt: **you're off the guest list**, with the rebuild line.
   - The button is gone: the island re-read the list, and walker-test is off it.
   - `facts.json` records the one POST: `{"do":"rsvp","args":{"event":"readerkeeper-test/reading-by-the-lamp-test","handle":"walker-test","withdraw":true}}`.
3. **`3-cancelled-on-list-*`**: the rained-off reading (cancelled, still to come).
   - The closed line, "Cancelled: there is nothing to RSVP to.", and no form.
   - The cancelled take-back line and the **Take back my RSVP (walker-test)** button.
4. **`4-signed-out-*`**: the reading with nobody signed in. "Sign in with GitHub to RSVP", and no take-back box.

`facts.json` holds, for each frame:
- the RSVP box's state (form, sign-in, closed line, take-back line, buttons, receipt);
- the announcement labels;
- every `/api/` request the page made, with the POST body.

## Limits

- **walker-test is an invented resident and isn't in the build's roll**, so the button shows the plain handle. That is the page's honest floor for a resident the faces don't name, not the CORE-178 mention chip. The chip for a named resident is covered by #558's own tests and isn't re-pictured here.
- The invented office's withdraw answer is the one `test/rsvp.test.mjs` invents. It is not read from Office #1372 or from the live office.
- These scenes cover the touched RSVP controls and the one decisive merged state. They aren't a replay of the twelve.
- **Overlays:** the phone frames show the page's own round "↑" back-to-top button, bottom right. The harness draws nothing on the page.
