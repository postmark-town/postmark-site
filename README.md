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
