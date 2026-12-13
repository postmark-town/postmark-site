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
