// POS-1548 event-page picture probe generator (scratch, never in a tree): the shared stylesheet's phone row (conversation-host.css) also draws an
// event's room, so this turns site-4's test/event-pages.test.mjs (its own scratch build of the invented events fixture, its own browser opener) into a
// /var/tmp probe with one added test that opens an event's late room at 390 (a phone) and at 1440, the late room's resident given a long invented
// handle, and frames the room. Run it with --test-name-pattern "POS-1548 SHOT" so only that test runs (its before() still builds).
//   node /var/tmp/ui55/pos1548/make-event-shots.mjs <tree> <out.mjs> <pictures dir> <set name>
import { readFileSync, writeFileSync } from "node:fs";
const [tree, out, dir, set] = process.argv.slice(2);
let s = readFileSync(`${tree}/test/event-pages.test.mjs`, "utf8");
const swap = (from, to, all = false) => { if (!s.includes(from)) throw new Error("not found: " + from.slice(0, 70)); s = all ? s.replaceAll(from, to) : s.replace(from, to); };
swap('const ROOT = fileURLToPath(new URL("..", import.meta.url));', `const ROOT = ${JSON.stringify(tree + "/")};`);
swap('from "./helpers/', `from ${JSON.stringify(tree + "/test/helpers/").slice(0, -1)}`, true);
swap('from "../', `from "${tree}/`, true);
swap('await import("astro")', `await import(${JSON.stringify(tree + "/node_modules/astro/dist/index.js")})`);
// the late room's resident: a long invented handle (no face is served, so the room names the handle as its plain text)
swap('"latecomer-test"', '"the-invented-latecomer-from-the-far-end-of-the-lantern-quay-test"', true);
// the opener hands back its session too, so the added test can take a frame
swap("return { evalJs, until, press, asked, close:", "return { S, evalJs, until, press, asked, close:");
// the viewport, overridable
swap("{ width: 1200, height: 900, deviceScaleFactor: 1, mobile: false }", "(globalThis.__VP ?? { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false })");
s += `
test("POS-1548 SHOT: an event's late room at 390 and 1440, framed", async () => {
  const { mkdirSync: md, writeFileSync: wf } = await import("node:fs");
  const out = ${JSON.stringify(dir + "/" + set)}; md(out, { recursive: true });
  const chrome = findChrome(); assert.ok(chrome);
  const server = await serveBuilt(), base = \`http://127.0.0.1:\${server.address().port}\`;
  const b = await launch(chrome);
  try {
    for (const [tag, vp] of [["390", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }], ["1440", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }]]) {
      globalThis.__VP = vp;
      const p = await openEvent(b, base, "teakeeper-test/quiet-tea-test", { kept: "flat" });
      try {
        // as the event test opens it: the late room arrives, a real press on its summary opens it, every line drawn without circles
        await p.until(\`!!document.querySelector('[data-ev-room="\${LATE_ROOM}"]')\`, "the late room");
        await p.press(\`[data-ev-room="\${LATE_ROOM}"] > summary\`);
        await p.until(\`\${LATE_PANE}?.dataset.view === "flat" && \${LATE_PANE}.querySelectorAll(".c-voice").length === 3\`, "the late room's three lines");
        const rows = await p.evalJs(\`[...document.querySelectorAll('[data-ev-room="\${LATE_ROOM}"] li.c-voice')].map((li) => { const w = li.querySelector(":scope > .c-voice-who").getBoundingClientRect(), a = li.querySelector(":scope > .c-ago").getBoundingClientRect(), s = li.querySelector(":scope > .c-said").getBoundingClientRect(), r = li.getBoundingClientRect();
          return { row: Math.round(r.width), names: Math.round(w.width), agoBesideNames: a.top < w.bottom - 2, agoAboveWords: a.bottom <= s.top + 2, said: Math.round(s.width) }; })\`);
        console.log("# SHOT " + tag + " " + JSON.stringify(rows));
        await p.evalJs(\`(() => { const r = document.querySelector('[data-ev-room="\${LATE_ROOM}"]'); r.scrollIntoView({ block: "start", behavior: "instant" }); return new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => ok(true), 250)))); })()\`);
        const shot = await p.S("Page.captureScreenshot", { format: "png" });
        wf(out + "/event-room-" + tag + ".png", Buffer.from(shot.data, "base64"));
      } finally { await p.close(); }
    }
  } finally { await b.close(); server.close(); }
});
`;
writeFileSync(out, s);
console.log("written", out);
