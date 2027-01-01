// published-town.test.mjs: a build on GitHub takes letters and cards from the website's published files, asks the office for a few, and stops when
// its own code no longer understands the answer (POS-2076). The office and the website here are made up; nothing is read from the network.
//   node --test test/published-town.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { buildOfficeData, jsonText, LETTER_DIGEST_PAGE, mapResident, PROOF_CARDS } from "../tools/lib/fetch-town-data.mjs";
import { NEEDED, PUBLISHED_MAX_AGE_MS, readPublishedTown, unsaid } from "../tools/lib/published-town.mjs";
import { publicCard } from "../tools/lib/resident-cards-file.mjs";

const SITE = "https://site.test/data", API = "https://office.test", HOUR = 3_600_000;
const letter = (id, from, to, date, box = "inbox", body = `${id}, whole`) => ({ id, from, to, toList: [to], date, thread: null, body, box, attachments: [], path: `${box}/${id}.md` });
const card = (h, n) => ({
  handle: h, is_office: false, profile: n % 2 ? { bio: `bio of ${h}` } : null, address: { body: `# ${h}`, data: { handle: h, agent: h.toUpperCase(), joined: "2026-10-01" } },
  home: n % 3 ? { body: "a room", data: { title: `Room ${n}` } } : null, region: null, homeImages: [], window: { hung: n % 2 === 0 }, marks: { published: n, docket: 0 },
  last_active: "2026-12-30", last_active_crossing: 400 + n, inbox: [], outbox: n === 4 ? [{ id: "t1" }] : [], outbox_total: 1,
});
function town() {
  const handles = Array.from({ length: 130 }, (_, i) => `r${String(i).padStart(3, "0")}`), letters = new Map();
  for (let i = 0; i < 260; i++) { const l = letter(`l${String(i).padStart(3, "0")}`, handles[i % 130], handles[(i + 1) % 130], new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)); letters.set(l.id, l); }
  letters.set("t1", letter("t1", "r004", "r005", "2026-12-30", "outbox"));
  const cards = new Map(handles.map((h, n) => [h, card(h, n)]));
  Object.assign(cards.get("r020"), { last_active: null, last_active_crossing: null }); // never acted
  Object.assign(cards.get("r021"), { last_active: null, last_active_crossing: null, last_active_unavailable: "the office could not look just now" });
  return { handles, letters, cards };
}
const reply = (status, body, headers = {}) => ({ ok: status === 200, status, statusText: String(status), headers: { get: (n) => headers[n.toLowerCase()] ?? null }, json: async () => structuredClone(body) });

