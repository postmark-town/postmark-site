// sign-out-forgets-message-browser.test.mjs — a message started on Conversations leaves this browser when somebody signs out, on whichever page they
// press it, and stays when a sign-in only runs out.
//
//   CHROME_BIN=<chrome> node --test test/sign-out-forgets-message-browser.test.mjs        (built pages and a browser: GitHub's built-pages job)
//
// WHY (Wright, 1 January 2027): the letter desk takes a letter off the screen and out of the tab at a sign-out, because the next person here may be
// somebody else. A message on Conversations is kept in the browser and not in the tab, so it must go wherever Sign out is pressed: the header's button
// (every page with the town's layout) and the World's own. The rule is src/lib/conversations-draft.mjs § forgetDrafts.
//
// HOW: the real built pages, an invented office answering /api/*, headless Chrome over CDP. Without dist-town it SKIPS and says so; with built pages and
// no browser it FAILS. Flips: take forgetDrafts out of either button; call it on a 401 too; let the Conversations page ignore the mark a press leaves, or
// ask for a held sign-in instead of it; take away one of its three listeners.

import test, { after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { findChrome, launch } from "./helpers/chrome.mjs";

const DIST = join(fileURLToPath(new URL("..", import.meta.url)), "dist-town");
const SKIP = existsSync(join(DIST, "conversations", "index.html")) ? false : "no built pages (dist-town/): nothing to render";
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml" };

function serve() {
  const server = http.createServer((req, res) => {
    let file = normalize(join(DIST, decodeURIComponent((req.url || "/").split("?")[0])));
    if (!file.startsWith(DIST + sep) && file !== DIST) { res.writeHead(403); return res.end(); }
    try { if (statSync(file).isDirectory()) file = join(file, "index.html"); } catch { /* not there */ }
    if (!existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" }); res.end(readFileSync(file));
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok(server)));
}

let server = null, browser = null, base = null;
async function setup() {
  if (browser) return;
  const chrome = findChrome();
  assert.ok(chrome, "built pages exist but no Chrome was found (set CHROME_BIN): this must fail, not skip");
  if (!server) { server = await serve(); base = `http://127.0.0.1:${server.address().port}`; }
  browser = await launch(chrome);
}
after(async () => { await browser?.close(); server?.close(); });

const LOGIN = "tern-login", KEY = `pm.conversations.draft:${LOGIN}`, OTHER = "pm.conversations.draft:reed-login", WORDS = "An invented message, not said yet";
const ME = { household: LOGIN, handles: ["ink-wren", "moss-tern"], households: { "ink-wren": { slug: "tern-hollow" }, "moss-tern": { slug: "tern-hollow" } } };
const ENTRY = JSON.stringify({ login: LOGIN, text: WORDS, reply: { id: 61001, handle: "pica", said: "the line it answers" }, view: "" });
const token = (ageMs = 0) => JSON.stringify({ access_token: "invented-token", obtained: Date.now() - ageMs, expires_in: 3600 });

/** A tab. `office.refuse` makes /me answer 401, and `office.wait` (a promise) holds its answer; everything but /me is "not found", which each page survives. */
async function tab(office) {
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const S = (m, p) => browser.send(m, p, sessionId);
  await S("Page.enable"); await S("Runtime.enable");
  await S("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await S("Fetch.enable", { patterns: [{ urlPattern: "*/api/*", requestStage: "Request" }] });
  const hear = (m) => {
    if (m.sessionId !== sessionId || m.method !== "Fetch.requestPaused") return;
    const me = new URL(m.params.request.url).pathname === "/api/me";
    const [code, body] = me ? (office.refuse ? [401, { error: "bounce", defect: "not signed in" }] : [200, ME]) : [404, { error: "bounce", defect: "not here" }];
    Promise.resolve(me ? office.wait : null).then(() => S("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: code, responseHeaders: [{ name: "content-type", value: "application/json" }], body: Buffer.from(JSON.stringify(body)).toString("base64") })).catch(() => {});
  };
  browser.listeners.push(hear);
  const js = async (expression) => {
    const r = await S("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`page threw: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
  const until = async (expression, what, ms = 20_000) => {
    for (const t0 = Date.now(); Date.now() - t0 < ms;) { let ok = false; try { ok = await js(expression); } catch { /* not yet */ } if (ok) return; await new Promise((r) => setTimeout(r, 80)); }
    throw new Error(`timed out waiting for ${what}`);
  };
  return {
    js, until,
    go: async (path) => { await S("Page.navigate", { url: base + path }); await until(`location.pathname === ${JSON.stringify(path)} && document.readyState === "complete"`, path); },
    type: async (text) => { await js(`document.querySelector("[data-say-text]").focus(), true`); await S("Input.insertText", { text }); },
    close: async () => { browser.listeners.splice(browser.listeners.indexOf(hear), 1); await browser.send("Target.closeTarget", { targetId }).catch(() => {}); },
  };
}
const kept = (key = KEY) => `localStorage.getItem(${JSON.stringify(key)})`;
const shown = (sel) => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); return !!e && !e.hidden && e.getClientRects().length > 0; })()`;
const BOX = `document.querySelector("[data-say-text]").value`;
/** This browser's storage as a walk starts: a sign-in, and what else is named. */
const start = async (p, more = {}, tok = token()) => {
  await p.go("/privacy/");
  await p.js(`localStorage.clear(); sessionStorage.clear(); for (const [k, v] of Object.entries(${JSON.stringify({ "pm.oauth.token": tok, ...more })})) localStorage.setItem(k, v); true`);
};
async function signOut(p, button = "[data-auth-signout]") {
  // the World's button may lie in a closed drawer, so it is asked for as its own page shows it: not hidden
  await p.until(button === "[data-wa-signout]" ? `document.querySelector("[data-wa-signout]")?.hidden === false` : shown(button), "Sign out");
  await p.js(`document.querySelector(${JSON.stringify(button)}).click(), true`);
}

test("signed out on Conversations: the message leaves the browser and the screen, and the page asks for a sign-in", { skip: SKIP }, async () => {
  await setup();
  const p = await tab({});
  try {
    await start(p, { "fixture.other": "stays" });
    await p.go("/conversations/");
    await p.until(shown("[data-say-form]"), "the speaking box");
    await p.type(WORDS);
    assert.ok(String(await p.js(kept())).includes(WORDS), "kept as it is typed");
    await signOut(p);
    await p.until(shown("[data-say-signedout]"), "the signed-out words");
    assert.equal(await p.js(kept()), null, "gone from the browser");
    assert.equal(await p.js(BOX), "", "and from the box");
    assert.equal(await p.js(kept("fixture.other")), "stays", "nothing else is taken");
  } finally { await p.close(); }
});

for (const [where, path, button] of [["the front page", "/", "[data-auth-signout]"], ["the World", "/world/", "[data-wa-signout]"]]) test(`signed out on ${where}: the message goes too, with the line it answered`, { skip: SKIP }, async () => {
  await setup();
  const p = await tab({});
  try {
    await start(p, { [KEY]: ENTRY, [OTHER]: ENTRY.replace(LOGIN, "reed-login"), "fixture.other": "stays" });
    await p.go(path);
    assert.equal(await p.js(kept()), ENTRY, "still there until the press");
    await signOut(p, button);
    await p.until(`${kept()} === null && ${kept(OTHER)} === null`, "every unsent message to be gone");
    assert.equal(await p.js(kept("pm.oauth.token")), null);
    assert.equal(await p.js(kept("fixture.other")), "stays");
  } finally { await p.close(); }
});

for (const [how, refuse, age] of [["ran out", false, 2 * 3600e3], ["was ended by the office (401)", true, 0]]) test(`a sign-in that ${how} keeps the message, and it is back after signing in again`, { skip: SKIP }, async () => {
  await setup();
  const office = { refuse }, p = await tab(office);
  try {
    await start(p, { [KEY]: ENTRY }, token(age));
    await p.go("/conversations/");
    await p.until(shown("[data-say-signedout]"), "the signed-out words");
    if (refuse) await p.until(`${kept("pm.oauth.token")} === null`, "the header to let the refused sign-in go");
    assert.equal(await p.js(kept()), ENTRY);
    office.refuse = false;
    await p.js(`localStorage.setItem("pm.oauth.token", ${JSON.stringify(token())}), true`);
    await p.go("/privacy/"); await p.go("/conversations/");
    await p.until(`${shown("[data-say-form]")} && ${BOX} === ${JSON.stringify(WORDS)}`, "the words to be back in the box");
  } finally { await p.close(); }
});

test("signed out in another tab, and somebody else signed in there: the words leave this screen too, and none of them is kept again", { skip: SKIP }, async () => {
  await setup();
  const box = await tab({}), office = {}, other = await tab(office);
  try {
    await start(box);
    await box.go("/conversations/");
    await box.until(shown("[data-say-form]"), "the speaking box");
    await box.type(WORDS);
    assert.ok(String(await box.js(kept())).includes(WORDS));
    await other.go("/");
    await signOut(other);
    await box.until(`${kept()} === null && ${BOX} === "" && ${shown("[data-say-signedout]")}`, "the words to leave the other tab's box");
    await other.js(`localStorage.setItem("pm.oauth.token", ${JSON.stringify(token())}), true`);
    await box.js(`(() => { const t = document.querySelector("[data-say-text]"); t.value = ${JSON.stringify(WORDS)}; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    assert.equal(await box.js(`Object.keys({ ...localStorage }).filter((k) => localStorage.getItem(k).includes(${JSON.stringify(WORDS)})).join(",")`), "");
  } finally { await box.close(); await other.close(); }
});

