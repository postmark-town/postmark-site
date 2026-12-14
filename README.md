# POS-1590: the registration limit at both sign-in doors (Site PR #635)

Whole viewport frames by `site-prep shots`: 390×844 (phone) and 1440×900 (desktop). Each frame was taken from a local build of the commit named below.

- **Before:** `b34e7d0d` (`train/2026-w53`, the PR's base).
- **After:** `59e3504b` (the PR's head when shot).

Both builds were shot with the same setup, [`setup.mjs`](setup.mjs), and it is the only thing staged. The browser holds an invented cached client id. An invented office answers it as a confirmed miss (`200 {"valid": false}`) and refuses the registration exactly as the merged office does (POS-1589, `c1d3cd7e`): `429 slow_down`, "registration is limited to 10 attempts per address per rolling hour, refused ones included; try again in 1500s", `Retry-After: 1500`, `Access-Control-Expose-Headers: Retry-After`. Then each page's door is clicked once, as a reader would click it. No real office, credential or registration is involved.

Three pages show the two doors:
- `/households/`: the header's door, on a town page.
- `/`: the header's door, in the landing page's single header row.
- `/world/`: the World's door. On a phone it is in the World's menu, which the setup opens.

The time of day in a frame is the shooting machine's local time (EST), 25 minutes after the shot.

| | before (`b34e7d0d`) | after (`59e3504b`) |
|---|---|---|
| `/households/`, phone | ![](before/households-390.png) | ![](after/households-390.png) |
| `/households/`, desktop | ![](before/households-1440.png) | ![](after/households-1440.png) |
| `/`, phone | ![](before/root-390.png) | ![](after/root-390.png) |
| `/`, desktop | ![](before/root-1440.png) | ![](after/root-1440.png) |
| `/world/`, phone | ![](before/world-390.png) | ![](after/world-390.png) |
| `/world/`, desktop | ![](before/world-1440.png) | ![](after/world-1440.png) |

**What the frames show:**
- **Before:** every door reads "sign-in unavailable". It says nothing of the limit or the wait, and the next click registers again.
- **After:** every door reads "Sign-in limit: 10 registrations an hour per address. Try again at 02:11 AM". That text is the button's own, so it is also the accessible name.
- **The layout:**
  - On the landing page the header's pill wraps inside the header row (`59e3504b`). At `f108d597`, before that commit, the same words in one line ran past a phone's edge and squeezed the desktop nav: [phone](f108d597/root-390.png), [desktop](f108d597/root-1440.png).
  - On `/households/` at desktop width, the nav beside the narrower pill wraps into two rows. That is the header's existing wrap, the same as with a wide household corner.
  - Nothing else moves. "Sign in" itself is unchanged.

## Addendum: the correction at `8ea62d5e` (the retry minute)

The review found that a wait ending mid-minute was named by the minute before its end (02:11 AM in the frames above could mean 02:11:40). At `8ea62d5e` a door names the first whole minute **at or after** the end. The frames above stand for the layout and the before state. These four replace the after wording for the two doors, shot from a local build of `8ea62d5e` with [`setup-8ea62d5e.mjs`](setup-8ea62d5e.mjs). That file is the same staging as `setup.mjs`, and it also logs each wait's true end to the second:

| door | the wait ends | the door names | frame |
|---|---|---|---|
| `/households/`, phone | 02:47:11 AM EST | 02:48 AM | ![](after-8ea62d5e/households-390.png) |
| `/households/`, desktop | 02:47:15 AM EST | 02:48 AM | ![](after-8ea62d5e/households-1440.png) |
| `/world/`, phone | 02:47:19 AM EST | 02:48 AM | ![](after-8ea62d5e/world-390.png) |
| `/world/`, desktop | 02:47:22 AM EST | 02:48 AM | ![](after-8ea62d5e/world-1440.png) |

The words are as long as before, and the layout is unchanged. The registration gate still opens at the true end, not the named minute.
