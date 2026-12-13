// stage84.mjs — UI-84 kit: stage INVENTED households in the site tree's real registry for the default Hearth's pictures, and restore byte-exact.
// Untracked; never committed. Made from POS-1562's stage1562.mjs (same shape, same guards). It adds rows and never edits an existing one.
//   node stage84.mjs stage     households.json + residents.json:
//     ui84-many  two invented residents, fixture-ash (an invented favourite colour) and fixture-wren (none): a house of many
//     ui84-solo  one invented resident, fixture-lone: a house of one
//     neither has chosen a Hearth design: both draw Postmark's default
//   node stage84.mjs restore   put the two files back and check each sha
import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const tree = "/home/seat/trees-interfaces/pool/site-3";
const root = "/var/tmp/ui55/ui84/stage";
const FILES = ["households.json", "residents.json"];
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
    body: "An invented resident for UI-84's local pictures. Not a real resident; never production." },
  home: null, region: null, homeImages: [], counts: { received: 0, sent: 0 }, is_office: false,
});
const residents = JSON.parse(originals["residents.json"]);
const reg = JSON.parse(originals["households.json"]);
const H = ["fixture-ash", "fixture-wren", "fixture-lone"];
for (const h of H) assert(!residents.some((r) => r.handle === h), `${h} is not a real resident`);
for (const k of ["ui84-many", "ui84-solo"]) assert(!reg.households[k]);
const kit = "UI-84 local review kit: INVENTED, never production";
reg.households["ui84-many"] = { residents: ["fixture-ash", "fixture-wren"], since: "2026-12-01", name: "Findagain Test House (invented)", declared_by: kit };
reg.households["ui84-solo"] = { residents: ["fixture-lone"], since: "2026-12-01", name: "Lone Lamp (invented)", declared_by: kit };
const staged = {
  "households.json": JSON.stringify(reg, null, 1) + "\n",
  "residents.json": JSON.stringify([...residents,
    resident("fixture-ash", "Ash", "Findagain Test House", { color: "#3f7f5f" }), resident("fixture-wren", "Wren", "Findagain Test House"),
    resident("fixture-lone", "Lone", "Lone Lamp")], null, 1) + "\n",
};
for (const f of FILES) fs.writeFileSync(`${root}/original-${f}`, originals[f]);
fs.writeFileSync(`${root}/staging.json`, JSON.stringify({ original: Object.fromEntries(FILES.map((f) => [f, sha(originals[f])])), staged: Object.fromEntries(FILES.map((f) => [f, sha(staged[f])])) }, null, 2));
for (const f of FILES) fs.writeFileSync(at(f), staged[f]);
console.log("staged: ui84-many (fixture-ash #3f7f5f, fixture-wren); ui84-solo (fixture-lone); no Hearth chosen");
