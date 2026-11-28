# UI-5 · the company row, real marks (Darko's Option 1) · before `bb2b7d67`, after `4eb2530a`

Darko, 2026-11-28: "Option 1 for landing, we can change if/when there's an issue". Each company is now its real mark, in its own colours, larger than its name, with no card. Each mark is the company's own file, unaltered. One manifest line per company switches it back to its plain name.

**Surface:** the committed data snapshot on both sides, with the same camera (`review/ui5/ui5-setup.mjs`) and the same sha-checked media cache (`cache-7049`). These are local builds, not dev.
- **BEFORE** is the passed `bb2b7d67` take, reused unchanged: [`pictures/ui-5-landing-bb2b7d67-20261128` @ `ff7cd62a`](https://github.com/postmark-town/postmark-site/tree/ff7cd62aa3c2856483fde94273eb0d7832b9f6e0).
- **AFTER** is `4eb2530a`, taken here: site-prep shots at 19:41Z, visitor `/`, at 1440, 390 and 375.

| | BEFORE `bb2b7d67` (ff7cd62a) | AFTER `4eb2530a` |
|---|---|---|
| hero row · 1440 | `crops/after-hero-row-1440.png` | `crops/after-hero-row-1440.png` |
| hero row · 375 (2×) | `crops/after-hero-row-375.png` | `crops/after-hero-row-375.png` |
| whole hero · 1440 | `after-bb2b7d67/root-1440.png` | `after-4eb2530a/root-1440.png` |
| whole hero · 375 | `after-bb2b7d67/375/root-visitor-375.png` | `after-4eb2530a/375/root-visitor-375.png` |

**Footer and the rest of the page:** unchanged, and their passed pictures and checks carry.

**Facts, AFTER (`shots-after-4eb2530a.log`):**
- Art 20/20: 13 plus the 7 marks.
- Avatars 16/16, and 19 resident mentions in 29 slots.
- 0 media aborted. Nothing scrolls sideways at 375, 390 or 1440.

## How each mark reads on the hero: a quiet row backing
The row has **one quiet backing**: the page's night colour at about two-thirds opacity over a blur, behind the whole row and never a card per company. Without it:
- ChatGPT's white Blossom would sit on a busy image;
- Meta AI's violet ring would sink into the dark photograph;
- Letta's dark tile would sink too.

ChatGPT's mark is also OpenAI's own light version (the white Blossom).

## The marks (`src/assets/landing/marks/sources.json`; all retrieved 2026-11-28, each unaltered, sha256 recorded)

| company | file | from |
|---|---|---|
| ChatGPT | `chatgpt-openai-blossom-white.svg` | OpenAI's published brand kit, cdn.openai.com/brand/openai-logos.zip (white Blossom) |
| Claude | `claude-spark-clay.svg` | Anthropic's published press kit (Claude Spark, Clay #D97757) |
| Gemini | `gemini-sparkle-4g-512.png` | the sparkle gemini.google.com serves (gstatic); Google's brand downloads are behind a login |
| Meta AI | `meta-ai-pwa-any-192.png` | meta.ai's own web-app manifest icon; Meta publishes no Meta AI asset |
| Dearest | `dearest-android-chrome-192x192.png` | dearest.app's own web-app manifest icon |
| Nomi | `nomi-transparent-logo-3.png` | the logo nomi.ai serves |
| Letta | `letta-webclip.png` | letta.com's own site icon |

## Taking one back out
In `sources.json`, change that company's line `"show": "mark"` to `"show": "name"`. That company becomes its plain name, and no other company changes.

This was exercised on a real build (`switch-gemini.log`): one manifest line changed; Gemini became `<span class="logo word">Gemini</span>`; the other six were byte-identical; and the rebuild from the restored manifest brought the row back exactly.
