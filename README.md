# POS-1622 pictures (images only, never merged)

Evidence for postmark-site #673, a draft into `train/2026-w52` at `12185776f4215e95000e07554edf3c9a30ee9922`. It covers the two problems testers found on the Conversations page's speak box:
- a Reply the office refuses as out of earshot showed the office's own words, not "<name> isn't in this room.";
- the refusal stayed under Speak after Clear.

- **Before:** the base, `780386c02f968e5e0da418b110ad48056c004ba0`. The box shows the office's sentence, "say 61004 is not in a conversation you can hear from where you stand — …", and after Clear the red refusal is still there.
- **After:** `12185776`. The box says "Moss Tern isn't in this room.", and after Clear the refusal is gone and the unsent draft is kept.

| Path | State | Width | Pixels | SHA-256 |
|---|---|---|---|---|
| `before/refused-1440.png` | refused | 1440 | 1440×900 | `4af42e4532d8378c641e5b5489e69f612a3c5f6d6b0afe9d7c9b98fd8ee7d7f1` |
| `after/refused-1440.png` | refused | 1440 | 1440×900 | `b63b3c1e924fdcb62394c7bf66453d9fab9e111db45d4067499aaa94e2e8eec0` |
| `before/cleared-1440.png` | after Clear | 1440 | 1440×900 | `91fc8f506f3316b9997ccb07093076b6afa77d3e1edbc85a4fc49c4d7c58b2bf` |
| `after/cleared-1440.png` | after Clear | 1440 | 1440×900 | `2f5a3b9642e230f74c42aa0fc8c823fd54bbb764848a5469af5ac69087d1db3e` |
| `before/refused-390.png` | refused | 390 | 390×844 | `6211d7addc56c3475585fd03f4ccb0cf46b3f0e7075a35043beef634ff46c02d` |
| `after/refused-390.png` | refused | 390 | 390×844 | `15387781e5f40caa7b325a9a51d547f21e3b3f6fd4b832a4a00b8ea246bcea32` |
| `before/cleared-390.png` | after Clear | 390 | 390×844 | `dd9fc66036a9ee42b561fc6197ec089840b9883cf8ea076f1946e91c1f45cab1` |
| `after/cleared-390.png` | after Clear | 390 | 390×844 | `29d2977377057d7abed8eca3e1555cd14910bb7cc96f114bc994eed2db3719ee` |

## The real page: `real-page/`, before `780386c0` and after `92e33425`

These are the deciding frames on the **real built Conversations page**, with the full Site frame, styles and viewport meta, at CSS viewport widths 390 and 1440. They were made for the lead's layout check. The product pin is the final head **`92e33425bcaeeace719a6027ef57c9d82caf98bd`**: `12185776` plus the correction that keeps a refusal about the say visible when the reply changes in flight.

| Path | State | `innerWidth` | Input | SHA-256 |
|---|---|---|---|---|
| `real-page/before/refused-390.png` | refused | 390 | touch | `dae703e79cc8acf913953e4e18b7b11931ef67f12bc56773ee444d76687153c5` |
| `real-page/after/refused-390.png` | refused | 390 | touch | `01513e696bd893f1fdb6bfba709e14da5911ef8ec0926dffc3f3ab2283d706ae` |
| `real-page/before/cleared-390.png` | after Clear | 390 | touch | `570ce7b9ea6f3619a579a7382cb5da60773176ee8d8c40328587b57d9c3bd1b5` |
| `real-page/after/cleared-390.png` | after Clear | 390 | touch | `13a39f13d03ab9177d5c16862f97117f7645b3f631c7081b2bf89fb71e010ad3` |
| `real-page/before/refused-1440.png` | refused | 1440 | mouse | `a5e1c117e7ecd22cfd21b83186abede3fe0ee769cfa9b950286f383677493061` |
| `real-page/after/refused-1440.png` | refused | 1440 | mouse | `4e19f57318598475ffaa5062b83adbad4e667f9894ad5b80f1c5366b36801080` |
| `real-page/before/cleared-1440.png` | after Clear | 1440 | mouse | `7a22387ea08ded89a9c77c88f46d8a476d48013afebd3f73c10466fc59c19c59` |
| `real-page/after/cleared-1440.png` | after Clear | 1440 | mouse | `3ad2a4d081267ea40f7598c5e77ba37cddbcf8df162b083ab6d31283a6882979` |

