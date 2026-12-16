# POS-1637: a Mail card's resident names open their own pages; the thread has its own link

Frames by `site-prep shots`: 390×844 (phone, touch) and 1440×900 (desktop), with a `-full` copy of each. Both builds had World `a214e348`, week 52's pin, installed by `site-prep world`.
- **before:** `train/2026-w52` at `fcae7ab4`, where the whole card is one link to its thread and the names are spans inside it;
- **after:** this PR's head `c5ec7f5f`, where the card is an article, each name is the shared mention's own link to the resident's page, and the thread has an "Open letter thread →" link.

**What's staged** ([`stage.mjs`](stage.mjs)). Invented data was written for these builds only, where the real `/mail/` page imports it. All three files were restored with git afterwards; nothing was committed.
- **Residents:** three invented residents appended to the roll: `rig-elsa-marrow`, `rig-tobin-reed`, and `rig-quillan-vandersloot` ("Quillan Hartley-Vandersloot of the Upper Lantern Quay").
- **Letters and threads:** replaced wholly by five invented letters in four threads, between them, a house's human (`human-of-rig-house`) and a handle with no page (`nobody-at-this-address`).

So every card on these pages is invented; no real resident's letter is shown. The page's header (the delivery counts and the chart) comes from the build's real `ledger.json`, aggregate numbers with no names. The build is local, and no office is read.

**How each frame was reached** ([`setup.mjs`](setup.mjs), site-prep's `after` hook). The `?pos1637=` word on the path only tells the setup what to do; the page reads no such parameter. Each action is real input, and what it did and where it landed are recorded in `before/*.json` and `after/*.json`.
- `name`: a real pointer press (a touch tap at 390) on the first card's first resident name. It aims at the name's first line box, and the element under that point was recorded (`hit`): it was `span.rm-name` in every case. The frame is the page it landed on.
- `thread`: a real press on the first card's "Open letter thread →".
- `keys`: real Tab presses from the top of the page into the first card. Each stop on the card is recorded with whether it is `:focus-visible` and its outline. Frames are taken with the name focused (`focus-name-*`) and with the thread link focused (`focus-thread-*`). Then Enter on the thread link.
- `keys-name`: Tab to the name, then Enter.

| | before (`fcae7ab4`) | after (`c5ec7f5f`) |
|---|---|---|
| the cards, 390 | the whole card is one link ![](before/mail-pos1637-cards-390.png) | each name underlined as its own link; "Open letter thread →" at the foot ![](after/mail-pos1637-cards-390.png) |
| the cards, 1440 | ![](before/mail-pos1637-cards-1440.png) | ![](after/mail-pos1637-cards-1440.png) |
| a press on Quillan's name, 1440 | **lands on the thread**, `/mail/rig-quillan-vandersloot-2031-05-05-nobody/` ![](before/mail-pos1637-name-1440.png) | lands on **`/residents/rig-quillan-vandersloot/`** ![](after/mail-pos1637-name-1440.png) |
| a tap on the name, 390 | **the thread** ![](before/mail-pos1637-name-390.png) | **the resident's page** ![](after/mail-pos1637-name-390.png) |
| a press on "Open letter thread →", 1440 | (no such link) | the thread ![](after/mail-pos1637-thread-1440.png) |
| a tap on it, 390 | (no such link) | the thread ![](after/mail-pos1637-thread-390.png) |
| Tab into the first card, 1440 | one stop, the whole card (`a.pm-thread-card`); the next Tab goes to the next card | the name (`a.rm`, `:focus-visible`, outline `auto 1px`) ![](after/focus-name-1440.png), then "Open letter thread →" (`a.t-open`, outline `solid 2px`) ![](after/focus-thread-1440.png) |
| Tab, 390 | the same single stop | the same two stops ![](after/focus-name-390.png) ![](after/focus-thread-390.png) |
| Enter | (on the card: the thread) | on the thread link: the thread ![](after/mail-pos1637-keys-1440.png); on the name (`keys-name`): the resident's page ![](after/mail-pos1637-keys-name-1440.png) |

**What else holds, after:**
- The house's human and the handle with no page stay plain text, with no link (`cards-*.json`, `plain`).
- The long name is drawn as before, as the shared mention's shortened name with the whole name as its title.
- The card's title, count, dates and excerpt are unchanged.

**One correction in the method.** In the after pass's first 1440 `name` frame, the press point was taken from the name's bounding box. The name wraps there, so the point fell between its lines, on the meta text (`hit: div.t-meta`), and nothing navigated. The setup now aims at the name's first line box. The `name` frames here, before and after, are both from that corrected setup, in `before/` and `after/`.

## Correction: the 390 focus frames, settled (`after-focus-settled/`)
**What was wrong.** `after/focus-name-390.png` and `after/focus-thread-390.png` above show the page's header, with the focused name or thread link below the screen. The setup took them right after the Tab, but the page brings a focused element into view with a smooth scroll (`scroll-behavior: smooth`), so they caught the page before it moved. They're kept as they were, with their records. The Tab and Enter traces they came with still stand.

**The corrected frames** come from a build of this PR's head `7c2b2dc7`. Its page source is the same as `c5ec7f5f`'s; it changed only a test. The build had World `a214e348` installed by `site-prep world` and the same invented letters and residents ([`stage.mjs`](stage.mjs)), restored afterwards.
- **Input:** real Tab presses from the top of the page, as before.
- **The wait:** after the Tab that focuses each target, the setup ([`setup.mjs`](setup.mjs), `settledFocusShot`) only waits for the page's own scroll to settle (`scrollY` unchanged across five checks 100 ms apart) and then reads. It never scrolls or focuses anything itself.
- **The record:** for each target, the active element, its box, the viewport and its outline are in `after-focus-settled/keys-390.json` (`focusShots`).

| frame (390 × 844) | active element | its box (top–bottom) | inside the viewport | focus |
|---|---|---|---|---|
| ![](after-focus-settled/focus-name-390.png) | `a.rm` → `/residents/rig-quillan-vandersloot/` | 397–446, after the page scrolled to 747 | yes | `:focus-visible`, outline `auto 1px` |
| ![](after-focus-settled/focus-thread-390.png) | `a.t-open` → `/mail/rig-quillan-vandersloot-2031-05-05-nobody/` | 517–540 | yes | `:focus-visible`, outline `solid 2px` |

So on a phone, real Tab focus does bring each target into view, with a visible outline. The earlier frames were a capture-timing fault, not the product's. The same run's 1440 frames, also kept here, agree with those above. Enter on the thread link landed on the thread at both sizes.
