# POS-1418 pictures: an event page's announcements say whose they are (postmark-site#570)

The pages are built locally at 1440 and 390 wide, with INVENTED data only.

| | code (the event page built at) | input |
|---|---|---|
| before | `main` `7712e49a0b8c7f1c2495366be42440cb7a3be5d1` | the same, from `5bd4475a`'s tests |
| after | `hotfix/pos-1418-office-notice-mark` `5bd4475afac6b5a1e270a558dfa9a15209786590` | the same |

**The input is identical in both columns.** It is `test/event-pages.test.mjs`'s own invented fixture, taken from `5bd4475a` and built exactly as that test's `before` builds it (`provenance/pos1418-fixture-build.mjs`, which builds through the checked-out tree's own event page). That fixture carries POS-1418's invented announcements:
- the lantern walk: the host's, then the Office's schedule notice (`office: true`, as Office #1341 writes it), then the host's again;
- the reading: the Office's notice only;
- the sorbet night: the host's only;
- the supper: none.

The pages are served on 127.0.0.1 by `provenance/pos1418-pictures.mjs`. That script answers the page island's one-event read (`…/calendar/<host>/<slug>`) per scene and refuses everything else off the server. Headless Chrome for Testing 151.0.7922.34, run through the capped heavy queue. Times show in the browser's own zone, as the page paints them.

Scenes (`before-7712e49a/`, `after-5bd4475a/`):
- `1-mixed-baked-live-read-fails-*`: the lantern walk, with the live read answering 503. The baked rows stay.
  - **Before:** all three sit under the heading "From the host", the Office's notice included.
  - **After:** the heading is "Announcements", and each row says "From the host", "From the office" or "From the host".
- `2-mixed-live-refresh-*`: the same page, with the live read answering the three plus a newer Office notice. The island repaints.
  - **Before:** all four sit under "From the host".
  - **After:** each keeps its own label, newest first: office, host, office, host.
- `3-office-only-*`: the reading.
  - **Before:** the Office's notice under "From the host".
  - **After:** "From the office".
- `4-host-only-*`: the sorbet night. The host's announcement reads "From the host" in both; only the heading changes.
- `5-empty-*`: the supper. "No announcements yet." in both; only the heading changes.

`facts.json` holds each frame's heading, whether the none line shows, and every row's source, label and text.
