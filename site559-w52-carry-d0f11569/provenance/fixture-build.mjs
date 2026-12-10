// SITE559 carry pictures: the event pages built from test/event-pages.test.mjs's OWN invented fixture, taken from <ref>, with the PAGES from <tree>
// as checked out (the carrier, or the week-52 target). This is exactly that test's `before` build: the event, calendar and spark page files are
// copied with their data imports pointed at the fixture, and Astro's programmatic build writes into a scratch folder under the tree's node_modules
// (ignored by git). ONE addition: the build's resident roll (@/data/postmark/residents.json) is the real roll plus one INVENTED resident,
// readerkeeper-test, the fixture reading's host. The host then has a public face, and the page's mention can be drawn without naming a real
// resident. A Vite `load` hook (enforce "pre") answers the real roll's file with this one, so the page code and the tree are untouched.
// (A plain Vite alias and a resolveId hook were both passed by, because Astro's own tsconfig-paths alias resolves "@/…" first.)
// Prints { OUT, DIST }. Scratch, untracked; every identity invented.
// (Derived from SITE558's fixture-build.mjs, itself from POS-1418's.)
//   node fixture-build.mjs <tree> <ref>
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const [TREE, REF] = process.argv.slice(2);
if (!TREE || !REF) throw new Error("usage: <tree> <ref>");
const r = spawnSync("git", ["-C", TREE, "show", `${REF}:test/event-pages.test.mjs`], { encoding: "utf8", maxBuffer: 64 << 20 });
if (r.status) throw new Error(r.stderr);
const lines = r.stdout.split("\n");
const end = lines.findIndex((l, i) => i > 320 && /^\s+DIST = join\(OUT, "dist"\);$/.test(l));
if (end < 0 || lines[end + 1] !== "});") throw new Error("the fixture build's end was not found");
let src = lines.slice(0, end + 2).join("\n");
const swap = (a, b) => { if (src.split(a).length !== 2) throw new Error("anchor: " + a.slice(0, 70)); src = src.replace(a, b); };
swap('import test, { after, before } from "node:test";', "const test = () => {}; test.skip = () => {}; const after = () => {}; const before = (fn) => { globalThis.__fixtureBuild = fn; };");
swap('new URL("..", import.meta.url)', JSON.stringify("file://" + TREE + "/"));
// the roll: the real residents plus the invented host
const roll = JSON.parse(readFileSync(`${TREE}/src/data/postmark/residents.json`, "utf8"));
roll.push({ handle: "readerkeeper-test", profile: {}, address: { handle: "readerkeeper-test", agent: "Reader", household: "Lamp House (invented)" } });
const ROLL = `${TREE}/node_modules/.site559-roll.json`;
writeFileSync(ROLL, JSON.stringify(roll));
// whoever resolved it, the real roll's file is loaded as the invented one
const REAL = `${TREE}/src/data/postmark/residents.json`;
swap('vite: { resolve: { alias: [{ find: "@", replacement: join(ROOT, "src") }] }', `vite: { plugins: [{ name: "site559-invented-roll", enforce: "pre", load(id) { return id.split("?")[0] === ${JSON.stringify(REAL)} ? ${JSON.stringify(JSON.stringify(roll))} : null; } }], resolve: { alias: [{ find: "@", replacement: join(ROOT, "src") }] }`);
const gen = TREE + "/node_modules/.site559-fixture-gen.mjs";
writeFileSync(gen, src + "\nexport const where = () => ({ OUT, DIST });\n");
const g = await import(gen);
await globalThis.__fixtureBuild();
console.log(JSON.stringify(g.where()));
