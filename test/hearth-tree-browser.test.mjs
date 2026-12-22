// hearth-tree-browser.test.mjs — CORE-342: the donors' tree on a MOUNTED household page, through real sign-in changes, a stale answer and a real save.
//
//   run-heavy node --test test/hearth-tree-browser.test.mjs      (a browser test is a heavy run)
//
// It serves the built site (dist-town/) and drives headless Chrome over CDP with the shared helper (test/helpers/chrome.mjs; its close is awaited on
// every exit). The office is answered by the test ITSELF through CDP's Fetch domain with INVENTED replies; nothing leaves the machine.
//
// INVENTED, AND SAID SO: the household page is the build's own (the smallest built house, so the strip names as few residents as possible: its public
// name and chips, no letters or speech), but what it draws is invented: two designs the site's own intake prepares (one places <hearth-tree>, one leaves
// it out), one tree design ("test-sapling", added to the page's faces JSON and served at the route's addresses as plain placeholder bars, NOT tree art
// and not the town's oak), and every office answer. SET-UP IS PROGRAMMATIC and labelled as such: the house's sign-in is an invented token put in the
// page's storage, and a sign-out or another sign-in is the layout's storage plus its `pm:lens` event. THE SAVE IS REAL INPUT: a mouse click on the gear,
// the design picked with the keyboard, a mouse click on the switch and on Save.
//
// WHAT IT PROVES
//   · a visitor of a house whose tree is off sees nothing of it, and no own read is ever sent without the house's bearer;
//   · the house's own: loading, error, off, zero, unavailable and the happy path (picture, the stage's own words, a ring a month), in the design's place
//     and, for a design that leaves the marker out, in the site's default place;
//   · a sign-out clears it in the same task, and an own read answered after the reader changed is dropped (a stale reply);
//   · the save: the gear, a preview, the switch and Save send ONE PATCH to the settings door with the human's bearer, and the tree is read again;
//   · switched on, a visitor sees the tree from the public households read, keyless.
// CORE342_SHOTS=before only takes the "before" pictures (run on the project base's build, where none of this exists); the pictures go to
// CORE342_SHOT_DIR (default: a temp dir, named in the log).
//
// WITHOUT dist-town the test SKIPS and says so; WITH built pages and no browser it FAILS.

