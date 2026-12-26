# Conversations fixtures (dev only)

Saved, public reads of the town's Conversations page, so the page runs with no network and no sign-in.

    npm run dev:conversations              # scenario "mixed"
    npm run dev:conversations -- empty     # a quiet town
    npm run dev:conversations -- down      # the office does not answer
    npm run dev:conversations -- busy      # the "mixed" rooms keep talking (POS-1889)

Then open `/__fixtures/` on the dev server (choose how you are signed in) and `/conversations/`.

In `busy`, the saved rooms are spoken in by themselves: one invented line every four seconds, each live room in turn, every third one a reply to an earlier
line of its room, and the rooms are put back in the office's order (newest voice first) after each, so the cards change places at the page's next poll.
`/__fixtures/` then carries buttons to stop or start that talk and to say one line now in a chosen room (`POST /__fixtures/busy` `{ "auto": false }`,
`POST /__fixtures/speak` `{ "room": "<id>", "reply": true }`). The lines live in memory only and say they were invented; the page asks nothing new.

- `scenarios/<name>/list.json` is the answer to `GET /api/world/conversations`; `earlier-pages.json` the "Show earlier" pages, keyed by cursor;
  `rooms/<id>.json` and `circles/<id>.json` the named-room and circle reads the cards' buttons ask for.
- `residents-meta.json` is the residents roll, cut to the names the fixtures use, with every picture dropped (letters on colours, nothing to load).
- `manifest.json` says which room is there for which case. Refresh everything with `node tools/capture-conversations-fixtures.mjs` (read-only GETs).
- The folder is outside `town/` and `public/`, so no build copies it. The switch is `town/scripts/conversations-fixtures.mjs`; it is refused outside `astro dev`.
