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
