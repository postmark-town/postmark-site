# POS-1595 pictures (images only; never merged)

Evidence for [postmark-site#641](https://github.com/postmark-town/postmark-site/pull/641), "the chosen Speaking as survives a reload". Each frame shows the same walk: choose the human in Speaking as, pin the room, then reload (F5) in the same tab.

## `actual-site/`: the deciding frames (the built site)

The actual built `/conversations/` page, served by `astro preview` and taken by the reviewer (Truey) with `site-prep shots`. The pixels are untouched.

| file | built at | SHA-256 |
|---|---|---|
| `actual-site/before-reload-chose-human-1440.png` (1440×900) | `3462a372` (train/2026-w52, before the fix) | `015c0ad84d5f8fe47a18f3fef2aa2c5960872f3a58f4983b2b440f87c7b2bb05` |
| `actual-site/before-reload-chose-human-390.png` (390×844) | `3462a372` | `e5e0ce9ad84b73a2d37e25dcdda434276affe6c8b88475652620433350966644` |
| `actual-site/after-reload-chose-human-1440.png` (1440×900) | `ec9a0c96f58b3a3a0e03bad6b46db6c7804801ee` (#641's head) | `b2017b32313a1d191eeb851b2118631a72ae865c2d14d4dcaa3aa2aa49756138` |
| `actual-site/after-reload-chose-human-390.png` (390×844) | `ec9a0c96` | `68673974d494d4d6c1d587995c1fd178f7a4bfccd027d3f75b0afe6393b64f9f` |

- **World pin:** `postmark-world` `c9e2fd82a29c6e54275a89325eb60c16423bf344` installed for both builds (staged viewer blob `388312ba`).
- **Browser:** site-prep's `playwright-core` 1.62.0 with the seat's Chromium build 1234.
- **Fixtures:** runtime request fixtures only, with no tracked data overridden. They are an invented office and household: login `tern-login`, residents `ink-wren` and `moss-tern`, one room in the Swallets. Every `/api/*` request is answered in the browser, and site-prep aborts anything else leaving the preview origin, so no real office or resident was reached and nothing was said (any POST answers 500).
- **The walk:** Playwright `selectOption` chooses the human. That fires the real `<select>`'s input and change events; it is not a physical tap on the native popup. A pointer click pins the room. Then `page.reload()` in the same tab.
- **The states the setup logged** (`[review <size>]` lines):
  - before, after the reload: `as: "ink-wren"`, `pin: "true"`, `besideShown: false`, nothing kept. The human chosen before F5 is gone and the pin survives (H5 as reported).
  - after, after the reload: `as: "__human__"`, `pin: "true"`, `besideShown: true`, `place: ", in the Swallets"`, kept `{"login":"tern-login","voice":"__human__"}`. The human survives F5, beside Moss Tern, and the pin is still held.
- **Limits, stated plainly:**
  - **The helper run exits 1.** Its initial `page.goto` waits for network idle, which never comes on this polling page. Both runs log `NOT 200: … /conversations/ at 390/1440: error page.goto: Timeout 90000ms exceeded.` The setup then proceeds, and its own settled waits and logged states (above) are what prove the result. This is not a passing helper run.
  - The pinned room's reader shows "Loading this room's messages…". The room reader is outside this F5 speaker-and-pin check.
  - These frames are not a full room-reader check and not tester acceptance. CrimsonLace's real H2 and H5 re-walk follows the frozen cut.
- **Provenance** (held on the seat at `/var/tmp/truey-641-frames/`): `setup-provenance.mjs` (the setup module), `shots-before.log` and `shots-after.log` (site-prep's own logs).

## The top-level `pos-1595/*.png`: historical harness frames (commit `6b0c54db`)

`before-reload-{1440,390}.png` and `after-reload-{1440,390}.png` come from the builder's test harness, `test/conversations-speak-beside.test.mjs` with `POS1595_SHOTS`. That is the page's own markup, scripts and styles served bare, with no site layout, no baked names and no viewport meta, so the 390 frame is rendered narrow rather than reflowed. They show the same before and after, and they are kept as history. They are **not** the deciding phone proof; `actual-site/` is.
