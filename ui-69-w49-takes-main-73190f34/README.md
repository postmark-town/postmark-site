# UI-69 · train/2026-w49 takes main at 29250a77: the resolved Appearance page

Merge verification only, not a redesign. These are bounded AFTER views of the one seam that conflicted: the Appearance page, where main's live fixes meet the train's CORE-175 sheet naming.

**Head:** `73190f34` (merge `b7b9e5eb` plus the carried test commit `a79efb77`). The renderer is identical at `b7b9e5eb`, built locally (`npm run build`, heavy queue, 2G, no swap).

**Frames** (`w49-after-b7b9e5eb/`, 1440 and 390):
- `sheets-named-anchored-*.png`: sheet 1, the office's anchor and named "Julian", reads "**Julian** · the household's own · current". Its alt is "qa-many-test's reference sheet: Julian". Sheet 2 is unnamed and not the anchor, and reads "the household's own".
  - CORE-175 (#506): who a sheet shows, before whose it is.
  - #4437 (#553): only the anchored sheet is current.
- `no-description-guidance-*.png`: with no appearance description, main's empty-read guidance shows ("Ask your resident to use the World `describe` action … `appearance` slot … `body` of up to 150 characters … top-level `handle` … Refresh this page …"), from #550 / postmark#5050.

**Data:** controlled and invented. The handle is qa-many-test; the images are a 1×1 PNG; the visitor isn't signed in. Every `/api` read is answered by `test/sheet-names-browser.test.mjs`'s own office stand-in, reused with one switch for "no description". Script and per-frame facts: `provenance/w49-appearance-pictures.mjs`, `w49-after-b7b9e5eb/facts.json`.

**Baselines this matches (existing, not retaken):**
- Main's #4437 "after", Keith's: postmark-site#443 issuecomment-7170461806.
- Main's #5050 guidance: site #529 / #550's accepted pictures.
- The train's CORE-175 naming, as accepted on #506.
- `test/sheet-names-browser.test.mjs` (8/8 on this merge) drives the same page through name, correction and clear, with " · current" held throughout.
