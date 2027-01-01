// hearth-doorstep-browser.test.mjs — UI-59 (UI-55 FIX 1, FIX 2 item 5): the Hearth's private parts on a MOUNTED page, through a real sign-in change.
//
//   run-heavy node --test test/hearth-doorstep-browser.test.mjs      (a browser test is a heavy run: CRAFT/LANE-DISCIPLINE, STAR-223)
//
// It serves the built site (dist-town/; the built-pages CI job builds it first) and drives headless Chrome over CDP, the harness of
// test/hearth-backing-browser.test.mjs (Node's global WebSocket; a throwaway profile, no sync, no extensions). The office is answered by the test ITSELF
// through CDP's Fetch domain with INVENTED replies (the house read with POS-1311's doorstep projection, /me, the saved choice); every other office call is
// answered "none", and nothing leaves the machine. Nobody really signs in: an invented token is put in the page's storage.
//
// THE DESIGN is the only thing the test adds to the built page: no registered design places the doorstep's parts yet (the Town's sample is UI-60's,
// unpublished), so the served household page's entries JSON gains ONE invented entry, made by the site's own intake (entries.mjs § prepareEntry), that
// places the five doorstep parts, the mail summary and Needs you. The page, its stage, its slot templates, the layout's sign-out control and its
// `pm:lens` are the build's own.
//
// WHAT IT PROVES (Facet's FIX 2 item 5; Truey's UI-55 finding 1): with the house's own sign-in reading its private parts, then
//   · a REAL sign-out (a mouse click on the layout's own control: it clears the token and sends `pm:lens` with no handles), or
//   · the layout's `pm:lens` for ANOTHER, partial sign-in (the storage and event the layout sets after /me),
// with the NEXT house read held unanswered (so nothing a new read brings can be what clears it), the stage at once, in the same task, shows the public
// view: no private part visible, and every private row box (the doorstep's You and Here, nearby, here, quest progress, the mail summary, Needs you)
// EMPTY: no earlier reader's counts, names or places left in the page. Headings and captions are the parts' own words, not data, and are not counted.
// The control: before the change the same boxes hold the invented rows. Revert stage.mjs § load's repaint-before-await, or the painters' emptying,
// and this fails.
//
// WITHOUT dist-town the test SKIPS and says so; WITH built pages and no browser it FAILS (so the built-pages job cannot turn a skip into a pass).

import test, { after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { prepareEntry } from "../src/lib/hearth/entries.mjs";
import { PROFILE_PREFIX, findChrome, launch } from "./helpers/chrome.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROOT, "dist-town");
const SKIP = existsSync(join(DIST, "households")) ? false : "no built pages (dist-town/): nothing to render";

// ── the household and the invented design ────────────────────────────────────

const ENTRIES = /(<script type="application\/json" data-hearth-entries>)([\s\S]*?)(<\/script>)/;
const FACES = /<script type="application\/json" data-hearth-faces>([\s\S]*?)<\/script>/;
const json = (v) => JSON.stringify(v).split("<").join("\\u003c").split("\u2028").join("\\u2028").split("\u2029").join("\\u2029");
const PROOF = prepareEntry({ id: "ui59-proof", title: "UI-59 proof (invented)", author: "test", line: "an invented design for this test only",
  html: "<hearth-doorstep></hearth-doorstep><hearth-quests></hearth-quests><hearth-nearby></hearth-nearby><hearth-here></hearth-here><hearth-mail></hearth-mail><hearth-needs-you></hearth-needs-you>",
  css: "" });

// the built house with the most residents (at least three, so a partial sign-in is a real subset), and its residents as the page lists them
const HOUSE = SKIP ? null : (() => {
  const dir = join(DIST, "households");
  let best = null;
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, d.name, "index.html");
    if (!d.isDirectory() || !existsSync(file)) continue;
    const html = readFileSync(file, "utf8");
    const faces = FACES.exec(html);
    if (!faces || !ENTRIES.test(html)) continue;
    const handles = JSON.parse(faces[1]).handles ?? [];
    if (handles.length >= 3 && (!best || handles.length > best.handles.length)) best = { key: d.name, handles };
  }
  return best;
})();

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2" };
function serveDist() {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent((req.url || "/").split("?")[0]);
    let file = normalize(join(DIST, p));
    if (!file.startsWith(DIST + sep) && file !== DIST) { res.writeHead(403); return res.end(); }
    try { if (statSync(file).isDirectory()) file = join(file, "index.html"); } catch { /* maybe a file */ }
    if (!existsSync(file)) { res.writeHead(404, { "content-type": "text/plain" }); return res.end("not found"); }
    let body = readFileSync(file);
    // THE ONE ADDITION: the invented design, in the household page's own entries JSON (the build's entries are kept, in their order)
    if (HOUSE && p === `/households/${HOUSE.key}/`) {
      body = body.toString("utf8").replace(ENTRIES, (_, a, b, c) => a + json([...JSON.parse(b), { id: PROOF.id, title: "UI-59 proof (invented)", author: "test",
        line: "an invented design for this test only", css: PROOF.css, html: PROOF.html, script: null }]) + c);
    }
    res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
    res.end(body);
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok(server)));
}

