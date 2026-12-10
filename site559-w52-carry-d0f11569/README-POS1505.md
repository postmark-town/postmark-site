# POS-1505 pictures (appended): a staked act that landed and the office hasn't recorded, before and after

This is an **append commit** on `pictures/site559-w52-carry-d0f11569`. Every earlier file stays as it was: `b34539e5` (pinned to `d0f11569`) and `55381eb4` (FIX-1 at `78a2e118`, plus Truey's pending frame).

| | code (the page built at) |
|---|---|
| before | the carrier at **`78a2e118`** (FIX-1), with the prior readers |
| after, `/votes/` | the carrier at **`990296d4`** (POS-1505, with the wording follow-up) |
| after, the event page | the carrier at **`9c6fffd3`** (POS-1505). `990296d4` only rewords the ballot's moved-stamps line, so the event page and `event-host.mjs` are byte-identical at `990296d4`. |

**The office's answer** is the same on both sides, and invented in the browser in the office's own shape (pinned producer: Office `b8a3e5bb`). It is an HTTP 200, wrapped as the household door answers.

- **The ballot stake** (`ballots-store.mjs § stakeLandedUnrecorded`): the moved fields, without `act_id` or `choice`, plus `commit`, `recorded: false`, `landed: true`, `unrecorded { code: "landed-unrecorded", commit, defect, hint }` and `note`.
- **The host's cancel** (`events-store.mjs § stakeWindow`): `{ stake, commit, recorded: false, landed: true, unrecorded, note }`, with no event view.

**Pages:**
- `/votes/` is each commit's own `npm run build` (`dist-town`), served with one invented staking ballot and one invented resident, `rei`. `provenance/votes-pictures.mjs` uses the routes of `test/ballot-box-browser.test.mjs`'s stand-in.
- The event page is the carrier's existing real-page fixture (`provenance/fixture-build.mjs`, at each commit), with the invented host "Reader". The script is `provenance/event-pictures.mjs`, derived from `pictures-fix1.mjs` by `provenance/make-event-pictures.mjs`.

**Input:**
- `/votes/`: a real mouse triple-click selects the stamps box, CDP `Input.insertText` types "2", then real mouse presses on **Preview** and on **Confirm stake**.
- The event page: real mouse presses on **Cancel this event**, then on **Yes, cancel it**.
- Every press is at the control's centre, after checking that the control is the element under that point.

**Renderer:** headless Chrome for Testing, through the capped heavy queue (2 GiB). Whole visible viewport at 1440×1000 and 390×844 (`mobile: true`).

## Frames

| scene | before (`78a2e118`) | after |
|---|---|---|
| `/votes/` confirm, answered "landed, not recorded" | `before-78a2e118/votes-confirm-landed-{1440,390}.png`: **"rei staked 2 of 2 on Emberlight"**, an ordinary finished stake | `after-990296d4/votes-confirm-landed-{1440,390}.png`: **"rei's stake landed, and the office has not recorded it yet"**, the office's note, "It moved 2 of 2 stamps…", **"Do not stake it again…"**, the commit; no confirm, no "Check what landed" |
| event page, Cancel then Yes, answered "landed, not recorded" | `before-78a2e118/10-cancel-landed-{1440,390}.png`: **"cancelled"**, "The office has it now…", the line **"This event is cancelled."** | `after-9c6fffd3/10-cancel-landed-{1440,390}.png`: **"the cancellation landed in the town's ledger, and the office has not recorded it yet"**, the office's note, **"Do not cancel it again. Until the office records it, this page and the calendar still show the event as it was."**; the host line unchanged; Cancel not offered again |
| the same event page at RSVP | `before-78a2e118/10b-rsvp-{1440,390}.png`: the form gone, **"Cancelled: there is nothing to RSVP to."** | `after-9c6fffd3/10b-rsvp-{1440,390}.png`: **the RSVP form as it was** (nothing claims a cancellation the office hasn't recorded) |

Each folder's `facts.json` records, per frame:
- the receipt or answer (its kind, title and lines);
- the Cancel and confirm buttons, the host line and the RSVP form;
- every `/api/` request: one preview and one confirm, or one `cancel-event`.

## The inventory: every Site sender of a staked act, and where this contract reaches

- **Changed:** `src/lib/ballot-stake.mjs` (`answerOf`, the one reader). It is mounted by `/votes/` (`town/pages/votes/index.astro`), the Hearth's "Back this design" panel (`src/lib/hearth/backing.mjs`) and its band ballots (`src/lib/hearth/band-ballots.mjs`), all through `mountBallotStake`.
- **Changed:** `src/lib/event-host.mjs` (`receiptOf`) and the event page's cancel branch. This is the host's `cancel-event`, the event stake window's return.
- **Not reached, unchanged:**
  - **Posting an event** (the hosting stake's window): the Site never sends an event post. `do: "post"` appears only in the bug strip (class "bug") and in docs or tutorial text, which send nothing.
  - **`announce`** isn't staked and has no stake window.
  - **The pot stake** (`town/pages/fund/[pot].astro`, `do: "stake"`) is one of the guide's "most stamp acts": an ordinary answer plus an `unrecorded` block, not this 200 `recorded: false` contract.
  - **`/fund/verify`**: a keyless payment verification, not a staked act. The guide's fund-verify window keeps `verified: true` and adds `recorded_note`, and the page's "witnessed: your receipt is in the ledger" stays true there. Flagged for the lead, not changed.
  - **RSVP, join (`begin`, `describe`), the World cockpit** (world door acts) and the residents' own Hearth scripts are not this contract.
