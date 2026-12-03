// UI-69 · train/2026-w50 takes main at 29250a77: bounded AFTER pictures of the Conversations seam (scratch, untracked).
// It reuses test/conversations-circles.test.mjs's OWN harness (the page's source served as a harness page, its office stand-in, its fixture
// test/fixtures/circles.sample.json), sliced before the file's first test with node:test stubbed, and renders exactly the #5058 case's room:
// say 50101 by a house's human whose public chosen name is baked ("Laurie <alias>", of Hartfield), say 50102 by a human whose say record carries
// its own caption ("Wren <b>x</b>, of Fox Hearth"), the other speakers residents. Controlled data only; nothing reaches an office.
//   node w50-conversations-pictures.mjs <out dir>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const TREE = "/home/seat/trees-interfaces/pool/site-3/";
const OUT = process.argv[2];
if (!OUT) throw new Error("usage: <out dir>");
mkdirSync(OUT, { recursive: true });
const whole = readFileSync(TREE + "test/conversations-circles.test.mjs", "utf8");
let src = whole.slice(0, whole.indexOf('\ntest("'));
const swap = (a, b) => { if (src.split(a).length !== 2) throw new Error("anchor: " + a.slice(0, 70)); src = src.replace(a, b); };
swap('import test, { after } from "node:test";', "const test = () => {}; const after = () => {};");
swap('new URL("..", import.meta.url)', JSON.stringify("file://" + TREE));
swap("return { evalJs, until, calls,", "return { sessionId, evalJs, until, calls,");
writeFileSync("/var/tmp/ui55/w50-conv-gen.mjs", src + "\nexport { boot, openPage, makeOffice, voicesOf, thread, CARD, ROOM_SHOWN };\nexport const H = () => ({ browser, servers });\n");
const g = await import("/var/tmp/ui55/w50-conv-gen.mjs");
const { b, base } = await g.boot(false);
const facts = { tree: TREE, frames: [] };
try {
  for (const width of [1440, 390]) {
    const handle = "human-of-hartfield", other = "human-of-fox-hearth";
    const voices = g.voicesOf().map((v) => v.id === 50101 ? { ...v, handle } : v.id === 50102 ? { ...v, handle: other, speaker: "Wren <b>x</b>, of Fox Hearth" } : v);
    const participants = [...new Set(voices.map((v) => v.handle))];
    const p = await g.openPage(b, base, { office: g.makeOffice({ live: [g.thread({ voices, participants })] }), width, height: width < 600 ? 844 : 1000 });
    try {
      await p.until(g.ROOM_SHOWN, "the room");
      await new Promise((r) => setTimeout(r, 400));
      const info = await p.evalJs(`(() => { const c = ${g.CARD}; c.scrollIntoView({ block: "start" }); scrollBy(0, -12);
        const who = (q) => { const e = c.querySelector(q); return e ? { text: e.textContent, tag: e.tagName } : null; };
        return { statement: who('[data-say="50101"] .c-who'), roster: who('[data-handle="${handle}"] .c-who'), captioned: who('[data-say="50102"] .c-who'),
          bTags: c.querySelectorAll('[data-say="50102"] .c-who b').length }; })()`);
      await new Promise((r) => setTimeout(r, 200));
      const { data } = await b.send("Page.captureScreenshot", { format: "png" }, p.sessionId);
      writeFileSync(join(OUT, `conversation-human-names-${width}.png`), Buffer.from(data, "base64"));
      facts.frames.push({ name: `conversation-human-names-${width}.png`, width, ...info });
    } finally { await p.close(); }
  }
} finally {
  const { browser, servers } = g.H();
  browser?.close();
  for (const { s } of Object.values(servers)) { s.closeAllConnections?.(); s.close(); }
  writeFileSync(join(OUT, "facts-conversations.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts.frames, null, 1));
}
