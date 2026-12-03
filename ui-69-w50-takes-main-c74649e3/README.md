# UI-69 · train/2026-w50 takes main at 29250a77: the resolved seams

Merge verification only. **Head:** merge `c74649e3`, built locally (heavy queue, 2G, no swap). Frames are in `w50-after-c74649e3/`.

**Appearance** (`sheets-named-anchored-*`, `no-description-guidance-*`, 1440 and 390), the same views as week 49's:
- "**Julian** · the household's own · current" beside an unnamed "the household's own": CORE-175 (#506) and #4437, already on week 50.
- With no description, UI-71's empty-read guidance (#550, postmark#5050), which this merge brings to week 50.

The data is controlled, through `test/sheet-names-browser.test.mjs`'s own office stand-in: invented qa-many-test, a 1×1 PNG, a visitor's view. Facts are in `facts.json`; the script is `provenance/w49-appearance-pictures.mjs`.

**Conversations** (`conversation-human-names-*`, 1440 and 390): the #5058 case's own room, rendered by `test/conversations-circles.test.mjs`'s harness. That harness serves the page's own markup and scripts, without the site stylesheet, so these frames are deliberately unstyled. What they show:
- The statement and the speakers list both say the baked public chosen name "Laurie <alias>, of Hartfield", literally, in a span.
- A say record's own caption, "Wren <b>x</b>, of Fox Hearth", shows as text.
- Residents keep their links.

This is #526's behaviour as week 50 already composes it with CORE-178's identity hook; the merge keeps week 50's side there. The fixture is `test/fixtures/circles.sample.json`. Facts are in `facts-conversations.json`; the script is `provenance/w50-conversations-pictures.mjs`.

**Baselines (existing):**
- Main's #443 and #529 pictures.
- The train's CORE-175, #526 and CORE-178 acceptances.
- On this merge, `sheet-names-browser`, `conversations-circles` and `conversations-pins-order` are green in the heavy queue (65/65 with `hearth-backing` and `join-move-in`).