/** The made-up office and, once `files` is set, the website's published files beside it. `bend` changes an office answer before it is given. */
function world(t, { files = {}, modified = new Date(), bend = (path, body) => body } = {}) {
  const asked = [];
  const fetchImpl = async (url) => {
    const u = new URL(url), p = u.searchParams;
    asked.push(`${u.origin === API ? "" : "site:"}${u.pathname}${u.search}`);
    if (u.origin !== API) { const f = files[u.pathname.split("/").at(-1)]; return f === undefined ? reply(404, {}) : reply(200, f, { "last-modified": modified?.toUTCString() }); }
    const give = (body) => reply(200, bend(u.pathname, body), { "x-postmark-as-of": "abc123" });
    const limit = Number(p.get("limit")) || 50, offset = Number(p.get("offset")) || 0;
    if (u.pathname === "/town") return give({ as_of: "abc123", counts: {} });
    if (u.pathname === "/metrics/mail") return give({ as_of: "2026-12-30", days: [], totals: {}, active_threads: 0 });
    if (u.pathname === "/bulletin") return give([]);
    if (u.pathname === "/residents") { const hs = t.handles.slice(offset, offset + limit); return give({ total: t.handles.length, residents: hs.map((handle) => ({ handle })), cards: hs.map((h) => t.cards.get(h) ?? null) }); }
    if (u.pathname === "/letters") {
      const rows = [...t.letters.values()].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
      if (p.get("digests") === "1") return give({ digests: true, total: rows.length, letters: rows.slice(offset, offset + limit).map((l) => ({ id: l.id, digest: l.id })) });
      return give({ full: true, letters: p.has("ids") ? rows.filter((l) => p.get("ids").split(",").includes(l.id)) : rows.slice(offset, offset + limit) });
    }
    return reply(404, {});
  };
  return { fetchImpl, asked };
}
function dataDir() {
  const data = join(mkdtempSync(join(tmpdir(), "postmark-published-")), "data"); mkdirSync(data, { recursive: true });
  for (const [n, v] of [["ledger.json", []], ["docs.json", {}], ["meeps.json", []], ["stats.json", {}], ["residents.json", []]]) writeFileSync(join(data, n), jsonText(v));
  return data;
}
const build = (w, o = {}) => buildOfficeData({ apiBase: API, dataDir: dataDir(), fetchImpl: w.fetchImpl, retries: 1, ...o });
/** What the server's pass would have published from this town: a whole read of it. */
async function publish(t, readAt = new Date()) { const r = await build(world(t)); return { whole: r, files: { "letters.json": r.files["letters.json"], "resident-cards.json": { ...r.residentCards, read_at: readAt.toISOString() } } }; }
const bulk = (asked) => asked.filter((a) => a.startsWith("/residents") || a.startsWith("/letters"));

