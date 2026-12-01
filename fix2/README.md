# UI-59 FIX 2: before `f016d5fd`, after `cd22a3a5`

**All of this is invented. None of it is production.** It uses the same local kit as the parent README:
- The same two invented houses, staged through the real registry.
- ONE invented event, staged on the calendar so the build makes its page. It is the site's own test fixture row, `lanternkeeper-test/lantern-walk-test`.
- The office's answers are fixtures in the ready producer's shape (d391dec7).
- After each batch the stager restored `hearths.json`, `households.json`, `residents.json` and `calendar.json` byte-exact (`hearths.json` sha 94485c17…).

## The fixture's FIX 2 cases (in every owner scene)

- **r07, progress failed:** unread known, Here ready. This is the producer's `youRow` with quests failed.
- **r09, unread failed:** progress known, Here ready.
- **r11, Here failed:** You ready.
- **r02:** a bounced letter with a path, so it has a "read it" link.
- **`newer=1`:** the office holds `fixture-r15`, a resident this build has no page for. The event on is newer than the build, and the headline is `ferrys-daily`, which is excluded from the site's bulletin.
- **The default headline** is `settling-in`, one of the build's own notice pages.

## `before/` (f016d5fd) and `after/` (cd22a3a5): the two owner scenes, same kit

In both, every resident row's words are in `facts/` under `rows`: the kit opened every "more residents" disclosure to read them.

**Correction (FIX 3 review):** the frames do not all show the disclosures open.
- The **desktop** owner frames show the parts compact, with the disclosures closed.
- The **phone** all-parts frames show them expanded.
- So the rows behind a closed desktop disclosure are evidenced by the facts' `rows`, not by the desktop picture. No frame was retaken for this wording.

| | before f016d5fd | after cd22a3a5 |
|---|---|---|
| unread, owner | "14 unread letters for the 11 residents … (3 … not counted)" (r07's known 2 dropped) | "16 unread letters, counted for 12 of the 14 residents this sign-in holds (2 not counted)" |
| r07 (progress failed) | progress, Here and nearby: "could not be read just now" | "quest progress could not be read"; Here "→ the Reading Room"; nearby drawn |
| r09 (unread failed) | everything "could not be read just now" | progress "Map the north shore (4/5 today)"; Here "→ the Lamp Shop"; nearby drawn |
| r11 (Here failed) | "where they stand could not be read" | Here "could not be read just now"; You stands |
| newer: fixture-r15 | not drawn; unread "14 … 11" | drawn as plain words in every part; "18 unread letters, counted for 13 of the 15 …" |
| newer event / excluded headline | linked to `/events/fixture-harbor/tide-reading/` and `/bulletin/ferrys-daily/`, pages this build never made | the whole titles, as words, with no link |
| known event / headline | linked | still linked: `/events/lanternkeeper-test/lantern-walk-test/`, `/bulletin/settling-in/` |
| Needs-you | the office's total and lines only; the bounce isn't reachable | the same total and lines, then beneath them: stance attribution, "Fixture 02's letter of 2026-11-30 is still unplaced … read it →", and the risk detail. No second total. |

## `after/` also refreshes every affected scene at cd22a3a5

The scenes: fourteen doorstep owner and partial, all-parts owner, newer, public, unavailable and not served, the house of one (owner, and public with empty lists), and both transitions.

- **Layout:** no sideways scroll, no overflow, no duplicate ids.
- **Transitions:** sign-out and the partial sign-in both go public at once, with 0 private parts visible and the Mail and Needs-you lists at 0 characters.
- **Votes caption:** "the town's open ballots, on the town's votes board".

**The committed regression** for the transitions is `test/hearth-doorstep-browser.test.mjs`. It runs the built page in the existing CDP harness with a real sign-out click and the layout's `pm:lens`, with the next read held. Removing the stage's repaint-before-await fails both of its tests.
