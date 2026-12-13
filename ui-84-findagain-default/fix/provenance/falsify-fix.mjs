// UI-84 FIX-round falsifiers: head's test/hearth-default-findagain.test.mjs against the head with each fix taken back out.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, existsSync, symlinkSync } from "node:fs";
import { join } from "node:path";
const TREE = "/home/seat/trees-interfaces/pool/site-3", BASE = "/var/tmp/ui55/ui84/falsify-fix";
const HEAD = execFileSync("git", ["-C", TREE, "rev-parse", "HEAD"]).toString().trim();
const make = (name) => { const d = join(BASE, name); if (existsSync(d)) throw new Error("exists " + d); mkdirSync(d, { recursive: true });
  execFileSync("bash", ["-c", `git -C ${TREE} archive ${HEAD} | tar -x -C ${d}`]); symlinkSync(join(TREE, "node_modules"), join(d, "node_modules")); return d; };
const run = (d) => { const r = spawnSync("node", ["--test", join(d, "test/hearth-default-findagain.test.mjs")], { encoding: "utf8", cwd: "/tmp" });
  return r.stdout.split("\n").filter((l) => /^not ok|^# (pass|fail)|^  error/.test(l)).map((l) => l.slice(0, 180)).join("\n"); };
const mutate = (d, file, from, to) => { const f = join(d, file); const s = readFileSync(f, "utf8"); if (!s.includes(from)) throw new Error("no " + from.slice(0, 50)); writeFileSync(f, s.replace(from, to)); };
const cases = [
  ["head", []],
  ["false-preview-back", [["src/lib/hearth/ballot-links.mjs", "    if (e.id === DEFAULT_ENTRY && (typeof e.author === \"string\" ? e.author.trim() : \"\") !== POSTMARK_AUTHOR) continue;\n", ""]]],
  ["skip-every-default", [["src/lib/hearth/ballot-links.mjs", "if (e.id === DEFAULT_ENTRY && (typeof e.author === \"string\" ? e.author.trim() : \"\") !== POSTMARK_AUTHOR) continue;", "if (e.id === DEFAULT_ENTRY) continue;"]]],
  ["heading-lamplight", [["src/lib/hearth/default-hearth.mjs", ".findagain hearth-needs-you h2 { color: var(--hx-paper-ink); }", ""]]],
];
for (const [name, ms] of cases) { const d = make(name); for (const m of ms) mutate(d, ...m); console.log(`== ${name}\n${run(d)}`); }