// ── the invented office (POS-1311's shape, the ready producer d391dec7's) ──────

const PLACES = ["the Invented Steps", "the Invented Reading Room", "the Invented Pier"];
function houseAnswer(key, handles, own, doorstep, house = handles) {
  const agg = {
    read: "house", household: key,
    residents: Object.fromEntries(handles.map((h, i) => [h, {
      handle: h, stances: { stances_awaiting: i === 0 ? 1 : 0 },
      awaiting: { summary: { new_inbound: 2 }, unplaced_bounces: i === 1 ? [{ date: "2026-11-30", path: "mail/invented.md", reason: "invented: no such address", age_days: 1 }] : [] },
      ...(own.includes(h) ? { your_pending_letters: { standing: [] } } : {}),
    }])),
    outboxes: Object.fromEntries(handles.map((h) => [h, []])), quests: Object.fromEntries(handles.map((h) => [h, { quests: [] }])),
  };
  if (!doorstep) return agg;
  const held = house.filter((h) => own.includes(h));
  agg.doorstep = { serves: "household.house.doorstep", household: key, as_of: "2026-12-01T21:00:00Z", viewer: held.length ? "house" : "town",
    town: { quests: { open: 1, rows: [{ id: "invented-q", class: "quest", title: "An invented quest", reward: null, from: "town.posts" }] }, event: { now: null, next: null },
      votes: { open: 0, rows: [] }, headline: null, lines: [] } };
  if (held.length) Object.assign(agg.doorstep, {
    scope: { held, of: house.length },
    you: { needs: { count: 2, lines: [{ what: "1 mark laid on your house's ground waits on your word", from: "household.needs-you" }] },
      residents: held.map((h) => ({ handle: h, state: "ready", unread: 2, progress: [{ id: "invented-q", title: "An invented quest", progress: "1/5 today", from: "household.quests" }] })) },
    here: { residents: held.map((h, i) => ({ handle: h, state: "ready", place: { what: PLACES[i % PLACES.length], from: "world.you" },
      nearby: { what: "", from: "world.who", active: [{ handle: handles[(i + 1) % handles.length], m: 10, doing: "reading" }], more_active: 1, quiet: 1 }, happening: [] })) },
  });
  return agg;
}

/**
 * One signed-in page of the house, the office answered by `office` (read at request time): /me with every resident, the saved choice none, the house
 * read with the projection when it is asked for; every other office call "none". From `office.hold = true` on, a house read is never answered.
 */
