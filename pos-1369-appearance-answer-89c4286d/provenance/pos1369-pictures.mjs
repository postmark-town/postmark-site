// POS-1369: before/after pictures of what the join says after admission, and the appearance it leaves (scratch, untracked).
//   node pos1369-pictures.mjs <tree> <out dir> <test ref>
// <tree>'s dist-town is the CODE pictured (built at the before or after commit). The STAGED PATH is the same in both: the join browser test's own
// harness and fake office taken from <test ref> (the head, whose fake answers a describe in the door's WRAPPED shape, test/fixtures/
// office-join-replies.json § describeWrapped, source-derived), driven through its own success scenario (TODAY'S CARD: a new house, no sign-in,
// berth → begin → the fixture's co-sign → the after-admission writes), sliced from the file with node:test stubbed; it adds only a width and one
// capture at "You're in". Then the appearance page of the same invented resident (quillon-fixture), through test/sheet-names-browser.test.mjs's
// own invented-page harness, its resident read answering the appearance the describes the join actually sent would leave: the glance, and the
// detail only if it went. Invented data only: no real resident, no sign-in, every /api call answered by the fixtures.
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [TREE, OUT, TEST_REF] = process.argv.slice(2);
if (!TREE || !OUT || !TEST_REF) throw new Error("usage: <tree> <out dir> <test ref>");
mkdirSync(OUT, { recursive: true });
const show = (path) => { const r = spawnSync("git", ["-C", TREE, "show", `${TEST_REF}:${path}`], { encoding: "utf8", maxBuffer: 64 << 20 }); if (r.status) throw new Error(r.stderr); return r.stdout; };
const facts = { tree: TREE, code: spawnSync("git", ["-C", TREE, "rev-parse", "HEAD"], { encoding: "utf8" }).stdout.trim(), testRef: TEST_REF, join: [], appearance: [] };
const shot = async (p, name, full = false) => {
  let clip;
  if (full) { const m = await p.S("Page.getLayoutMetrics"); const c = m.cssContentSize ?? m.contentSize; clip = { x: 0, y: 0, width: c.width, height: c.height, scale: 1 }; }
  const { data } = await p.S("Page.captureScreenshot", { format: "png", ...(full ? { captureBeyondViewport: true, clip } : {}) });
  writeFileSync(join(OUT, name), Buffer.from(data, "base64"));
};

// ── A · the join, to "You're in" ─────────────────────────────────────────────
let src = show("test/join-move-in-browser.test.mjs");
const swap = (a, b) => { if (src.split(a).length !== 2) throw new Error("anchor: " + a.slice(0, 80)); src = src.replace(a, b); };
swap('import test, { after } from "node:test";', "const __tests = []; const test = (name, o, fn) => __tests.push({ name, fn: fn ?? o }); const after = () => {};");
// the staged describe answer is <test ref>'s fixture, inlined, so a before tree (which has none) stages exactly the same answer
swap('const DESCRIBE = JSON.parse(readFileSync(join(ROOT, "test/fixtures/office-join-replies.json"), "utf8")).describeWrapped;',
  `const DESCRIBE = ${JSON.stringify(JSON.parse(show("test/fixtures/office-join-replies.json")).describeWrapped)};`);
swap('const p = await openPage(browser, base, "/join/move-in/", { width: 1440, office, signedIn: false });',
  'const p = await openPage(browser, base, "/join/move-in/", { width: globalThis.__W, height: globalThis.__H, office, signedIn: false });');
swap('await p.until(`!document.querySelector("[data-gate-in]").hidden`, "you\'re in, after the co-sign");',
  'await p.until(`!document.querySelector("[data-gate-in]").hidden`, "you\'re in, after the co-sign"); await globalThis.__shoot(p, office);');
