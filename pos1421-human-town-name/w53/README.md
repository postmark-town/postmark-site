# POS-1421 on week 53: the greeting, the home door, the brand's gap and the scroll cue (append commit; everything earlier is unchanged)

**PREVIEW, INVENTED FIXTURES, NOT PRODUCTION.** Every request off the local preview was aborted; `/api/` was answered by the kit (greeting) or refused (landing). No real sign-in.

> **Correction, 12 December ~20:30Z (record only; no picture, fact or kit was retaken or rewritten).** The independent review at `20c73622` found two record faults in this README as first published at `1472282e`. Both are corrected below, and each amended line says so. The images, facts and kits are byte-for-byte as captured; the earlier wording is this file's own history at `1472282e`.
>
> 1. **The greeting set's "after" was built from `c20456a9`, not `20c73622`.**
>    - **The recorded pin.** The shoot printed the tree's state immediately before each build, in the same command: `git status --short` printed nothing (a clean tree) and `git rev-parse --short HEAD` printed `03b998d93` before `w53-before` (ended 19:18:52Z), then, after `git switch hotfix/pos-1421-human-town-name`, printed `c20456a94` before `w53-after` (ended 19:23:27Z). `c20456a9` is the merge of `d903cb1c` with `03b998d9` (committed 19:14:15Z). `20c73622` was committed at 19:27:56Z, after this shoot. The first README labelled it from the branch's later head; that was wrong.
>    - **Source equivalence for what these frames show.** `git diff c20456a9 20c73622` touches only the landing: `VisitorLanding.astro`, `visitor-landing.mjs`, `visitor-landing-examples.mjs`, `visitor-landing.css` (two rules, both under `.pm .pm-landing`) and two tests. `town/pages/index.astro` (the greeting, its script and its CSS) and the layouts are byte-identical between the two. A signed-in reader's page hides the landing (`html[data-lens] .pm-landing { display: none; }`, `index.astro`). So the **signed-in** frames (`named-*`, `plain-*`) show what `20c73622` renders for the greeting, by unchanged source, not by a retake.
>    - **What they do not show.** The **signed-out** frames (`public-*`, and the visible page after sign-out in `named-trans-out-*`) show week 53's landing *without* `20c73622`'s gap and caption. Their viewport images are byte-identical before and after (`public-390`, `public-1440`, `named-trans-out-390`, `named-trans-out-1440`), because both builds predate those landing changes. For items 1, 2 and 5 the landing set `w53/landing/` is the fresh one: its after build printed `20c736228` immediately before it (19:35:41Z).
> 2. **`inFrame` is only a bounds check.** The kit computes `inFrame` as `r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth` on the hero line's box. It does not check visibility, so a hidden 0×0 box reads `inFrame: true`. Signed out, week 53 hides the signed-in hero (`html:not([data-lens]) .pm-index { display: none; }`), and its box is 0×0. So `inFrame: true` in the `public-*` facts and in every `afterSignOut` fact means nothing; the facts are kept as captured. **What sign-out shows:** the hidden hero's DOM is reset (`title: "Postmark"`, `human: null`, the town's under-line, `data-hero-human` gone). That is DOM evidence, not a visible frame. The visible frame after sign-out is the visitor landing. Where `inFrame: false` is quoted below (the phone greeting at y 820–855 of 844), the box is real and visible, so the reading stands.

| | code |
|---|---|
| before | `train/2026-w53` @ `03b998d9` (the target #607 was retargeted to) |
| after, `w53/greeting/` | **`c20456a9`** (the merge of #607's `d903cb1c` with `03b998d9`), as recorded at the shoot (*amended; first published as `20c73622`*). The greeting's source is unchanged from it to `20c73622` (see the correction above). |
| after, `w53/landing/` | `hotfix/pos-1421-human-town-name` @ `20c73622` (items 1, 2 and 5) |

**Route:** the Site's camera, `site-prep shots --tree --setup` (local build, `astro preview`, Playwright), inside run-heavy under the 2 GiB, no-swap scope, one run at a time.
- 19:14–19:23Z: the greeting (before `03b998d9`, after `c20456a9`).
- 19:29–19:38Z: the landing, after Plumb i1's phase ended 19:29:27Z (before `03b998d9`, after `20c73622`).

## `w53/greeting/`: item 4, signed in (setup `provenance/setup.mjs`, staging `provenance/stage1421.mjs`)

The invented households are `pos1421-fixture-named` (Ash and Birch; public town name "Marigold Vane") and `pos1421-fixture-plain` (Wren, no name).
- **Before:** "Welcome back, Ash's human", then "Birch's human" as the cycle turns.
- **After:** "Welcome back, Marigold Vane", plain text, unchanged through the cycle.
- **Fallback:** "Wren's human", drawn with week 53's own CORE-178 mention, on both sides.
- **Sign-out** (*amended*): the hidden signed-in hero's DOM resets to the town's words, and nothing of the name is kept (`afterSignOut`: `title: "Postmark"`, `human: null`). That is DOM evidence. The visible frame after sign-out is the visitor landing, as it was before `20c73622` (see the correction above). Its `inFrame: true` is the bounds check on a hidden 0×0 box, not a visible hero.
- **Phone frames are `-full`:** at 390 the greeting is below the first screen on week 53's page (facts `inFrame: false`).

## `w53/landing/`: items 1, 2 and 5, signed out (setup `provenance/landing.mjs`)

- `vl-rest`: the hero at rest.
- `vl-tap`: a REAL press on "See how it works ↓" (a touch at 390, a mouse press at 1440, at the button's centre, checked to be the button). The frame is where the press left the page.
  - *Amended label, input only:* the kit's touch starts **from rest** (scrollY 0, the button where the page first paints it, at y 831 of 844). The CI browser test's `tap` helper is a different instrument: it calls `scrollIntoView({ block: "center" })` first, so it touches a button already moved to mid-screen, under reduced motion. **Neither is a real Android device**; both are headless Chrome with touch emulation.

| | before (`03b998d9`) | after (`20c73622`) |
|---|---|---|
| 1 · the home card's link | `/residents/rei/` | `/residents/rei/#home` |
| 2 · brand → "The World" at 1440 | 0 px | 32 px (the links fold away at 390, as before) |
| 5 · "See how it works ↓", real touch at 390 | the Letters to 12 px from the top (`#letters`) | the same |
| 5 · the same, mouse at 1440 | the Letters to 12 px | the same |
| 5 · the cue | "SCROLL ↓", user-select auto, pointer-events auto, a touch lands on it | "scroll down ↓", user-select none, pointer-events none, a touch lands on the hero behind it; aria-hidden, no role or tab stop, its own style |

**Not reproduced, honestly labelled:** headless Chrome at 390×844 with touch emulation did not reproduce "Tapping See how it works ↓ didn't move the page". The tap scrolled to the Letters before the change too. At rest, the button's centre is at y 831 of 844, the bottom edge of this frame. On a real Android Chrome, whose toolbars shorten the visible height, it would sit at or under the fold or the bottom bar, which may matter; no real device was used. A held touch on the cue selected nothing in emulation either, so the text selection is not reproduced here. The fix makes it unselectable regardless. **The Android "See how it works" report stays outstanding:** not fixed, not called as designed, and no cause is claimed.
