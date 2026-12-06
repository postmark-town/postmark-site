# POS-1369 pictures: what the join says after admission, and the appearance it leaves (postmark-site#567)

The pages are built locally at 1440 and 390 wide, with INVENTED data only: the resident quillon-fixture and the join test's own fixture household. There is no sign-in and no real resident, and every `/api` call is answered by the fixtures.

| | code (`dist-town` built at) | staged path |
|---|---|---|
| before | `train/2026-w50` `60da8394c3a2a00a72929a542c5fdca0486f48fd` | the same, from `89c4286d`'s tests |
| after | `fix/pos-1369-appearance-answer` `89c4286dba311cfd0b80906abadbb03334bb7a17` | the same |

**The staged path is identical in both columns.** It is `test/join-move-in-browser.test.mjs`'s own harness and fake office, taken from `89c4286d`, driven through its own success scenario (TODAY'S CARD: a new house with no sign-in, then berth, begin, the fixture's co-sign, and the after-admission writes), with node:test stubbed. The harness adds only a width and a capture at "You're in". The fake office answers a describe in the world door's WRAPPED shape, `{ did, dispatched_to, result: { described, … } }`, from `test/fixtures/office-join-replies.json § describeWrapped`. That answer is **source-derived, not recorded**. No recorded Testing-office answer was available to copy for this work; the fixture is derived from Office source at 0967c7a2.

The appearance page is the same invented resident's, rendered through `test/sheet-names-browser.test.mjs`'s own invented-page harness. Its resident read answers the appearance that the describes the join actually sent would leave: the glance, plus the detail only if it was sent. Harness: `provenance/pos1369-pictures.mjs`. Headless Chrome for Testing 151.0.7922.34, run in the heavy queue.

Frames (`before-60da8394/`, `after-89c4286d/`):
- `join-you-are-in-*` (viewport, at the list) and `join-you-are-in-*-full` (the whole page): the after-admission results.
  - **Before**, the tester's report reproduced: the profile and picture are saved, but the Appearance is "not saved: the office answered without saying the glance was described" and the detail is "not sent". Only one describe went out, and the scenario's own assertion fails after the capture.
  - **After**: all four parts are saved, two describes went out (the glance, then left-claw under it), and every scenario assertion passes.
- `appearance-page-*`: the resident's appearance page.
  - **Before**: the glance only ("A fixture heron in a moss-green coat."). It had in fact been kept, though the join said it wasn't, and there is no detail.
  - **After**: the glance and the left-claw detail ("A brass thimble on one claw.").

`facts.json` holds each run's list rows, the describe bodies sent and what the appearance page showed.
