# POS-1420 pictures: the visitor landing's Sign in (postmark-site PR into train/2026-w50)

These show the top of the front page as a **visitor** sees it, with no sign-in in the browser. The pages are built locally (`npm run build` → `dist-town`, the committed snapshot data) and served on 127.0.0.1. Every `/api/` call is refused and nothing off the server is fetched, as `test/visitor-landing-browser.test.mjs` does. Viewport frames at 1440 and 390, scrolled to the top. Headless Chrome for Testing 151.0.7922.34, run through the capped heavy queue. Harness: `provenance/pos1420-pictures.mjs`.

| | code |
|---|---|
| before | `train/2026-w50` `ee2f6af423857f8e9d5955fdc904b5ee60615007`: UI-5's landing, as the train has it |
| after | `pos-1420-landing-sign-in` `33ed42fe819ebbdf762de88636e96fd0709f9a79` |

Frames:
- `1-landing-top-*`:
  - **Before:** the nav row reads "✉ POSTMARK · The World · The Mail · Sparks · Households · Join" on a desktop, and "✉ POSTMARK" alone on a phone, where the links fold away. There is no Sign in.
  - **After:** the same row with the town's own Sign in at its end ("… Join  Sign in"). On a phone it's "✉ POSTMARK  Sign in". It's the layout's one auth block (`[data-auth]`, one in the document), lent to the landing's nav while signed out.
- `2-landing-top-sign-in-focused-*` (after only): the same top after real Tab key presses reached that Sign in. That's 6 presses on a desktop (after the nav's five links) and 1 on a phone.

The brand running into "The World" at 1440 is the same before and after: the nav row is content-sized and centred at the base, and this change doesn't touch it.

`facts.json` records each frame's nav text, whether the Sign in is in the landing's nav, shown and focused, and how many `[data-auth]` roots the document has (1 in every frame).