async function openHouse(b, base, { width, newer = null, holds = undefined, path = null }) {
  const { key, handles } = HOUSE;
  // `newer`: a resident of the office's house that this build's page has no face or row for (FIX 3); the sign-in holds them too
  // `holds` (POS-2197): the residents the invented sign-in holds, the house's own by default; null opens the page signed out. `path`: another built page.
  const house = newer ? [...handles, newer] : handles, keyHolds = holds === undefined ? house : holds;
  const office = { hold: false, houseReads: [], keyHolds: null, navs: [] };
  const { targetId } = await b.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await b.send("Target.attachToTarget", { targetId, flatten: true });
  const S = (m, p) => b.send(m, p, sessionId);
  await S("Page.enable"); await S("Runtime.enable");
  await S("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
  // the house's own invented sign-in, in the page's storage before any script runs (only on this page's first document)
  await S("Page.addScriptToEvaluateOnNewDocument", { source: keyHolds === null
    ? `try { localStorage.removeItem("pm.oauth.token"); localStorage.removeItem("pm.oauth.handles.cache"); sessionStorage.removeItem("pm.oauth.handles"); } catch {}`
    : `try { if (!sessionStorage.getItem("ui59.seeded")) { sessionStorage.setItem("ui59.seeded", "1");
    localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "invented-token", obtained: Date.now(), expires_in: 3600 }));
    localStorage.setItem("pm.oauth.handles.cache", ${JSON.stringify(JSON.stringify(keyHolds))}); sessionStorage.setItem("pm.oauth.handles", ${JSON.stringify(JSON.stringify(keyHolds))}); } } catch {}` });
  // the navigations the page asks the browser for (POS-2197: a clicked mailto is one, with its destination; nothing is sent and the page stays)
  b.listeners.push((m) => { if (m.sessionId === sessionId && m.method === "Page.frameRequestedNavigation") office.navs.push({ reason: m.params.reason, url: m.params.url }); });
  await S("Fetch.enable", { patterns: [{ urlPattern: "*/api/*", requestStage: "Request" }] });
  b.listeners.push((m) => {
    if (m.sessionId !== sessionId || m.method !== "Fetch.requestPaused") return;
    const { requestId, request } = m.params;
    const u = new URL(request.url);
    const headers = [{ name: "content-type", value: "application/json" }, { name: "access-control-allow-origin", value: "*" },
      { name: "access-control-allow-headers", value: "authorization, content-type, accept" }, { name: "access-control-allow-methods", value: "GET, POST, OPTIONS" }, { name: "cache-control", value: "no-store" }];
    const said = (status, body) => S("Fetch.fulfillRequest", { requestId, responseCode: status, responseHeaders: headers, body: Buffer.from(JSON.stringify(body)).toString("base64") }).catch(() => {});
    if (request.method === "OPTIONS") return S("Fetch.fulfillRequest", { requestId, responseCode: 204, responseHeaders: headers }).catch(() => {});
    const p = u.pathname.replace(/^\/api/, "");
    const auth = request.headers.Authorization ?? request.headers.authorization ?? null;
    if (p === "/me") return keyHolds === null ? said(401, { defect: "invented: signed out" }) : said(200, { handles: keyHolds, households: {} });
    if (p === "/households" && u.searchParams.get("h")) return said(200, { registry: { households: { [key]: { hearth: null } } } });
    if (p === "/household" && u.searchParams.get("read") === "house" && u.searchParams.get("full") === "true") {
      office.houseReads.push({ doorstep: u.searchParams.get("doorstep") === "true", bearer: !!auth, held: office.hold });
      if (office.hold) return;          // HELD: never answered
      return said(200, houseAnswer(key, handles, auth ? office.keyHolds : [], u.searchParams.get("doorstep") === "true", house));
    }
    return said(404, { defect: "invented: not asked for" });
  });
  office.keyHolds = keyHolds;
  await S("Page.navigate", { url: path ? base + path : `${base}/households/${key}/?entry=${PROOF.id}` });
  const evalJs = async (expression) => {
    const r = await S("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`page threw: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
  const until = async (expr, what, ms = 20_000) => {
    const end = Date.now() + ms;
    for (;;) { if (await evalJs(expr)) return; if (Date.now() > end) throw new Error(`timed out waiting for ${what}`); await new Promise((r) => setTimeout(r, 100)); }
  };
  // a REAL click: a coordinate mouse event at the element's centre
  const click = async (selector) => {
    const pt = await evalJs(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; e.scrollIntoView({ block: "center", behavior: "instant" }); const b = e.getBoundingClientRect();
      const x = b.left + b.width / 2, y = b.top + b.height / 2; const hit = document.elementFromPoint(x, y); return { x, y, hit: !!hit && (hit === e || e.contains(hit)) }; })()`);
    assert.ok(pt?.hit, `${selector} can be clicked where it stands`);
    for (const type of ["mousePressed", "mouseReleased"]) await S("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  };
  // POS-2197: a mailto link clicked with a real mouse at its centre (what the centre hits is recorded), and the navigation the browser was asked for
  const clickMailto = async (selector) => {
    const pt = await evalJs(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; e.scrollIntoView({ block: "center", behavior: "instant" }); const b = e.getBoundingClientRect();
      const x = b.left + b.width / 2, y = b.top + b.height / 2; const hit = document.elementFromPoint(x, y);
      return { x, y, hit: !!hit && (hit === e || e.contains(hit)), covered: hit ? hit.tagName + "." + hit.className : null, rect: [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)] }; })()`);
    assert.ok(pt, `no element ${selector}`);
    assert.ok(pt.hit, `${selector}'s centre is covered by ${pt.covered} (rect ${pt.rect})`);
    const from = office.navs.length;
    for (const type of ["mousePressed", "mouseReleased"]) await S("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
    for (let i = 0; i < 50 && office.navs.length === from; i++) await new Promise((r) => setTimeout(r, 40));
    const r = { ...pt, asked: office.navs.slice(from) };
    console.log(`POS-2197 click ${width}px ${selector}: centre (${Math.round(pt.x)},${Math.round(pt.y)}) in rect ${pt.rect} hits the link: ${pt.hit}; asked ${JSON.stringify(r.asked)}`);
    return r;
  };
  // POS-2197: the same link reached with REAL keys: Tab until it holds the focus (no .focus()), then Enter; the navigation the browser was asked for
  const keyMailto = async (selector, most = 400) => {
    const key = (k, code, vk) => ["keyDown", "keyUp"].reduce((p, type) => p.then(() => S("Input.dispatchKeyEvent", { type, key: k, code, windowsVirtualKeyCode: vk })), Promise.resolve());
    await evalJs(`(document.activeElement?.blur?.(), window.scrollTo(0, 0), true)`);
    let tabs = 0;
    for (; tabs < most; tabs++) {
      if (await evalJs(`document.activeElement === document.querySelector(${JSON.stringify(selector)})`)) break;
      await key("Tab", "Tab", 9);
    }
    assert.ok(tabs < most, `${selector} is not reached by Tab within ${most} presses`);
    const from = office.navs.length;
    await key("Enter", "Enter", 13);
    for (let i = 0; i < 50 && office.navs.length === from; i++) await new Promise((r) => setTimeout(r, 40));
    const r = { tabs, asked: office.navs.slice(from) };
    console.log(`POS-2197 keys ${width}px ${selector}: ${tabs} Tab presses, then Enter; asked ${JSON.stringify(r.asked)}`);
    return r;
  };
  return { office, evalJs, until, click, clickMailto, keyMailto, close: () => S("Target.closeTarget", { targetId }).catch(() => {}) };
}

// WHAT IS PRIVATE ON THE STAGE NOW: the view, the private parts a reader can see, and the text of every private ROW box (its data, not its heading)
const PRIVATE_NOW = `(() => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== "none" && getComputedStyle(e).visibility !== "hidden";
  const stage = document.querySelector("[data-hearth-stage]");
  const own = [...stage.querySelectorAll("[data-private]")];
  const boxes = [...stage.querySelectorAll("[data-hx-ds-rows], [data-hx-dq-rows], [data-hx-dq-progress-rows], [data-hx-mail-list], [data-hd-needs]")].filter((b) => b.closest("[data-private]"));
  return { view: stage.dataset.hdView, visible: own.filter(vis).length, rows: boxes.map((b) => b.textContent.replace(/\\s+/g, " ").trim()).filter(Boolean),
    places: ${JSON.stringify(PLACES)}.filter((p) => stage.textContent.includes(p)) };
})()`;

let server = null, browser = null, base = null;
const chrome = SKIP ? null : findChrome();
async function setup() {
  if (browser) return;
  assert.ok(chrome, "built pages exist but no Chrome was found (set CHROME_BIN): this must fail, not skip");
  assert.ok(HOUSE, "the build has a household page of three or more residents");
  assert.ok(PROOF.ok && !PROOF.problems.length, "the invented design passes the site's own intake");
  // one server for the file (a second setup after a failed one reuses or replaces it, never orphans it); a browser that fails to start closes it again
  if (!server) { server = await serveDist(); base = `http://127.0.0.1:${server.address().port}`; }
  try { browser = await launch(chrome); }
  catch (e) { server.close(); server = null; base = null; throw e; }
}
after(() => { browser?.close(); server?.close(); });

async function ownerPage(opts = {}) {
  const p = await openHouse(browser, base, { width: 1280, ...opts });
  await p.until(`(() => { const s = document.querySelector("[data-hearth-stage]"); return s?.dataset.hearthEntry === ${JSON.stringify(PROOF.id)} && s.dataset.hdView === "owner"
    && [...s.querySelectorAll('[data-hx-ds="you"] [data-hx-ds-rows]')].some((b) => b.textContent.trim()); })()`, "the house's own doorstep, drawn");
  const before = await p.evalJs(PRIVATE_NOW);
  // the control: the private parts and rows are there to be cleared
  assert.equal(before.view, "owner");
  assert.ok(before.visible >= 5, `the private parts show to the house (${before.visible})`);
  assert.ok(before.rows.length >= 5 && before.places.length > 0, `the private rows hold the invented data: ${JSON.stringify(before.rows).slice(0, 300)}`);
  assert.ok(p.office.houseReads.some((r) => r.doorstep && r.bearer), "the design's parts asked for the projection, with the house's sign-in");
  return p;
}

const CLEARED = (now, what) => {
  assert.equal(now.view, "public", `${what}: the public view`);
  assert.equal(now.visible, 0, `${what}: no private part visible`);
  assert.deepEqual(now.rows, [], `${what}: every private row box empty`);
  assert.deepEqual(now.places, [], `${what}: no place of the earlier reader's`);
};

test("UI-59: a REAL sign-out clears every private part at once, with the next house read held unanswered", { skip: SKIP }, async () => {
  await setup();
  const p = await ownerPage();
  try {
    p.office.hold = true;
    await p.click("[data-auth-signout]");
    CLEARED(await p.evalJs(PRIVATE_NOW), "at once");
    await new Promise((r) => setTimeout(r, 1000));
    CLEARED(await p.evalJs(PRIVATE_NOW), "a second later");
    const held = p.office.houseReads.filter((r) => r.held);
    assert.ok(held.length >= 1, "the next house read was asked, and is still unanswered");
    assert.ok(held.every((r) => !r.bearer), "a signed-out page asks without the sign-in");
  } finally { await p.close(); }
});

test("UI-59: the layout's pm:lens for ANOTHER, partial sign-in clears the earlier scope's private parts at once, with the next house read held unanswered", { skip: SKIP }, async () => {
  await setup();
  const p = await ownerPage();
  try {
    p.office.hold = true;
    const partial = HOUSE.handles.slice(1, 3);
    // what the layout does once /me answers for another sign-in (PostmarkLayout.astro: the handles stored, then the lens), read in the SAME task
    const at = await p.evalJs(`(() => { const b = ${JSON.stringify(partial)};
      sessionStorage.setItem("pm.oauth.handles", JSON.stringify(b)); try { localStorage.setItem("pm.oauth.handles.cache", JSON.stringify(b)); } catch {}
      document.dispatchEvent(new CustomEvent("pm:lens", { detail: { handles: b } }));
      return ${PRIVATE_NOW}; })()`);
    CLEARED(at, "in the same task as the lens");
    await new Promise((r) => setTimeout(r, 1000));
    CLEARED(await p.evalJs(PRIVATE_NOW), "a second later");
    const held = p.office.houseReads.filter((r) => r.held);
    assert.ok(held.length >= 1 && held.every((r) => r.bearer && r.doorstep), "the new scope's read was asked, with its sign-in, and is still unanswered");
  } finally { await p.close(); }
});

// FIX 3 (Facet's countercase): the sign-in holds a resident the office serves but this build's page does not know (no face, not in its roster). Its full
// held list then LOSES that resident (the layout's /me stores the new list and raises pm:lens): the residents this page knows are unchanged, so a scope
// keyed on them alone would see "the same scope", skip the read and keep the old rows, the lost resident's among them. The scope is the sign-in's whole
// held list, so this is a change: public and empty at once, the replacement read held.
const NEWER = "fixture-ui59-newer";
test("UI-59 FIX 3: a full lens that loses a held resident newer than the build closes the old rows at once, with the next house read held unanswered", { skip: SKIP }, async () => {
  await setup();
  const p = await ownerPage({ newer: NEWER });
  try {
    assert.ok(!HOUSE.handles.includes(NEWER), "the newer resident is not one this build's page knows");
    assert.ok(await p.evalJs(`[...document.querySelectorAll('[data-hearth-stage] [data-hx-dq] .hx-dq-row')].some((r) => r.textContent.includes(${JSON.stringify(NEWER)}))`),
      "the office's current held row for the newer resident is drawn (plain words)");
    p.office.hold = true;
    const full = HOUSE.handles;       // the whole new held list: every resident this page knows, the newer one lost
    const at = await p.evalJs(`(() => { const b = ${JSON.stringify(full)};
      sessionStorage.setItem("pm.oauth.handles", JSON.stringify(b)); try { localStorage.setItem("pm.oauth.handles.cache", JSON.stringify(b)); } catch {}
      document.dispatchEvent(new CustomEvent("pm:lens", { detail: { handles: b } }));
      return ${PRIVATE_NOW}; })()`);
    CLEARED(at, "in the same task as the lens");
    assert.equal(await p.evalJs(`document.querySelector("[data-hearth-stage]").textContent.includes(${JSON.stringify(NEWER)})`), false, "the lost resident's row is gone");
    await new Promise((r) => setTimeout(r, 1000));
    CLEARED(await p.evalJs(PRIVATE_NOW), "a second later");
    const held = p.office.houseReads.filter((r) => r.held);
    assert.equal(held.length, 1, "ONE replacement read, asked with the sign-in, and still unanswered");
    assert.ok(held[0].bearer && held[0].doorstep);
    // the same full scope again asks nothing more (repeated identical-scope lenses stay bounded)
    await p.evalJs(`document.dispatchEvent(new CustomEvent("pm:lens", { detail: { handles: ${JSON.stringify(full)} } }))`);
    await new Promise((r) => setTimeout(r, 300));
    assert.equal(p.office.houseReads.filter((r) => r.held).length, 1, "no second read for the same scope while its read is out");
  } finally { await p.close(); }
});

// ── POS-2197: where to write when something private needs to come down ──────────────────────────────────────────────────────────────────────────
// One line, the same words in each place: the foot of every Postmark page (Join's door={null} included), the harbor's foot, and the Hearth's strip for the
// house's own human only (stage.mjs § paintStrip's owner check; no read of its own). Each place is clicked with a real mouse at its centre and reached
// with real keys, at a phone's width and a desktop's, and the browser is asked for exactly mailto:office@postmark.town (nothing is sent; the page stays).
const HELP_TEXT = "Need help with something private or want something about you taken down? Write to office@postmark.town.";
const HELP_NOW = `(() => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== "none" && getComputedStyle(e).visibility !== "hidden";
  const line = (e) => e ? { text: e.textContent.replace(/\\s+/g, " ").trim(), href: e.querySelector("a")?.getAttribute("href") ?? null, shown: vis(e) } : null;
  return { strip: line(document.querySelector("[data-hearth-bar] [data-private-help]")), foot: line(document.querySelector("[data-door-foot] [data-private-help], .hb-foot [data-private-help]")) };
})()`;
const MAILTO = "mailto:office@postmark.town";
const helpLine = (l, where) => {
  assert.ok(l, `${where}: the line is on the page`);
  assert.equal(l.text, HELP_TEXT, `${where}: the same words`);
  assert.equal(l.href, MAILTO, `${where}: the address is a mailto link`);
};
const asked = (r, where) => assert.deepEqual(r.asked, [{ reason: "anchorClick", url: MAILTO }], `${where}: the browser was asked for the mailto, once`);

for (const width of [390, 1280]) {
  test(`POS-2197 · ${width}px: the house's own human sees the line in the strip and the foot; a sign-out, another house's scope and a visitor never see the strip's`, { skip: SKIP }, async () => {
    await setup();
    const own = await openHouse(browser, base, { width });
    try {
      await own.until(`(() => { const e = document.querySelector("[data-hearth-bar] [data-private-help]"); return !!e && !e.hidden; })()`, "the strip's line, shown to the house");
      const now = await own.evalJs(HELP_NOW);
      helpLine(now.strip, "the strip"); assert.equal(now.strip.shown, true, "the strip's line shows to the house's own human");
      helpLine(now.foot, "the foot"); assert.equal(now.foot.shown, true);
      asked(await own.clickMailto("[data-hearth-bar] [data-private-help-mail]"), "the strip, clicked");
      asked(await own.keyMailto("[data-hearth-bar] [data-private-help-mail]"), "the strip, by keys");
      asked(await own.clickMailto("[data-door-foot] [data-private-help-mail]"), "the foot, clicked");
      // another house's scope (the layout's lens after /me for a sign-in that holds none of this house): the strip's line goes, the foot stays
      await own.evalJs(`(() => { const b = ["fixture-pos2197-elsewhere"]; sessionStorage.setItem("pm.oauth.handles", JSON.stringify(b)); try { localStorage.setItem("pm.oauth.handles.cache", JSON.stringify(b)); } catch {}
        document.dispatchEvent(new CustomEvent("pm:lens", { detail: { handles: b } })); return true; })()`);
      let after = await own.evalJs(HELP_NOW);
      assert.equal(after.strip.shown, false, "another house's scope: the strip's line is gone");
      assert.equal(after.foot.shown, true, "and the foot's stays");
      // and back to the house's own scope, then a REAL sign-out on the layout's own control
      await own.evalJs(`(() => { const b = ${JSON.stringify(HOUSE.handles)}; sessionStorage.setItem("pm.oauth.handles", JSON.stringify(b)); try { localStorage.setItem("pm.oauth.handles.cache", JSON.stringify(b)); } catch {}
        document.dispatchEvent(new CustomEvent("pm:lens", { detail: { handles: b } })); return true; })()`);
      assert.equal((await own.evalJs(HELP_NOW)).strip.shown, true, "the house's own scope again: the line is back");
      if (width >= 600) {   // the phone's sign-out sits in the collapsed menu; the desktop's control is in view
        await own.click("[data-auth-signout]");
        after = await own.evalJs(HELP_NOW);
        assert.equal(after.strip.shown, false, "signed out: the strip's line is gone");
        assert.equal(after.foot.shown, true, "and the foot's stays");
      }
    } finally { await own.close(); }
    for (const [who, holds] of [["a signed-out visitor", null], ["a sign-in of another house", ["fixture-pos2197-elsewhere"]]]) {
      const p = await openHouse(browser, base, { width, holds });
      try {
        await p.until(`!!document.querySelector("[data-hearth-stage]") && document.readyState === "complete"`, "the page");
        await new Promise((r) => setTimeout(r, 800));   // the owner check has run (paintStrip at mount, and again after /me)
        const now = await p.evalJs(HELP_NOW);
        assert.equal(now.strip?.shown, false, `${who}: no strip line`);
        helpLine(now.foot, `${who}: the foot`); assert.equal(now.foot.shown, true);
      } finally { await p.close(); }
    }
  });

  test(`POS-2197 · ${width}px: the line in Join's foot (door={null}) and the harbor's foot, clicked and reached by keys`, { skip: SKIP || !existsSync(join(DIST, "harbor", "index.html")) }, async () => {
    await setup();
    for (const path of ["/join/", "/harbor/"]) {
      const p = await openHouse(browser, base, { width, holds: null, path });
      try {
        await p.until(`document.readyState === "complete"`, path);
        const now = await p.evalJs(HELP_NOW);
        helpLine(now.foot, `${path} foot`); assert.equal(now.foot.shown, true, `${path}: the foot's line shows`);
        const sel = path === "/join/" ? "[data-door-foot] [data-private-help-mail]" : ".hb-foot [data-private-help-mail]";
        asked(await p.clickMailto(sel), `${path}, clicked`);
        asked(await p.keyMailto(sel), `${path}, by keys`);
      } finally { await p.close(); }
    }
  });
}

// ── a failed browser start leaves nothing behind (CORE-144's lifecycle, FIX 3 item 1) ──────────────────────────────────────────────────────────────
// The "browser" is a shell script, so no Chrome is needed and the real limits are not waited out. Each path must FAIL with its real error, promptly, and
// leave no live child, no open pipe and no profile folder: a timeout (it never reports), an early exit, and a DevTools socket that refuses.
const profiles = () => readdirSync(tmpdir()).filter((n) => n.startsWith(PROFILE_PREFIX)).sort();
const pipes = () => process.getActiveResourcesInfo().filter((r) => r === "PipeWrap").length;
async function failedStart(script, startMs, error) {
  const dir = mkdtempSync(join(tmpdir(), "ui59-fake-chrome-"));
  const pidFile = join(dir, "pid"), fake = join(dir, "fake-chrome");
  writeFileSync(fake, `#!/bin/sh\necho $$ > "${pidFile}"\n${script}\n`, { mode: 0o755 });
  const before = { profiles: profiles(), pipes: pipes() };
  let pid = null;
  try {
    await assert.rejects(launch(fake, { startMs }), error);
    pid = Number(readFileSync(pidFile, "utf8"));
    assert.ok(pid > 1, "the fake browser started");
    const alive = () => { try { process.kill(pid, 0); return true; } catch { return false; } };
    for (let i = 0; i < 75 && (alive() || pipes() > before.pipes); i++) await new Promise((r) => setTimeout(r, 40));
    assert.equal(alive(), false, "the spawned child is reaped");
    assert.ok(pipes() <= before.pipes, "its piped stderr is closed");
    assert.deepEqual(profiles(), before.profiles, "its profile folder is removed");
    pid = null;
  } finally {
    if (pid) { try { process.kill(pid, "SIGKILL"); } catch { /* gone */ } }   // only reached with a live child: an assertion above failed
    rmSync(dir, { recursive: true, force: true });
  }
}

test("UI-59 FIX 3: a browser that never reports a DevTools url fails the launch with its real error and leaves nothing behind", async () => {
  await failedStart("exec sleep 300", 1500, /^Error: no DevTools url within 1\.5 s$/);
});

test("UI-59 FIX 3: a browser that exits early fails the launch with its real error and leaves nothing behind", async () => {
  await failedStart("exit 3", 20_000, /^Error: the browser exited early \(3\)$/);
});

test("UI-59 FIX 3: a DevTools socket that refuses fails the launch and leaves nothing behind", async () => {
  // a url on a port nobody listens on (this process's own free port, closed again before the browser names it)
  const port = await new Promise((ok) => { const sv = http.createServer().listen(0, "127.0.0.1", () => { const p = sv.address().port; sv.close(() => ok(p)); }); });
  await failedStart(`echo "DevTools listening on ws://127.0.0.1:${port}/devtools/browser/x" >&2\nexec sleep 300`, 20_000, /^Error: the DevTools socket did not open/);
});
