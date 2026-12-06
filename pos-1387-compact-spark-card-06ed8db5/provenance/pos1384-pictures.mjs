// POS-1384: before/after pictures for the three hotfix carriers, from one LOCAL build (scratch, untracked).
//   node pos1384-pictures.mjs <tree> <out dir> [pictured-spark-id unpictured-spark-id]
// Serves <tree>/dist-town as built from the committed snapshot data; every /api/ read is refused (the pages show their static, as-built state) and only
// the town's public media door (media.postmark.town) is let through, so the pictures are of the built pages and nothing live. 1440 and 390 for each scene:
//   1 pixel tokens  : the Bulletin's Meeps roster (the deciding scene), the quay's row, and Iris's profile panel (#illuminator, portrait-first)
//   2 compact card  : /sparks/, at its first unpictured card, with a pictured one in the same frame where the row has one
//   3 share picture : a pictured and an unpictured Spark page, with the built og:image / twitter:card / twitter:image read from the HTML
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { homedir, tmpdir } from "node:os";
import { extname, join, normalize, sep } from "node:path";
const [TREE, OUT, PIC_ID, PLAIN_ID] = process.argv.slice(2);
if (!TREE || !OUT) throw new Error("usage: <tree> <out dir> [pictured-id unpictured-id]");
// PICS_DIST: another built dist to serve (the Spark scenes use event-pages' invented fixture build); PICS_SCENES: which scenes to shoot ("1", "23", "123")
const DIST = process.env.PICS_DIST || join(TREE, "dist-town");
const SCENES = process.env.PICS_SCENES || "123";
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
const chrome = [process.env.CHROME_BIN, ...["google-chrome-stable", "google-chrome", "chromium", "chromium-browser"].map((n) => { const r = spawnSync("sh", ["-c", `command -v ${n}`], { encoding: "utf8" }); return r.status === 0 ? r.stdout.trim() : null; })].filter(Boolean)[0]
  ?? (() => { try { const c = join(homedir(), ".cache", "ms-playwright"); for (const d of readdirSync(c).filter((n) => n.startsWith("chromium-")).sort().reverse()) { const b = join(c, d, "chrome-linux64", "chrome"); if (existsSync(b)) return b; } } catch {} return null; })();
