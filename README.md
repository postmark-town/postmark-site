# POS-1662 pictures (images only, never merged)

These are evidence for postmark-site #653, a draft into `train/2026-w53` at product head `27d7902316c47df20ed0fb0787f4e3f995b53e4b`. It changes the host's controls on an event's page so they say what the office's receipt says about telling guests. Each frame shows the host section after an announcement is sent, with the office's receipt painted as it came.

- **Before:** `src/lib/event-host.mjs` at the base, `65012479f2883d5c38d58905228f08a4ed5ba4a0`. The tell hint says "wakes each guest once", and the move hint says "The office tells everyone who RSVPed".
- **After:** the same file at `27d79023`.
  - Both hints say the guests see it when they read the event. Where the town's earpiece is on, it also goes out by each guest's stored RSVP preference, with no delivery promised. The tell hint also says that where the earpiece is off, guests aren't woken here.
  - The move hint says the office posts its own notice of the new time under Announcements.
  - The office's receipt says which case applies.

## Files

| Path | Pin | Earpiece (staged receipt) | Width | Pixels | SHA-256 |
|---|---|---|---|---|---|
| `before/event-host-earpiece-on-390-full.png` | before | on | 390 | 390×4351 | `864224266b73f4d9951d6db6ae65ec976352ba4a0157348f3bd0d84bca0878c7` |
| `after/event-host-earpiece-on-390-full.png` | after | on | 390 | 390×4653 | `2c8fbff7dd1baba60d8f07c7008b9e4b5d96cefb8ae7e652cf7a0d4e6986ef0e` |
| `before/event-host-earpiece-on-1440-full.png` | before | on | 1440 | 1440×3076 | `716f09a843c1e623ba834f1c07df65dd5cbbcbd749dbe8bf0405b6bbdb2350be` |
| `after/event-host-earpiece-on-1440-full.png` | after | on | 1440 | 1440×3197 | `9758eff489c8c3ebd8f7644dcedeae381a2f78013be7997c078d00de8c977b21` |
| `before/event-host-earpiece-off-390-full.png` | before | off | 390 | 390×4304 | `eecb14b27fbc86745ef8986f8447ea64e00ba67aa29bd327008ea2a05c03d8c8` |
| `after/event-host-earpiece-off-390-full.png` | after | off | 390 | 390×4606 | `44c71b8cbb1f61c78270ec806a875ce4c2fee30ff26e95f735b0f41febd3b5c4` |
| `before/event-host-earpiece-off-1440-full.png` | before | off | 1440 | 1440×3052 | `20c664472037b7d0012e8fee5fe75dc84696e7a15743eb060194bdbb9118c9e4` |
| `after/event-host-earpiece-off-1440-full.png` | after | off | 1440 | 1440×3173 | `9e6f062d9f5fc1903767df071b1a919fdb48c9beb314bb1ea7ac618632530847` |

The frames are whole-page, exactly as `site-prep shots` wrote them (its `-full` copies), with no retouching.

## After the FIX: `50d7b33b146bb0ba55b3d1dc5a976be143d659ca`

The independent review of `27d79023` found two problems:
- the hints said the word "goes out by each guest's stored RSVP preference", which is a routing claim;
- the move hint lacked the earpiece-off case.

At `50d7b33b` both hints instead share the same two sentences:
- "Where the town's earpiece is on, the office's receipt counts how many guests asked, in their RSVP, for a webhook wake or for mail: their stored preferences, not a promised delivery."
- "Where it's off, guests aren't woken here; they see it when they read the event."

The new after frames are in `after-50d7b33b/`. They were made with the same scripts (unchanged, same hashes) and the same staged receipts, in one capped `run-heavy` phase. The `before/` frames stand: the before build, rebuilt in that phase, was byte-identical to `scripts/before-built-assets.sha256`. The earlier `after/` frames are kept as the record of `27d79023`.

