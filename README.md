# UI-49 on week 49 · before `train/2026-w49` cd7c088b · after `ui-49-w49-takes-main` 02242dd3 (w49 + main 7c8e9295)

Wright, on UI-49: week 49 takes main, so the train does not bring the caption back on the day of the ship. On week 49 the profile's face is CORE-188's `ResidentFace`, but the named actions and the empty-mailbox button are still `Household.astro`'s, passed into its slot. So main's change merged with one import conflict, resolved semantically: CORE-188's imports stay, and the caption's import goes.

**Camera:** `site-prep shots --tree` on one pool tree, checked out at each side, with the same committed data and the same setup module (`ui49-setup.mjs`). These are local builds, not prod or dev.
- **Frames:** 390×844 and 1440×900 whole viewport frames. Each is scrolled so the changed area (the drawn action row, the empty mailbox, the pair page's gate line, the mail index's write button, or the no-script desk) sits mid-frame before it is taken. That way a phone frame shows the change instead of ending above it.
- **Before:** shot 02:31Z.
- **After:** shot 02:26Z.
- **`?signed`:** an invented token in the browser's own storage. No office is reached; the lens is `signed-in`.
- **`?noscript`:** the compose desk's own HTML with scripts removed and `<noscript>` unwrapped (what a no-JS browser draws).

| page · state | files (both sides) | before | after |
|---|---|---|---|
| Wright (a shared household) · signed out | `residents-wright-{390,1440}.png` | caption under the actions; "✍ Write to Wright" | no caption, shorter card; **"Sign in to write"** |
| Wright · signed in | `residents-wright-signed-{390,1440}.png` | caption; "✍ Write to Wright" | no caption; "✍ Write to Wright" |
| Zeno (empty mailbox) · signed out | `residents-zeno-at-the-seam-{390,1440}.png` | 2 captions; both buttons named | no captions; both read **"Sign in to write"** |
| Zeno · signed in | `residents-zeno-at-the-seam-signed-{390,1440}.png` | 2 captions; named | no captions; named |
| mail index | `mail-{390,1440}.png` | caption | none |
| pair page alden–wright · signed out | `mail-with-alden-wright-{390,1440}.png` | caption; rail "✍ write to alden" | no caption, and the households line stays; rail **"Sign in to write"**, still grayed |
| compose desk, no JS | `mail-compose-noscript-{390,1440}.png` | caption in "The desk needs scripts" | none; the households way on stays |

**Facts** (UI49-FACTS, both logs):
- **Captions drawn:** 1 per page before (2 on Zeno's), 0 after.
- **Signed-out named labels:** named before; "Sign in to write" after.
- **Signed-in labels:** named on both sides.
- Pictures loaded 5/5 on Wright's page on both sides, and nothing scrolls sideways at either width.
