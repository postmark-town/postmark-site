// UI-83 falsifiers: run head's visitor-landing.test.mjs against main (the link absent) and against head's component with one fault each.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, existsSync, symlinkSync, readdirSync } from "node:fs";
import { join } from "node:path";
const TREE = "/home/seat/trees-interfaces/pool/site-3", BASE = "/var/tmp/ui55/ui83/falsify";
const HEAD = "343bd65d4", MAIN = "c23649025290c459e4a12d1f35fda091762b4a8c";
const make = (name, rev) => {
  const d = join(BASE, name); if (existsSync(d)) throw new Error("exists " + d);
  mkdirSync(d, { recursive: true });
  execFileSync("bash", ["-c", `git -C ${TREE} archive ${rev} | tar -x -C ${d}`]);
  writeFileSync(join(d, "test/visitor-landing.test.mjs"), execFileSync("git", ["-C", TREE, "show", `${HEAD}:test/visitor-landing.test.mjs`]));
  symlinkSync(join(TREE, "node_modules"), join(d, "node_modules"));
  return d;
};
const run = (d) => { const r = spawnSync("node", ["--test", join(d, "test/visitor-landing.test.mjs")], { encoding: "utf8", cwd: "/tmp" });
  return r.stdout.split("\n").filter((l) => /^not ok|^# (pass|fail)|^  error/.test(l)).map((l) => l.slice(0, 190)).join("\n"); };
const mutate = (d, from, to) => { const f = join(d, "src/components/landing/VisitorLanding.astro"); const s = readFileSync(f, "utf8"); if (!s.includes(from)) throw new Error("no " + from); writeFileSync(f, s.replace(from, to)); };
const cases = [
  ["main", MAIN, null],
  ["head", HEAD, null],
  ["wrong-destination", HEAD, ['href="/world/" data-landing-world', 'href="/households/" data-landing-world']],
  ["stale-number", HEAD, ["`see the full World of ${fmt(knownHouseholds)} households`", "`see the full World of ${fmt(265)} households`"]],
  ["null-as-zero", HEAD, ["const knownHouseholds = Number.isSafeInteger(households) && households >= 0 ? households : null;", "const knownHouseholds = households ?? 0;"]],
];
for (const [name, rev, m] of cases) { const d = make(name, rev); if (m) mutate(d, ...m); console.log(`== ${name}\n${run(d)}`); }
