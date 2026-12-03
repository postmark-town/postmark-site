// UI-69 · train/2026-w49 takes main at 29250a77: bounded AFTER pictures of the resolved Appearance page (scratch, untracked).
// It reuses test/sheet-names-browser.test.mjs's OWN harness (its invented page, its office stand-in, its launch), sliced from the file with node:test
// stubbed out, and adds one switch: `office.looks` replaces the stand-in's resident-card appearance (null = no description: main's empty-read guidance).
// Controlled data only: invented handle qa-many-test, a 1x PNG, no real resident, no sign-in (a visitor's view), every /api read answered here.
//   node w49-appearance-pictures.mjs <out dir>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const TREE = "/home/seat/trees-interfaces/pool/site-3/";
const OUT = process.argv[2];
if (!OUT) throw new Error("usage: <out dir>");
mkdirSync(OUT, { recursive: true });
const whole = readFileSync(TREE + "test/sheet-names-browser.test.mjs", "utf8");
let src = whole.slice(0, whole.indexOf("\nconst PAGE = (h) =>"));   // the harness only: everything before the file's first page constant (no tests)
const swap = (a, b) => { if (src.split(a).length !== 2) throw new Error("anchor: " + a.slice(0, 70)); src = src.replace(a, b); };
swap('import test, { after } from "node:test";', "const test = () => {}; const after = () => {};");
swap('new URL("..", import.meta.url)', JSON.stringify("file://" + TREE));
swap('appearance: { body: "Three people share this fixture handle." }', 'appearance: office.looks === undefined ? { body: "Three people share this fixture handle." } : office.looks');
writeFileSync("/var/tmp/ui55/w49-pictures-gen.mjs", src + "\nexport { setup, officeFor, openPage, inventedPage, MANY };\nexport const H = () => ({ browser, base, server });\n");
const g = await import("/var/tmp/ui55/w49-pictures-gen.mjs");
await g.setup();
const { browser, base, server } = g.H();
const facts = { tree: TREE, frames: [] };
async function shoot(name, width, office, sel) {
  const p = await g.openPage(browser, base, `/residents/${g.MANY}/appearance/`, { width, height: width < 600 ? 844 : 1000, office, signedIn: false });
  try {
    for (let i = 0; i < 100; i++) { if (await p.js(`!!document.querySelector(${JSON.stringify(sel)}) && document.querySelector(${JSON.stringify(sel)}).getClientRects().length > 0 && document.querySelectorAll("[data-ap-sheets] figure").length > 0`)) break; await new Promise((r) => setTimeout(r, 100)); }
    await new Promise((r) => setTimeout(r, 500));
    const info = await p.js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: e.tagName === "FIGCAPTION" ? "center" : "start" }); if (e.tagName !== "FIGCAPTION") scrollBy(0, -24);
      return { caps: [...document.querySelectorAll("[data-ap-sheets] figcaption")].map((c) => c.textContent), alts: [...document.querySelectorAll("[data-ap-sheets] img")].map((i) => i.alt),
        guidance: !document.querySelector("[data-ap-looks-none]").hidden }; })()`);
    await new Promise((r) => setTimeout(r, 200));
    const { data } = await p.S("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(OUT, `${name}-${width}.png`), Buffer.from(data, "base64"));
    facts.frames.push({ name: `${name}-${width}.png`, width, ...info, asked: office.asked });
  } finally { await p.close(); }
}
try {
  for (const width of [1440, 390]) {
    const named = g.officeFor({ me: "none" }); named.sheets[0].name = "Julian";           // sheet 1 is the office's anchor (officeFor), named; sheet 2 unnamed
    await shoot("sheets-named-anchored", width, named, "[data-ap-sheets] figure:nth-of-type(1) figcaption");
    const empty = g.officeFor({ me: "none" }); empty.looks = null;                         // no description: main's empty-read guidance (#550, postmark#5050)
    await shoot("no-description-guidance", width, empty, "[data-ap-looks-none]");
  }
} finally {
  browser.close(); server.close();
  writeFileSync(join(OUT, "facts.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts.frames.map((f) => ({ name: f.name, caps: f.caps, alts: f.alts, guidance: f.guidance })), null, 1));
}
