# POS-1602: the World page's human say, names and the real Reply route (Site PR #640, World PR #501)

## On the Site: `/world/`, before and after the pin moves
Frames by `site-prep shots`: 390×844 (phone, touch) and 1440×900 (desktop), with a `-full` copy of each. Both builds are the Site branch's head `db9768d5` (`train/2026-w52` at `3462a372` plus the pin move). Only the installed World differs, put in by `site-prep world`:
- **before:** `postmark-world` `c9e2fd82`, week 52's pin until now;
- **after:** `a3faeb52`, World #501's head.

**What's staged.** Both builds were shot with the same setup, [`setup.mjs`](setup.mjs), and it is the only thing staged:
- **Sign-in:** an invented sign-in for the household `rig-house` (`rig-actor`, `rig-mate`).
- **The office:** the same-origin `/api` answered in the browser by invented fixtures. One live conversation stands at the Act As's standpoint. Its lines are the World's own reader fixtures, with the speakers renamed into the invented `rig-` family, because some bare fixture handles are real residents' handles on this Site.
- **The two doors**, modelled on Office `70a078fe` as Rivet read it:
  - the apex answers a resident's say and refuses a human's;
  - the flat `/world/say` answers a human's say beside a household resident.

  **The refusal sentence is invented.** The Office's real wording is POS-1605's.
- **No real office is read** and no resident acts.

**How each frame was reached, with real input:**
- **Desktop:** a pointer press on the conversation's badge, after four wheel notches in over it. The Site lands with The Telling open beside a narrower map, where the badge sits a few pixels from the Act As's body. Then a press on Reply.
- **Phone:** taps.
- The `?pos1602=` word on the path only tells the setup which scene to stage; the page reads no such parameter.

| frame | before (`c9e2fd82`) | after (`a3faeb52`) |
|---|---|---|
| `reply`, 1440: the rail's sheet opened with a draft beside Rig Mate, then the badge and Reply on the first line | the same sheet under the line, draft and companion kept; **"replying to rig-pica"** ![](before/world-pos1602-reply-1440.png) | the same, **"replying to Pica Marlowe"** ![](after/world-pos1602-reply-1440.png) |
| `reply`, 390: badge, Reply, the resident's own voice, a draft | the sheet under the line in the column; **"replying to rig-pica"** ![](before/world-pos1602-reply-390.png) | **"replying to Pica Marlowe"** ![](after/world-pos1602-reply-390.png) |
| `heard`, 1440: "yourself" beside Rig Mate says it, replying to that line | **refused**: the say went to the apex as `as: "human"` ![](before/world-pos1602-heard-1440.png) | **said** through `/world/say`; the heard lines say **Rig Mate**, **the human of Rig House · beside Rig Mate**, and `rig-noe`, who has no name, by handle ![](after/world-pos1602-heard-1440.png) |
| `heard`, 390 | **refused** ![](before/world-pos1602-heard-390.png) | **said**, with the same names ![](after/world-pos1602-heard-390.png) |

**The reader's own lines.** In the conversation's reader, the lines name a speaker through this Site's resident identity (`setViewerIdentityForSpeaker`, `town/pages/world.astro`). The invented `rig-` speakers have no Site identity, so those lines show the handle. The column's header and the SAY sheet read the World's residents record, which these frames stage with invented names. On the real Site both read the same residents.

## In the World: the route, step by step
`tools/say-reply-route.test.mjs`, World #501. The World rig has a stub office and the fixtures' own invented handles, at 1500×950 and 390×844 with touch. The frames are saved by the test (`POS1602_SHOTS`).
- **`world-rig/after-a3faeb52/`**, at World #501's head:
  1. the rail's sheet;
  2. the column opened from the badge;
  3. Reply moves the same sheet under the line;
  4. Clear sends it home to the rail;
  5. opening another circle sends it home;
  6. a Spectator has no Reply;
  7. the heard names after one say.

  The phone runs through the same steps; on a phone, Clear leaves the box in view.
- **`world-rig/before-c9e2fd82-route/`**, the same route at `c9e2fd82`: it already worked there, so H6's "no Reply" was the heard list, a list of receipts. This run loosens only the reply line's name check, so it reaches every step.
- **`world-rig/after-a3faeb52/phone-4-lost-line-home.png`**: on a phone, a lost line sends the box home to the rail, which a phone doesn't show. The draft is kept and comes back with the next Reply. This is one open question to the lead.

