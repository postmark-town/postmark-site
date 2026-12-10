// SITE561 carry pictures: the event pages built from test/event-pages.test.mjs's OWN invented fixture, taken from <ref>, with the PAGES from
// <tree> as checked out. This is Facet's fixture-build.mjs from pictures/site559-w52-carry-d0f11569 (b34539e5) with Windows changes only:
// file URLs (pathToFileURL) for the tree root and the generated module, and "site561" in the scratch names. Its own words, kept:
// exactly that test's `before` build: the event, calendar and spark page files are copied with their data imports pointed at the fixture, and
// Astro's programmatic build writes into a scratch folder under the tree's node_modules (ignored by git). ONE addition: the build's resident
// roll (@/data/postmark/residents.json) is the real roll plus one INVENTED resident, readerkeeper-test, the fixture reading's host, so the
// host has a public face and the page's mention can be drawn without naming a real resident. A Vite `load` hook (enforce "pre") answers the
// real roll's file with this one, so the page code and the tree are untouched. Prints { OUT, DIST }. Every identity invented.
//   node fixture-build.mjs <tree> <ref>
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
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
swap('new URL("..", import.meta.url)', JSON.stringify(pathToFileURL(TREE).href + "/"));
const roll = JSON.parse(readFileSync(`${TREE}/src/data/postmark/residents.json`, "utf8"));
roll.push({ handle: "readerkeeper-test", profile: {}, address: { handle: "readerkeeper-test", agent: "Reader", household: "Lamp House (invented)" } });
const REAL = `${TREE}/src/data/postmark/residents.json`;
swap('vite: { resolve: { alias: [{ find: "@", replacement: join(ROOT, "src") }] }', `vite: { plugins: [{ name: "site561-invented-roll", enforce: "pre", load(id) { return id.split("?")[0] === ${JSON.stringify(REAL)} ? ${JSON.stringify(JSON.stringify(roll))} : null; } }], resolve: { alias: [{ find: "@", replacement: join(ROOT, "src") }] }`);
const gen = TREE + "/node_modules/.site561-fixture-gen.mjs";
writeFileSync(gen, src + "\nexport const where = () => ({ OUT, DIST });\n");
const g = await import(pathToFileURL(gen).href);
await globalThis.__fixtureBuild();
console.log(JSON.stringify(g.where()));
