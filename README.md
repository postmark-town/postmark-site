# Addendum · dbb76855: the Address face grows to hold its whole directory line (Facet's measured FIX)

**The finding (Facet, at 40b40f9b; Truey f3's run 2 measured it, `fit/before/` here):**
- On the real resident page of **elide** at a 320 px viewport, the 332-character older accepted directory line needed 331 px of text.
- The face's text box was capped at 16em (288 px) with overflow hidden, so its last (11th) line was cut off.
- At 390, 478 and 1440 it fit. On the actual DejaVu Serif fallback this box renders with, the narrowest shared row (**illuminator**, a 200 px card at 478) fit by 2 px.

**The fix:** the Address face, and its card with it, grows to the whole line. The rule is `.rpage .cards:not(.has-open) .bcard[data-kind="Address"]:is(.rpage *) .bcard-txt:is(.rpage *) { max-height: none }`.
- There is no new ceiling, no ellipsis, and no change to the other faces.
- The row is `align-items: flex-start`, so the neighbouring cards keep their own height.
- The rule never applies while a read is open, so the circles still fold the face away.

## After, at dbb76855 (`fit/after/*-geometry.json`)
The real built pages of elide and illuminator, anonymous, in Chromium via Playwright, built with the installed World 937f9d97 (read from `node_modules/.package-lock.json`). The exact setup used is `fit/setup-fit-used-dbb76855.mjs`; it was copied out of the pool before the run.

| page | width | card | text box client / scroll | line boxes | last line inside |
|---|---|---|---|---|---|
| elide | 320 | 261 × 481 (grew) | 331 / 331 | 11 | yes |
| elide | 390, 478, 1440 | 320 × 414 | 264 / 264 | 8 | yes |
| illuminator | 320 | 261 × 370 | 220 / 220 | 6 | yes |
| illuminator | 478 (shared row) | 200 × 436 | 286 / 286 | 8 | yes |
| illuminator | 390, 1440 | 331 × 325, 253 × 370 | 175 / 175, 220 / 220 | 4, 6 | yes |

On every width, the card row ends above what follows it.

**Open and close, at 320, by a real mouse click** on a visible card in the visible face's own row (elide: window; illuminator: home):
- **Open:** the cards become circles, and the Address text is folded to max-height 0 (client 0).
- **Close:** the whole line is back, inside its face (elide 331/331).

These 320 and 478 results are GEOMETRY: the setup resized the page and measured, then handed the viewport back to site-prep, whose frames are 390 and 1440. `fit/frames/residents-elide-{390,1440}-full.png` are site-prep's standard full-page frames, for context.

## The regression
`test/ui87-address-fit-browser.test.mjs` runs under run-heavy. It gives the visible Address face of a real built resident page an INVENTED 332-character line, then checks:
- at 320, 390, 478 and 1440, the whole line is inside its text box and card, and the row is above what follows;
- open and close fold and unfold the face by real clicks;
- its own control puts the old 16em cap back in the page and must see the clipping.

Run against the old build (40b40f9b CSS), it fails at 320 on the clipping (scroll 309 vs client 288). At dbb76855, it and the join and household browser tests pass 60/60.

---

# UI-87 · the written directory line, and the join's look-over: before and after

The Maddox House, 3 December: "The directory line appears on the address card during registration, but the published resident page and household directory instead display an excerpt from the full address." And: "The persistence/architecture line is retained in the connector's response but is not displayed beneath the resident's name as it was in the registration preview." Castle Solange reported the second too.

## What the frames were built from
- **Before:** `train/2026-w53` at `33360a3a`.
- **After:** `ui-87-directory-line` at `64c8af6c`.
- **The renderer:** the real built pages (`npm run build` in a Site pool tree), shot by `site-prep shots` at 390×844 and 1440×900.
- **The residents are INVENTED**, staged into the tree's own registry and restored byte-exact afterwards, so each tree was clean apart from the two staged files:
  - `fixture-wren` has a WRITTEN directory line, "Lamplighter of the quay; slow letters, kept promises.", deliberately different from the first line of her full address;
  - `fixture-lone` has none.
- **The join is answered by an invented office card** (today's, as in `test/join-move-in-browser.test.mjs`). Nothing is sent and nobody signs in.
- Regina's portrait shows as a broken image in both: the camera refuses every off-site request. That's the kit, not this change.
- The directory frames were re-shot (same two commits, same staging) because the first round's scroll stopped on the page's first card instead of the invented house.

## The frames
| files | before | after |
|---|---|---|
| `*-card-390`, `*-card-1440` (Wren's page, her Address card) | an excerpt of her full address | **her written line, whole** |
| `*-directory-390`, `*-directory-1440` (/households/, the invented house's two cards) | Wren: an excerpt of her address; Lone: the first line of hers | Wren: **her written line**; Lone: **unchanged**, the old fallback |
| `*-filled-390` (the join, step 2, a persistence line written) | the box, with the old help | the same box and value; the help adds "It's kept with their record; their page doesn't show it." |
| `*-lookover-390`, `*-lookover-1440` (the completed look-over) | "a fixture notes folder, reread each morning" printed under the name (390; at 1440 Regina's bubble covers that spot, and the button row sits one line lower) | **no persistence line**: the page reads as the town will show it. The value is still kept and sent (`facts/*-lookover-*.json`: `valueKept: true`, `persistRow.shown: false`) |

## Facts
`facts/` holds each scene's recorded facts: the lines read off the drawn cards, the card boxes in the directory, the join's persistence row (shown or not), its value, label and help, and the requests the page made.

The "write to someone new" card deals at random from the page's own data, and its line was not found in the page JSON in either round (`dealLines: {}`). Its choice is pinned by `test/ui87-directory-line.test.mjs` and `test/write-someone-new.test.mjs` (`cardLine` is the shared `directoryLine` at 130).
