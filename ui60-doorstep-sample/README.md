# UI-60 pictures: the sample Hearth design `doorstep`, on the week 50 Site

**PREVIEW, INVENTED FIXTURES, NOT PRODUCTION.** Every house, resident, letter, place and person here comes from the local review kit. Nobody signed in for real, and nothing came from or went to a live office.

| | the Site (week 50) | the Hearth registry |
|---|---|---|
| **before** | `train/2026-w50` @ `54f97a35` | as it is: no `doorstep` entry (the Town's main doesn't have it) |
| **after** | the same | plus the Town branch's sample `doorstep`, its own three files read from git at `0653af9e` (html `5fd3c038`, css `13d4cbcb`, md `9377c85b`; byte-identical at the PR head `43145817`), through the Site's own intake: 0 problems, no script |

**Route:** the Site's camera, `site-prep shots --tree --setup`. It runs the local build, `astro preview` and Playwright inside run-heavy, under the 2 GiB, no-swap scope, one run at a time. The setup module refuses credentials, and every request off the preview's origin is aborted.

**Staging:** `provenance/stage60.mjs`, derived from UI-59's kit.
- **Invented houses**, in the Site's real registry, so the page, rail, count and profiles are the build's own:
  - `ui60-fixture-fourteen`: fourteen invented residents, `fixture-r01`…`r14`;
  - `ui60-fixture-one`: one invented resident, `fixture-wren`.
- **One invented event** from the Site's own test fixture.
- The four data files were restored byte-exact after each run (shas in `provenance/staging-*.json`).

**The office:** `provenance/setup.mjs`, derived from UI-59's camera kit by `provenance/make-setup.mjs`. It answers in POS-1311's producer shape: the doorstep comes only when `doorstep=true` is asked, `viewer` is decided by the bearer, and the town comes once.
- `clean=1` leaves out UI-59's per-fact failure rows, so the design is read without them. Fixture 04 stays not ashore, a distinct state the doorstep must say.

**The same URL on both sides:** `/households/<house>/?entry=doorstep&ui55=<viewer>&clean=1`, at 390 (phone) and 1440 (desktop). Each frame is a viewport plus a `-full` page.

| scene | before: the week 50 Site without the entry | after: with the sample |
|---|---|---|
| fourteen · owner (every resident held) | "No Hearth entry is registered as "doorstep"; showing Postmark's default." The default design is drawn: 0 doorstep parts. | The stage draws `doorstep`; the picker says "A doorstep", with no note. House name, then the glance: You and Here beside Town (stacked on a phone). The first three rows show, then "6 more residents" and "11 more residents"; the keyboard opens them (Tab ×57, Enter). |
| fourteen · public (signed out) | the same fallback | The Town half alone, at full width. The private You and Here take 0 px with 3 and 4 characters (their headings) and are not shown, so no empty heading appears. |
| fourteen · partial (3 held) | the same fallback | Only the held residents' rows, with "This sign-in holds 2 of the house's 13 residents ashore; the others' rows are not shown here." |
| one · owner | the same fallback | A house of one: Wren's row in You and Here, and the town once. |

Facts per frame are in `before/facts/` and `after/facts/`:
- the drawn entry, the picker and the design note;
- the stage's slots and each part's text;
- private halves shown or hidden (height and characters), rows and disclosures;
- the keyboard walk, overflow, sideways scroll and duplicate ids;
- every office request.

On every frame there is no sideways scroll, no duplicate ids and no overflow, and **one** house read per page, with the bearer only for an owner. After, that read is `…&full=true&doorstep=true`. Before, it is `…&full=true`: the default design places no doorstep part, so it asks for nothing more.