const genJoin = join(TREE, "node_modules", ".pos1369-join-gen.mjs");
writeFileSync(genJoin, src + "\nexport { __tests }; export const __close = () => { browser?.close(); server?.close(); };\n");
const J = await import(genJoin);
const scenario = J.__tests.find((t) => t.name.startsWith("TODAY'S CARD, WITH NO SIGN-IN"));
const sent = {};
for (const width of [1440, 390]) {
  globalThis.__W = width; globalThis.__H = width < 600 ? 844 : 1000;
  const f = { width, frames: [], rows: null, describes: null, after: null };
  globalThis.__shoot = async (p, office) => {
    for (let i = 0; i < 100 && !(await p.js(`document.querySelectorAll("[data-in-after-list] li").length >= 4`)); i++) await new Promise((r) => setTimeout(r, 100));
    await new Promise((r) => setTimeout(r, 400));
    f.rows = await p.js(`[...document.querySelectorAll("[data-in-after-list] li")].map((li) => [...li.children].map((c) => c.textContent.trim()).join(" · ") || li.textContent.trim())`);
    f.describes = office.writes.filter((w) => w.path === "/world/apex").map((w) => JSON.parse(w.body).args);
    await p.js(`(() => { const e = document.querySelector("[data-in-after-list]"); e.scrollIntoView({ block: "center", behavior: "instant" }); return true; })()`);
    await new Promise((r) => setTimeout(r, 300));
    await shot(p, `join-you-are-in-${width}.png`); f.frames.push(`join-you-are-in-${width}.png`);
    await shot(p, `join-you-are-in-${width}-full.png`, true); f.frames.push(`join-you-are-in-${width}-full.png`);
    sent[width] = f.describes;
  };
  try { await scenario.fn(); f.after = "the scenario's own assertions all passed"; }
  catch (e) { f.after = "the scenario's assertion after the capture: " + String(e?.message ?? e).split("\n")[0].slice(0, 300); }
  facts.join.push(f);
}
J.__close();

// ── B · the appearance it leaves, on the resident's appearance page ─────────
const H = "quillon-fixture";
const whole = show("test/sheet-names-browser.test.mjs");
src = whole.slice(0, whole.indexOf("\nconst PAGE = (h) =>"));
swap('import test, { after } from "node:test";', "const test = () => {}; const after = () => {};");
swap('const NAMES = { [MANY]: "Qa Many", [SOLO]: "Qa Solo" };', `const NAMES = { [MANY]: "Qa Many", [SOLO]: "Qa Solo", "${H}": "Quillon Fixture" };`);
swap("/^\\/residents\\/(qa-many-test|qa-solo-test)\\/appearance\\/?$/", `/^\\/residents\\/(qa-many-test|qa-solo-test|${H})\\/appearance\\/?$/`);
swap('appearance: { body: "Three people share this fixture handle." }', "appearance: office.looks");
const genLook = join(TREE, "node_modules", ".pos1369-look-gen.mjs");
writeFileSync(genLook, src + "\nexport { setup, officeFor, openPage };\nexport const __H = () => ({ browser, server });\n");
const L = await import(genLook);
await L.setup();
const { browser, server } = L.__H();
const base = `http://127.0.0.1:${server.address().port}`;
try {
  for (const width of [1440, 390]) {
    const [glance, detail] = sent[width] ?? [];
    // the resident read's `appearance` (GET /residents/{h}; appearance.mjs § appearanceRows): what the describes the join sent would leave
    const looks = glance ? { body: glance.body, value: glance.value, predicates: detail ? [{ slot: detail.slot, value: detail.value, body: detail.body }] : [] } : null;
    const office = L.officeFor({ handle: H, me: "none", sheets: [] }); office.looks = looks;
    const p = await L.openPage(browser, base, `/residents/${H}/appearance/`, { width, height: width < 600 ? 844 : 1000, office, signedIn: false });
    try {
      for (let i = 0; i < 100 && (await p.js(`/reading the town/.test(document.querySelector("[data-ap-glance]")?.textContent ?? "")`)); i++) await new Promise((r) => setTimeout(r, 100));
      await new Promise((r) => setTimeout(r, 400));
      const shown = await p.js(`({ glance: document.querySelector("[data-ap-glance]")?.textContent.trim(), details: document.querySelector("[data-ap-details]")?.hidden ? null : document.querySelector("[data-ap-details]")?.textContent.replace(/\\s+/g, " ").trim() })`);
      await p.js(`(() => { const e = document.querySelector("[data-ap-glance]"); e.scrollIntoView({ block: "start", behavior: "instant" }); scrollBy({ top: -120, behavior: "instant" }); return true; })()`);
      await new Promise((r) => setTimeout(r, 300));
      await shot(p, `appearance-page-${width}.png`);
      facts.appearance.push({ width, frame: `appearance-page-${width}.png`, staged: looks, shown });
    } finally { await p.close(); }
  }
} finally {
  browser.close(); server.close();
  writeFileSync(join(OUT, "facts.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts, null, 1));
}