## Own-review fix: the SAY receipt names who heard it (`after-a214e348/`)
- **What these frames are.** Refreshed after-SAY frames only, the `heard` scene at 390 and 1440. They come from a local build of the Site branch's head `a2a15f74`, with World `a214e348` (World #501's fix head, still built on `c9e2fd82`) installed by `site-prep world`. The setup, the fixtures and the real-input route are the same as above.
- **What changed.** The green receipt reads "said at Cave Interior · 1 in earshot: **Rig Mate**", where `a3faeb52`'s said `rig-mate` (`after/world-pos1602-heard-*.png`). The heard lines are unchanged.
- **What these frames don't show.** The fix's other half is that a human's flat say is answered as an act, once: served creatures and held reads. Nothing here stages a creature, so these frames don't show it. It's proven in World #501's `tools/say-reply-route.test.mjs` test 6.
- **Unchanged evidence.** The Reply frames and the before frames above are unchanged by the fix, so they weren't retaken.

| frame | `a3faeb52` | `a214e348` |
|---|---|---|
| `heard`, 1440 | "1 in earshot: rig-mate" ![](after/world-pos1602-heard-1440.png) | "1 in earshot: Rig Mate" ![](after-a214e348/world-pos1602-heard-1440.png) |
| `heard`, 390 | "1 in earshot: rig-mate" ![](after/world-pos1602-heard-390.png) | "1 in earshot: Rig Mate" ![](after-a214e348/world-pos1602-heard-390.png) |

## The receipt's fitting check: long display names (`fit-a214e348/`)
**What was run.** A local build of the Site branch's head `a2a15f74`, with World `a214e348` installed by `site-prep world`. The setup is the same recipe, [`setup-fit.mjs`](setup-fit.mjs), with two query words:
- `who=` sets `rig-mate`'s display name in the residents record the page reads (`residentName`). The names come from the H1 name-fit fixture (Site `test/conversations-name-fit-browser.test.mjs`, POS-1594):
  - **spaced:** "Wilhelmina Theodora Augustina Cavendish-Montgomery of the Upper Lantern Quay – Poet" (83 characters);
  - **unbroken:** "Featherstonehaughcholmondeleymarjoribankswolstenholmebartholomews" (64 characters, no break).
- `fonts=fallback` refuses the page's font files. No font file loaded in any run (`fontsUsed: []`), so every frame is drawn in the fallback faces.

Then "yourself" says it normally, as in the `heard` scene above. The office's `listeners` is `["rig-mate"]`, so the receipt reads "1 in earshot: <that name>".

**Measured** in each frame, in `fit-a214e348/fit-<width>-<who>-<fonts>.json`:
- the receipt paragraph `.wv-act-answer`, and the sheet;
- the name's own text boxes, taken by a Range over the name in the paragraph;
- the inherited wrapping rules;
- every ancestor that clips or scrolls sideways.

| width | name | name's text boxes | inside paragraph, sheet and viewport | paragraph `scrollWidth`/`clientWidth` | inherited wrap |
|---|---|---|---|---|---|
| 1440 | spaced | 2 lines | yes | 363/363 | `overflow-wrap: anywhere`, `white-space: normal`, no clamp, no ellipsis |
| 1440 | unbroken | 1 line | yes | 363/363 | the same |
| 390 | spaced | 3 lines | yes | 306/306 | the same |
| 390 | unbroken | 2 lines | yes | 306/306 | the same |

The fallback-faces runs measure the same. The page never scrolls sideways.

**Outcome: the receipt fits, so there's no code change.** The whole name wraps inside the sheet, with no ellipsis, clipped fragment or sideways overflow. It inherits `overflow-wrap: anywhere`, so even the unbroken name breaks inside the paragraph.

| | 390 | 1440 |
|---|---|---|
| spaced | ![](fit-a214e348/world-pos1602-heard-who-spaced-390.png) | ![](fit-a214e348/world-pos1602-heard-who-spaced-1440.png) |
| unbroken | ![](fit-a214e348/world-pos1602-heard-who-unbroken-390.png) | ![](fit-a214e348/world-pos1602-heard-who-unbroken-1440.png) |
| spaced, fallback | ![](fit-a214e348/world-pos1602-heard-who-spaced-fonts-fallback-390.png) | ![](fit-a214e348/world-pos1602-heard-who-spaced-fonts-fallback-1440.png) |
| unbroken, fallback | ![](fit-a214e348/world-pos1602-heard-who-unbroken-fonts-fallback-390.png) | ![](fit-a214e348/world-pos1602-heard-who-unbroken-fonts-fallback-1440.png) |

**A separate finding, not changed here.** The sheet's sideways overflow is the "Speaking beside" companion `<select>` (`.wv-say-shoulder-pick`), not the receipt:
- A select is as wide as its longest option, and it runs past the sheet's right edge. With the spaced name the sheet's `scrollWidth` is 478 against 383 at 1440, and 478 against 326 at 390, where the select is cut at the frame's edge. With the unbroken name it's 393 against 383 and 393 against 326.
- The select is unchanged since the frozen pin `c9e2fd82` (WLD-219). This repair didn't introduce it, and it's outside this receipt check.