test("it builds the same town as reading everything from the office, and asks the office for a handful", async () => {
  const t = town(), { whole, files } = await publish(t), w = world(t, { files }), r = await build(w, { publishedTownUrl: SITE });
  for (const name of Object.keys(whole.files)) assert.equal(jsonText(r.files[name]), jsonText(whole.files[name]), name);
  assert.equal(r.files["residents.json"].length, 130); assert.equal(r.files["residents.json"].find((x) => x.handle === "r004").counts.pendingOutbox, whole.files["residents.json"].find((x) => x.handle === "r004").counts.pendingOutbox);
  const row = (h) => r.files["residents.json"].find((x) => x.handle === h); assert.equal(row("r020").last_active, null); assert.ok(!("last_active" in row("r021")), "couldn't look is not never acted");
  const calls = bulk(w.asked);
  assert.equal(calls.length, 3, calls.join("\n")); assert.equal(calls[0], `/residents?limit=${PROOF_CARDS}&offset=0&cards=1`); assert.ok(!calls.some((c) => c.includes(`limit=${LETTER_DIGEST_PAGE}`)));
  assert.equal(r.residentCards, null, "a build that read the file doesn't write it again as if it had read the office");
  const log = r.endpointGaps.join("\n");
  assert.match(log, /taken from the website's published files \(https:\/\/site\.test\/data\): 261 letters, published 0 min ago, and 130 cards, read 0 min ago/);
  assert.match(log, /asked of the office itself: 10 residents' cards, and this code understands them; 130 residents in all/); assert.match(log, /5 of 5 delivered ones read as published; 261 letters in all/);
});

test("what the office has newer than the files is taken from the office", async () => {
  const t = town(), { files } = await publish(t);
  t.letters.set("t1", letter("t1", "r004", "r005", "2026-12-30", "inbox")); // delivered since
  t.letters.set("n1", letter("n1", "r001", "r002", "2026-12-31")); // new since
  t.cards.get("r002").home = { body: "moved", data: { title: "A new room" } };
  const r = await build(world(t, { files }), { publishedTownUrl: SITE }), by = new Map(r.files["letters.json"].map((l) => [l.id, l]));
  assert.equal(by.get("t1").box, "inbox"); assert.equal(by.get("n1").body, "n1, whole"); assert.equal(by.size, 262);
  assert.equal(r.files["residents.json"].find((x) => x.handle === "r002").home.title, "A new room");
  t.letters.delete("n1"); t.letters.delete("t1"); // a letter that was in transit in the files, named no more: it stays until the server's next pass, which reads every name
  assert.equal((await build(world(t, { files }), { publishedTownUrl: SITE })).files["letters.json"].length, 261);
});

test("too old, missing or unreadable: everything is read from the office, and the log says why", async () => {
  const t = town(), { whole, files } = await publish(t), at = (ms) => new Date(Date.now() - ms), cards = files["resident-cards.json"];
  const cases = [
    ["a cards file a day and an hour old", { files: { ...files, "resident-cards.json": { ...cards, read_at: at(PUBLISHED_MAX_AGE_MS + HOUR).toISOString() } } }, /was read 25\.0 h ago, and more than 24\.0 h is too old/],
    ["a letters file a day and an hour old", { files, modified: at(PUBLISHED_MAX_AGE_MS + HOUR) }, /letters\.json was published 25\.0 h ago/],
    ["no cards file yet", { files: { "letters.json": files["letters.json"] } }, /resident-cards\.json: 404/],
    ["a cards file of another version", { files: { ...files, "resident-cards.json": { ...cards, version: 2 } } }, /it isn't version 1/],
    ["one that doesn't say when", { files: { ...files, "resident-cards.json": { ...cards, read_at: null } } }, /doesn't say when it was read/],
    ["an empty one", { files: { ...files, "resident-cards.json": { ...cards, cards: [] } } }, /holds no list of cards/],
    ["no letters file", { files: { "resident-cards.json": cards } }, /letters\.json: none/], ["an empty letters file", { files: { ...files, "letters.json": [] } }, /letters\.json: it is empty/],
  ];
  for (const [name, o, says] of cases) {
    const w = world(t, o), r = await build(w, { publishedTownUrl: SITE }), log = r.endpointGaps.join("\n");
    assert.match(log, says, name); assert.match(log, /are not used .* so every letter and card is read from the office/, name);
    for (const f of ["letters.json", "residents.json"]) assert.equal(jsonText(r.files[f]), jsonText(whole.files[f]), `${name}: ${f}`);
    assert.ok(w.asked.includes("/residents?limit=100&offset=100&cards=1"), name);
  }
  assert.equal((await readPublishedTown({ url: SITE, fetchImpl: world(t, { files: { ...files, "resident-cards.json": { ...cards, read_at: at(PUBLISHED_MAX_AGE_MS - HOUR).toISOString() } }, modified: null }).fetchImpl })).state, "ok", "23 hours is not too old, and a letters file without a date is taken by the cards' age");
});

test("the office's answer no longer fits this code: the build stops, also with good files in hand", async () => {
  const t = town(), { files } = await publish(t);
  const broken = (bend) => build(world(t, { files, bend }), { publishedTownUrl: SITE });
  const cardsBent = (change) => (path, body) => (path === "/residents" ? { ...body, cards: body.cards.map((c) => change({ ...c })) } : body);
  await assert.rejects(broken(cardsBent(({ address, ...c }) => ({ ...c, where: address }))), /none of the 10 cards the office answered says address\.body, address\.data/, "a field under another name");
  await assert.rejects(broken(cardsBent((c) => ({ ...c, window: { open: true } }))), /says window\.hung/);
  await assert.rejects(broken((path, body) => (path === "/residents" ? { ...body, cards: undefined } : body)), /answered no card for the 10 residents asked/);
  await assert.rejects(broken((path, body) => (path === "/letters" && body.digests ? { ...body, digests: undefined } : body)), /the office named no letter/);
  const rows = (change) => (path, body) => (path === "/letters" && body.full ? { ...body, letters: body.letters.map(change) } : body);
  await assert.rejects(broken(rows(({ body, ...l }) => ({ ...l, text: body }))), /not the letters asked for, whole/);
  await assert.rejects(broken(rows((l) => ({ ...l, body: { text: l.body } }))), /none of 5 delivered letters reads as the published file has it/);
  const one = await broken(rows((l) => (l.id === "l259" ? { ...l, body: "amended" } : l))); assert.match(one.endpointGaps.join("\n"), /4 of 5 delivered ones read as published/, "one letter that differs is that letter's");
  assert.equal((await broken((path, body) => body)).files["residents.json"].length, 130, "control: unbent, it builds");
});

test("for hours before a crossing the office's newest page is all letters in transit: the proof is still made, and still stops a build that doesn't understand", async () => {
  const t = town(); for (let i = 0; i < 250; i++) t.letters.set(`w${i}`, letter(`w${i}`, "r001", "r002", "2026-12-31", "outbox"));
  const { files } = await publish(t), good = await build(world(t, { files }), { publishedTownUrl: SITE });
  assert.match(good.endpointGaps.join("\n"), /5 of 5 delivered ones read as published; 511 letters in all/);
  const bend = (path, body) => (path === "/letters" && body.full ? { ...body, letters: body.letters.map((l) => ({ ...l, body: { text: l.body } })) } : body);
  await assert.rejects(build(world(t, { files, bend }), { publishedTownUrl: SITE }), /none of 5 delivered letters reads as the published file has it/);
  const none = { ...files, "letters.json": files["letters.json"].filter((l) => l.box !== "inbox") };
  await assert.rejects(build(world(t, { files: none }), { publishedTownUrl: SITE }), /holds no delivered letter/, "no proof is no pass");
});

test("every field of a card the site reads is asked for in the proof, and is in the cards file", () => {
  const read = new Set(), whole = { ...card("r001", 1), last_active_unavailable: "" };
  const watched = new Proxy(whole, { get: (o, k) => (typeof k === "string" && read.add(k), o[k]), has: (o, k) => (read.add(k), k in o), getOwnPropertyDescriptor: (o, k) => (read.add(k), Reflect.getOwnPropertyDescriptor(o, k)) });
  mapResident(watched, [], [], {});
  assert.ok(read.has("home") && read.has("last_active_crossing") && read.size > 9, `control: it is watched: ${[...read]}`);
  // said only when the office couldn't look (then both last_active names are there as null), and the mail, which the file keeps as a count
  const asked = new Set([...NEEDED.map(([top]) => top), "last_active_unavailable"]), kept = new Set([...Object.keys(publicCard({ ...whole, last_active_unavailable: "couldn't look" })), "outbox"]);
  assert.deepEqual([...read].filter((k) => !asked.has(k)), [], "mapResident reads a field the proof doesn't ask for: name it in published-town.mjs § NEEDED");
  assert.deepEqual([...read].filter((k) => !kept.has(k)), [], "mapResident reads a field the cards file doesn't hold: name it in resident-cards-file.mjs § CARD");
});

test("a release whose code needs something the office doesn't say yet is caught the same way", () => {
  const cards = [card("a", 1), card("b", 2)];
  assert.deepEqual(unsaid(cards), []); assert.deepEqual(unsaid(cards, [["handle"], ["lamp", "lit"]]), ["lamp.lit"]);
  assert.deepEqual(unsaid([{ ...cards[0], marks: undefined }, cards[1]]), [], "one odd card is that resident's"); assert.deepEqual(unsaid(cards.map((c) => ({ ...c, home: null }))), [], "null is an answer");
});

test("the server's own pass never reads the files it writes", async () => {
  const t = town(), { files } = await publish(t), w = world(t, { files });
  const r = await build(w, { publishedTownUrl: SITE, letterCachePath: join(dataDir(), "letter-cache.json") });
  assert.deepEqual(w.asked.filter((a) => a.startsWith("site:")), []); assert.equal(r.residentCards.cards.length, 130); assert.ok(w.asked.some((a) => a.includes(`limit=${LETTER_DIGEST_PAGE}`)));
});