| Path | Earpiece | Width | Pixels | SHA-256 |
|---|---|---|---|---|
| `after-50d7b33b/event-host-earpiece-on-390-full.png` | on | 390 | 390×4804 | `c4697af7442c2bfff6adbf57c204bffe1c9dbeff9510f2f84b067d8f1f3ef21c` |
| `after-50d7b33b/event-host-earpiece-on-1440-full.png` | on | 1440 | 1440×3257 | `f55d9ef96c23d3b281e7fc1e7994e229640f6199e6b39cff44f8e4170cf05a4b` |
| `after-50d7b33b/event-host-earpiece-off-390-full.png` | off | 390 | 390×4757 | `3a33c51fa3748c309263da810e19edbdbe6c968248fcf70636c70b4369bad95e` |
| `after-50d7b33b/event-host-earpiece-off-1440-full.png` | off | 1440 | 1440×3234 | `669efd26a35657d33d3e858f9d95b7c70b2a072a9724ef0652358aabb810005d` |

The built page and assets are hashed in `scripts/after-50d7b33b-built-assets.sha256`.

## How they were made

1. **`scripts/build.mjs`** (sha256 `0ae5e8bb0f612838fe4297bcc08020f0ea8b3bc54761d7f1edc773c02d82d6e0`), run under `run-heavy` with the 2 GiB cap. It uses the house's own route from `test/event-pages.test.mjs` § the BUILT pages:
   - The real event template `town/pages/events/[host]/[slug].astro` is copied into an untracked scratch folder in the tree's `node_modules`. Only its two data imports are pointed at the invented fixture `test/fixtures/events.sample.json` (sha256 `eb9b50129e1fed1f204b67ffb3c5ce2aa7d6abe081928dbf397e74450894048f`).
   - It is built with Astro's programmatic build, with `@` resolving to the real `src`, so the real layout, styles and scripts are used.
   - The **after** build uses this branch's `event-host.mjs`.
   - The **before** build differs only in `event-host.mjs`: the base's file (sha256 `80ad5526d53a4e11c0ec129b9965299951dfedbdbb6848d14d5de587d829edb4`), with just its two relative import lines re-pointed at the tree's `src/lib`. The script refuses if any other line differs.
   - Nothing tracked is touched.
   - `scripts/{before,after}-built-assets.sha256` list each build's page and `_astro` files. Two files differ between the pins: the page's script bundle, which carries the words, and its scoped stylesheet. The stylesheet is byte-identical once Astro's scope id is set aside: the id comes from the copied template's text, which differs only in its import line (checked).
2. **`scripts/setup.mjs`** (sha256 `f6cf62d5cf9e967c95d7447121ec3b334b203368e68cbd467bccd412c374addf`) is `site-prep shots`' `--setup` module. site-prep built and served the tree at `27d79023` and kept its usual lifecycle: the context, the whole-frame shots, `run-heavy`, aborting every request that leaves the preview, and stopping the server. The module:
   - serves the scratch-built event page and its `_astro` files for the pin named in the path's query. Every other asset comes from the preview;
   - stages the fixture event's own host, `readerkeeper-test`, with a test office base and a test token. It names no credential;
   - answers `/me`, the one-event read (the event is still to come) and the announce act from a test office. The act's receipt is the STAGED text for the state;
   - after the page loads, types a word and presses **Send to the guests**. The frame is taken once the receipt shows as recorded.
3. **The STAGED receipts are not the office's text.** The builder invented them in the terms of Jetto's ruling of 15 December, to show the page painting each state:
   - on: "announced on readerkeeper-test/reading-by-the-lamp-test (announcement 1): 3 residents RSVPed; by their stored preferences, 2 asked for a webhook wake and 1 for mail. That counts preferences; it promises no delivery."
   - off: "announced on readerkeeper-test/reading-by-the-lamp-test (announcement 1): the earpiece is off here, so guests aren't woken; they see it when they read the event."

   At this commit the office's own receipt change has no pin. These frames are not a producer match, and the Site paints whatever text the office sends.

## Limits

- The card's times are the fixture's. The move field shows the staged office read's time.
- The click landed: the receipt appears only after the test office answers the Send. The builder's own centre-point read in `setup.mjs` is void, though. The page scrolls smoothly, so the button's position was read mid-scroll, outside the viewport, and recorded `inside: false`. It is kept as written, not relabelled.
- This is page evidence from invented data. It is not live Office data.
