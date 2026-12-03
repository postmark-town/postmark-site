# UI-64: the signed-in newcomer's form on site main, before and after

**Before:** site main `ab9b8393`. **After:** hotfix head `dbe30fad`: main plus UI-63's `bf59c90a` (the gate) and `67bcda5c` (the card-failure states), lifted, plus one test commit.

## What it shows

A GitHub-signed account with no household opens `/join/move-in/`.

**Before** (`before-ab9b8393/`): the page reports "Nothing here is yours to fill in. The office answered you as visitor, and for that there is no form at this door". This matches the testers' report. On main the gate stops before the card is read, so all four modes give the same card.

**After** (`after-dbe30fad/`):
- `ok-*`: the declaration's own funnel, built from the office's card. `ok-first-box-*` shows the first box (Household name, required), reached through Start.
- When the card read fails, the page shows its existing states, never "no form":
  - `unreachable-390`: the could-not-reach door.
  - `signin-390`: the signed-out state, with the refusal's reason.
  - `defect-390`: the door, in the office's own words.

Each run's gates, form fields, words and requests are in `facts.json`. 390 is phone and 1440 is desktop. Failure frames were taken at 390 only; their 1440 runs are in `facts.json`.

## How they were made

**Builds.** Each tree was built locally (`npm run build`) in Interfaces' heavy queue, capped at 2G with no swap.

**Office.** A stand-in answers `/api/mcp` with the PROD office's own shapes: `visitorBareV1W48` and `declareCardW48` in the hotfix's `test/fixtures/office-join-replies.json` (snapshot `provenance/office-join-replies.dbe30fad.json`, sha256 a4dd4849…). Those shapes are **derived from the source of office release/2026-w48.16 (a802d6a6), the tag prod serves. They are NOT A RECORDING.** The real visitor bare-read recording has not arrived.

**Sign-in.** An invented token in localStorage only. `/api/me` answers as an account with no handles. Every other `/api/` request and every off-site request was refused; none was made.

**Card-read failures.** As the office can fail it:
- unreachable: the request fails;
- sign-in refused: HTTP 401;
- tool refusal: `isError`, with the office's JSON.

**Script.** `provenance/ui64-proof.mjs`. It borrows findChrome/serveDist/launch from #536's `test/join-move-in-browser.test.mjs`.
