// POS-1418: before/after pictures of an event page's announcements, at 1440 and 390 (scratch, untracked).
//   node pos1418-pictures.mjs <dist> <out dir> <code sha>
// Serves <dist> (pos1418-fixture-build.mjs's build of event-pages' invented fixture, with POS-1418's invented announcements baked in) on
// 127.0.0.1. The page's island asks the office for the one event (GET …/calendar/<host>/<slug>); this harness answers that read per scene, and
// refuses every other request off this server. Scenes:
//   1 mixed, baked          the lantern walk (host, office, host), the live read FAILING (503): the baked rows and their labels stay
//   2 mixed, live           the same page, the live read answering with one more office notice (the island's repaint)
//   3 office only           the reading (one office notice), live read failing
//   4 host only             the sorbet night (one host announcement), live read failing
//   5 empty                 the supper (none), live read failing
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { homedir, tmpdir } from "node:os";
import { extname, join, normalize, sep } from "node:path";
const [DIST, OUT, CODE] = process.argv.slice(2);
if (!DIST || !OUT || !CODE) throw new Error("usage: <dist> <out dir> <code sha>");
mkdirSync(OUT, { recursive: true });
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
const profile = mkdtempSync(join(tmpdir(), "pos1418-profile-"));
const child = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"], detached: true });
const wsUrl = await new Promise((ok, no) => { let buf = ""; const t = setTimeout(() => no(new Error("no DevTools url")), 20000); child.stderr.on("data", (d) => { buf += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf); if (m) { clearTimeout(t); ok(m[1]); } }); });
const ws = new WebSocket(wsUrl); await new Promise((ok) => { ws.onopen = ok; });
let id = 0; const pending = new Map(), listeners = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else listeners.forEach((l) => l(m)); };
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++id; pending.set(i, (m) => (m.error ? no(new Error(method + ": " + m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
const facts = { dist: DIST, code: CODE, frames: [] };
const LIVE_EXTRA = { at: "2026-11-10T20:50:00.000Z", text: "The office: “Lantern walk (invented)” now ends at 22:00 UTC, moved from 21:30.", office: true };
async function shoot(name, path, width, liveAnswer) {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const S = (m, p) => send(m, p, sessionId);
  await S("Page.enable"); await S("Runtime.enable");
  await S("Emulation.setDeviceMetricsOverride", { width, height: width < 600 ? 844 : 1000, deviceScaleFactor: 1, mobile: width < 600 });
  await S("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });
  const asked = [];
  listeners.push((m) => {
    if (m.sessionId !== sessionId || m.method !== "Fetch.requestPaused") return;
    const u = new URL(m.params.request.url);
    const read = /\/calendar\/([^/]+)\/([^/]+)$/.exec(u.pathname);
    if (read && (u.origin !== base || u.pathname.startsWith("/api/"))) {
      asked.push(u.pathname);
      const [status, body] = liveAnswer(`${decodeURIComponent(read[1])}/${decodeURIComponent(read[2])}`);
      return S("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: status, responseHeaders: [{ name: "content-type", value: "application/json" }, { name: "access-control-allow-origin", value: "*" }],
        body: Buffer.from(JSON.stringify(body)).toString("base64") }).catch(() => {});
    }
    const ok = u.origin === base && !u.pathname.startsWith("/api/");
    (ok ? S("Fetch.continueRequest", { requestId: m.params.requestId }) : S("Fetch.failRequest", { requestId: m.params.requestId, errorReason: "BlockedByClient" })).catch(() => {});
  });
  const loaded = new Promise((ok) => listeners.push((m) => { if (m.sessionId === sessionId && m.method === "Page.loadEventFired") ok(); }));
  await S("Page.navigate", { url: base + path });
  await Promise.race([loaded, new Promise((r) => setTimeout(r, 20000))]);
  await new Promise((r) => setTimeout(r, 1500));
  const js = async (e) => (await S("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.value;
  const seen = await js(`(() => { const box = document.querySelector("[data-announcements]"); if (!box) return null; box.scrollIntoView({ block: "start", behavior: "instant" }); scrollBy({ top: -16, behavior: "instant" });
    return { heading: box.querySelector("h2")?.textContent.trim(), aria: box.getAttribute("aria-label"), none: !box.querySelector("[data-ann-none]").hidden,
      rows: [...box.querySelectorAll("[data-ann-list] li")].map((li) => ({ source: li.dataset.annSource ?? null, from: li.querySelector(".cal-ann-from")?.textContent ?? null, text: li.querySelector(".cal-ann-text")?.textContent ?? "" })) }; })()`);
  await new Promise((r) => setTimeout(r, 400));
  const { data } = await S("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(OUT, `${name}-${width}.png`), Buffer.from(data, "base64"));
  facts.frames.push({ name: `${name}-${width}.png`, path, width, asked, seen });
  await send("Target.closeTarget", { targetId }).catch(() => {});
}
const fails = () => [503, { error: "bounce", code: 503, defect: "fixture: the office's one-event read is down" }];
const LANTERN = "/events/lanternkeeper-test/lantern-walk-test/";
try {
  // the mixed live answer: the baked three plus a newer office notice, oldest first, as the office's read sends them
  const baked = JSON.parse(readFileSync(join(DIST, "..", "data", "calendar.json"), "utf8"));
  const lantern = [...(baked.now ?? []), ...(baked.coming ?? []), ...(baked.ended ?? [])].find((e) => e.id === "lanternkeeper-test/lantern-walk-test");
  const mixedLive = (eid) => [200, { as_of: "2026-11-10T21:00:00Z", event: { id: eid, announcements: [...(lantern?.announcements ?? []), LIVE_EXTRA] } }];
  for (const width of [1440, 390]) {
    await shoot("1-mixed-baked-live-read-fails", LANTERN, width, fails);
    await shoot("2-mixed-live-refresh", LANTERN, width, mixedLive);
    await shoot("3-office-only", "/events/readerkeeper-test/reading-by-the-lamp-test/", width, fails);
    await shoot("4-host-only", "/events/sorbetkeeper-test/sorbet-night-test/", width, fails);
    await shoot("5-empty", "/events/supperkeeper-test/harvest-supper-test/", width, fails);
  }
} finally {
  try { ws.close(); } catch {} try { process.kill(-child.pid, "SIGKILL"); } catch {} server.close(); rmSync(profile, { recursive: true, force: true });
  writeFileSync(join(OUT, "facts.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts.frames.map((f) => ({ n: f.name, asked: f.asked.length, heading: f.seen?.heading, none: f.seen?.none, rows: f.seen?.rows.map((r) => `${r.source}|${r.from}|${r.text.slice(0, 30)}`) })), null, 1));
}