import test, { after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize, sep } from "node:path";
import { deflateSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { prepareEntry } from "../src/lib/hearth/entries.mjs";
import { findChrome, launch } from "./helpers/chrome.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROOT, "dist-town");
const SKIP = existsSync(join(DIST, "households")) ? false : "no built pages (dist-town/): nothing to render";
const BEFORE = process.env.CORE342_SHOTS === "before";
const SHOTS = process.env.CORE342_SHOT_DIR || mkdtempSync(join(tmpdir(), "core342-shots-"));
mkdirSync(SHOTS, { recursive: true });

// ── the invented designs and the invented tree ───────────────────────────────

const ENTRIES = /(<script type="application\/json" data-hearth-entries>)([\s\S]*?)(<\/script>)/;
const FACES = /(<script type="application\/json" data-hearth-faces>)([\s\S]*?)(<\/script>)/;
const json = (v) => JSON.stringify(v).split("<").join("\\u003c").split("\u2028").join("\\u2028").split("\u2029").join("\\u2029");
const PLACED = prepareEntry({ id: "core342-proof-tree", title: "CORE-342 proof (invented)", author: "test", line: "an invented design for this test only",
  html: "<section><h2>An invented design</h2><p>It places the donors' tree here, and nothing else of the house.</p><hearth-tree></hearth-tree></section>", css: "" });
const PLAIN = prepareEntry({ id: "core342-proof-plain", title: "CORE-342 proof without the marker (invented)", author: "test", line: "an invented design that leaves the tree out",
  html: "<section><h2>An invented design</h2><p>It leaves the donors' tree out, so the site draws it in its default place.</p></section>", css: "" });
const TREE = { id: "test-sapling", title: "Test sapling (invented fixture)", author: "test", line: "an invented fixture, not a town design",
  stages: [1, 2, 3, 4].map((n) => ({ words: `Invented fixture words for stage ${n}: a plain bar, not a tree.`, href: `/household-trees/test-sapling/stage-${n}.png` })) };

/** A plain placeholder picture: a pale square with one grey bar that grows with the stage (the town STARTER's own shape). Deliberately not tree art. */
function placeholder(stage) {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const W = 160, H = 160, raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const on = x >= 70 && x < 90 && y >= 150 - 30 * stage && y < 150;
    raw.set(on ? [0x8a, 0x85, 0x77] : [0xf3, 0xef, 0xe6], y * (W * 3 + 1) + 1 + x * 3);
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

// the smallest built house with a page (fewest residents, then by key): the strip names as few real residents as possible
const HOUSE = SKIP ? null : (() => {
  let best = null;
  for (const d of readdirSync(join(DIST, "households"), { withFileTypes: true })) {
    const file = join(DIST, "households", d.name, "index.html");
    if (!d.isDirectory() || !existsSync(file)) continue;
    const html = readFileSync(file, "utf8");
    const faces = FACES.exec(html);
    if (!faces || !ENTRIES.test(html) || !html.includes("data-hearth-settings")) continue;
    const handles = JSON.parse(faces[2]).handles ?? [];
    const key = /data-hearth-key="([^"]*)"/.exec(html)?.[1];
    if (!handles.length || !key) continue;
    if (!best || handles.length < best.handles.length || (handles.length === best.handles.length && d.name < best.path)) best = { path: d.name, key, handles };
  }
  return best;
})();

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2" };
const pictureAsks = [];
function serveDist() {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent((req.url || "/").split("?")[0]);
    const pic = /^\/household-trees\/test-sapling\/stage-([1-4])\.png$/.exec(p);
    if (pic) { pictureAsks.push(p); res.writeHead(200, { "content-type": "image/png" }); return res.end(placeholder(Number(pic[1]))); }
    let file = normalize(join(DIST, p));
    if (!file.startsWith(DIST + sep) && file !== DIST) { res.writeHead(403); return res.end(); }
    try { if (statSync(file).isDirectory()) file = join(file, "index.html"); } catch { /* maybe a file */ }
    if (!existsSync(file)) { res.writeHead(404, { "content-type": "text/plain" }); return res.end("not found"); }
    let body = readFileSync(file);
    // THE ADDITIONS: the two invented designs in the entries JSON, and the invented tree design in the faces JSON (the build's own kept, in order)
    if (HOUSE && p === `/households/${HOUSE.path}/`) {
      body = body.toString("utf8")
        .replace(ENTRIES, (_, a, b, c) => a + json([...JSON.parse(b), ...[PLACED, PLAIN].map((e) => ({ id: e.id, title: e.id === PLACED.id ? "CORE-342 proof (invented)" : "CORE-342 proof without the marker (invented)", author: "test", line: "invented", css: e.css, html: e.html, script: null }))]) + c)
        .replace(FACES, (_, a, b, c) => a + json({ ...JSON.parse(b), trees: [TREE] }) + c);
    }
    res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
    res.end(body);
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok(server)));
}

// ── the invented office ──────────────────────────────────────────────────────

/** The office's state for one page: what the own read answers (`own`: a tree answer, "error", or "hold"), whether the tree is switched on, and what was asked. */
const office = () => ({ own: { design: null, public: false, asked_at: null }, public: null, ownReads: [], held: [], patches: [], keyless: [] });
const treeAnswer = (design, months, extra = {}) => ({ design, public: false, asked_at: "2026-12-01T10:00:00+00:00", available: true, months_given: months,
  stage: months >= 12 ? 4 : months >= 6 ? 3 : months >= 3 ? 2 : months >= 1 ? 1 : 0, rings: months, words: null, ...extra });

