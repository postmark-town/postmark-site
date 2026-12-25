// The Office's OWN catalogue functions (office src/household-tree.mjs at the Project tip), read against the real Town Project folder: no code of
// its changed, nothing written, no database. registeredTrees, designComplete, judgeTree (ask with no design, ask oak and switch on, an unknown
// design), stageWords at each stage, stageOf at the existing thresholds and DEFAULT_TREE.
import { join } from "node:path";
const [office, town] = process.argv.slice(2);
const t = await import(join(office, "src", "household-tree.mjs"));
const out = {};
const known = t.registeredTrees(town);
out.registered = [...known].sort();
out.designComplete_oak = t.designComplete(join(town, "PROJECTS", "household-trees", "oak"));
out.default = t.DEFAULT_TREE;
out.ask_no_design = t.judgeTree({}, t.treeOf(null), { clone: town });
out.ask_oak_public = t.judgeTree({ design: "oak", public: true }, t.treeOf(null), { clone: town });
try { t.judgeTree({ design: "test-sapling" }, t.treeOf(null), { clone: town }); out.unknown = "accepted?!"; } catch (e) { out.unknown = { code: e.code, defect: e.defect, hint: e.hint }; }
out.stageWords = [1, 2, 3, 4].map((n) => t.stageWords(town, "oak", n));
if (typeof t.stageOf === "function") out.stageOf = Object.fromEntries([0, 1, 2, 3, 5, 6, 11, 12, 13].map((m) => [m, t.stageOf(m)]));
if (t.STAGE_AT) out.STAGE_AT = t.STAGE_AT;
console.log(JSON.stringify(out, null, 1));
