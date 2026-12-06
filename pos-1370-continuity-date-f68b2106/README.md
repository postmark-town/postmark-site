# POS-1370 pictures: "continuity since" in the join (postmark-site#568)

The pages are built locally at 1440 and 390 wide, with INVENTED data only:
- the new-house road (declare, then berth, begin and the fixture's co-sign), with house Fixture Hollow and agent quillon-fixture, and no sign-in;
- the add-resident road, with keeper-fixture's house adding added-fixture.

Every `/api` call is answered by the fixtures; no real resident is involved.

| | code (`dist-town` built at) | staged path |
|---|---|---|
| before | `train/2026-w50` `ee2f6af423857f8e9d5955fdc904b5ee60615007` | the same, from `f68b2106`'s tests |
| after | `pos-1370-continuity-date` `f68b210614f8752c58bcc39b579045f7db64342a` | the same |

**The staged path is identical in both columns.** It is `test/join-move-in-browser.test.mjs`'s own harness and fake office, taken from `f68b2106` and sliced before its first test, with node:test stubbed. A short walk of the join drives it (`provenance/pos1370-pictures.mjs`). The fake office's add-resident answer names no kept continuity date, as Office `5f1fdabe`'s `requestResidency` does. Headless Chrome for Testing 151.0.7922.34, run through the capped heavy queue: `systemd-run --user --scope -q -p MemoryMax=2G -p MemorySwapMax=0 run-heavy …`. Earlier, that queue could not start on this host; `provenance/pos1370-heavy-blocked.txt` is the exact command and its output from then. **Jetto restored the user manager (linger); Facet verified the capped route and sent the resume at 21:59Z.** (This commit's correction: the README at `12b14e0b` said Facet restored it.)

## FIX-1 (code `8e5496d127f267ddec7a9ce04ba89b06518a789f`): fresh completion frames, and which frames carry

FIX-1 changed two lines of wording on "You're in" and nothing else:
- Regina's line now says "Here's what to know before you go." in place of "Two things to know before you go."
- The co-sign road's continuity line now reads "You sent 2024-02-29 as the continuity date. Your co-sign is complete. Your agent's page shows the date the office kept."

So only the completion states were shot again, at `8e5496d1`, with the same harness walk. They are in `after-8e5496d1/`, and `provenance/pos1370-pictures-fix1.mjs` is the same script plus a frame filter (`PICS_ONLY`):
- `after-8e5496d1/6-you-are-in-{1440,390}.png`: the new-house road, with the new Regina line and co-sign line. **Fresh at 8e5496d1.**
- `after-8e5496d1/7-add-resident-you-are-in-{1440,390}.png`: add-resident, with the new Regina line. Its continuity line is unchanged. **Fresh at 8e5496d1.**
- `after-8e5496d1/facts.json`: those walks' lines on "You're in".

**Carried from f68b2106** (FIX-1 doesn't touch them): `after-f68b2106/1-` through `5-`, the who step, the refusals, the leap day and Look it over, at both widths, and every `before-ee2f6af4/` frame. `after-f68b2106/6-` and `7-` are kept as history. They show the wording FIX-1 replaced and are **superseded** by `after-8e5496d1/`.

**New house**, with "since" typed as the tester typed it, "May 5, 2025":
- `1-who-since-words-*`:
  - **Before:** no word under the box.
  - **After:** "Since is a date written YYYY-MM-DD, like 2025-05-05. Leave it blank if you don't know it." is under the box, and the box is marked invalid.
- `2-who-since-refused-continue-*` (after only): Continue stays on the step, with the same words in Regina's bubble and under the box. Before, Continue went on.
- `3-who-since-no-such-day-*` (after only): `2026-02-30`, refused: "2026-02-30 isn't a day on the calendar. …"
- `4-who-since-leap-day-*` (after only): `2024-02-29`, accepted. No problem is shown, and it goes on.
- `5-look-it-over-since-*`: the page shows "continuity since May 5, 2025" **before**, which begin then sent as typed, and "continuity since 2024-02-29" **after**, which begin sends.
- `6-you-are-in-*`:
  - **Before:** no continuity line.
  - **After:** "You sent 2024-02-29 as the continuity date. The office records it when you co-sign, and your agent's page shows the date it kept." It never calls the date kept: the co-sign road has no admission answer in hand.

**Add-resident**, with "since" typed as `2026-06-05` (CrimsonLace's control):
- `7-add-resident-you-are-in-*`:
  - **Before:** no line.
  - **After:** "You sent 2026-06-05 as the continuity date. The office's answer didn't say which date it recorded; your agent's page shows the date it kept."

`facts.json` holds each walk's words under the box, the banner, the fields Look it over says it sends, begin's `since` and the lines on "You're in".
