// UI-60: the town branch's `doorstep` sample and STARTER through the week-50 Site's own intake (entries.mjs § prepareEntry, sync-hearths.mjs § readMeta).
//   node intake.mjs <site tree> <town tree>
import fs from "node:fs";
import assert from "node:assert/strict";
const [SITE, TOWN] = process.argv.slice(2);
const { prepareEntry } = await import(SITE + "/src/lib/hearth/entries.mjs");
const { readMeta } = await import(SITE + "/tools/sync-hearths.mjs");
const { SLOT_NAMES } = await import(SITE + "/src/lib/hearth/slots.mjs");
const out = {};
for (const id of ["doorstep", "STARTER"]) {
  const dir = `${TOWN}/PROJECTS/household-hearths/${id}`;
  const read = (f) => (fs.existsSync(`${dir}/${f}`) ? fs.readFileSync(`${dir}/${f}`, "utf8") : null);
  const meta = readMeta(read("hearth.md") ?? "", id);
  const p = prepareEntry({ id: id === "STARTER" ? "starter" : id, ...meta, html: read("hearth.html"), css: read("hearth.css") ?? "", js: id === "doorstep" ? read("hearth.js") : null });
  out[id] = { ok: p.ok, problems: p.problems, script: p.script, title: p.title, author: p.author, line: p.line, slots: [...(p.slots ?? [])].sort(), hasJs: fs.existsSync(`${dir}/hearth.js`) };
}
const missing = SLOT_NAMES.filter((n) => !out.STARTER.slots.includes(n));
out.starterMissingSlots = missing;
console.log(JSON.stringify(out, null, 1));
assert.equal(out.doorstep.ok, true); assert.deepEqual(out.doorstep.problems, []); assert.equal(out.doorstep.hasJs, false); assert.equal(out.doorstep.script, null);
assert.deepEqual(out.doorstep.slots, ["doorstep", "house"]);
assert.deepEqual(out.STARTER.problems, []); assert.deepEqual(missing, []);
console.log("intake: ok");
