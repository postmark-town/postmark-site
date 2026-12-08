// POS-1420: before/after pictures of the top of the visitor landing, at 1440 and 390 (scratch, untracked).
//   node pos1420-pictures.mjs <tree> <out dir> [focus]
// Serves <tree>/dist-town on 127.0.0.1 with no sign-in in the browser (a visitor), every /api/ call refused and nothing off the server
// fetched, as visitor-landing-browser.test.mjs does. Frames: the top of "/" at 1440 and 390 (viewport, scrolled to the top). With `focus`,
// also the same top after real Tab key presses have reached the Sign in (the layout's [data-auth-signin]), so its focus ring is in frame.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { homedir, tmpdir } from "node:os";
import { extname, join, normalize, sep } from "node:path";
const [TREE, OUT, FOCUS] = process.argv.slice(2);
if (!TREE || !OUT) throw new Error("usage: <tree> <out dir> [focus]");
mkdirSync(OUT, { recursive: true });
const DIST = join(TREE, "dist-town");
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent((req.url || "/").split("?")[0]);
  let file = normalize(join(DIST, p));
  if (!file.startsWith(DIST + sep) && file !== DIST) { res.writeHead(403); return res.end(); }
  try { if (statSync(file).isDirectory()) file = join(file, "index.html"); } catch { /* a file */ }
  if (!existsSync(file)) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" }); res.end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;
const chrome = (() => { try { const c = join(homedir(), ".cache", "ms-playwright"); for (const d of readdirSync(c).filter((n) => n.startsWith("chromium-")).sort().reverse()) { const b = join(c, d, "chrome-linux64", "chrome"); if (existsSync(b)) return b; } } catch {} return null; })();
const profile = mkdtempSync(join(tmpdir(), "pos1420-profile-"));
const child = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"], detached: true });
const wsUrl = await new Promise((ok, no) => { let buf = ""; const t = setTimeout(() => no(new Error("no DevTools url")), 20000); child.stderr.on("data", (d) => { buf += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf); if (m) { clearTimeout(t); ok(m[1]); } }); });
const ws = new WebSocket(wsUrl); await new Promise((ok) => { ws.onopen = ok; });
let id = 0; const pending = new Map(), listeners = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else listeners.forEach((l) => l(m)); };
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++id; pending.set(i, (m) => (m.error ? no(new Error(method + ": " + m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
const facts = { tree: TREE, frames: [] };
async function shoot(width, focus) {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const S = (m, p) => send(m, p, sessionId);
  await S("Page.enable"); await S("Runtime.enable");
  await S("Emulation.setDeviceMetricsOverride", { width, height: width < 600 ? 844 : 1000, deviceScaleFactor: 1, mobile: width < 600 });
  await S("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.removeItem("pm.oauth.token"); } catch {}` });
  await S("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });
  listeners.push((m) => { if (m.sessionId !== sessionId || m.method !== "Fetch.requestPaused") return; const u = new URL(m.params.request.url);
    const ok = u.origin === base && !u.pathname.startsWith("/api/");
    (ok ? S("Fetch.continueRequest", { requestId: m.params.requestId }) : S("Fetch.failRequest", { requestId: m.params.requestId, errorReason: "BlockedByClient" })).catch(() => {}); });
  const loaded = new Promise((ok) => listeners.push((m) => { if (m.sessionId === sessionId && m.method === "Page.loadEventFired") ok(); }));
  await S("Page.navigate", { url: base + "/" });
  await Promise.race([loaded, new Promise((r) => setTimeout(r, 20000))]);
  await new Promise((r) => setTimeout(r, 1500));
  const js = async (e) => (await S("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.value;
  let tabs = null;
  if (focus) {
    await js(`(document.activeElement?.blur?.(), true)`);
    for (tabs = 0; tabs < 12 && !(await js(`document.activeElement?.matches?.("[data-auth-signin]") ?? false`)); tabs++) {
      await S("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
      await S("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    }
  }
  await js(`(scrollTo({ top: 0, behavior: "instant" }), true)`);
  await new Promise((r) => setTimeout(r, 400));
  const seen = await js(`({ navText: document.querySelector(".pm-landing nav")?.innerText.replace(/\\s+/g, " ").trim() ?? null,
    signIn: (() => { const b = document.querySelector("[data-auth-signin]"); if (!b) return null; const r = b.getBoundingClientRect(); return { inLandingNav: !!b.closest(".pm-landing nav"), shown: !b.hidden && r.width > 0 && getComputedStyle(b).display !== "none" && !!b.closest(".pm-landing nav"), focused: document.activeElement === b }; })(),
    authRoots: document.querySelectorAll("[data-auth]").length })`);
  const name = `${focus ? "2-landing-top-sign-in-focused" : "1-landing-top"}-${width}.png`;
  const { data } = await S("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(OUT, name), Buffer.from(data, "base64"));
  facts.frames.push({ name, width, tabs, seen });
  await send("Target.closeTarget", { targetId }).catch(() => {});
}
try {
  for (const width of [1440, 390]) { await shoot(width, false); if (FOCUS) await shoot(width, true); }
} finally {
  try { ws.close(); } catch {} try { process.kill(-child.pid, "SIGKILL"); } catch {} server.close(); rmSync(profile, { recursive: true, force: true });
  writeFileSync(join(OUT, "facts.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts.frames, null, 1));
}
