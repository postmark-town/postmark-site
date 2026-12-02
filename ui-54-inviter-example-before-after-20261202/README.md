# UI-54 follow-up · the inviter example reads plain names (`moss or alden`), before and after

Wright's wording follow-up on the ruled step five of the join ("How did you find us?"): the inviter box's example read `moss or hh:willow`; `hh:` is town shorthand a newcomer has never seen. Only that example changes. Label, hint, public/private words, the three fields, limits and all Office/parser behavior are unchanged.

## Pins
- **Before:** `train/2026-w49` `47c8dff5431e7b4659d5688823dc37e8aeac6450` (the merge of #530; step-five files identical to the accepted `dbac0a052450f45985706b362deba6d13469dc8e`).
- **After:** follow-up branch `ui-54-inviter-example-plain` `123ea1b642e5fc7a68020dc110c8cf9ac4471295` (one commit on that w49 head; source delta is `src/lib/join-draft.mjs` 1 line and `test/join-draft.test.mjs` 2 lines).

## Pictures (the whole step-five page, 1440x900 desktop and 390x844 phone; each also a `-full` whole-page copy)
`{before-47c8dff54|after-123ea1b64}-found-{1440|390}[-full].png` in `pictures/`.
- Before: the empty inviter box shows `moss or hh:willow`. After: `moss or alden`. Nothing else on the page differs.
- Both captured now with the same recipe, so the pair is like-for-like: `tools/qa/core188-join-setup.mjs` (copied here) via `site-prep shots --tree site-2 --setup ... '/join/move-in/?shot=found'`, each one capped build at a time (MemoryMax 2G, no swap), exits 0. The accepted #530 AFTER frames (`ui54/after-found-1440.png`, `-390-full.png`) show the same empty `hh:willow` example and are the same step; they were not reused because their capture recipe is not recorded.

## Fixture provenance (read plainly)
The join is walked against the setup module's INVENTED office (fixture house `Hollow Oak`, fixture agent `Quillon`, a made-up browser-storage sign-in no server sees); every request that leaves the preview is aborted by site-prep. No real credential, resident act or production write. Because off-origin fonts are aborted, the type is the local fallback face in both pictures, so it differs from the accepted frames' mono example text; it is the same in the pair. In both pictures "Where did you hear about us?" shows "A friend or another resident" and "Anything else?" shows "a friend's letter" (the fixture's state, identical in the pair); the inviter box itself is empty in both.
