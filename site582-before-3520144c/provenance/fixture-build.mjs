// SITE558 carry pictures: the event pages built from test/event-pages.test.mjs's OWN invented fixture, taken from <ref>, with the PAGES from
// <tree> as checked out (the carry head). Exactly that test's `before` build (the event/calendar/spark page files copied with their data imports
// pointed at the fixture, Astro's programmatic build into a scratch folder under the tree's node_modules, ignored by git), plus ONE invented event
// added to the fixture's calendar before it is written: a CANCELLED reading still to come, the case where #558's take-back buttons stand alone
// under the closed line. Prints { OUT, DIST }. Scratch, untracked; every identity invented. (Derived from POS-1418's pos1418-fixture-build.mjs.)
//   node fixture-build.mjs <tree> <ref>
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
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
const gen = TREE + "/node_modules/.site558-fixture-gen.mjs";
writeFileSync(gen, src + "\nexport const where = () => ({ OUT, DIST });\nexport { CAL };\n");
const g = await import(gen);
const reading = g.CAL.coming.find((e) => e.id === "readerkeeper-test/reading-by-the-lamp-test");
if (!reading) throw new Error("the fixture's coming reading is gone");
g.CAL.coming.push({ ...reading, id: "readerkeeper-test/rained-off-reading-test", title: "Rained-off reading (invented)", invitation: "Called off for the rain (invented).",
  cancelled: true, rsvps: { total: 1, residents: ["walker-test"] }, announcements: [] });
g.CAL.total = (g.CAL.total ?? 0) + 1;
await globalThis.__fixtureBuild();
console.log(JSON.stringify(g.where()));
