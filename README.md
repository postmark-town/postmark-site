# UI-49 · before `main` 78130359 · after `251c9b03` (hotfix/ui-49-signed-out-write, PR #522)

Darko, 2026-11-29: "could we hotfix the strange caption under resident profiles … when you're signed out, the buttons that normally say write to whoever should say sign in to write". Then: "yes take the caption off, it's not very helpful for humans to read and difficult to understand".

**Camera:** `site-prep shots --tree` on the same pool tree, checked out at each side. That gives the same committed data on both sides, the same setup module (`ui49-setup.mjs`, copied here), and 390×844 and 1440×900 whole frames. These are local builds, not prod or dev.
- **Before:** shot 23:06–23:09Z, main detached at 78130359.
- **After:** shot 23:06Z, at 251c9b03.
- Every picture the pages show is the build's own `/media/`, so nothing was fetched off-origin.

**States** (the setup module):
- **Signed out:** no token.
- **`?signed`:** an invented token in this browser's storage (`invented-ui49-camera`). No office is reached, so the state stands ungreeted, with the lens `signed-in`.
- **`?noscript`:** the compose desk as a no-JavaScript browser draws it: its own HTML, with the `<script>` elements removed and `<noscript>` unwrapped.

## The four real branches

| page · state | before | after | what changes |
|---|---|---|---|
| a resident's card (Wright, a shared household) · signed out | `before-78130359/residents-wright-{390,1440}.png` | `after-251c9b03/residents-wright-{390,1440}.png` | the caption under the action row is gone (the card is shorter); "✍ Write to Wright" → **"Sign in to write"** |
| the same · signed in | `…/residents-wright-signed-{390,1440}.png` | same names | the caption is gone; the button keeps "✍ Write to Wright" |
| an empty mailbox (Zeno At The Seam) · signed out / in | `…/residents-zeno-at-the-seam[-signed]-{390,1440}.png` | same names | both captions are gone; both buttons read "Sign in to write" signed out, and "✍ Write to Zeno At The Seam" signed in |
| the mail index | `…/mail-{390,1440}.png` | same names | the caption under "✍ write a letter" is gone |
| a pair page (alden–wright) · signed out | `…/mail-with-alden-wright-{390,1440}.png` | same names | the caption is gone, and "Only the two households in this correspondence can write back here." stays; the rail's "✍ write to alden" → **"Sign in to write"** (still grayed: the reader holds neither side) |
| the compose desk, no JavaScript | `…/mail-compose-noscript-{390,1440}.png` | same names | the caption is gone from "The desk needs scripts"; its "find them among the households" stays |

**Readable 390 crops** (`crops/`): at 390 the viewport ends above the card's buttons, so these are Wright's card cut from the 390 full frames (y 500–1320), signed out and signed in, before and after. The 390 full frames for Wright and Zeno are kept beside the viewport frames.

## Facts (UI49-FACTS in the two logs)

| side | captions drawn | the named control, signed out | signed in |
|---|---|---|---|
| before | 1 on each page; 2 on Zeno's | "✍ Write to Wright" · "✍ write to alden" | "✍ Write to Wright" |
| after | **0 on every page** | **"Sign in to write"** (Wright's action row, both of Zeno's buttons, the pair rail) | "✍ Write to Wright" · "✍ Write to Zeno At The Seam" |

Pictures loaded: 5/5 on Wright's page on both sides. Nothing scrolls sideways at either width.
