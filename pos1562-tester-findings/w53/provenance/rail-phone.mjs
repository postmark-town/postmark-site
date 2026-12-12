// POS-1562 item 1: the household rail's owner edit link on a TOUCH phone, captured with touch emulation held through the capture (scratch).
// site-prep's frames lost the touch emulation between its setup's measures and its shot (its 390 frame showed "edit" while the measures, taken
// in the same page a moment earlier, read (hover: none) true and the link 331 px wide). This captures the same built page (dist-town, the after
// build with stage1562's invented rows, already on the tree) with CDP's own touch emulation on, and says what the page's media query reads AT the
// capture. The office is the same invented stand-in (/api/me holds the house's two residents; the house read answers). Nothing leaves the server.
//   node rail-phone.mjs <dist-town> <out dir> <label>
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { homedir, tmpdir } from "node:os";
import { extname, join, normalize, sep } from "node:path";
const [DIST, OUT, LABEL] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent((req.url || "/").split("?")[0]);
  let file = normalize(join(DIST, p));
  if (!file.startsWith(DIST + sep) && file !== DIST) { res.writeHead(403); return res.end(); }
  try { if (statSync(file).isDirectory()) file = join(file, "index.html"); } catch {}
  if (!existsSync(file)) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" }); res.end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;
const chrome = (() => { const c = join(homedir(), ".cache", "ms-playwright"); for (const d of readdirSync(c).filter((n) => n.startsWith("chromium-")).sort().reverse()) { const b = join(c, d, "chrome-linux64", "chrome"); if (existsSync(b)) return b; } return null; })();
const profile = mkdtempSync(join(tmpdir(), "pos1562-rail-"));
const child = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"], detached: true });
const wsUrl = await new Promise((ok, no) => { let buf = ""; const t = setTimeout(() => no(new Error("no DevTools url")), 20000); child.stderr.on("data", (d) => { buf += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf); if (m) { clearTimeout(t); ok(m[1]); } }); });
const ws = new WebSocket(wsUrl); await new Promise((ok) => { ws.onopen = ok; });
let id = 0; const pending = new Map(), listeners = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else listeners.forEach((l) => l(m)); };
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++id; pending.set(i, (m) => (m.error ? no(new Error(method + ": " + m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
const HOUSE = ["fixture-ash", "fixture-wren"];
const facts = { label: LABEL, dist: DIST, frames: [] };
try {
  for (const [w, h, touch] of [[390, 844, true], [1440, 900, false]]) {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const S = (m, p) => send(m, p, sessionId);
    await S("Page.enable"); await S("Runtime.enable");
    await S("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: touch });
    if (touch) await S("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    await S("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "fixture-not-a-key", obtained: Date.now(), expires_in: 3600 })); localStorage.setItem("pm.oauth.handles.cache", ${JSON.stringify(JSON.stringify(HOUSE))}); sessionStorage.setItem("pm.oauth.handles", ${JSON.stringify(JSON.stringify(HOUSE))}); } catch {}` });
    await S("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });
    listeners.push((m) => {
      if (m.sessionId !== sessionId || m.method !== "Fetch.requestPaused") return;
      const { requestId, request } = m.params; const u = new URL(request.url);
      const reply = (status, body) => S("Fetch.fulfillRequest", { requestId, responseCode: status, responseHeaders: [{ name: "content-type", value: "application/json" }], body: Buffer.from(JSON.stringify(body)).toString("base64") }).catch(() => {});
      if (u.origin === base && u.pathname.startsWith("/api/")) {
        const p = u.pathname.replace(/^\/api/, "");
        if (p === "/me") return reply(200, { handles: HOUSE, households: {} });
        if (p === "/household" && u.searchParams.get("read") === "house") return reply(200, { read: "house", household: "pos1562-fixture", residents: {}, outboxes: {}, quests: {} });
        return reply(404, {});
      }
      (u.origin === base ? S("Fetch.continueRequest", { requestId }) : S("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" })).catch(() => {});
    });
    const loaded = new Promise((ok) => listeners.push((m) => { if (m.sessionId === sessionId && m.method === "Page.loadEventFired") ok(); }));
    await S("Page.navigate", { url: `${base}/households/pos1562-fixture/?entry=default` });
    await Promise.race([loaded, new Promise((r) => setTimeout(r, 30000))]);
    const js = async (e) => (await S("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.value;
    for (let i = 0; i < 100 && !(await js(`!!document.querySelector("[data-house-human-edit]:not([hidden])")`)); i++) await new Promise((r) => setTimeout(r, 150));
    await js(`document.fonts.ready.then(() => true)`);
    await new Promise((r) => setTimeout(r, 800));
    const state = await js(`(() => { const e = document.querySelector("[data-house-human-edit]"); const b = e.getBoundingClientRect(); const rail = document.querySelector("[data-house-rail]").getBoundingClientRect();
      return { hoverNone: matchMedia("(hover: none)").matches, shown: !e.hidden, visibleText: e.innerText.replace(/\\s+/g, " ").trim(), label: e.getAttribute("aria-label"), box: [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)],
        rail: [Math.round(rail.left), Math.round(rail.top + scrollY), Math.round(rail.width), Math.round(rail.height)], sideways: document.documentElement.scrollWidth > innerWidth + 1 }; })()`);
    const shot = async (name, clip) => { const { data } = await S("Page.captureScreenshot", { format: "png", ...(clip ? { clip, captureBeyondViewport: true } : {}) }); writeFileSync(join(OUT, name), Buffer.from(data, "base64")); };
    await shot(`rail-${w}.png`, { x: 0, y: Math.max(0, state.rail[1] - 8), width: w, height: state.rail[3] + 16, scale: 2 });
    await shot(`house-${w}.png`);
    facts.frames.push({ width: w, touch, ...state, hoverNoneAtCapture: await js(`matchMedia("(hover: none)").matches`) });
    await send("Target.closeTarget", { targetId }).catch(() => {});
  }
} finally {
  try { ws.close(); } catch {} try { process.kill(-child.pid, "SIGKILL"); } catch {} server.close(); rmSync(profile, { recursive: true, force: true });
  writeFileSync(join(OUT, "facts.json"), JSON.stringify(facts, null, 2));
  console.log(JSON.stringify(facts.frames));
}
