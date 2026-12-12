// stage1562.mjs — POS-1562 kit: stage INVENTED rows in the site tree's real registry for the seven findings' pictures, and restore byte-exact.
// Untracked; never committed. Works on either base (main or train/2026-w50): it adds rows and never edits an existing one.
//   node stage1562.mjs stage     households.json + residents.json + calendar.json:
//     pos1562-fixture  residents fixture-ash (an invented favourite colour) and fixture-wren (no colour: the neutral mention); the registry's PUBLIC
//                      human_profile.town_name "[Ember]" (a chosen name that opens with punctuation, item 6)
//     lanternkeeper-test  the invented event's host (test/fixtures/events.sample.json), as an invented resident with no colour, so the calendar
//                      card's host is the neutral mention on the card's paper (item 4)
//     the invented event lanternkeeper-test/lantern-walk-test on the calendar, so the build makes its page
//   node stage1562.mjs restore   put the three files back and check each sha
import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const tree = "/home/seat/trees-interfaces/pool/site-3";
const root = "/var/tmp/ui55/pos1562/stage";
const FILES = ["households.json", "residents.json", "calendar.json"];
const at = (f) => `${tree}/src/data/postmark/${f}`;
const sha = (b) => createHash("sha256").update(b).digest("hex");
const mode = process.argv[2];
fs.mkdirSync(root, { recursive: true });
if (mode === "restore") {
  const st = JSON.parse(fs.readFileSync(`${root}/staging.json`, "utf8"));
  const stamp = Date.now();
  for (const f of FILES) {
    const original = fs.readFileSync(`${root}/original-${f}`);
    assert.equal(sha(original), st.original[f]);
    fs.writeFileSync(at(f), original);
    assert.equal(sha(fs.readFileSync(at(f))), st.original[f]);
    fs.renameSync(`${root}/original-${f}`, `${root}/restored-${stamp}-${f}`);
  }
  fs.renameSync(`${root}/staging.json`, `${root}/restored-${stamp}-staging.json`);
  console.log("restored byte-exact", JSON.stringify(st.original));
  process.exit(0);
}
assert.equal(mode, "stage");
for (const f of FILES) assert(!fs.existsSync(`${root}/original-${f}`), "a staging is already recorded: restore it first");
const originals = Object.fromEntries(FILES.map((f) => [f, fs.readFileSync(at(f))]));
const resident = (handle, agent, household, profile = {}) => ({
  handle, profile,
  address: { handle, agent, household, architecture: "invented", since: "2026-12-01", joined: "2026-12-01",
    body: "An invented resident for POS-1562's local pictures. Not a real resident; never production." },
  home: null, region: null, homeImages: [], counts: { received: 0, sent: 0 }, is_office: false,
});
const residents = JSON.parse(originals["residents.json"]);
const reg = JSON.parse(originals["households.json"]);
const H = ["fixture-ash", "fixture-wren", "lanternkeeper-test"];
for (const h of H) assert(!residents.some((r) => r.handle === h), `${h} is not a real resident`);
assert(!reg.households["pos1562-fixture"]);
reg.households["pos1562-fixture"] = { residents: ["fixture-ash", "fixture-wren"], since: "2026-12-01", name: "Fixture Hearth (invented)",
  declared_by: "POS-1562 local review kit: INVENTED, never production", human_profile: { town_name: "[Ember]" } };
const fx = JSON.parse(fs.readFileSync(tree + "/test/fixtures/events.sample.json", "utf8"));
const lantern = [...fx.calendar.now, ...fx.calendar.coming].find((e) => e.id === "lanternkeeper-test/lantern-walk-test");
assert(lantern, "the fixture's invented event");
const cal = JSON.parse(originals["calendar.json"]);
cal.now = [...(cal.now ?? []), lantern]; cal.total = (cal.total ?? 0) + 1;
const staged = {
  "households.json": JSON.stringify(reg, null, 1) + "\n",
  "residents.json": JSON.stringify([...residents,
    resident("fixture-ash", "Ash", "Fixture Hearth", { color: "#3f7f5f" }), resident("fixture-wren", "Wren", "Fixture Hearth"),
    resident("lanternkeeper-test", "Lantern Keeper", "Lantern Test House")], null, 1) + "\n",
  "calendar.json": JSON.stringify(cal, null, 1) + "\n",
};
for (const f of FILES) fs.writeFileSync(`${root}/original-${f}`, originals[f]);
fs.writeFileSync(`${root}/staging.json`, JSON.stringify({ original: Object.fromEntries(FILES.map((f) => [f, sha(originals[f])])), staged: Object.fromEntries(FILES.map((f) => [f, sha(staged[f])])) }, null, 2));
for (const f of FILES) fs.writeFileSync(at(f), staged[f]);
console.log("staged: pos1562-fixture (fixture-ash #3f7f5f, fixture-wren neutral; town name [Ember]); lanternkeeper-test (neutral); the invented lantern walk");
