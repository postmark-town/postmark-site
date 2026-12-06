// POS-1384: removes ONE fixture scratch folder that pos1384-fixture-build.mjs made (as event-pages' own `after` does), and its generated module.
// Refuses anything that is not <tree>/node_modules/.core82-event-test-XXXXXX. (scratch, untracked)
//   node pos1384-fixture-clean.mjs <tree> <OUT printed by the build>
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
const [TREE, OUT] = process.argv.slice(2);
if (!TREE || !OUT) throw new Error("usage: <tree> <OUT>");
const re = new RegExp("^" + join(TREE, "node_modules").replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "/\\.core82-event-test-[A-Za-z0-9]{6}$");
if (!re.test(OUT) || !existsSync(OUT)) throw new Error("not a fixture folder this build made: " + OUT);
rmSync(OUT, { recursive: true, force: true });
const gen = join(TREE, "node_modules", ".pos1384-fixture-gen.mjs");
if (existsSync(gen)) rmSync(gen);
console.log("removed", OUT, existsSync(OUT));
