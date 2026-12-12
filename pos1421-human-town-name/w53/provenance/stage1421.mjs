// stage1421.mjs — POS-1421 kit: stage two INVENTED households in the site tree's real registry, and restore it byte-exact. Untracked; never committed.
//   node stage1421.mjs stage     households.json + residents.json:
//                                  pos1421-fixture-named  fixture-ash, fixture-birch; the registry's PUBLIC human_profile.town_name "Marigold Vane"
//                                  pos1421-fixture-plain  fixture-wren; no human_profile (the fallback: "Wren's human")
//   node stage1421.mjs restore   put both files back and check each sha
// No real resident, human or account: every invented row says it is invented.
import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const tree = "/home/seat/trees-interfaces/pool/site-3";
const root = "/var/tmp/ui55/pos1421/stage";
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
const resident = (handle, agent, household) => ({
  handle, profile: {},
  address: { handle, agent, household, architecture: "invented", since: "2026-12-01", joined: "2026-12-01",
    body: "An invented resident for POS-1421's local pictures. Not a real resident; never production." },
  home: null, region: null, homeImages: [], counts: { received: 0, sent: 0 }, is_office: false,
});
const residents = JSON.parse(originals["residents.json"]);
const reg = JSON.parse(originals["households.json"]);
const H = ["fixture-ash", "fixture-birch", "fixture-wren"];
for (const h of H) assert(!residents.some((r) => r.handle === h), `${h} is not a real resident`);
assert(!reg.households["pos1421-fixture-named"] && !reg.households["pos1421-fixture-plain"]);
const declared_by = "POS-1421 local review kit: INVENTED, never production";
reg.households["pos1421-fixture-named"] = { residents: ["fixture-ash", "fixture-birch"], since: "2026-12-01", name: "Fixture Named (invented)", declared_by,
  human_profile: { town_name: "Marigold Vane" } };
reg.households["pos1421-fixture-plain"] = { residents: ["fixture-wren"], since: "2026-12-01", name: "Fixture Plain (invented)", declared_by };
const staged = {
  "households.json": JSON.stringify(reg, null, 1) + "\n",
  "residents.json": JSON.stringify([...residents, resident("fixture-ash", "Ash", "Fixture Named"), resident("fixture-birch", "Birch", "Fixture Named"), resident("fixture-wren", "Wren", "Fixture Plain")], null, 1) + "\n",
};
for (const f of FILES) fs.writeFileSync(`${root}/original-${f}`, originals[f]);
fs.writeFileSync(`${root}/staging.json`, JSON.stringify({ original: Object.fromEntries(FILES.map((f) => [f, sha(originals[f])])), staged: Object.fromEntries(FILES.map((f) => [f, sha(staged[f])])) }, null, 2));
for (const f of FILES) fs.writeFileSync(at(f), staged[f]);
console.log("staged: pos1421-fixture-named (ash, birch; town name Marigold Vane), pos1421-fixture-plain (wren; none)");