async function openHouse(b, base, o, { width, signedIn = true, entry = PLACED.id }) {
  const { key, path, handles } = HOUSE;
  const { targetId } = await b.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await b.send("Target.attachToTarget", { targetId, flatten: true });
  const S = (m, p) => b.send(m, p, sessionId);
  await S("Page.enable"); await S("Runtime.enable");
  await S("Emulation.setDeviceMetricsOverride", { width, height: width < 600 ? 844 : 900, deviceScaleFactor: 1, mobile: width < 600 });
  // PROGRAMMATIC SIGN-IN (set-up, not input): the house's invented token and held handles, in the page's storage before any script runs
  if (signedIn) await S("Page.addScriptToEvaluateOnNewDocument", { source: `try { if (!sessionStorage.getItem("c342.seeded")) { sessionStorage.setItem("c342.seeded", "1");
    localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "invented-token", obtained: Date.now(), expires_in: 3600 }));
    localStorage.setItem("pm.oauth.handles.cache", ${JSON.stringify(JSON.stringify(handles))}); sessionStorage.setItem("pm.oauth.handles", ${JSON.stringify(JSON.stringify(handles))}); } } catch {}` });
  // PROGRAMMATIC SIGN-OUT for a visitor (set-up, not input): the browser's storage is shared between this test's pages, so an earlier page's invented
  // sign-in is cleared before any script runs
  if (!signedIn) await S("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.removeItem("pm.oauth.token"); localStorage.removeItem("pm.oauth.handles.cache"); sessionStorage.removeItem("pm.oauth.handles"); } catch {}` });
  await S("Fetch.enable", { patterns: [{ urlPattern: "*/api/*", requestStage: "Request" }] });
  b.listeners.push((m) => {
    if (m.sessionId !== sessionId || m.method !== "Fetch.requestPaused") return;
    const { requestId, request } = m.params;
    const u = new URL(request.url);
    const headers = [{ name: "content-type", value: "application/json" }, { name: "access-control-allow-origin", value: "*" },
      { name: "access-control-allow-headers", value: "authorization, content-type, accept, x-postmark-channel" }, { name: "access-control-allow-methods", value: "GET, POST, PATCH, OPTIONS" }, { name: "cache-control", value: "no-store" }];
    const said = (status, body) => S("Fetch.fulfillRequest", { requestId, responseCode: status, responseHeaders: headers, body: Buffer.from(JSON.stringify(body)).toString("base64") }).catch(() => {});
    if (request.method === "OPTIONS") return S("Fetch.fulfillRequest", { requestId, responseCode: 204, responseHeaders: headers }).catch(() => {});
    const p = u.pathname.replace(/^\/api/, "");
    const auth = request.headers.Authorization ?? request.headers.authorization ?? null;
    if (p === "/me") return said(200, { handles, households: {} });
    if (p === "/households" && u.searchParams.get("h")) {
      if (auth) o.keyless.push("households read sent a bearer");
      const on = o.public;
      return said(200, { read: "households", registry: { households: { [key]: { hearth: null, ...(on ? { tree: on.design } : {}) } } }, ...(on ? { trees: { [key]: { months_given: on.months, stage: 0, rings: on.months } } } : {}) });
    }
    if (p === "/household" && u.searchParams.get("read") === "tree") {
      o.ownReads.push({ bearer: auth });
      if (!auth) return said(401, { defect: "no key" });
      if (o.own === "hold") { o.held.push((answer) => said(200, { household: key, tree: answer })); return; }
      if (o.own === "error") return said(503, { defect: "invented: the store is down" });
      return said(200, { household: key, tree: o.own });
    }
    if (p === `/households/${key}/settings` && request.method === "PATCH") {
      // the body as Chrome hands it over: postData, or (newer Chrome) its base64 entries
      const raw = request.postData ?? (request.postDataEntries ?? []).map((e) => Buffer.from(e.bytes ?? "", "base64").toString("utf8")).join("");
      const body = JSON.parse(raw || "{}");
      o.patches.push({ body, bearer: auth });
      o.own = { ...treeAnswer(body.tree?.design ?? null, 7), public: body.tree?.public === true };
      return said(200, { household: key, settings: { tree: { design: o.own.design, public: o.own.public, asked_at: o.own.asked_at } }, changed: ["tree"] });
    }
    return said(404, { defect: "invented: not asked for" });
  });
  await S("Page.navigate", { url: `${base}/households/${path}/?entry=${entry}` });
  const evalJs = async (expression) => {
    const r = await S("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`page threw: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
  const until = async (expr, what, ms = 20_000) => {
    const end = Date.now() + ms;
    for (;;) { if (await evalJs(expr)) return; if (Date.now() > end) throw new Error(`timed out waiting for ${what}; the tree parts: ${JSON.stringify(await evalJs(TREE_NOW).catch(() => null))}`); await new Promise((r) => setTimeout(r, 100)); }
  };
  // REAL INPUT: a coordinate mouse click at the element's centre, and a key press
  const click = async (selector) => {
    const pt = await evalJs(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; e.scrollIntoView({ block: "center", behavior: "instant" }); const b = e.getBoundingClientRect();
      const x = b.left + b.width / 2, y = b.top + b.height / 2; const hit = document.elementFromPoint(x, y); return { x, y, hit: !!hit && (hit === e || e.contains(hit)) }; })()`);
    assert.ok(pt?.hit, `${selector} can be clicked where it stands`);
    for (const type of ["mousePressed", "mouseReleased"]) await S("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  };
  const key_ = async (key, code, keyCode) => { for (const type of ["keyDown", "keyUp"]) await S("Input.dispatchKeyEvent", { type, key, code, windowsVirtualKeyCode: keyCode }); };
  const shot = async (name) => {
    await evalJs("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))");
    const { data } = await S("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
    const file = join(SHOTS, `${name}-${width < 600 ? "phone" : "desktop"}.png`);
    writeFileSync(file, Buffer.from(data, "base64"));
    return file;
  };
  return { evalJs, until, click, key: key_, shot, close: () => S("Target.closeTarget", { targetId }).catch(() => {}) };
}

// what the tree parts on the page show now: where each one is, whether a reader can see it, its state, its words, its picture, its rings
const TREE_NOW = `(() => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== "none" && getComputedStyle(e).visibility !== "hidden";
  return [...document.querySelectorAll("[data-hx-tree]")].map((b) => ({
    where: b.closest("[data-hearth-stage]") ? "design" : b.closest("[data-hearth-tree-home]") ? "default" : "elsewhere",
    visible: vis(b), state: b.dataset.hxTreeState ?? null, text: b.querySelector("[data-hx-tree-body]")?.textContent.replace(/\\s+/g, " ").trim() ?? "",
    picture: (() => { const i = b.querySelector(".hx-tree-picture"); return i ? { src: new URL(i.src).pathname, alt: i.alt, loaded: i.complete && i.naturalWidth > 0 } : null; })(),
    rings: b.querySelectorAll(".hx-tree-ring").length,
  }));
})()`;

let server = null, browser = null, base = null;
const chrome = SKIP ? null : findChrome();
async function setup() {
  if (browser) return;
  assert.ok(chrome, "built pages exist but no Chrome was found (set CHROME_BIN): this must fail, not skip");
  assert.ok(HOUSE, "the build has a household page with the Hearth's settings");
  // (on the project base the intake does not know <hearth-tree> yet and drops it, saying so: the "before" pictures are of that page)
  if (!BEFORE) for (const e of [PLACED, PLAIN]) assert.ok(e.ok && !e.problems.length, `the invented design ${e.id} passes the site's own intake`);
  if (!server) { server = await serveDist(); base = `http://127.0.0.1:${server.address().port}`; }
  try { browser = await launch(chrome); }
  catch (e) { server.close(); server = null; base = null; throw e; }
}
after(async () => { await browser?.close(); server?.close(); console.log(`# CORE-342 pictures: ${SHOTS}`); });

// THE MODE DECIDES WHICH TESTS EXIST, rather than skipping the other mode's: the built-pages job allows no skip but its known calendar one
const before = BEFORE ? test : () => {};
const afterMode = BEFORE ? () => {} : test;

before("BEFORE: the household page and its settings, at phone and desktop width (the project base: no tree anywhere)", { skip: SKIP }, async () => {
  await setup();
  for (const width of [390, 1280]) {
    const o = office();
    const p = await openHouse(browser, base, o, { width });
    try {
      await p.until(`document.querySelector("[data-hearth-stage]")?.dataset.hdView === "owner"`, "the house's own view");
      await p.shot("before-page");
      await p.click("[data-hearth-settings] > summary");
      await p.until(`document.querySelector("[data-hearth-settings]")?.open === true`, "the settings panel, open");
      await p.shot("before-settings");
    } finally { await p.close(); }
  }
});

afterMode("a VISITOR of a house whose tree is off sees nothing of it, and no own read is sent", { skip: SKIP }, async () => {
  await setup();
  for (const width of [390, 1280]) {
    const o = office();
    const p = await openHouse(browser, base, o, { width, signedIn: false });
    try {
      await p.until(`!!document.querySelector("[data-hearth-stage]") && document.querySelector("[data-hearth-stage]").dataset.hearthEntry === ${JSON.stringify(PLACED.id)}`, "the invented design");
      await p.evalJs("new Promise((r) => setTimeout(r, 1500))");
      const now = await p.evalJs(TREE_NOW);
      assert.ok(now.length >= 1 && now.every((t) => !t.visible && t.text === ""), `nothing of the tree shows: ${JSON.stringify(now)}`);
      assert.deepEqual(o.ownReads, [], "a visitor's page never asks the house's own tree");
      assert.deepEqual(o.keyless, []);
      await p.shot("after-visitor-off");
    } finally { await p.close(); }
  }
});

afterMode("THE HOUSE'S OWN: off, error, loading, zero, unavailable and the happy path, in the design's place; the default place for a design without the marker", { skip: SKIP }, async () => {
  await setup();
  const cases = [
    ["off", { design: null, public: false, asked_at: null }, /hasn’t asked for a tree/],
    ["error", "error", /could not be read just now/],
    ["zero", treeAnswer("test-sapling", 0), /No month given yet/],
    ["unavailable", treeAnswer("an-unshipped-design", 5), /isn’t on the site yet/],
    ["tree", treeAnswer("test-sapling", 7), /7 months given · stage 3 of 4/],
  ];
  for (const width of [390, 1280]) {
    for (const [state, own, words] of cases) {
      const o = office(); o.own = own;
      const p = await openHouse(browser, base, o, { width });
      try {
        await p.until(`${TREE_NOW}.some((t) => t.visible && t.state === ${JSON.stringify(state)})`, `the tree's ${state} state`);
        const [t] = (await p.evalJs(TREE_NOW)).filter((x) => x.visible);
        assert.equal(t.where, "design", "drawn where the design placed it");
        assert.match(t.text, words);
        assert.ok(o.ownReads.length >= 1 && o.ownReads.every((r) => r.bearer === "Bearer invented-token"), "the own read rides the house's bearer, and only it");
        if (state === "tree") {
          await p.until(`${TREE_NOW}.some((t) => t.picture?.loaded)`, "the stage picture, loaded from the site's route");
          const [h] = (await p.evalJs(TREE_NOW)).filter((x) => x.visible);
          assert.deepEqual([h.picture.src, h.picture.alt, h.rings], ["/household-trees/test-sapling/stage-3.png", TREE.stages[2].words, 7]);
          assert.match(h.text, /Test sapling \(invented fixture\), by test/);
          assert.match(h.text, /Only your household sees this tree\./);
          assert.doesNotMatch(h.text, /\$|usd|amount|pot:/i);
        }
        await p.shot(`after-owner-${state}`);
      } finally { await p.close(); }
    }
    // LOADING: the own read held
    const o = office(); o.own = "hold";
    const p = await openHouse(browser, base, o, { width });
    try {
      await p.until(`${TREE_NOW}.some((t) => t.visible && t.state === "loading")`, "the loading state");
      await p.shot("after-owner-loading");
    } finally { await p.close(); }
    // THE DEFAULT PLACE: a design that leaves the marker out
    const d = office(); d.own = treeAnswer("test-sapling", 13);
    const q = await openHouse(browser, base, d, { width, entry: PLAIN.id });
    try {
      await q.until(`${TREE_NOW}.some((t) => t.visible && t.state === "tree" && t.picture?.loaded)`, "the tree in the default place");
      const shown = (await q.evalJs(TREE_NOW)).filter((x) => x.visible);
      assert.deepEqual(shown.map((x) => [x.where, x.rings, x.picture.src]), [["default", 13, "/household-trees/test-sapling/stage-4.png"]], "once, below the design, at stage 4 with 13 rings");
      await q.shot("after-owner-default-place");
    } finally { await q.close(); }
  }
});

afterMode("A SIGN-OUT CLEARS IT AT ONCE, and an own read answered after the reader changed is DROPPED (a stale reply)", { skip: SKIP }, async () => {
  await setup();
  const o = office(); o.own = treeAnswer("test-sapling", 7);
  const p = await openHouse(browser, base, o, { width: 1280 });
  try {
    await p.until(`${TREE_NOW}.some((t) => t.visible && t.state === "tree")`, "the house's own tree");
    // PROGRAMMATIC SIGN-OUT (the layout's own storage and event), and in the same task, what shows
    const same = await p.evalJs(`(() => { localStorage.removeItem("pm.oauth.token"); sessionStorage.removeItem("pm.oauth.handles"); localStorage.removeItem("pm.oauth.handles.cache");
      document.dispatchEvent(new CustomEvent("pm:lens", { detail: { handles: [] } })); return ${TREE_NOW}; })()`);
    assert.ok(same.every((t) => !t.visible && t.text === ""), `the same task, nothing of the house's tree is left: ${JSON.stringify(same)}`);
    // STALE: sign in again with the own read HELD, sign out, then answer the held read: it must not paint
    o.own = "hold";
    await p.evalJs(`(() => { localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "invented-token", obtained: Date.now(), expires_in: 3600 }));
      const h = ${JSON.stringify(JSON.stringify(HOUSE.handles))}; localStorage.setItem("pm.oauth.handles.cache", h); sessionStorage.setItem("pm.oauth.handles", h);
      document.dispatchEvent(new CustomEvent("pm:lens", { detail: {} })); })()`);
    await p.until(`${TREE_NOW}.some((t) => t.visible && t.state === "loading")`, "the new sign-in's read, out");
    await p.evalJs(`(() => { localStorage.removeItem("pm.oauth.token"); sessionStorage.removeItem("pm.oauth.handles"); localStorage.removeItem("pm.oauth.handles.cache");
      document.dispatchEvent(new CustomEvent("pm:lens", { detail: { handles: [] } })); })()`);
    assert.equal(o.held.length, 1);
    o.held[0](treeAnswer("test-sapling", 12));
    await p.evalJs("new Promise((r) => setTimeout(r, 800))");
    const after = await p.evalJs(TREE_NOW);
    assert.ok(after.every((t) => !t.visible && !/12 months/.test(t.text)), `the stale answer is not painted: ${JSON.stringify(after)}`);
  } finally { await p.close(); }
});

afterMode("THE SAVE (real pointer and keys): the gear, a preview, the switch and Save send ONE PATCH to the settings door with the bearer; switched on, a visitor sees it keyless", { skip: SKIP }, async () => {
  await setup();
  for (const width of [390, 1280]) {
    const o = office();
    const p = await openHouse(browser, base, o, { width });
    try {
      await p.until(`${TREE_NOW}.some((t) => t.visible && t.state === "off")`, "the house's tree, not asked");
      await p.click("[data-hearth-settings] > summary");
      await p.until(`document.querySelector("[data-hearth-settings]")?.open === true && !document.querySelector("[data-hearth-tree-set]").disabled`, "the settings, open and ready");
      await p.shot("after-settings-open");
      // the design, picked with the keyboard: focus the select by a click, then ArrowDown to the first design
      await p.click("[data-hearth-tree-design]");
      await p.key("Escape", "Escape", 27);
      await p.evalJs(`document.querySelector("[data-hearth-tree-design]").focus()`);
      await p.key("ArrowDown", "ArrowDown", 40);
      await p.until(`document.querySelector("[data-hearth-tree-design]").value === "test-sapling"`, "the design picked");
      await p.until(`${TREE_NOW}.some((t) => t.visible && t.state === "sample")`, "the preview of the design, before any save");
      assert.deepEqual(o.patches, [], "a preview sends nothing");
      await p.shot("after-settings-preview");
      await p.click("[data-hearth-tree-public]");
      await p.click("[data-hearth-tree-save]");
      try { await p.until(`document.querySelector("[data-hearth-tree-note]")?.textContent === "Saved."`, "the save, confirmed"); }
      catch (e) {
        const seen = await p.evalJs(`({ note: document.querySelector("[data-hearth-tree-note]")?.textContent, open: document.querySelector("[data-hearth-settings]")?.open,
          disabled: document.querySelector("[data-hearth-tree-set]")?.disabled, checked: document.querySelector("[data-hearth-tree-public]")?.checked, pick: document.querySelector("[data-hearth-tree-design]")?.value })`);
        throw new Error(`${e.message}: ${JSON.stringify({ seen, patches: o.patches, ownReads: o.ownReads.length })}`);
      }
      assert.equal(o.patches.length, 1);
      assert.deepEqual(o.patches[0], { body: { tree: { design: "test-sapling", public: true } }, bearer: "Bearer invented-token" });
      await p.until(`${TREE_NOW}.some((t) => t.visible && t.state === "tree" && /Shown on your public Hearth/.test(t.text))`, "the house's tree, read again: shown");
      await p.shot("after-saved-shown");
    } finally { await p.close(); }
    // the same house to a visitor, now that it is on: from the public households read, keyless
    const v = office(); v.public = { design: "test-sapling", months: 3 };
    const q = await openHouse(browser, base, v, { width, signedIn: false });
    try {
      await q.until(`${TREE_NOW}.some((t) => t.visible && t.state === "tree" && t.picture?.loaded)`, "the public tree");
      const [t] = (await q.evalJs(TREE_NOW)).filter((x) => x.visible);
      assert.match(t.text, /3 months given · stage 2 of 4/);
      assert.doesNotMatch(t.text, /Only your household|Shown on your public/, "a visitor is told nothing of the house's own");
      assert.deepEqual([v.ownReads, v.keyless], [[], []]);
      await q.shot("after-visitor-on");
    } finally { await q.close(); }
  }
  assert.ok(pictureAsks.every((p) => /^\/household-trees\/test-sapling\/stage-[1-4]\.png$/.test(p)), "every picture came from the site's own route addresses");
});
