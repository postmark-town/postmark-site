# POS-1669: pictures for three resident fixes to Site `main` (#650, #651, #649)

Images-only evidence for Frontend's review of [Site #650](https://github.com/postmark-town/postmark-site/pull/650), [#651](https://github.com/postmark-town/postmark-site/pull/651) and [#649](https://github.com/postmark-town/postmark-site/pull/649) (lovelyloro, Hartfield). This branch is never merged. Every frame is the **actual built Site page** (`astro build`, served by `astro preview`), shot whole-frame by `site-prep shots --tree --setup` at a 390×844 phone (mobile + touch) and a 1440×900 desktop. Each `-full.png` is the same moment as a full-page copy. Pixels are untouched. All page data the fixtures supply is invented. No sign-in, credential, household or resident act was used, and `site-prep` aborts every request that leaves the preview's origin. SHA-256 of every file is at the end.

The resident page is `/residents/adam-rhys/` for #650 and #649, and `/residents/alden/` for #651. Both are real pages from the build's committed data; `leo-hart`, who reported the bugs, is not in it. The **page** is real and baked. The office's **answers** (the API reads) are the setup's invented fixtures.

Shared limits: no spoken screen-reader test, and no claim about Tab reachability, from any frame. The installed World package in the trees was `c9e2fd82`, while `main` and these heads pin `50fbbaf7`; neither the poll island nor the bell imports a World module.

---

## Site #650: the all-clear says what it checked (town#5503, the All-Clear Cicada)

