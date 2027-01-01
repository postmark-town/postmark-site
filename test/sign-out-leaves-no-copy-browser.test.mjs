// sign-out-leaves-no-copy-browser.test.mjs — the real built pages in a real browser: signed in, the town's pages opened one after another, signed out;
// then no storage of this browser holds the sign-in, under any name. Searched by its VALUE. (The rules, each with its flips: sign-out-leaves-no-copy.test.mjs.)
//
//   CHROME_BIN=<chrome> node --test test/sign-out-leaves-no-copy-browser.test.mjs        (GitHub's built-pages job)
//
// The office is invented and answers /api/*. Without dist-town it SKIPS and says so; with built pages and no browser it FAILS.

import test, { after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { findChrome, launch } from "./helpers/chrome.mjs";

const DIST = join(fileURLToPath(new URL("..", import.meta.url)), "dist-town");
const SKIP = existsSync(join(DIST, "world", "index.html")) ? false : "no built pages (dist-town/): nothing to render";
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

// of the office's own shape: 43 characters
const TOKEN = "INVENTED-sign-in_0123456789-abcdefghijklmno", RENEWS = "INVENTED-renewing_0123456789-abcdefghijklmn", OWN_KEY = "pmk_INVENTED-key_0123456789-abcdefghijklmnopqrst";
const ME = { household: "tern-login", handles: ["ink-wren"], households: { "ink-wren": { slug: "tern-hollow" } } };

/** A tab, and every /api/ call it made: { path, as } (as: the Authorization it carried). */
async function tab() {
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const S = (m, p) => browser.send(m, p, sessionId), calls = [];
  await S("Page.enable"); await S("Runtime.enable");
  await S("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await S("Fetch.enable", { patterns: [{ urlPattern: "*/api/*", requestStage: "Request" }] });
  const hear = (m) => {
    if (m.sessionId !== sessionId || m.method !== "Fetch.requestPaused") return;
    const { request, requestId } = m.params, path = new URL(request.url).pathname;
    const as = Object.entries(request.headers).find(([k]) => k.toLowerCase() === "authorization")?.[1] ?? "";
    calls.push({ path, as });
    let code = 404, body = { error: "bounce", defect: "not here" };
    if (path === "/api/me") { code = as ? 200 : 401; body = as ? ME : body; }
    else if (path === "/api/ops/whoami") { code = as ? 200 : 401; body = as ? { handles: ME.handles, household: ME.household } : body; }
    else if (path === "/api/mcp") { code = 200; let id = null; try { id = JSON.parse(request.postData).id ?? null; } catch { /* a notification */ } body = { jsonrpc: "2.0", id, result: {} }; }
    S("Fetch.fulfillRequest", { requestId, responseCode: code, responseHeaders: [{ name: "content-type", value: "application/json" }], body: Buffer.from(JSON.stringify(body)).toString("base64") }).catch(() => {});
  };
  browser.listeners.push(hear);
  const js = async (expression) => {
    const r = await S("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`page threw: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
  const until = async (what, ok, ms = 30_000) => {
    for (const t0 = Date.now(); Date.now() - t0 < ms;) { let yes = false; try { yes = typeof ok === "string" ? await js(ok) : await ok(); } catch { /* not yet */ } if (yes) return; await new Promise((r) => setTimeout(r, 80)); }
    throw new Error(`timed out waiting for ${what}`);
  };
  return {
    js, until, calls,
    go: async (path) => { await S("Page.navigate", { url: base + path }); await until(path, `location.pathname === ${JSON.stringify(path)} && document.readyState === "complete"`); },
    close: async () => { browser.listeners.splice(browser.listeners.indexOf(hear), 1); await browser.send("Target.closeTarget", { targetId }).catch(() => {}); },
  };
}
const HOLDING = `[localStorage, sessionStorage].flatMap((s) => Object.keys({ ...s }).filter((k) => ${JSON.stringify([TOKEN, RENEWS])}.some((v) => (k + s.getItem(k)).includes(v)))).sort().join(",")`;
/** This browser's storage as a walk starts. */
const start = async (p, entries) => { await p.go("/privacy/"); await p.js(`localStorage.clear(); sessionStorage.clear(); for (const [k, v] of Object.entries(${JSON.stringify(entries)})) localStorage.setItem(k, v); true`); };
const signedIn = () => ({ "pm.oauth.token": JSON.stringify({ access_token: TOKEN, refresh_token: RENEWS, obtained: Date.now(), expires_in: 3600 }) });
const headerOut = async (p) => {
  await p.until("the header's Sign out", `(() => { const e = document.querySelector("[data-auth-signout]"); return !!e && !e.hidden && e.getClientRects().length > 0; })()`);
  await p.js(`document.querySelector("[data-auth-signout]").click(), true`);
};
const worldOut = async (p) => {
  await p.until("the World's Sign out", `document.querySelector("[data-wa-signout]")?.hidden === false`);
  await p.js(`document.querySelector("[data-wa-signout]").click(), true`);
};

for (const [which, last, press] of [["the header's", "/", headerOut], ["the World's", "/world/", worldOut]]) test(`the whole site, then Sign out (${which} button): no storage holds the sign-in, and the World opened again asks as nobody`, { skip: SKIP }, async () => {
  await setup();
  const p = await tab();
  try {
    await start(p, signedIn());
    for (const path of ["/", "/world/", "/join/move-in/", "/conversations/", "/mail/", "/mail/compose/", last]) {
      const from = p.calls.length;
      await p.go(path);
      await p.until(`${path} to ask the office as the reader`, () => p.calls.slice(from).some((c) => c.as.includes(TOKEN)));
      if (path === "/join/move-in/") await p.until("the move-in page to ask through its script", () => p.calls.slice(from).some((c) => c.path === "/api/mcp" && c.as.includes(TOKEN)));
    }
    assert.ok(String(await p.js(HOLDING)).split(",").includes("pm_key"), "the walk did open the World: its copy is there while signed in");
    await press(p);
    await p.until("every copy to be gone", `${HOLDING} === ""`);
    const from = p.calls.length;
    await p.go("/world/");
    await p.until("the World's viewer", `!!document.querySelector("[data-wa-signin]") && document.querySelector("[data-wa-signin]").hidden === false`);
    await new Promise((r) => setTimeout(r, 3000));
    assert.deepEqual(p.calls.slice(from).filter((c) => c.as), [], "the World asked the office as somebody");
    assert.equal(await p.js(HOLDING), "");
  } finally { await p.close(); }
});

test("the World open in another tab stops acting at the sign-out", { skip: SKIP }, async () => {
  await setup();
  const world = await tab(), other = await tab();
  try {
    await start(world, signedIn());
    await world.go("/world/");
    await world.until("the viewer to ask as the reader", () => world.calls.some((c) => c.as.includes(TOKEN)));
    await other.go("/");
    await headerOut(other);
    await world.until("the copy to be gone here too", `${HOLDING} === ""`);
    await new Promise((r) => setTimeout(r, 500));
    const from = world.calls.length;
    await new Promise((r) => setTimeout(r, 4000));
    assert.deepEqual(world.calls.slice(from).filter((c) => c.as), []);
  } finally { await world.close(); await other.close(); }
});

test("copies left from before go at a visit, and the viewer never sends one; a key somebody put there stays and still works", { skip: SKIP }, async () => {
  await setup();
  const p = await tab();
  try {
    const left = { "pm_key": TOKEN, "pm.mcpproto.key": TOKEN, "pm.mcpproto.history": "[]", "pm.oauth.handles.cache": "[]" };
    for (const path of ["/", "/world/"]) {
      await start(p, {});                    // /privacy/ has the layout too, so what was left is laid down after it
      await p.js(`for (const [k, v] of Object.entries(${JSON.stringify(left)})) localStorage.setItem(k, v); true`);
      const from = p.calls.length;
      await p.go(path);
      await p.until(`${path} to let them go`, `${HOLDING} === ""`);
      await new Promise((r) => setTimeout(r, 1500));
      assert.deepEqual(p.calls.slice(from).filter((c) => c.as), [], `${path} sent a copy`);
    }
    await start(p, { "pm_key": OWN_KEY, "pm.oauth.handles.cache": "[]" });
    const from = p.calls.length;
    await p.go("/world/");
    await p.until("the viewer to ask with their own key", () => p.calls.slice(from).some((c) => c.as.includes(OWN_KEY)));
    assert.equal(await p.js(`localStorage.getItem("pm_key")`), OWN_KEY);
  } finally { await p.close(); }
});
