// POS-1548 picture capture generator (scratch, never in a tree): turns site-4's test/conversations-byline-phone-browser.test.mjs into a /var/tmp
// script that serves the tree's CURRENT dist-town (so: whatever source it was last built from), measures as the test does, and after each view's
// measure takes two whole-viewport frames: the N3 room's card from its top (the opening message, and with circles its opened replies), and its
// deepest reply centred. Nothing is clicked except the test's own press on "4 replies"; nothing is focused.
//   node /var/tmp/ui55/pos1548/make-shots.mjs <tree> <out.mjs> <pictures dir> <set name>
import { readFileSync, writeFileSync } from "node:fs";
const [tree, out, dir, set] = process.argv.slice(2);
let s = readFileSync(`${tree}/test/conversations-byline-phone-browser.test.mjs`, "utf8");
const swap = (from, to) => { if (!s.includes(from)) throw new Error("not found: " + from.slice(0, 70)); s = s.replace(from, to); };
swap('const ROOT = fileURLToPath(new URL("..", import.meta.url));', `const ROOT = ${JSON.stringify(tree + "/")};`);
swap('from "./helpers/chrome.mjs"', `from ${JSON.stringify(tree + "/test/helpers/chrome.mjs")}`);
swap('import { existsSync, readFileSync, statSync } from "node:fs";', 'import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";');
// THE CLOCK, FIXED for pictures (so a base and a head frame can be compared byte for byte): the fixture's times and the browser's Date both start
// at 2026-12-21T17:00Z (the browser's clock runs on from there, as the reader's would)
swap("const MIN = 60_000;", "const MIN = 60_000;\nconst FIXED_NOW = Date.parse(\"2026-12-21T17:00:00.000Z\");");
swap("const T0 = Date.now() - 30 * MIN;", "const T0 = FIXED_NOW - 30 * MIN;");
swap("settlement_since: new Date(Date.now() - 6 * 60 * MIN)", "settlement_since: new Date(FIXED_NOW - 6 * 60 * MIN)");
swap('  await S("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });', `  await S("Page.addScriptToEvaluateOnNewDocument", { source: "(() => { const T = " + FIXED_NOW + ", R = Date, t0 = R.now(); class D extends R { constructor(...a) { if (a.length) super(...a); else super(T + (R.now() - t0)); } static now() { return T + (R.now() - t0); } } window.Date = D; })();" });
  await S("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });`);
swap("      const rows = await drawn(p, flat);", `      const rows = await drawn(p, flat);
      { const out = ${JSON.stringify(dir + "/" + set)}; mkdirSync(out, { recursive: true });
        const frame = async (name, js) => { await p.evalJs(js); await p.evalJs("new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => ok(true), 250))))");
          const shot = await p.S("Page.captureScreenshot", { format: "png" }); writeFileSync(out + "/" + label + "-" + view + "-" + name + ".png", Buffer.from(shot.data, "base64")); };
        const room = '[...document.querySelectorAll("[data-live] .c-thread")].find((t) => t.textContent.includes("the Quay Reach"))';
        await frame("room", "(() => { const t = " + room + "; t.scrollIntoView({ block: 'start', behavior: 'instant' }); })()");
        await frame("deepest", "(() => { const r = [...(" + room + ").querySelectorAll('li.c-voice')]; r.at(-1).scrollIntoView({ block: 'center', behavior: 'instant' }); })()"); }`);
writeFileSync(out, s);
console.log("written", out);
