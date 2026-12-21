# POS-1676: a Mail card stays inside a phone's screen at increased zoom

## The historical before (the tester's own, not copied here)

CrimsonLace (the Maddox House), week 52 L1 retest on Testing, 16 December 2026:
- the report: https://github.com/postmark-town/postmark-blueprints/discussions/100#discussioncomment-20457019
- their two Android screenshots, each 945×2048: https://github.com/postmark-town/postmark-blueprints/discussions/100#discussioncomment-20457117
  - the first is **increased zoom**: the card with "Elijah Rowan Hale-Maddox – UAT Poet" runs past the right edge, and so does the card under it. The name is on one line.
  - the second is **reduced zoom**: the card fits.

They aren't republished here, because they show a real letter's words. They record no zoom percentage, CSS viewport or deployed pin.

## The local pictures (this folder)

**Every letter, thread and household is invented** (POS-1676's fixture). The resident names are:
- the reported one, "Elijah Rowan Hale-Maddox – UAT Poet";
- "Wilhelmina Theodora Augustina Cavendish-Montague", a spaced name at the 48-character shown cap;
- "Featherstonehaughcholmondeleymarjoribankswolstenholmebartholomews", an unbroken name past the cap, which is shown as its first 48 characters and "…";
- "Elm" and "Wren", the short controls.

**How they were made:**
- **The page:** the real `/mail/` page, built with Astro from pool tree site-4, the data answered by a Vite load hook (`records/make-probe.mjs`, generated from `test/mail-card-zoom-browser.test.mjs`).
- **The browser:** headless Chromium via CDP.
- **Each frame** is a whole viewport at the page's own scale 1, as `initial-scale=1` opens it on a phone. Nothing is clicked or focused.

**The sets:**
- **`before-main-452627ae/`:** main's `MailConversations.astro` at `452627ae` (the live code's base).
- **`after-branch/`:** the branch `hotfix/pos-1676-mail-card-zoom`'s own component, at the fix commit `ccb81bcb`.

**The views:**

| view | what it is |
|---|---|
| `desk-1440` | desk, 1440×900 CSS px |
| `phone-390` | phone, 390×844 CSS px, no zoom |
| `phone-390-zoom-150` | **150% page zoom, simulated:** CSS viewport 260×563, device scale 1.5, so the frame is 390 device px wide |
| `phone-390-zoom-200` | **200% page zoom, simulated:** CSS viewport 195×422, device scale 2. This is narrower than WCAG's 320 px reflow case |
| `phone-390-text-150` | **150% text, simulated:** the browser's default font size at 24 px instead of 16, at 390 CSS px |

The zoom views and the text view are simulations, not Android's own zoom setting. The tester gave no percentage.

**Each view has two frames:**
- `-reported`, at the list's top (the reported card, then the shown-cap card);
- `-unbroken`, with the unbroken-name card at the top.

## What they show

| view | before (main 452627ae) | after (branch ccb81bcb) |
|---|---|---|
| desk-1440 | two columns, all inside | **byte-identical** to before |
| phone-390 | every card runs past the right edge (the page is 450 px wide). The unbroken name sets one width for the whole column, so the reported name sits on one line, cut off. This is a harder page than the tester's reduced-zoom one; see "Limits" | every card is inside, 330 px wide. The reported name is on one line, as unzoomed before. The unbroken name breaks inside itself across 2 lines |
| phone-390-zoom-150 | as the tester's picture: the reported card and the cards under it run past the right edge, with the name on one line (page 450 px against a 260 px screen) | the reported name wraps at its spaces onto 2 lines inside the card. The shown-cap name takes 3 lines, and the unbroken name 3 |
| phone-390-zoom-200 | the same overflow (page 450 px against 195 px) | inside: the reported name takes 4 lines and the unbroken name 5, each face beside the name's first letters |
| phone-390-text-150 | every card runs past the right edge (page 637 px against 390 px) | inside: the reported name takes 2 lines, and the unbroken name 2 |

`records/before-main-452627ae.txt` and `records/after-branch.txt` have each view's measured page and card widths and every name's line count.

## Limits
- **Testing's page 1 couldn't be read here** (the Access wall, not retried). On main, the reported card alone does **not** overflow at any simulated zoom: its name wraps at its spaces. Page 1 of the build's committed letters doesn't overflow either.
- **The mechanism:** the phone column grows to the widest unbreakable run on any card on the page. Three such runs each make main overflow, with only a short control beside them:
  - an unbroken name: from 390;
  - the reported name with no-break spaces: at 200%;
  - a letter that opens with one long link: from 390, and it is cut by 143 px even at the desk.
- **Acceptance:** Testing at a phone width with increased zoom remains the live done line; these local pictures don't claim it.