test("a sign-in the office ended while the box was open in another tab: everything typed after that is kept too, and back after signing in again", { skip: SKIP }, async () => {
  await setup();
  const box = await tab({}), other = await tab({ refuse: true });
  try {
    await start(box);
    await box.go("/conversations/");
    await box.until(shown("[data-say-form]"), "the speaking box");
    await box.type("An invented message,");
    await other.go("/");
    await other.until(`${kept("pm.oauth.token")} === null`, "the header to let the refused sign-in go");
    await box.type(" not said yet");
    assert.equal(JSON.parse(await box.js(kept())).text, WORDS);
    await box.js(`localStorage.setItem("pm.oauth.token", ${JSON.stringify(token())}), true`);
    await box.go("/privacy/"); await box.go("/conversations/");
    await box.until(`${shown("[data-say-form]")} && ${BOX} === ${JSON.stringify(WORDS)}`, "the whole message");
  } finally { await box.close(); await other.close(); }
});

test("pressed while the page is still asking who is signed in: no box is left open", { skip: SKIP }, async () => {
  await setup();
  let answer; const office = { wait: new Promise((ok) => { answer = ok; }) }, p = await tab(office);
  try {
    await start(p);
    await p.go("/conversations/");
    await signOut(p);
    answer();
    await p.until(shown("[data-say-signedout]"), "the signed-out words");
    await new Promise((r) => setTimeout(r, 500));
    assert.equal(await p.js(shown("[data-say-form]")), false);
  } finally { await p.close(); }
});

test("brought back by the Back button after a sign-out, the page shows the words no more", { skip: SKIP }, async () => {
  await setup();
  const p = await tab({});
  try {
    await start(p);
    await p.go("/conversations/");
    await p.until(shown("[data-say-form]"), "the speaking box");
    await p.type(WORDS);
    // as a browser does it that kept the page: pressed while it slept (no storage event reaches it), then shown again
    await p.js(`localStorage.removeItem(${JSON.stringify(KEY)}); localStorage.removeItem("pm.oauth.token"); localStorage.setItem("pm.conversations.signed-out", String(Date.now())); true`);
    assert.equal(await p.js(BOX), WORDS, "still on the screen until it is shown again");
    await p.js(`window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })), true`);
    assert.equal(await p.js(BOX), "");
    assert.equal(await p.js(shown("[data-say-signedout]")), true);
    assert.equal(await p.js(kept()), null);
  } finally { await p.close(); }
});
