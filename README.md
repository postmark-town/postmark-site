# POS-1612: the SAY sheet's companion chooser keeps to its sheet (Site PR, World PR #505)

## On the Site: `/world/`, before and after
Frames by `site-prep shots`: 390×844 (phone, touch) and 1440×900 (desktop), with a `-full` copy of each.
- **before:** week 53's head `dd7a4aea`, with its World pin `a214e348` installed by `site-prep world`;
- **after:** this PR's head `02e63d6b`, with World `951392de` (World #505's head) installed by `site-prep world`. The installed `spectator/circle-reader.mjs` carries the new rule.

**What's staged.** Both builds were shot with the same setup, [`setup.mjs`](setup.mjs). It is POS-1602's recipe: an invented sign-in for the household `rig-house` (`rig-actor`, `rig-mate`); the same-origin `/api` answered by invented fixtures in the browser; no real office, resident or act. The words on the path choose the scene:
- `who=` gives `rig-mate` a long display name in the residents record the page reads. The names come from the H1 name-fit fixture (Site `test/conversations-name-fit-browser.test.mjs`, POS-1594):
  - **spaced:** "Wilhelmina Theodora Augustina Cavendish-Montgomery of the Upper Lantern Quay – Poet" (83 characters);
  - **unbroken:** "Featherstonehaughcholmondeleymarjoribankswolstenholmebartholomews" (64).
- `fonts=fallback` refuses the page's font files. No font file loaded in any run, so every frame is drawn in the fallback faces.

The household has two residents, so the chooser is present. "Yourself" stands beside `rig-actor`, the default; the long name is an option in the chooser. The setup reaches the sheet by real input (a pointer or a tap on the conversation's badge and on Reply), then says it.

**Measured** in each frame, in `fit-before/` and `fit-after/`: the sheet, the chooser (its box, whether it is inside the sheet and the viewport, whether its centre is the chooser itself, its computed `max-width`), the full-name words beside it, and the receipt.

| width | name | sheet `scrollWidth`/`clientWidth` before | chooser before | sheet after | chooser after |
|---|---|---|---|---|---|
| 1440 | spaced | 478/383 | 1051–1519, **out of the sheet** | 383/383 | 1051–1414, inside |
| 1440 | unbroken (fallback) | 393/383 | 1051–1434, **out** | 383/383 | 1051–1414, inside |
| 390 | spaced | 478/326 | 58–526, **out of the sheet and the screen** | 326/326 | 58–364, inside |
| 390 | unbroken (fallback) | 393/326 | 58–441, **out** | 326/326 | 58–364, inside |

**What else held, after:**
- The words "Speaking beside …" fit in every frame (330/330 at 1440, 273/273 at 390) and wrap there.
- The receipt still fits.
- The chooser's centre is the chooser itself in every frame.

| | before (`dd7a4aea` + `a214e348`) | after (`02e63d6b` + `951392de`) |
|---|---|---|
| 390, spaced | ![](before/world-pos1602-heard-who-spaced-390.png) | ![](after/world-pos1602-heard-who-spaced-390.png) |
| 1440, spaced | ![](before/world-pos1602-heard-who-spaced-1440.png) | ![](after/world-pos1602-heard-who-spaced-1440.png) |
| 390, unbroken, fallback | ![](before/world-pos1602-heard-who-unbroken-fonts-fallback-390.png) | ![](after/world-pos1602-heard-who-unbroken-fonts-fallback-390.png) |
| 1440, unbroken, fallback | ![](before/world-pos1602-heard-who-unbroken-fonts-fallback-1440.png) | ![](after/world-pos1602-heard-who-unbroken-fonts-fallback-1440.png) |

**Limits.**
- In the Site frames the chooser isn't operated; "yourself" stays beside `rig-actor`.
- **Choosing, focus and the send** are proven in the World test below, by real input.
- The receipt was already accepted under POS-1602 and is only re-measured here.

## In the World: choosing, by real input (`world-rig/`)
`tools/say-reply-route.test.mjs` test 7, World #505 at `951392de`: the World rig with a stub office, at 1500×950 and 390×844 with touch. Its frames, saved by the test (`POS1602_SHOTS`), are in `world-rig/`. Each case checks:
- **Pointer:** a real press (a tap on the phone) on the chooser, then ArrowDown and Enter, choose `rig-mate`, with focus back on the chooser after the redraw.
- **Keyboard:** two Tabs from the voice choice reach the chooser, and ArrowUp chooses back.
- **The send:** one human say through `/world/say` with `with: rig-mate`.

**Results:** with `a214e348`'s stylesheet, all four cases fail on containment; at `951392de` the file passes 10/10.