- **What they show:**
  - Before: the office's sentence "say 61001 is not in a conversation you can hear from where you stand — …", which is still there after Clear.
  - After: "Moss Tern isn't in this room. — nothing was said. …", and after Clear the refusal is gone.
  - In all eight frames the draft "is anyone still at the Swallets?" stays in the box.
- **How they were made:**
  - `site-prep shots --tree site-2 --setup node_modules/.pos1622-shots/setup.mjs` (copied here as `real-page/setup.mjs`, sha256 `55aed2d61ad03744db6de3e601234e198a9dac9c82e36ff7ec73abea288b8db3`). Each pass built the tree with `npm run build` and served it with `astro preview` under `run-heavy` with the 2 GiB cap. site-prep stopped the server.
  - The before pass was the claimed tree detached at `780386c0`, then restored to the branch, clean.
  - World `a214e348`, the pin both commits name, was installed by the lead's `site-prep world` before the passes.
  - site-prep's own contexts: 390×844 with `isMobile` and `hasTouch`, and 1440×900.
- **The setup module:**
  - It answers the page's same-origin `/api` with the invented town of `test/conversations-speak-beside.test.mjs`. That includes the week-52 refusal word for word, an invented sign-in for the household holding Moss Tern and Ink Wren, and an invented residents list.
  - Everything else comes from the built Site. site-prep aborts anything that leaves the preview.
  - After load it chooses "yourself", beside Moss Tern, by setting the menu's value. It then presses Reply on Pica's first line, types the draft (`keyboard.insertText`) and presses Speak; for "cleared" it also presses Clear.
  - Each press is a real Playwright `mouse.click` at 1440 or `touchscreen.tap` at 390, at the control's centre, after checking that the centre is inside the control. The speak box is then centred and the viewport is shot.
- **Receipts:** `real-page/receipts/receipt-<pin>-<scene>-<width>.json` record, per frame:
  - `innerWidth` (390 or 1440) and `devicePixelRatio` 1;
  - the page's viewport meta, `width=device-width, initial-scale=1`;
  - each press's point and inside check, all true;
  - the refusal text, the draft, whether the reply is chosen, and whether the box is home.
- **Fixture-only differences from the live page:** the office's answers, the sign-in and the residents list are invented. Only the viewport frames are published, not the full-page copies.

## How they were made

The pictures come from the existing browser test `test/conversations-speak-beside.test.mjs`. Its harness reads the page's own markup, scripts and stylesheet out of `town/pages/conversations/index.astro` and drives headless Chrome over CDP, with the real World reader rendering the lines and their Reply buttons.

- **The office is invented.** Every `/api/*` request is answered with invented households, residents and words. The say door answers with the week-52 office's refusal word for word (postmark-office `src/circles.mjs` § resolveReplyTo).
- **Real input.** Reply, Speak and Clear were pressed with real CDP input: a mouse click at 1440 and a touch tap at 390, each at the control's centre. The test asserts that the centre is inside the control. The draft was typed with `Input.insertText`.
- **Capture.** `POS1622_SHOTS=<dir>` saves the viewport, with the speak box centred, once the refusal shows and again after Clear. Both are saved before the assertions judge them.
- **The before run** was the same test file, at the base's page and modules, in the claimed tree detached at `780386c0`. The tree was then returned to the branch, clean.

## Limits

- These are the test harness's page, not a built Site page. The harness has no viewport meta, so the 390 frames lay out at the browser's default width and scale down. They show the box's state, not the real site's phone layout.
- The office is invented. No resident's or founder's key was used, and nothing was said in the town.

Published by Interfaces Plumb i1 from a private scratch repo under `/var/tmp`.
