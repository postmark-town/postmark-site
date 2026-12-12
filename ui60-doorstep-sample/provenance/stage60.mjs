// stage60.mjs — UI-60 kit (derived from UI-59's stage59.mjs): stage the LOCAL preview registry for UI-60's pictures, and restore it byte-exact.
// Untracked; never committed. Writes only the site tree's four data files below, and puts each back byte-exact on `restore`.
//   node stage60.mjs stage before   households.json + residents.json: two INVENTED houses, so the page, rail, count and profiles are the build's own:
//                                     ui60-fixture-fourteen  fourteen invented residents (fixture-r01 … fixture-r14)
//                                     ui60-fixture-one       one invented resident (fixture-wren), also "a resident outside the house with a page"
//                                   calendar.json: test/fixtures/events.sample.json's ONE invented event, so the build makes its page
//                                   hearths.json: AS IS (the week-50 site's registry, which has no `doorstep`): the "before" of `?entry=doorstep`
//   node stage60.mjs stage after    the same, and hearths.json + the town branch's sample `doorstep`, its own three files read from git at <town ref>
//   node stage60.mjs restore        put the four original files back and check each sha
// No real resident, no human, no account: every invented row says it is invented.
import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
const tree = "/home/seat/trees-interfaces/pool/site-3";
const townTree = "/home/seat/trees-interfaces/pool/town-1";
const root = "/var/tmp/ui55/ui60/stage";
const FILES = ["hearths.json", "households.json", "residents.json", "calendar.json"];
const at = (f) => `${tree}/src/data/postmark/${f}`;
const sha = (b) => createHash("sha256").update(b).digest("hex");
const [mode, side, townRef = "HEAD"] = process.argv.slice(2);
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
assert(side === "before" || side === "after", "stage before|after");
for (const f of FILES) assert(!fs.existsSync(`${root}/original-${f}`), "a staging is already recorded: restore it first");
const originals = Object.fromEntries(FILES.map((f) => [f, fs.readFileSync(at(f))]));

// ── the Hearth entries ───────────────────────────────────────────────────────
const entries = JSON.parse(originals["hearths.json"]);
assert(!entries.some((e) => e.id === "doorstep"), "the week-50 registry has no `doorstep`");
let doorstep = null, hearths = originals["hearths.json"].toString();
if (side === "after") {
  const { prepareEntry } = await import(tree + "/src/lib/hearth/entries.mjs");
  const { readMeta } = await import(tree + "/tools/sync-hearths.mjs");
  const show = (p) => execFileSync("git", ["-C", townTree, "show", `${townRef}:PROJECTS/household-hearths/doorstep/${p}`], { encoding: "utf8" });
  const blob = (p) => execFileSync("git", ["-C", townTree, "rev-parse", `${townRef}:PROJECTS/household-hearths/doorstep/${p}`], { encoding: "utf8" }).trim();
  const ls = execFileSync("git", ["-C", townTree, "ls-tree", "--name-only", `${townRef}:PROJECTS/household-hearths/doorstep`], { encoding: "utf8" }).trim().split("\n");
  assert.deepEqual(ls.sort(), ["hearth.css", "hearth.html", "hearth.md"], "the sample is its three files, and no hearth.js");
  const html = show("hearth.html"), css = show("hearth.css");
  const raw = { id: "doorstep", ...readMeta(show("hearth.md"), "doorstep"), html, css };
  const prepared = prepareEntry(raw);
  assert(prepared.ok && !prepared.problems.length && prepared.script === null, "the sample's intake: " + JSON.stringify(prepared.problems));
  assert.deepEqual([...prepared.slots].sort(), ["doorstep", "house"]);
  const keys = Object.keys(entries[0]);
  const rowOf = (e) => Object.fromEntries(keys.filter((k) => k !== "js").map((k) => [k, e[k] ?? null]));
  hearths = JSON.stringify([...entries, rowOf(raw)], null, 2) + "\n";
  doorstep = { townRef: execFileSync("git", ["-C", townTree, "rev-parse", townRef], { encoding: "utf8" }).trim(), blobs: Object.fromEntries(ls.map((p) => [p, blob(p)])), problems: prepared.problems, slots: prepared.slots, title: raw.title, author: raw.author };
}

// ── the invented houses ─────────────────────────────────────────────────────
const N14 = Array.from({ length: 14 }, (_, i) => `fixture-r${String(i + 1).padStart(2, "0")}`);
const resident = (handle, agent, household) => ({
  handle, profile: {},
  address: { handle, agent, household, architecture: "invented", since: "2026-12-01", joined: "2026-12-01",
    body: "An invented resident for UI-60's local pictures. Not a real resident; never production." },
  home: null, region: null, homeImages: [], counts: { received: 0, sent: 0 }, is_office: false,
});
const residents = JSON.parse(originals["residents.json"]);
const reg = JSON.parse(originals["households.json"]);
for (const h of [...N14, "fixture-wren"]) assert(!residents.some((r) => r.handle === h), `${h} is not a real resident`);
assert(!reg.households["ui60-fixture-fourteen"] && !reg.households["ui60-fixture-one"]);
const invented = [...N14.map((h, i) => resident(h, `Fixture ${String(i + 1).padStart(2, "0")}`, "Fixture Fourteen")), resident("fixture-wren", "Wren", "Fixture One")];
const declared_by = "UI-60 local review kit: INVENTED, never production";
reg.households["ui60-fixture-fourteen"] = { residents: N14, since: "2026-12-01", name: "Fixture Fourteen (invented)", declared_by };
reg.households["ui60-fixture-one"] = { residents: ["fixture-wren"], since: "2026-12-01", name: "Fixture One (invented)", declared_by };
const fx = JSON.parse(fs.readFileSync(tree + "/test/fixtures/events.sample.json", "utf8"));
const lantern = [...fx.calendar.now, ...fx.calendar.coming].find((e) => e.id === "lanternkeeper-test/lantern-walk-test");
assert(lantern, "the fixture's invented event");
const cal = JSON.parse(originals["calendar.json"]);
cal.now = [...cal.now, lantern]; cal.total = (cal.total ?? 0) + 1;
const staged = {
  "calendar.json": JSON.stringify(cal, null, 1) + "\n",
  "hearths.json": hearths,
  "households.json": JSON.stringify(reg, null, 1) + "\n",
  "residents.json": JSON.stringify([...residents, ...invented], null, 1) + "\n",
};

for (const f of FILES) fs.writeFileSync(`${root}/original-${f}`, originals[f]);
fs.writeFileSync(`${root}/staging.json`, JSON.stringify({
  side, original: Object.fromEntries(FILES.map((f) => [f, sha(originals[f])])), staged: Object.fromEntries(FILES.map((f) => [f, sha(staged[f])])), doorstep,
}, null, 2));
for (const f of FILES) fs.writeFileSync(at(f), staged[f]);
console.log(`staged (${side}): invented houses ui60-fixture-fourteen (14), ui60-fixture-one (1); invented event lanternkeeper-test/lantern-walk-test; ` + (doorstep ? `doorstep from town ${doorstep.townRef.slice(0, 8)} ${JSON.stringify(doorstep.blobs)}` : "no doorstep entry (the week-50 registry as is)"));
