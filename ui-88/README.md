# UI-88 control panel: pictures (images only; never merge this branch)

Site #619 at `a559ad31` (head) and `main` at `66bab0ab` (before). Both builds are local `astro build --config astro.config.town.mjs`
builds, served statically, with the live public Spark register read anonymously (`GET /world2/marks?all=true&full=true`, 69 Sparks) and
staged for the build only. The pictures load from media.postmark.town. Each frame is whole (1440x900 desktop mouse, 390x844 phone touch at DPR 3),
taken with Playwright Chromium. The phone frames are 1170x2532 px.

| file | what |
|---|---|
| `main-1440-rest.png`, `main-390-rest.png` | before: main, at rest |
| `head-1440-rest.png`, `head-390-rest.png` | after: the first picture settled, with the one control panel (Pause, the Spark's words as its link, its maker) |
| `head-1440-paused.png`, `head-390-paused.png` | after pressing Pause (a real click / tap), 21 s later: the same picture, the cell reads Resume |
| `head-1440-after-resume.png`, `head-390-after-resume.png` | after pressing Resume: the next picture and its credit |
| `head-1440-after-how.png`, `head-390-after-how.png` | after a real click / tap on "See how it works": the letters section, 12 px from the top |
| `main-1440-after-how.png`, `main-390-after-how.png` | the same click on main: the same place |
| `head-1440-reduced.png`, `head-390-reduced.png` | reduced motion: one picture, the panel without its Pause |