const profile = mkdtempSync(join(tmpdir(), "pos1384-profile-"));
const child = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"], detached: true });
const wsUrl = await new Promise((ok, no) => { let buf = ""; const t = setTimeout(() => no(new Error("no DevTools url")), 20000); child.stderr.on("data", (d) => { buf += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf); if (m) { clearTimeout(t); ok(m[1]); } }); });
const ws = new WebSocket(wsUrl); await new Promise((ok) => { ws.onopen = ok; });
let id = 0; const pending = new Map(), listeners = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else listeners.forEach((l) => l(m)); };
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++id; pending.set(i, (m) => (m.error ? no(new Error(method + ": " + m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
const facts = { tree: TREE, dist: DIST, frames: [], previews: [] };
const STAND_IN = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900"><rect width="1200" height="900" fill="#c9774a"/><circle cx="600" cy="470" r="250" fill="#f1d39b"/><path d="M600 470 L850 470 A250 250 0 0 0 777 293 Z" fill="#8a3b22"/><text x="600" y="110" font-family="sans-serif" font-size="54" text-anchor="middle" fill="#fff">invented fixture picture (stand-in)</text></svg>`;
async function page(path, width) {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const S = (m, p) => send(m, p, sessionId);
  await S("Page.enable"); await S("Runtime.enable");
  await S("Emulation.setDeviceMetricsOverride", { width, height: width < 600 ? 844 : 1000, deviceScaleFactor: 1, mobile: width < 600 });
  await S("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });
  const l = (m) => { if (m.sessionId !== sessionId || m.method !== "Fetch.requestPaused") return; const u = new URL(m.params.request.url);
    // event-pages' invented fixture pictures a Spark at an invented media hash that does not exist; the harness answers THAT address only with an
    // invented, labelled stand-in so the pictured tile has something to draw (pictures only; the built tags still name the fixture's own address)
    if (u.hostname === "media.postmark.town" && /^\/media\/[a-z0-9-]+-test\/a{64}\.jpg$/.test(u.pathname)) { facts.standIns = [...new Set([...(facts.standIns ?? []), u.href])];
      return S("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "image/svg+xml" }], body: Buffer.from(STAND_IN).toString("base64") }).catch(() => {}); }
    const ok = (u.origin === base && !u.pathname.startsWith("/api/")) || u.hostname === "media.postmark.town";
    (ok ? S("Fetch.continueRequest", { requestId: m.params.requestId }) : S("Fetch.failRequest", { requestId: m.params.requestId, errorReason: "BlockedByClient" })).catch(() => {}); };
  listeners.push(l);
  const loaded = new Promise((ok) => listeners.push((m) => { if (m.sessionId === sessionId && m.method === "Page.loadEventFired") ok(); }));
  await S("Page.navigate", { url: base + path });
  await Promise.race([loaded, new Promise((r) => setTimeout(r, 20000))]);
  await new Promise((r) => setTimeout(r, 1500));
  const js = async (e) => (await S("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.value;
  return { js, shot: async (name, info = {}) => { await new Promise((r) => setTimeout(r, 600)); const { data } = await S("Page.captureScreenshot", { format: "png" }); writeFileSync(join(OUT, name), Buffer.from(data, "base64")); facts.frames.push({ name, path, width, ...info }); },
    close: () => send("Target.closeTarget", { targetId }).catch(() => {}) };
}
const scrollTo = (sel, block = "start") => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: ${JSON.stringify(block)}, behavior: "instant" }); ${block === "start" ? 'scrollBy({ top: -16, behavior: "instant" });' : ""} return true; })()`;
try {
  let picId = PIC_ID ?? null, plainId = PLAIN_ID ?? null;
  for (const width of [1440, 390]) {
    let p;
    if (SCENES.includes("1")) {
    // 1 · pixel tokens
    p = await page("/bulletin/", width);
    const found = await p.js(scrollTo('[data-pinned="meeps"]'));
    await p.shot(`1-bulletin-meeps-${width}.png`, { found, roster: await p.js(`[...document.querySelectorAll('[data-pinned="meeps"] .roster-title, [data-pinned="meeps"] .roster-sig, [data-pinned="meeps"] .roster img')].map((e) => e.getAttribute("alt") || e.textContent.trim()).filter(Boolean).slice(0, 24)`) });
    await p.close();
    p = await page("/meeps/", width);
    await p.js(scrollTo(".cq-row"));
    await p.shot(`1-quay-row-${width}.png`, { faces: await p.js(`[...document.querySelectorAll(".cq-b")].map((b) => b.dataset.meep + ":" + b.dataset.face)`) });
    await p.close();
    p = await page("/meeps/#illuminator", width);
    await p.js(scrollTo('.mq-panel[data-panel="illuminator"]'));
    await p.shot(`1-iris-panel-${width}.png`, { panelImg: await p.js(`(() => { const i = document.querySelector('.mq-panel[data-panel="illuminator"] img'); return i ? i.getAttribute("src") : null; })()`) });
    await p.close();
    }
    if (!SCENES.includes("2") && !SCENES.includes("3")) continue;
    // 2 · compact card
    p = await page("/sparks/", width);
    const cards = await p.js(`[...document.querySelectorAll(".spark-card[data-spark]")].map((c) => ({ id: c.dataset.spark, pic: c.classList.contains("has-picture"), compact: c.classList.contains("is-compact"),
      href: c.querySelector("a")?.getAttribute("href") ?? null, dates: !!c.querySelector("time, .spark-dates, [data-spark-dates]") }))`);
    if (!picId) picId = cards.find((c) => c.pic)?.id ?? null;
    if (!plainId) plainId = cards.find((c) => !c.pic)?.id ?? null;
    await p.js(scrollTo(`.spark-card[data-spark="${plainId}"]`, "center"));
    await p.shot(`2-sparks-gallery-unpictured-${width}.png`, { plainId, card: cards.find((c) => c.id === plainId) ?? null, counts: { pictured: cards.filter((c) => c.pic).length, unpictured: cards.filter((c) => !c.pic).length, compact: cards.filter((c) => c.compact).length } });
    await p.js(scrollTo(`.spark-card[data-spark="${picId}"]`, "center"));
    await p.shot(`2-sparks-gallery-pictured-${width}.png`, { picId, card: cards.find((c) => c.id === picId) ?? null });
    await p.close();
    // 3 · share picture: each page's own built tags
    for (const [kind, sid] of [["pictured", picId], ["unpictured", plainId]]) {
      if (!sid) continue;
      const path = `/sparks/${sid.split("/").map(encodeURIComponent).join("/")}/`;
      p = await page(path, width);
      const tags = await p.js(`Object.fromEntries(["og:image", "twitter:card", "twitter:image", "og:title"].map((k) => [k, document.querySelector('meta[property="' + k + '"], meta[name="' + k + '"]')?.getAttribute("content") ?? null]))`);
      await p.shot(`3-spark-${kind}-${width}.png`, { sid, tags });
      if (width === 1440) facts.previews.push({ kind, sid, path, tags });
      await p.close();
    }
  }
} finally {
  try { ws.close(); } catch {} try { process.kill(-child.pid, "SIGKILL"); } catch {} server.close(); rmSync(profile, { recursive: true, force: true });
  writeFileSync(join(OUT, "facts.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify({ previews: facts.previews, sparks: facts.frames.filter((f) => f.name.startsWith("2-")).map((f) => ({ name: f.name, card: f.card, counts: f.counts })), roster: facts.frames.find((f) => f.roster)?.roster, faces: facts.frames.find((f) => f.faces)?.faces }, null, 1));
}
