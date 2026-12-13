# UI-84 FIX round (#616): the closed ballot's old candidate keeps its identity; the cream Needs-you heading reads

This addendum covers the two faults Truey f3 (FIX at `111a11bb`) and Facet's own pass found. Everything else in `../` carries: its after frames, made at `d2073c4e`, still show this head's design except the Needs-you heading. Later commits changed only tests, the proof tool's file list and these two rules.

**PREVIEW, INVENTED FIXTURES, NOT PRODUCTION.** Same kit as `../` (`provenance/setup.mjs`, staging `../provenance/stage84.mjs`), with two bounded scenes:
- `owner-desk`: `ui84-many` as its own invented sign-in, scrolled to the desk so the cream Needs-you note is in the frame. The note's heading, caption, body and mentions have their computed colours read from the page, over the note's own background.
- `votes-closed`: the Ballot Box, `/votes/`, with the Hearth ballot answered **closed** by an invented read in the closed ballot's shape (`the-hoard` 73, Postmark's `default` 12, `ledger` 10). Each candidate's caption, tally and "see it" link are read from the page.

| set | code, as the shoot recorded it (`git status --short` empty, then `git rev-parse --short HEAD`, immediately before the build) |
|---|---|
| `before/` | `ui-84-findagain-default` @ `111a11bb9` (14:20:39–14:22:30Z, 13 December): the reviewed head |
| `after/` | `ui-84-findagain-default` @ `27571b41d` (14:22:30–14:24:21Z) |

The PR's head `76920340` changes only a test after `27571b41`.

## 1 · The cream Needs-you heading (owner, 390 and 1440)

| | heading "Needs you" | caption and body | the mention "Ash" |
|---|---|---|---|
| before `111a11bb` | `#f4e9c8` on `#f4ecd9`: **1.03:1** | `#22301f`, 11.81:1 | `#3b7659`, 4.55:1 |
| after `27571b41` | `#22301f` on `#f4ecd9`: **11.81:1** | unchanged | unchanged |

These colours are computed from the rendered page (`getComputedStyle`, painted through a 1×1 canvas, over the first opaque background behind each element: the note itself, `hx hx-needs hd-needs`), at both widths, with the note in the frame. The fix is in the default's own CSS: `.findagain hearth-needs-you h2 { color: var(--hx-paper-ink) }`, sanitized to `.u-findagain [data-hearth-slot="needs-you"] h2`. The palette and art are unchanged; The Hoard's own entry is untouched.

## 2 · The closed ballot's candidate `default` (`/votes/`, 390 and 1440)

| candidate (caption · tally) | before `111a11bb`: "see it" | after `27571b41`: "see it" |
|---|---|---|
| "the-hoard" · 73 stamps | the office's https link (this build does not register `the-hoard`: see the limits) | the same |
| **"Postmark's default, by postmark" · 12 stamps** | **`/households/starforge/?entry=default`, a live preview** (`data-hearth-preview="default"`) | **the office's https link, `…/PROJECTS/household-hearths/default`** (`rel="nofollow noopener"`), to the town's untouched old design |
| "The ledger, by postmark" · 10 stamps | `/households/starforge/?entry=ledger`, a live preview | the same |

The caption, credit and tally are the same before and after. No sideways scroll.

**A URL, not a scene.** These frames read the LINK each candidate carries. That the before link draws Findagain is the build's `?entry=default` resolving to the default entry. It is pinned by `test/hearth-default-findagain.test.mjs` (a preview of `default` draws Findagain) and shown in `../after/` (every default frame is Findagain). These frames did not follow the link.

**The civic panel** lists only OPEN ballots (a closed one is "in the Ballot Box"), so it shows no closed row here. It reads the same map, and its rendering of an open listing with the corrected map (caption, tally, no link for `default`) is pinned by the test with the panel's own `panelHtml`.

## Limits
- **This build's snapshot** registers only `default` and `ledger`, so `the-hoard` has no live preview here and keeps the office's link. In production, where The Hoard's entry is registered and its house declared, its "see it" is its own live preview, as before.
- **Fixtures only:** the ballot read is invented, there was no production read, and only this machine's fonts were used.

## Falsifiers (`provenance/falsify-fix.mjs`)
The head's `test/hearth-default-findagain.test.mjs` passes 8/8. It goes red with each fix taken back out:
- the live preview for `default` restored;
- `default` skipped even where it IS Postmark's own design (the rule is the scene, not the id);
- the Needs-you heading rule removed.

## Correction to `../README.md` (record only)
`../README.md` at `709cef7f` said the visitor's doorstep "You and Here headings are drawn with no rows". They are **hidden**, not drawn, and the frames show that. The kit's `doorstep.text` fact reads `textContent`, which includes hidden nodes. `../README.md` is corrected in this same commit. The old wording, images and facts are unchanged at `709cef7f`.
