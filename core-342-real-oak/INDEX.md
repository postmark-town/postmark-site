# CORE-342 · the donors' tree draws the town's oak

These are whole-frame pictures of the built site, from `test/hearth-tree-browser.test.mjs` in its `?c342trees=real` mode. They were taken in headless Chrome over CDP with the shared launcher, at phone (390) and desktop (1280) width.

## Pins

- **Site:** draft #731 head `6e7b26863d926823802924f3b9e399723ad0be25`, on top of the Project tip `972e92da`.
- **Town input:** `project/a-tree-for-the-towns-donors` at `e99b40d3dce53b7e248fb43a2a00780b6e1e70e9`.
  - That is #5841 merged as `eb3601aa`, then #5844, which changed only the credit line in `oak/tree.md` and the README.
  - The four pictures and four stage lines are the blobs Facet verified at `eb3601aa`. `tree.md` changes from `85596019` to `234eb82a`, the credit line ("Pictures by Ethan, words by Kogane").
  - `receipts/picture-blobs.txt` holds the producer's and the synced JSON's git blob ids, all four SAME.
- **Office:** `project/a-tree-for-the-towns-donors` at `032e7c46`, with no change. `receipts/office-oak-proof.txt` is its own `household-tree.mjs` run against the town folder:
  - registered: `["oak"]`;
  - asking with no design chooses `oak`;
  - an unknown design gets a 422, "choose one of: oak";
  - the four stage lines;
  - `STAGE_AT` `[1, 3, 6, 12]`.

## What is real and what is invented

- **Real:** the build's own household page shell (the smallest built house, Aether), the oak's pictures from the build's route (`/household-trees/oak/stage-<n>.jpg`, served from `dist-town` and checked byte for byte against the intake), its words and title, and its credit, resolved from the build's own registry (`shard-house`: "Shard House", `/households/shard-house/`).
- **Invented, and labelled in the test:** the design the tree sits in ("An invented design", which places `<hearth-tree>`), the sign-in (a programmatic token), and every office answer (the months given, and switched on or off).
- **Not shown:** a real household's tree, a real save, or production.

## The frames (`after/`)

| frame | what it shows |
|---|---|
| `oak-owner-stage-4-{phone,desktop}.png` | The house's own view at 12 months: stage 4's picture and Kogane's line "A young oak with a crown of its own, wide enough to sit under.", "12 months given · stage 4 of 4", 12 rings, and "Oak, from an acorn, by **Shard House**", with Shard House linked to its household page. |
| `oak-settings-preview-{phone,desktop}.png` | The settings' chooser with "Oak, from an acorn" picked by the keyboard: a preview of stage 1, same credit, nothing sent. |
| `oak-visitor-on-{phone,desktop}.png` | A visitor, keyless, once the house has switched it on, at 6 months: stage 3, "6 months given · stage 3 of 4", same credit. |

The other thresholds (1 month gives stage 1, 3 months stage 2) are asserted in the same test run, with their pictures loaded from the route, and are not pictured. Their pictures are the producer's own files, pinned by blob id.

**Before:** the Project's earlier frames, `pictures/core-342-donors-tree` at `071130fe`. `after-owner-tree-*`, `after-settings-preview-*` and `after-visitor-on-*` show the same three states drawn with the invented "test-sapling" plain-bar placeholder, because no design was published then. The committed catalogue at `972e92da` is `[]`.

## Receipts (`receipts/`)

- `browser-head.tap.txt`: `hearth-tree-browser` 9/9 at the head build. This includes the oak mode, and both credit presses at 390 and 1280 landed on `/households/shard-house/` ("Shard House — a household in Postmark").
- `flip-credit-pure.tap.txt` and `flip-credit-browser.tap.txt`: with the old credit put back (`mentionModel(nearPerson(...))` only), the pure credit test goes red, and so does the oak mode on a rebuilt site ("the credit names the household in its form").
- `flip-pictures-pure.tap.txt`: with stage 2's and stage 3's pictures swapped, the producer-blob test goes red.
- `pure-readers.txt` and `built-readers.txt`: the importers of `tree.mjs`, `Hearth.astro` and `household-trees.json`, all green.
- `sync-trees.log`, `sync-trees-only.mjs`: the intake run (the tree half of `sync-hearths.mjs`).
- `office-oak-proof.mjs`: the script behind the Office proof.

**Limits:**
- The World package is the tree's installed copy (no install was in scope).
- The 1280 desktop width is the kit's own.
- The shell is the smallest built house page, not Shard House's own Hearth.
