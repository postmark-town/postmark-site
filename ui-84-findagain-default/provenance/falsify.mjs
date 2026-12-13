// UI-84 falsifiers: head's test/hearth-default-findagain.test.mjs against the train (no default variant) and against head with one fault each.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, existsSync, symlinkSync } from "node:fs";
import { join } from "node:path";
const TREE = "/home/seat/trees-interfaces/pool/site-3", BASE = "/var/tmp/ui55/ui84/falsify";
const HEAD = execFileSync("git", ["-C", TREE, "rev-parse", "HEAD"]).toString().trim(), TRAIN = "33360a3a264afbe1763328c7abdc572fb0280d60";
const TESTS = ["test/hearth-default-findagain.test.mjs", "test/household-one-page.test.mjs"];
const make = (name, rev) => {
  const d = join(BASE, name); if (existsSync(d)) throw new Error("exists " + d);
  mkdirSync(d, { recursive: true });
  execFileSync("bash", ["-c", `git -C ${TREE} archive ${rev} | tar -x -C ${d}`]);
  for (const t of TESTS) writeFileSync(join(d, t), execFileSync("git", ["-C", TREE, "show", `${HEAD}:${t}`]));
  symlinkSync(join(TREE, "node_modules"), join(d, "node_modules"));
  return d;
};
const run = (d) => { const r = spawnSync("node", ["--test", join(d, TESTS[0])], { encoding: "utf8", cwd: "/tmp" });
  return (r.stdout + r.stderr).split("\n").filter((l) => /^not ok|^# (pass|fail)|^  error|ERR_MODULE_NOT_FOUND/.test(l)).map((l) => l.slice(0, 170)).join("\n"); };
const mutate = (d, file, from, to) => { const f = join(d, file); const s = readFileSync(f, "utf8"); if (!s.includes(from)) throw new Error("no " + from.slice(0, 50)); writeFileSync(f, s.replace(from, to)); };
const cases = [
  ["train", TRAIN, []],
  ["head", HEAD, []],
  ["registry-bypassed", HEAD, [["src/lib/hearth/registry.mjs", "prepareEntries(withDefaultHearth(rows))", "prepareEntries(rows)"]]],
  ["hoard-words-kept", HEAD, [["src/lib/hearth/default-hearth.mjs", "<hearth-residents></hearth-residents>", "<p class=\"keeper\">The Hoard is Maria's house.</p>\n    <hearth-residents></hearth-residents>"]]],
  ["original-rewritten", HEAD, [["src/lib/hearth/default-hearth.mjs", "...list.filter((r) => r?.id !== DEFAULT_ENTRY)]", "...list.filter((r) => r?.id !== DEFAULT_ENTRY).map((r) => ({ ...r, html: DEFAULT_HEARTH_ROW.html }))]"]]],
  ["default-id-renamed", HEAD, [["src/lib/hearth/slots.mjs", 'export const DEFAULT_ENTRY = "default";', 'export const DEFAULT_ENTRY = "findagain";']]],
  ["credit-dropped", HEAD, [["src/lib/hearth/default-hearth.mjs", 'author: "the-hoard",', 'author: "postmark",']]],
  ["doorstep-missing", HEAD, [["src/lib/hearth/default-hearth.mjs", "<hearth-doorstep></hearth-doorstep>", ""]]],
  ["ballot-house-moved", HEAD, [["src/lib/hearth/ballot-links.mjs", "  if (e?.id === DEFAULT_ENTRY) return authorHouse(POSTMARK_AUTHOR, lookups);\n", ""]]],
];
for (const [name, rev, ms] of cases) { const d = make(name, rev); for (const m of ms) mutate(d, ...m); console.log(`== ${name}\n${run(d)}`); }
