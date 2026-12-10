// POS-1511 pictures: The Mail's letter-thread cards, BEFORE and AFTER, at 1440 and 390 (scratch).
//   node mail-pictures.mjs <dist-town> <out dir> <code sha>
// Serves <dist-town> (that commit's own `npm run build`, from the tree's committed town data) on 127.0.0.1 in headless Chrome. Nothing leaves
// the local server: every request off it is refused, and the page's live reads (/api/...) are answered 404, so the build's own figures stand.
// No input is needed: the cards are static. Each page is loaded, its images and fonts waited for, the list scrolled to its first card, and the
// whole visible viewport captured. facts.json records, per frame, the first cards' meta lines (text, mentions, links and focus stops inside each
// card) and the layout (grid columns, any card or page wider than its box).
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { homedir, tmpdir } from "node:os";
import { extname, join, normalize, sep } from "node:path";
const [DIST, OUT, CODE] = process.argv.slice(2);
if (!DIST || !OUT || !CODE) throw new Error("usage: <dist-town> <out dir> <code sha>");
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
const profile = mkdtempSync(join(tmpdir(), "pos1511-profile-"));
const child = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"], detached: true });
const wsUrl = await new Promise((ok, no) => { let buf = ""; const t = setTimeout(() => no(new Error("no DevTools url")), 20000); child.stderr.on("data", (d) => { buf += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf); if (m) { clearTimeout(t); ok(m[1]); } }); });
const ws = new WebSocket(wsUrl); await new Promise((ok) => { ws.onopen = ok; });
let id = 0; const pending = new Map(), listeners = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else listeners.forEach((l) => l(m)); };
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++id; pending.set(i, (m) => (m.error ? no(new Error(method + ": " + m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });

const facts = { dist: DIST, code: CODE, data: "the tree's committed town data (src/data/postmark), as the build reads it", frames: [] };
const STATE = `(() => {
  const list = document.querySelector("[data-thread-list]");
  const cards = [...document.querySelectorAll("[data-thread-list] .pm-thread-card")];
  const cs = list ? getComputedStyle(list) : null;
  return {
    cards: cards.length,
    columns: cs ? cs.gridTemplateColumns.split(" ").length : null,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cardsOverflowing: cards.filter((c) => c.scrollWidth > c.clientWidth + 1 || [...c.querySelectorAll(".t-meta")].some((m) => m.scrollWidth > m.clientWidth + 1)).length,
    innerLinksOrStops: cards.reduce((n, c) => n + c.querySelectorAll("a, button, [tabindex], input, select, textarea").length, 0),
    mentions: cards.reduce((n, c) => n + c.querySelectorAll(".t-meta .rm").length, 0),
    first: cards.slice(0, 6).map((c) => ({ href: c.getAttribute("href"), meta: c.querySelector(".t-meta")?.textContent.replace(/\\s+/g, " ").trim(),
      mentions: [...c.querySelectorAll(".t-meta .rm")].map((m) => ({ handle: m.dataset.rm, name: m.querySelector(".rm-name")?.textContent, cls: m.className, ink: getComputedStyle(m).color })) })),
  };
})()`;

async function run(path, width, name) {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const S = (m, p) => send(m, p, sessionId);
  await S("Page.enable"); await S("Runtime.enable");
  await S("Emulation.setDeviceMetricsOverride", { width, height: width < 600 ? 844 : 1000, deviceScaleFactor: 1, mobile: width < 600 });
  await S("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });
  listeners.push((m) => {
    if (m.sessionId !== sessionId || m.method !== "Fetch.requestPaused") return;
    const { requestId, request } = m.params;
    const u = new URL(request.url);
    if (u.origin === base && u.pathname.startsWith("/api/")) return S("Fetch.fulfillRequest", { requestId, responseCode: 404, responseHeaders: [{ name: "content-type", value: "application/json" }], body: Buffer.from("{}").toString("base64") }).catch(() => {});
    (u.origin === base ? S("Fetch.continueRequest", { requestId }) : S("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" })).catch(() => {});
  });
  const loaded = new Promise((ok) => listeners.push((m) => { if (m.sessionId === sessionId && m.method === "Page.loadEventFired") ok(); }));
  await S("Page.navigate", { url: base + path });
  await Promise.race([loaded, new Promise((r) => setTimeout(r, 30000))]);
  const js = async (e) => (await S("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.value;
  await js(`document.fonts.ready.then(() => true)`);
  await js(`(() => { const l = document.querySelector("[data-thread-list]"); l.scrollIntoView({ block: "start", behavior: "instant" }); scrollBy({ top: -${width < 600 ? 60 : 90}, behavior: "instant" }); return true; })()`);
  await js(`Promise.all([...document.querySelectorAll("[data-thread-list] img")].map((i) => i.complete ? 1 : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 8000); }))).then(() => true)`);
  await new Promise((r) => setTimeout(r, 800));
  const state = await js(STATE);
  const { data } = await S("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(OUT, name), Buffer.from(data, "base64"));
  facts.frames.push({ name, page: path, width, input: "none (static cards); scrolled to the list", state });
  await send("Target.closeTarget", { targetId }).catch(() => {});
}
try {
  for (const w of [1440, 390]) await run("/mail/", w, `mail-cards-${w}.png`);
  for (const w of [1440, 390]) await run("/mail/office/", w, `mail-office-cards-${w}.png`);
}
finally {
  try { ws.close(); } catch {} try { process.kill(-child.pid, "SIGKILL"); } catch {} server.close(); rmSync(profile, { recursive: true, force: true });
  writeFileSync(join(OUT, "facts.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts.frames.map((f) => ({ n: f.name, cards: f.state.cards, cols: f.state.columns, mentions: f.state.mentions, inner: f.state.innerLinksOrStops, over: [f.state.pageOverflow, f.state.cardsOverflowing], meta0: f.state.first[0]?.meta })), null, 1));
}