- **Before:** `main` `4ea73e9bf684d78a42470d3081c60393e010dc55`. Its `src/lib/freshness.mjs`, `town/components/Household.astro` and `test/freshness-live.test.mjs` are identical to the PR's merge base `e66eb16b`.
- **After:** the PR head `35392d01308c931e9e41d68076ec26f5cc56af48` (not the earlier `4f3012ac`).
- **Setup:** [`650/poll-settled-setup.mjs`](650/poll-settled-setup.mjs), an untracked module adapted from the author's committed recipe `test/fixtures/poll-capture-setup.mjs` at `35392d01` (`POLL_SCENE=settled`). It answers `GET /api/residents/adam-rhys` with the recipe's **invented settled card**, unchanged (four papers settled, record `0381f9d4…`). Every other `/api` request gets a 404. Its variations from the recipe:
  1. a real pointer press at the button's centre: a CDP touch tap at 390 and a CDP mouse click at 1440, where the recipe uses `locator.click()`;
  2. before the press, a **user scroll by CDP mouse wheel**, labelled as such, to bring the button and the space under it into view (390: scrollY 0 → 513; 1440: 0 → 88);
  3. waits and checks that **throw** (the recipe's wait swallowed a failure with `.catch(() => {})`).
- **The receipt, both widths, both pins:**
  - the element at the press point is the button itself (`BUTTON "⟳ Poll the office"`);
  - the line leaves "Asking the office…" in about 0.2 s;
  - the button is enabled after the answer;
  - the button and the whole answer are inside the viewport;
  - the requests were `GET /api/stamps/adam-rhys` and `GET /api/` (both 404) and `GET /api/residents/adam-rhys` (the fixture).
- **Before** (`main`), the line reads exactly: "Polled just now — nothing has moved. The office is serving exactly what this page was built from (record 0381f9d4)." It has **no role**.
- **After** (`35392d01`), the line reads exactly: "Polled just now — on their papers (card, home page, profile and window) nothing has moved. On those papers, the office is serving exactly what this page was built from (record 0381f9d4). Letters aren't part of this check: new mail reaches this page when it is next rebuilt." It has **`role="status"`**.
- **Run:** under `run-heavy` in a 2G, no-swap scope. Before 14:58:55–14:59:53Z and after 15:00:03–15:00:57Z, 16 December. Both exit 0, every goto 200, and the preview server stopped by `site-prep`. The logs are [`site-prep-before.log`](650/site-prep-before.log) and [`site-prep-after.log`](650/site-prep-after.log) (the `POS1669-RECEIPT` lines). The one build warning, an unresolved panel-texture asset, is the same on both pins.

| | 390 | 1440 |
|---|---|---|
| before `main` `4ea73e9b` | ![](650/before-main-4ea73e9b-390.png) | ![](650/before-main-4ea73e9b-1440.png) |
| after `35392d01` | ![](650/after-35392d01-390.png) | ![](650/after-35392d01-1440.png) |

Limits: the announcement itself is established from the source (an already-shown status region's text changes), not from these frames. The focus after the press reads "the page body" at both pins, and that is #651's subject, not this one's.

---

## Site #651: the poll gives up at eight seconds and gives focus back (town#5505, the Left-Hanging Lacewing)

**Published unchanged from the independent review**; nothing was rerun. Truey i2's verdict is **MERGE**, `Fix road: yes`, at `fb333672f7fb3effa750e5bc6de61ed86840fd59` ([review](https://github.com/postmark-town/postmark-site/pull/651#issuecomment-7774237908)). The four frames, its setup module and its three `site-prep` logs are byte-identical copies of `/var/tmp/truey-651-frames/` (checked with `cmp`, and their SHA-256 values are below).

- **Before:** `main` `4ea73e9b`. **After:** `fb333672`. **Page:** `/residents/alden/`.
- **Setup:** [`651/setup-provenance.mjs`](651/setup-provenance.mjs). It holds `/api/residents/alden` open and never answers it, and mocks nothing else.
- **The input:** **focus is placed on the button programmatically** (`page.focus`) and the press is a **real Enter** (CDP key event). This shows nothing about Tab reachability, and there was no spoken screen-reader test.
- **What the logs show:**
  - main at both sizes: disabled at about 1 s, "Asking the office…", focus on the body, and no unlock through 30 s;
  - the head at both sizes: unlocked 8.0 s later by the page's clock (390: 975 → 8976 ms; 1440: 1157 → 9158 ms), with the failure line "The office didn't answer (waited 8 seconds). Nothing on this page has changed — try again in a moment." and focus back on the button.
- **An unexplained first reading, kept:** in [`shots-after-first-run.log`](651/shots-after-first-run.log), the 1440 context logged `"disabled":true,"line":"Asking the office…","active":"body"` at a wall-clock 9.5 s after Enter, and logged no later change before its watch loop ended. In the same run, the 390 context had unlocked. The instrumented rerun ([`shots-after.log`](651/shots-after.log), the frames below) shows the 8.0 s unlock at both sizes. **Nothing here explains that first reading.**
- **Other limits:** the trees' installed World is `c9e2fd82`, not main's `50fbbaf7` (the poll island imports none). Pointer-only and tab-away cases were reasoned from the source, not shot.

| | 390 | 1440 |
|---|---|---|
| before `main` (30 s) | ![](651/before-main-30s-390.png) | ![](651/before-main-30s-1440.png) |
| after `fb333672` (8 s) | ![](651/after-fb333672-8s-390.png) | ![](651/after-fb333672-8s-1440.png) |

---

## Site #649: the bell puts new mail first, in the order the boat brought it (town#5502, the Slow-Boat Snail)

- **Before:** `main` `4ea73e9b`. Its bell (`src/layouts/PostmarkLayout.astro`, `src/lib/auth.mjs`) is identical to the merge base `e66eb16b`, so this is the original ruled behaviour.
- **After:** the PR head `3228238653954ee6290a07f2b58f3d8c9f0efe92`.
- **This is the actual built page with its own bell,** not the reconstructed standalone bell scene in the PR's earlier pictures. There is no new UI beyond what the PR carries.
- **Setup:** [`649/bell-panel-setup.mjs`](649/bell-panel-setup.mjs), untracked. Every value in it is invented:
  - an invented token in `localStorage` (no real key) and an invented `/me` (`household: "tern-desk-login"`, `handles: ["tern-desk"]`, `visitor: false`);
  - `/data/letters.json` answered with five invented inbox letters to `tern-desk`: `ash-heron` written 12-11; `pica-wing` written 12-12 and 12-13; `rook-ledger` written 12-14; `quill-wren` written 12-15;
  - `/data/ledger.json` answered with five invented delivery lines in the ferry's order: ash-heron 12-11, pica-wing 12-12, rook-ledger 12-14, **pica-wing's 12-13 letter delivered 12-15** (the slow boat), quill-wren 12-15;
  - "seen" in `localStorage`: ash-heron's and quill-wren's letters;
  - every other `/api` request gets a 404, and nothing is written.
- **The opening:** a real pointer press at the bell's centre, a CDP touch tap at 390 and a CDP mouse click at 1440. The receiver at that point is the bell's own `svg`, inside the button. Waits and checks throw.
- **The receipt, both widths:**
  - closed: badge `2`, `aria-expanded="false"`;
  - open: `aria-expanded="true"`, heading "Your desk", "mark all seen" shown, and the whole panel inside the viewport (390: a sheet under the bell, x 10–380; 1440: the dropdown).

| | rows, top to bottom (a muted row is read) | bell's accessible name |
|---|---|---|
| **before** `main` | quill-wren · 2026-12-15 (read) · rook-ledger · 2026-12-14 · **2 letters from pica-wing · 2026-12-13** · ash-heron · 2026-12-11 (read). Every group is ordered by its newest **written** day, read and unread mixed. | `Notifications` |
| **after** `32282386` | **2 letters from pica-wing · 2026-12-15** · rook-ledger · 2026-12-14 · quill-wren · 2026-12-15 (read) · ash-heron · 2026-12-11 (read). **Unread above read**, each by its newest **delivery** (ledger line), showing the day that boat came in. | `Notifications: 3 new letters from 2 senders` |

- **Requests:** before read `letters.json` only. After read `ledger.json` and `letters.json`. Both read `/api/me` and `/api/stamps/adam-rhys` and `/api/` (both 404).
- **Run:** under `run-heavy` in a 2G, no-swap scope. Before 15:02:50–15:03:41Z and after 15:03:53–15:04:46Z, 16 December. Both exit 0 and every goto 200. The logs are [`site-prep-before.log`](649/site-prep-before.log) and [`site-prep-after.log`](649/site-prep-after.log) (the `POS1669-BELL-RECEIPT` lines).

| | 390 | 1440 |
|---|---|---|
| before `main` `4ea73e9b` | ![](649/before-main-4ea73e9b-390.png) | ![](649/before-main-4ea73e9b-1440.png) |
| after `32282386` | ![](649/after-32282386-390.png) | ![](649/after-32282386-1440.png) |

Limits:
- These frames don't exercise the ledger's eight-second bound or its fallback (a stalled or missing ledger); the PR's tests and its independent review cover those.
- The bell's name is read from the DOM, not spoken by a screen reader.

---

## SHA-256

```
c0f9e06097d60744c379e2dd976a1483a1584022839dc57b54b930ced26b7d2e  649/after-32282386-1440-full.png
ec20f70b79075b8f26cbe84132979b531e7f6403d7bdceaa9310c195a9452143  649/after-32282386-1440.png
c5b7748ecd5ed49985a826f830b84f1279d1f138188b16d28d72e576ad6e69e6  649/after-32282386-390-full.png
17bd6a57632c091fc4fec6a7cdf4eb79ddcc4be21667d440b11bc77e7c9ede84  649/after-32282386-390.png
6580abe32d1ba1b12c9f3cfb8a5f8ede6c2023c2c440344fd585daa74f29bae3  649/before-main-4ea73e9b-1440-full.png
cf27da19c6183b4a50b911a91140a4d1f041eb432f82fa9d95142e25f61b2fc6  649/before-main-4ea73e9b-1440.png
907176142d50e4942a5961776df21db331d362686b1bed738e1276dc1c39f408  649/before-main-4ea73e9b-390-full.png
e2c770fad1ff1e091daa00cdcaa259543391abaf480065a0a71e4736c0d61305  649/before-main-4ea73e9b-390.png
4ff19ffcc4acb13cf96717b413a82a89ea13c8a65d2e41086d9f330c76b1643b  649/bell-panel-setup.mjs
05b0dc8df19a5c33d7dd5bd786853883011faffcebc446028fdf3b69c6bb98af  649/site-prep-after.log
3f507a40192b5209467cb3dd43d6832d6c83639f9ecd098d72609ff759eed43e  649/site-prep-before.log
da2d885cb3f812f6698abc53a84e500265e1966be2c3e80181c92bd6def3b7c1  650/after-35392d01-1440-full.png
cf7ce5e0921d2d8ae861d19e7c2fc2ff96e9afce3bec8af5ba1a45797a2be9a5  650/after-35392d01-1440.png
e7f9961dee044ede36b377cacf1669a089fa66bb1177986e12c8ce801e5edf01  650/after-35392d01-390-full.png
06f6830914f5b5a2dc46bd216c39c57aaecf3fe92a0b0369dc333bf5d4135a17  650/after-35392d01-390.png
21cf31908019337dda3d00a1efcc7572370e238886d1b8504c3972bd95c6dd63  650/before-main-4ea73e9b-1440-full.png
8f9193051488296aa0b24069246344c397dc99d7fdac32f56ed4c5a97bbf2d05  650/before-main-4ea73e9b-1440.png
ba35a02441d8724917ad30abb3624765952eb6cb93418e7b145bffafef05f0d7  650/before-main-4ea73e9b-390-full.png
ed1325cbf7295a9d8f3d9d9c6f60a9c6c7202de8088303269f79d61947020ab2  650/before-main-4ea73e9b-390.png
2c61c46a64d296cece08bfa0a327a944b424e952e49b88d9cf7dbbbd58b9f248  650/poll-settled-setup.mjs
6b22e8210b4725ada93bc6077fcd6331223a2bfcba52f0778720e2b0d9b71859  650/site-prep-after.log
1e23e7e1911093460635d03dfa73e3c07b094be7e1edbf0ecf48083ab115e214  650/site-prep-before.log
771844aad08ae2e390a30390c1d9225cd7edefd8adee75c8815d0b2987232905  651/after-fb333672-8s-1440.png
45a7487653153b9f22cd928db00755ba8a2902b331d62bacd6177f207ca02ecd  651/after-fb333672-8s-390.png
ac26d6335044340ca1f60fb7776c6c343e670f8333a13d6a6eebbc417da21748  651/before-main-30s-1440.png
ada6bea6bc172d772bfe992b90014e0fadc1f5e000c787671da16a4127df3b39  651/before-main-30s-390.png
7406d0c437b82432a1678798372d29b4c8ae20b0c1576be11e20bec1ea0789e8  651/setup-provenance.mjs
e5f690f0bdd0aa91a73dc402653e69c18dbf6c10e38898f47e95abf059a03ccc  651/shots-after-first-run.log
d85c4b26ae338c34db7d618eb33ec19a78f256754baf7de259bcb9ae94f0a3b7  651/shots-after.log
a82174e6efcca6eb554842c88d39dc9ab5a5fcc1b831cfa54faa266031b00f9d  651/shots-before.log
```
