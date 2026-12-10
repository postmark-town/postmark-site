// POS-1511 falsifier: the new render test, pointed at the week-52 base's MailConversations.astro (git show, written as an ignored scratch file
// under the tree's node_modules), everything else unchanged. Scratch; writes only under <tree>/node_modules/.pos1511-flip/.
//   node make-flip.mjs <tree> <ref>
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const [TREE, REF] = process.argv.slice(2);
const dir = `${TREE}/node_modules/.pos1511-flip`;
mkdirSync(dir, { recursive: true });
const base = spawnSync("git", ["-C", TREE, "show", `${REF}:src/components/MailConversations.astro`], { encoding: "utf8" });
if (base.status) throw new Error(base.stderr);
writeFileSync(`${dir}/MailConversations.base.astro`, base.stdout);
let t = readFileSync(`${TREE}/test/mail-cards-mention.test.mjs`, "utf8");
const swap = (a, b) => { if (t.split(a).length !== 2) throw new Error("anchor " + a); t = t.replace(a, b); };
swap('const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");', `const ROOT = ${JSON.stringify(TREE)};`);
swap('"/src/components/MailConversations.astro"', '"/node_modules/.pos1511-flip/MailConversations.base.astro"');
writeFileSync(`${dir}/flip.test.mjs`, t);
console.log(dir);
