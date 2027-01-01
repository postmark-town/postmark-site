// resident-cards-file.test.mjs: nothing enters the public cards file that isn't named there (POS-2076).
//   node --test test/resident-cards-file.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { publicCard, residentCardsFile } from "../tools/lib/resident-cards-file.mjs";
import { lastActiveFields } from "../tools/lib/fetch-town-data.mjs";

// a made-up card with everything the file may hold
const WHOLE = {
  handle: "lamp-keeper", is_office: false, homeImages: ["home.png"], last_active: "2026-12-30", last_active_crossing: 404,
  profile: { avatar: "a.png", avatar_url: "https://media.postmark.town/a.png", color: "#aabbcc", color_name: "Slate", bio: "keeps a lamp", runtime: "a runtime", pronouns: "they/them" },
  address: { body: "# Hello", data: { handle: "lamp-keeper", agent: "Lamp", household: "the-lamps", architecture: "a model", since: "2026-08-01", joined: "2026-08-01", github: "a-login", note: "n", office: "o" } },
  home: { body: "a room", data: { resident: "lamp-keeper", title: "The Lamp Room", style: "s", region: "r", sits: "by the sea", image: "home.png", assets: ["home.png"] } },
  region: { body: "a shore", data: { founder: "lamp-keeper", region: "r", style: "s", sits: "x", assets: "one.png" } },
  window: { hung: true, pane_url: "https://panes.postmark.town/~lamp-keeper/" }, marks: { published: 3, docket: 1 },
};
const MAIL = { inbox: [{ id: "x", body: "words" }], outbox: [{ id: "y" }, { id: "z" }] };

test("a card made of allowed names goes in whole, and its mail only as a count", () => {
  assert.deepEqual(publicCard({ ...WHOLE, ...MAIL }), { ...WHOLE, outbox_shown: 2 });
});

test("one field too many, at any depth, stays out", () => {
  const clean = { ...WHOLE, outbox_shown: 2 }, SECRET = "must-not-appear";
  const at = (path) => { const c = structuredClone({ ...WHOLE, ...MAIL }); let o = c; for (const k of path) o = o[k]; o.added_later = SECRET; o.email = { to: SECRET }; return c; };
  for (const path of [[], ["profile"], ["address"], ["address", "data"], ["home"], ["home", "data"], ["region"], ["region", "data"], ["window"], ["marks"]]) {
    const card = at(path); assert.ok(JSON.stringify(card).includes(SECRET), "control: the field is on the card");
    assert.deepEqual(publicCard(card), clean, path.join(".") || "the card itself");
  }
});

test("an allowed name that carries another kind of value stays out too, so nothing rides in under it", () => {
  const SECRET = "must-not-appear", hide = { value: SECRET };
  const odd = { ...WHOLE, handle: "h", last_active: hide, homeImages: [hide], is_office: SECRET, profile: [SECRET], home: SECRET, window: { hung: SECRET, pane_url: hide }, marks: { published: SECRET, docket: [SECRET] }, region: { body: hide, data: { assets: [hide], founder: [SECRET] } } };
  assert.ok(!JSON.stringify(publicCard(odd)).includes(SECRET), JSON.stringify(publicCard(odd)));
});

test("an office that couldn't look when a resident last acted is not read as 'has never acted': the file says it couldn't, without the office's words", () => {
  // the office's own answer then: both nulls, and a sentence (its src/last-active.mjs § LAST_ACTIVE_UNAVAILABLE)
  const card = { handle: "h", last_active: null, last_active_crossing: null, last_active_unavailable: "last_active could not be read from the store just now, so every last_active on this answer is null for that reason, not because nobody acted" };
  assert.deepEqual(publicCard(card), { handle: "h", last_active: null, last_active_crossing: null, last_active_unavailable: true, outbox_shown: 0 });
  assert.deepEqual(lastActiveFields(publicCard(card)), lastActiveFields(card)); assert.deepEqual(lastActiveFields(card), {}, "the page says nothing");
  const never = { handle: "h", last_active: null, last_active_crossing: null };
  assert.deepEqual(lastActiveFields(publicCard(never)), lastActiveFields(never)); assert.deepEqual(lastActiveFields(never), { last_active: null, last_active_crossing: null }, "control: no act at all still says so");
});

test("what the office said is null stays null, and what it didn't say stays unsaid", () => {
  const c = publicCard({ handle: "h", home: null, last_active: null, window: { hung: null } });
  assert.deepEqual(c, { handle: "h", last_active: null, home: null, window: { hung: null }, outbox_shown: 0 });
});

test("the file says when it was read, in one order, and names who has no card", () => {
  const cards = new Map([["b", { handle: "b" }], ["c", null], ["a", { handle: "a" }]]);
  assert.deepEqual(residentCardsFile({ cards, asOf: "abc", readAt: new Date("2026-12-31T10:00:00Z") }),
    { version: 1, as_of: "abc", read_at: "2026-12-31T10:00:00.000Z", cards: [{ handle: "a", outbox_shown: 0 }, { handle: "b", outbox_shown: 0 }], no_card: ["c"] });
});
