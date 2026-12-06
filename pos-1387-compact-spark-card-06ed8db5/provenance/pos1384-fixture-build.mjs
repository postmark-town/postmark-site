// POS-1384: the Spark pages built from test/event-pages.test.mjs's OWN invented fixture (its register, calendar and events), for pictures only
// (scratch, untracked). It runs that file's `before` build exactly as the test does: the five event/calendar/spark page files COPIED with their data
// imports pointed at the fixture, built with Astro's programmatic build into a scratch folder under the tree's node_modules (ignored by git; the same
// place the test makes its own). Nothing tracked is touched. Prints the fixture dist; the pictures script serves it. Every identity is invented.
//   node pos1384-fixture-build.mjs <tree>
import { readFileSync, writeFileSync } from "node:fs";
const TREE = process.argv[2];
if (!TREE) throw new Error("usage: <tree>");
const lines = readFileSync(TREE + "/test/event-pages.test.mjs", "utf8").split("\n");
const end = lines.findIndex((l, i) => i > 320 && /^\s+DIST = join\(OUT, "dist"\);$/.test(l));
if (end < 0 || lines[end + 1] !== "});") throw new Error("the fixture build's end was not found");
let src = lines.slice(0, end + 2).join("\n");
const swap = (a, b) => { if (src.split(a).length !== 2) throw new Error("anchor: " + a.slice(0, 70)); src = src.replace(a, b); };
swap('import test, { after, before } from "node:test";', "const test = () => {}; test.skip = () => {}; const after = () => {}; const before = (fn) => { globalThis.__fixtureBuild = fn; };");
swap('new URL("..", import.meta.url)', JSON.stringify("file://" + TREE + "/"));
writeFileSync(TREE + "/node_modules/.pos1384-fixture-gen.mjs", src + "\nexport const where = () => ({ OUT, DIST });\n");
const g = await import(TREE + "/node_modules/.pos1384-fixture-gen.mjs");
await globalThis.__fixtureBuild();
console.log(JSON.stringify(g.where()));
