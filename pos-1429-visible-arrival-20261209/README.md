# POS-1429 lead FIX · postmark-site#578: the unknown-room line is visible on arrival (unassisted)

The lead's finding on `4d7720dbf`: an unknown-room arrival left the visitor on the generic intro and sign-in first view on a phone, with no readable outcome; the note followed that content and only the capture hook's forced scroll showed it. The fix (`roomNote` scrolls its line into view once, when it shows words, like the open room) is in `7123548d0`; `5385a1faa` is test-only on top of it (same page).

## Pins
- **After:** #578 head `5385a1faa298ca937d8e68d0889de1ba8cdfc63b` (page identical to `7123548d04ba0674fac6502712afcb30ffca3c5d`; the only later change is `test/conversations-room-link.test.mjs`).
- **Old page (the real-layout falsifier):** `4d7720dbf93a13ffd3f47831487ea4c535d11330`, in its own detached tree.
- **Unchanged before evidence:** `main` `88bb6b7d1185d86841845a035ab9daa6af432da9` frames stay in artifact `807a360df8a7641ae30951048a7c19cd8f129c93` (not regenerated).
- One `site-prep shots --tree` build per source state (after 16:59:22-17:01:26Z, old 17:01:39-17:03:30Z), each capped (MemoryMax 2G, no swap), serial, exits 0. The capture setup (here) **scrolls nothing**: pictures are the frame the page itself left, and `noteBounds` / `scrollY` are read before the shot.

## Unassisted arrival facts, real built page (`after-facts.txt`, `old-facts.txt`)
| link, viewport | old page `4d7720dbf` | after `5385a1faa` |
|---|---|---|
| unknown, 390x844 | note top 1157 / bottom 1200, `scrollY` 0, **inView false** (below the fold; the picture shows only the generic intro) | note top 149 / bottom 192, `scrollY` 1008, **inView true** |
| unknown, 1440x900 | note top 742 / bottom 763, `scrollY` 0, inView true (already in the taller first screen) | note top 125 / bottom 146, `scrollY` 617, inView true |
| resolved, 390x844 | room open, `scrollY` 244 | room open, `scrollY` 244 (unchanged) |
| resolved, 1440x900 | room open, `scrollY` 0 | room open, `scrollY` 0 (unchanged) |

So the phone unknown arrival is the decisive before/after; desktop was already visible and stays so.

## Pictures (`{after-5385a1faa|old-4d7720dbf}-{resolved|unknown}-{1440|390}[-full].png`)
`unknown-390`: old = the generic Conversations intro, no outcome; after = the plain line "That conversation wasn't found. The link may be old, or the room may not be in the town's record." directly under the sign-in box, with the lists below. The same addressed room still opens (`resolved`).

## Fixture provenance
Same invented setup as the main evidence (`room-link-capture-setup.mjs`; the CORE-70 worked example's invented speech, an invented older-room header, the unknown-room shape measured on the live public door); no resident act, sign-in or credential; off-origin requests aborted. The old-page tree does not carry the setup file, so a copy sat in an untracked folder in that tree for the run and was moved out afterwards.

## Focused local results (`pos1429-roomlink2.log`, `pos1429-falsifier2.log`)
- `conversations-room-link` at `5385a1faa`: **15/15** (run through `run-heavy`, capped).
- **Harness falsifier: NOT discriminating, said plainly.** The same file against `4d7720dbf`'s page (scratch, `POS1429_PAGE`): 15/15 pass. Measured reason: the harness has no site header or nav above `main`, so on the old page the line is already inside the first screen (390x844: top 677 of 844, `scrollY` 0). My first run also lacked a viewport meta (Chrome then lays out at ~980px); that is fixed in `5385a1faa`, and it did not change this. The four arrival cases are therefore POSITIVE controls (the line is in view; at 390 the page was scrolled 122px where it could scroll; a poll does not scroll again) and the test header says so. The **real** falsifier is the table above, on the built page.
- Earlier results stand: original 0/11 falsifier against the base (with its two-guard-case limitation), `conversations-circles` 29/29 and `conversations-pins-order` 9/9 at `4d7720dbf` (not repeated for this 3-line delta, as instructed).
