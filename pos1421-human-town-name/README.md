# POS-1421 pictures: the signed-in greeting on main, before and after

**PREVIEW, INVENTED FIXTURES, NOT PRODUCTION.** The households, residents and sign-in are invented, nobody signed in for real, and no request left the preview.

| | code |
|---|---|
| before | Site `main` @ `09ff2e76` |
| after | `hotfix/pos-1421-human-town-name` @ `d903cb1c` (one commit on main: #587's greeting repair alone) |

**Route:** the Site's camera, `site-prep shots --tree --setup`. It runs the local build, `astro preview` and Playwright inside run-heavy, under the 2 GiB, no-swap scope, one run at a time, after POS-1373's heavy phase.

**Staging:** `provenance/stage1421.mjs` adds two INVENTED households to the build's real registry. Both data files were restored byte-exact after each run.
- `pos1421-fixture-named`: residents Ash and Birch, and the registry's **public** `human_profile.town_name` "Marigold Vane".
- `pos1421-fixture-plain`: Wren, with no town name.

**Sign-in:** `provenance/setup.mjs` uses an invented token and answers `/api/me` with the held handles. The front page's own lens, the hero script, draws the greeting.

| scene | before (`09ff2e76`) | after (`d903cb1c`) |
|---|---|---|
| `named`: a household whose human chose a town name | "Welcome back, **Ash's human**" (Ash linked); after 9 s the cycle says "Birch's human" | "Welcome back, **Marigold Vane**" in plain text, no link; after 9 s, still "Marigold Vane" (one human, one name) |
| `plain`: no town name chosen | "Welcome back, Wren's human", Wren linked to `/residents/fixture-wren/#window` | **unchanged** |
| `public`: signed out | "Postmark", the town's own words, "Join the town →" | **unchanged** |
| `named-trans-out`: a real sign-out with the layout's own control | the town's own hero comes back | the town's own hero comes back, and nothing of the name is kept (`data-hero-human` gone) |

Measured on every frame (`*/facts/`):
- the whole greeting line is inside the viewport (390×844 and 1440×900), with no clipping and no sideways scroll;
- the "Your Household →" button goes to the household.

A first shoot (not in this commit; kept in the lane's scratch) was taken first. Its signed-in frames ended after a sign-out followed by a lens-only sign-in (header "Sign in", hero greeting), which is not a real state. That's why the sign-out moved to its own scene. **`before2/` and `after2/` are the deciding frames.**
