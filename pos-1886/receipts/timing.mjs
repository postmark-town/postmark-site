// POS-1886 timing read: the same built-site navigations on a base build and a head build (the same saved town inputs), through the shared launcher.
// For each case, N fresh tabs at 1440: the navigation entry's domContentLoadedEventEnd and loadEventEnd (ms from its start), and, after the
// page's own startup, where it stands (scrollY, the window card open or not). Ordinary navigation/read timing only; not a page-weight benchmark.
import http from "node:http";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";
const [tree, label, resident, out] = process.argv.slice(2);
const { findChrome, launch } = await import(join(tree, "test", "helpers", "chrome.mjs"));
const DIST = join(tree, "dist-town"), N = 7;
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent((req.url || "/").split("?")[0]); let file = normalize(join(DIST, p));
  if (!file.startsWith(DIST + sep) && file !== DIST) { res.writeHead(403); return res.end(); }
  try { if (statSync(file).isDirectory()) file = join(file, "index.html"); } catch {}
  if (!existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" }); res.end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;
const b = await launch(findChrome());
const results = {};
try {
  for (const [name, url, held] of [["own bare", `/residents/${resident}/`, [resident]], ["own #window", `/residents/${resident}/#window`, [resident]], ["signed-out bare", `/residents/${resident}/`, []]]) {
    const runs = [];
    for (let i = 0; i < N; i++) {
      const { targetId } = await b.send("Target.createTarget", { url: "about:blank" });
      const { sessionId } = await b.send("Target.attachToTarget", { targetId, flatten: true });
      const S = (m, p) => b.send(m, p, sessionId);
      const refuse = (m) => { if (m.sessionId === sessionId && m.method === "Fetch.requestPaused") S("Fetch.failRequest", { requestId: m.params.requestId, errorReason: "BlockedByClient" }).catch(() => {}); };
      b.listeners.push(refuse);
      try {
        await S("Page.enable"); await S("Runtime.enable");
        await S("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
        await S("Page.addScriptToEvaluateOnNewDocument", { source: `try { sessionStorage.setItem("pm.oauth.handles", ${JSON.stringify(JSON.stringify(held))}); } catch {}` });
        await S("Fetch.enable", { patterns: [{ urlPattern: "*/api/*", requestStage: "Request" }] });
        await S("Page.navigate", { url: base + url });
        const js = async (e) => (await S("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result?.value;
        for (const t0 = Date.now(); Date.now() - t0 < 15000;) { if (await js(`document.readyState === "complete"`)) break; await new Promise((r) => setTimeout(r, 50)); }
        await js("new Promise((r) => setTimeout(r, 700))");
        runs.push(await js(`(() => { const n = performance.getEntriesByType("navigation")[0]; const rest = [...document.querySelectorAll(".res-rest[data-member]")].find((e) => !e.hidden);
          return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), y: Math.round(scrollY), window: rest?.querySelector('[data-card-open="window"]')?.getAttribute("aria-expanded") === "true" }; })()`));
      } finally { b.listeners.splice(b.listeners.indexOf(refuse), 1); await b.send("Target.closeTarget", { targetId }).catch(() => {}); }
    }
    const med = (k) => { const v = runs.map((r) => r[k]).sort((x, y) => x - y); return v[Math.floor(v.length / 2)]; };
    results[name] = { url, runs: N, median_dcl_ms: med("dcl"), median_load_ms: med("load"), dcl: runs.map((r) => r.dcl), load: runs.map((r) => r.load), scrollY: [...new Set(runs.map((r) => r.y))], windowOpen: [...new Set(runs.map((r) => r.window))] };
  }
} finally { await b.close(); server.close(); }
const html = readFileSync(join(DIST, "residents", resident, "index.html"));
const line = JSON.stringify({ build: label, resident, page_bytes: html.length, results }, null, 1);
writeFileSync(out, line + "\n"); console.log(line);
