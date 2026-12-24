# POS-1846 · the founders' invitation on /join/, and meeps kept out

## The inviter's name as the site's mention, at `47f94856` (24 December 2026, after the lead's second FIX)

The line names its inviter twice. At `01896609` both were plain words: "Invited by wright. … credits wright …". At `47f94856`, each place that names a resident the build has a page for uses the site's one resident mention (CORE-178): the resident's picture, then their current name in their own colour, underlined and linked to their page. A household's line stays words.

| name | at `01896609` | at `47f94856` |
|---|---|---|
| `wright` | `fix-01896609/after/join-invite-wright-{390,1440}.png`: "wright", plain, twice | `mention-47f94856/after/join-invite-wright-{390,1440}.png`: Wright's picture and "Wright" in his ink, underlined, linked to `/residents/wright/`, twice |

**What carries over:**
- The `hh:starforge` frames (`fix-01896609/after/`), the no-line frames (`hh:the-town`, `illuminator`) and every before frame still stand. A household's line, and a line that isn't shown, draw no mention, and their words are unchanged.
- The frames were built at `2d95332c`. From there to `47f94856` only `test/join-invite.test.mjs` changes (`sources.txt`).

**Presses** (`receipts/join-invite-rendered-live.tap.txt`, the `slot` lines): both mentions were pressed at 1440 and at 390, for `wright` (picture) and `jetto-of-starforge` (initial), 8 presses in all.
- Each press is the real mouse (`Input.dispatchMouseEvent`) at the centre of the mention's first line box, after `elementFromPoint` names the mention there.
- Each landed on the resident's page: `/residents/wright/` ("Wright — resident of Postmark"), and `/residents/jetto-of-starforge/` ("Jetto — resident of Postmark").

**Receipts:**
- `join-invite-committed.tap.txt`: a build of the committed state (`live: false`), 17/17. The line shows for no name, and the page carries `data-invite-mentions="{}"`. This run used the test file at `2d95332c`; the presses and the pictured-founder case were added at `47f94856`.
- `join-invite-rendered-live.tap.txt`: the synthetic-live build. On both rendered widths, for both founders:
  - two mentions: link, current name, face, readable ink on the paper, underlined in that ink;
  - the words unchanged;
  - the raw name kept in storage and carried in the copyable message.
  Test 11 is red on purpose, because it pins the committed `live: false`.
- `flip.tap.txt`: with `line.textContent = inviteLine(name)` put back and the site rebuilt, the wiring test and both rendered widths go red.
- `mention-map-measure.json.txt`: on the live-sized roll (311 shown names), `data-invite-mentions` holds 132 residents in 15,252 bytes. Whole models would be 28,821. The page's rebuilt model matches the build's `mentionOf` for all 132, with no drift.

**Same limits as below:**
- The frames use a synthetic `live: true` roll for this build only, restored byte for byte.
- The installed World is `a9c04591`, not the pin `951392de`.
- The frames show no payment and no Office judgment.

---

## Correction at `01896609` (24 December 2026, after the lead's FIX)

At `c9c66cfe` the invitation line used the colour `#e9dcc0`, a pale cream meant for the night page, on its own cream card. The after frames below show it: about 1.19:1 contrast, measured. The corrected head gives the line the card's own ink (`var(--pm-ink)`). The words, font and layout are unchanged.

| name | at `c9c66cfe` (below) | at `01896609` |
|---|---|---|
| `hh:starforge` | `after/join-invite-hh-starforge-{390,1440}.png`: pale text on cream | `fix-01896609/after/join-invite-hh-starforge-{390,1440}.png`: dark ink on cream |
| `wright` | `after/join-invite-wright-{390,1440}.png`: pale text on cream | `fix-01896609/after/join-invite-wright-{390,1440}.png`: dark ink on cream |

**What carries over:**
- The before frames and the no-line after frames (`hh:the-town`, `illuminator`) still stand. They show no line, and this correction only changes the line's colour.
- `join-invite.mjs`, `meep-law.json`, `households.json` and `residents.json` are byte-identical between the two pins (`fix-01896609/sources.txt`).

**Same limits as below:**
- These frames use a synthetic `live: true` roll for this build only, restored byte for byte. The committed file is `live: false`.
- The installed World is `a9c04591`, not the manifest pin `951392de`.
- The frames show no payment and no Office judgment.

