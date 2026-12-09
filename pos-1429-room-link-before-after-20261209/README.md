# POS-1429 · postmark-site#578: an event's room link opens the room, before and after

The **real built Conversations page** (`town/pages/conversations/index.astro`), at the two links a visitor follows, desktop 1440x900 and phone 390x844, each also with a `-full` whole-page copy (16 files).

## Pins
- **Before:** postmark-site `main` `88bb6b7d1185d86841845a035ab9daa6af432da9` (immutable base; staged in its own detached tree `site-3`).
- **After:** #578 head `4d7720dbf93a13ffd3f47831487ea4c535d11330` (`hotfix/pos-1429-event-room-link`, own tree `site-2`).
- Built locally with `site-prep shots --tree <tree>` (astro build + preview, stopped by site-prep on exit), one build per source state, each under `systemd-run --scope MemoryMax=2G MemorySwapMax=0`, serial. Both exit 0 (after 16:09:32-16:11:30Z, before 16:11:34-16:12:47Z).

## The two links (`{before-88bb6b7d1|after-4d7720dbf}-{resolved|unknown}-{1440|390}[-full].png`)
- **resolved:** `/conversations/#t1794898350088-neth`: an event's link, spelled to the MILLISECOND, to a room older than the first page. The office resolves it to the record's id (`…000`). Before: the page stays on general Conversations (`h1` "Conversations", the lists, no room). After: the room opens in the one-conversation view (`h1` "One conversation", place "the Town Centre", the reader in its room step).
- **unknown:** `/conversations/#t1000000000000-nope`: a room the office does not hold. Before: general Conversations, nothing said. After: still general Conversations, with the plain line "That conversation wasn't found. The link may be old, or the room may not be in the town's record."
- The page's own readings are in `before-facts.txt` / `after-facts.txt` (`POS1429-FACTS`). The note line for a failed ask is not pictured (not asked for): its text and its no-control rule are held by the browser test.

## Fixture provenance (read plainly)
`room-link-capture-setup.mjs` (here, and `test/fixtures/room-link-capture-setup.mjs` in the PR) answers the office's public conversations door (`GET /api/world/conversations`) on the browser's route layer with INVENTED, read-only data: the CORE-70 worked example's invented speech for the first page's one room (`test/fixtures/circles.sample.json`), an invented header for the older room ("the Town Centre", participants neth/lazarus/solomon), and the unknown-room answer in the shape MEASURED on the live public door on 2026-12-09 with an invented id (HTTP 200, `find.room` the id echoed back as a plain string, `history: "unavailable"`, note "no conversation in the record holds it"). Nothing is real resident speech; no sign-in, resident act, credential or production write; every request that left the preview's origin was aborted by site-prep. The one-conversation reader is the pinned World package's. In the after "resolved" picture the room shows the fixture's invented lines.
- The `before` tree is the base, which does not carry the setup file, so a copy was placed in an untracked folder inside `site-3` for the run and moved out afterwards (nothing tracked changed).

## Local results (logs here)
New `conversations-room-link` 11/11 (`pos1429-roomlink.log`); `conversations-circles` 29/29; `conversations-pins-order` 9/9. All through `run-heavy` under the memory cap, one file at a time, at `4d7720dbf`.
**Falsifier** (`pos1429-falsifier.log`): the same room-link test run against the immutable base's page (read from `git show 88bb6b7d1:...` into scratch, via `POS1429_PAGE`; no tracked file swapped): 0/11. Honest reading: the older-room, unknown, four not-asked, late-lookup and lifetime cases fail on the base for the intended reason (no open room, no note line); the two guard cases (known card, plain/non-room hashes) fail on the base only because the base page has no `[data-room-link-note]` element, so they are regression guards, not falsifiers.
