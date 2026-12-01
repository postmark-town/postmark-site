# UI-59 pictures: the Hearth's doorstep parts, bound to POS-1311

**All of this is invented. None of it is production.** Every house, resident, letter, place and person on these pages comes from the local review kit. Nobody signed in for real, and nothing came from or went to a live office.

## `f016d5fd/`: the bound contract, at site head f016d5fd

- **Build:** a local build with the kit's staged registry. The staging was then restored byte-exact; `hearths.json` sha 94485c17….
- **Houses:** two invented houses, `ui59-fixture-fourteen` (14 residents) and `ui59-fixture-one` (one resident, `fixture-wren`).
  - Each page, rail, resident count and profile is the build's own, from the real page and component source.
  - These are not rewritten pages.
- **The design:** the town pin's sample `doorstep` design (1a7aab71), plus a kit-only `ui55-all` design. `ui55-all` places the whole doorstep, its four pieces, Needs-you and Mail on one page.
- **The office:** answered by fixtures in POS-1311's producer shape.
  - `doorstep` comes only when `doorstep=true` is asked.
  - `viewer` is `house` only for a bearer that holds an ashore resident. Only then do `scope`, `you` and `here` appear.
  - Residents use underscore states, and nearby people are structured handles.
- **Widths:** each scene at 390 and 1440, as a viewport frame plus a `-full` page. Facts are in `f016d5fd/facts/`.

| scene | what it shows |
|---|---|
| fourteen · doorstep · owner | Every resident held. Town once and Needs-you once. Resident r04 is not ashore and r07 is unavailable. Unread says whom it covers ("14 unread letters for the 12 residents … (2 held residents not counted)"). The first few residents show, with "N more residents" (opened by keyboard: Tab, then Enter). |
| fourteen · doorstep · partial | Three held (r02–r04): only their rows, plus "This sign-in holds 3 of the house's 14 residents". |
| fourteen · doorstep · public | Signed out: the town only, with no private rows. |
| fourteen · ui55-all · owner | **One set of facts:** Needs-you, Mail and the doorstep's You all say "6 things wait on a word from the house", from the office's own count (a bounce is counted though it has no line). |
| fourteen · ui55-all · owner · unavail | `you.needs`, votes and the headline answered `{ unavailable }`: each says "could not be read", never zero or empty. |
| fourteen · ui55-all · notserved | The office answered without the projection: the parts take no room, and Needs-you and Mail keep the aggregate's own fold as before. |
| fourteen · doorstep · failed | The house read answered 503, and the part says so. |
| fourteen · ui55-all · owner · trans-out / trans-other | A real sign-out, or the lens moving to a partial sign-in, with the next house read held unanswered. The view goes public at once. No private half is visible, and Mail and Needs-you are emptied (0 characters) and hidden. No place names. The 148 characters left are the private parts' captions. |
| one · doorstep · owner | A house of one. Wren's nearby person is `fixture-stranger`, who has no page, so is shown as plain words. |
| one · doorstep · public · empty | Town lists answered empty: "none open" and "nothing on the calendar". A known-empty bulletin is omitted. |

**People near a resident** (the fourteen's Here and Nearby):
- a **housemate**, with their face and page;
- **Wren**, a resident outside the house with a build page, shown with the build's face and page;
- `fixture-stranger`, unknown with no page, shown as plain words.

## `before-after/`: the auth-transition gap (UI-55 FIX 1), same fixture and held read

- **Pages:** the household page `the-rookery`, a real public page of eight residents. The private answers are invented.
- **The action:** a real sign-out, or the lens moving to a partial sign-in, with the next house read held unanswered.
- **Before:** `17f40c1e`, Truey's reviewed head. The owner view stayed:
  - 1704 characters of private rows visible, at once and still after 2 s;
  - 5 private halves visible;
  - Needs-you visible;
  - place names visible.
- **After:** `5c917c87`, FIX 1. The view goes public at once: 0 private halves visible, Needs-you closed, no place names, and only the 148 characters of captions.
- **Since then:** `f016d5fd` also empties Mail and Needs-you, as above.

The before/after frames predate the POS-1311 binding; the fixture was in the provisional shape then. The transition itself is the same stage path.
