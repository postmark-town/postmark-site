# UI-49 on week 50 · after `take-w49/w49-fc8daca2` 4c3b798b (w50 f7f136c7 + w49 fc8daca2)

**Classification:** the merge's diff against week 50 is byte-identical to UI-49's diff on week 49 (cd7c088b..fc8daca2), the same twelve paths. Week 50's own 27 commits change nothing UI-49 depends on: the layout's lens, auth.mjs, ResidentFace, the mail, compose and directory pages, and Household.astro are all untouched by them. The one neighbour on the same page is HouseRail.astro (Household.astro imports it), which week 50 changed.

So these are **after-only** frames of the one scene where week 50's own change shares the frame: Wright's resident page, signed out and signed in, at 390 and 1440, scrolled to the action row. Everything else carries from week 49's accepted matrix: `pictures/ui-49-w49-02242dd3-20261130` @ fe4c35be (before cd7c088b, after 02242dd3).

**Camera:** the same setup module as week 49 (`ui49-setup.mjs`), with `?signed` as an invented token. These are local builds, not prod or dev.

**Facts** (`shots-after-4c3b798b.log`):
- Captions: 0.
- Signed out: "Sign in to write". Signed in: "✍ Write to Wright".
- Pictures 5/5, and no sideways scroll.
