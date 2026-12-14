# POS-1596: pronouns and two taps on both conversation views; the note whole on screen (Site PR #637)

Frames by `site-prep shots`: 390×844 (phone, touch) and 1440×900 (desktop), with a `-full` copy of each. Each was taken from a local build with the World pinned for week 52 (`postmark-world` `c9e2fd82`, installed by `site-prep world`).

- **Before:** `12c0d5ce`, the `train/2026-w52` base.
- **After:** `7e6b51b5`. Its page source is the same as the PR's head `49c0f6ae`, which changed only the test since.

Both builds were shot with the same setup, [`setup.mjs`](setup.mjs), and it is the only thing staged.
- **The town is invented**, answered in the browser's own requests: one room in which a resident opens and the house's human answers beside another resident. The residents' faces are invented too.
- **The pronouns come by their real roads:**
  - a human's on their own line (the office's `pronouns`);
  - a resident's in the page's baked roll, `data-resident-pronouns`. This repository's committed roll writes none, so the served page carries the invented residents' there.
- **No resident speaks** and no real office is read.
- **Each frame shows one deciding case, reached by real input:** a touch tap at 390, the Tab key at 1440. The setup logged what each input did, and that log is quoted below.

| frame | input | before (`12c0d5ce`) | after (`7e6b51b5`) |
|---|---|---|---|
| main page's card, 390 | a tap on the resident beside the human | the note shows, **cut at the card's edge** ("tap again: profi") ![](before/conversations-390.png) | the whole note, "he/him · tap again: profile", inside the card ![](after/conversations-390.png) |
| main page's card, 1440 | Tab to that resident | "he/him" (this always worked) ![](before/conversations-1440.png) | the same ![](after/conversations-1440.png) |
| one conversation, 390 | a tap on the human's name in the statement | **nothing** (no pronouns, not even focus) ![](before/conversations-circle-61004-390.png) | "they/them" ![](after/conversations-circle-61004-390.png) |
| one conversation, 1440 | Tab to the resident's name in the statement | focus, **no pronouns** ![](before/conversations-circle-61004-1440.png) | "he/him" ![](after/conversations-circle-61004-1440.png) |
| one conversation, 390 (`?shot=b`) | a tap on the resident's name in the statement | **left at once** for `/residents/moss-tern/` (an invented resident, so the site's "That page isn't here") ![](before/conversations-shot-b-circle-61004-390.png) | "he/him · tap again: profile", still on the conversation ![](after/conversations-shot-b-circle-61004-390.png) |
| one conversation, 1440 (`?shot=b`) | Tab to the human's name in the statement | **Tab never reaches it** (the name is not focusable) ![](before/conversations-shot-b-circle-61004-1440.png) | "they/them" ![](after/conversations-shot-b-circle-61004-1440.png) |

**Notes:**
- The `?shot=b` query only tells the setup which name to press. The page reads no such parameter.
- A hover's title tooltip is the browser's own and doesn't appear in a screenshot. The test reads the title the hover shows.