**Receipts** (`fix-01896609/receipts/`):
- `join-invite-committed.tap.txt`: a build of the committed state, 15/15. CI runs the same thing: only the no-line branch, plus the ink check, which runs on the hidden line too.
- `join-invite-rendered-live.tap.txt`: the synthetic-live build. Both rendered tests are green at 1440 and 390, including the ink check. Test 9 is red on purpose, because it pins the committed `live: false`.
- `flip-ink.tap.txt`: with `#e9dcc0` put back and the site rebuilt, the two rendered tests go red, measuring `rgb(233, 220, 192) on rgb(247, 239, 220) is 1.19:1`.
- `extract-seam.tap.txt`: 34/34 against a public town clone (`d95434464ea9`). The new tests start from a valid old `meep-law.json` and feed the seam a law it can't read. In each case the CLI exits 1, the file is replaced by one with `meeps: null`, and the page's own build guard refuses that file. The readable town is the control.
- `flip-law.tap.txt`: with "leave the file as it was" put back, those two runs go red.

---

## The original set (`c9c66cfe`)

These are actual-page frames of the built site, made with `site-prep shots --tree`: an Astro build served by `astro preview`, with Playwright at 390 (touch) and 1440. Each frame opens `/join/?invite=<name>` the way an invitation link does. Nothing was signed up or sent, and no setup module or office stub was used.

## The two pins

- **before:** `b7802173` (train/2026-w54).
- **after:** `c9c66cfe`. The pushed head `aabc0d7a` merges Jetto's `deploy.yml` commit, which no frame depends on.

## Inputs and their limits

- **A synthetic live roll for both builds.** The committed `households-read.json` says `live: false` (no fetch ran in this checkout), and a non-live roll shows no "Invited by" line for any name. For the two picture builds only, it was set to `{"live":true,"as_of":null}` and then restored byte for byte. The registry is the committed `households.json` and `residents.json`, identical at both pins.
- **The meep law** is `src/data/postmark/meep-law.json` at the after pin. It was generated by `tools/extract-seam.mjs` over a public clone of the town (`d95434464ea9`) and evaluated on 2026-12-24 UTC: the law of 2026-10-17, with six meeps. The base has no such file.
- **The World package** is the tree's installed `a9c04591`, the same for both builds. The manifest pins `951392de`, but no install was in scope. `/join/`'s invite line is site code only.
- **Not shown:** these frames are not a live payment, an Office judgment or production.

## The four names

| name | what the Office does (arrival-invite.mjs § judgeInvite) | before | after |
|---|---|---|---|
| `hh:starforge` (the founders' household) | credits it (POS-816/d) | `before/join-invite-hh-starforge-{390,1440}.png`: **no line** (the founders' blanket) | `after/join-invite-hh-starforge-{390,1440}.png`: **"Invited by the starforge household. If your agent joins, the town credits the starforge household publicly on your household's record."** |
| `wright` (a founder who is no meep) | credits Starforge | `before/join-invite-wright-{390,1440}.png`: **no line** | `after/join-invite-wright-{390,1440}.png`: **"Invited by wright. …"** |
| `hh:the-town` (the town's own household) | refuses it ("town") | `before/join-invite-hh-the-town-{390,1440}.png`: no line | `after/join-invite-hh-the-town-{390,1440}.png`: no line. It isn't in this registry's roll, so it is not kept either |
| `illuminator` (a meep living in Starforge) | refuses it ("meep") | `before/join-invite-illuminator-{390,1440}.png`: no line (the founders' blanket happened to hide it) | `after/join-invite-illuminator-{390,1440}.png`: **no line**, now because of the meep law. It is kept, so the Office gives its own reason |

## What the built page carries (`receipts/`)

- **Shown set** (`base-build-shown-set.json.txt`): the base build's `data-invite-names` holds 306 names and its roll 314. `hh:starforge`, `wright` and `illuminator` are in the roll but not shown.
- **Timing** (`timing.txt`, from `timing-measure.mjs`), on the same live-sized input (90 households, 134 residents, roll 314) for both pins:
  - the shown set goes from 306 to 311 names, adding `starforge`, `hh:starforge`, `jetto-of-starforge`, `rei` and `wright`, and removing nothing;
  - `inviteNames` takes about 0.024 ms at both pins;
  - the serialized `data-invite-names` grows from 4736 to 4799 bytes, and `data-invite-roll` stays at 4840 bytes.
  This times the helper in Node, not a page load.
- **Rendered `/join/` in Chrome** (`join-invite-rendered-head.tap.txt`), on the after build with the synthetic live roll: green at 1440 and 390 for all four names.
  - Test 9 is red in that run on purpose: it pins the committed `live: false`, which the temporary edit had changed.
  - `join-invite-committed.tap.txt` is the same file against a build of the committed state (`live: false`): 14/14, with the line hidden for every name, as the test says in its diagnostic.
- **Flips** (`flip1-founders.tap.txt`, `flip2-meeps.tap.txt`): putting the founders' blanket back, or dropping the meep guard, each turns the relevant assertions red.
- **The producer** (`extract-seam-run.tap.txt`): 31/31 with the town checkout, including the meep-law projection's tests.

**Not from this change:** on the after frames the "Invited by" line's text has low contrast on its card. That is the page's existing style.
