// UI-64 (the main hotfix): the signed-in newcomer at /join/move-in/, on a local build, before and after (scratch, untracked).
// The office is a stand-in answering with the PROD office's own shapes (test/fixtures/office-join-replies.json § visitorBareV1W48, declareCardW48:
// office release/2026-w48.16, DERIVED FROM SOURCE, NOT RECORDED). Signed in = an INVENTED token in localStorage. /api/mcp and /api/me are answered
// here; every other /api/ and every off-site request is refused. The card read can be made to fail as the office can fail it.
// Borrows findChrome/serveDist/launch from #536's join browser test (a copy at /var/tmp/ui55/ui64/w49-join-browser.mjs).
//   node ui64-proof.mjs <tree> <out dir> <label>      → <out dir>/<label>/*.png and facts.json
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const [TREE, OUT, LABEL] = process.argv.slice(2);
if (!TREE || !OUT || !LABEL) throw new Error("usage: <tree> <out dir> <label>");
const src = readFileSync("/var/tmp/ui55/ui64/w49-join-browser.mjs", "utf8").split("\n");
const head = src.slice(39, 46).join("\n");
const helpers = src.slice(47, 111).join("\n").replace('fileURLToPath(new URL("..", import.meta.url))', JSON.stringify(TREE.endsWith("/") ? TREE : TREE + "/"));
writeFileSync("/var/tmp/ui55/ui64/ui64-proof-gen.mjs", `${head}\n${helpers}\nexport { findChrome, serveDist, launch };\n`);
const { findChrome, serveDist, launch } = await import("/var/tmp/ui55/ui64/ui64-proof-gen.mjs?" + Date.now());
// the fixture as committed on the hotfix branch (the same file in both builds' proof)
const REPLIES = JSON.parse(readFileSync("/var/tmp/ui55/ui64/office-join-replies.dbe30fad.json", "utf8"));   // git show dbe30fad:test/fixtures/office-join-replies.json
const BARE = REPLIES.visitorBareV1W48, CARD = REPLIES.declareCardW48;
const dir = join(OUT, LABEL);
mkdirSync(dir, { recursive: true });

const server = await serveDist();
const base = `http://127.0.0.1:${server.address().port}`;
const b = await launch(findChrome());
const facts = { label: LABEL, tree: TREE, office: "stand-in, prod shapes (visitorBareV1W48, declareCardW48), NOT RECORDED", runs: [] };
const TOKEN = `localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "invented-ui64", obtained: Date.now(), expires_in: 3600 }));`;

async function run(mode, width, shoot) {
  const height = width < 600 ? 844 : 900;
  const { targetId } = await b.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await b.send("Target.attachToTarget", { targetId, flatten: true });
  const S = (m, p) => b.send(m, p, sessionId);
  const asked = [], faults = [];
  try {
    await S("Page.enable"); await S("Runtime.enable");
    b.listeners.push((m) => {
      if (m.sessionId !== sessionId) return;
      if (m.method === "Runtime.exceptionThrown") faults.push(m.params.exceptionDetails?.exception?.description?.split("\n")[0] ?? m.params.exceptionDetails?.text);
    });
    await S("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    await S("Page.addScriptToEvaluateOnNewDocument", { source: `if (location.origin === ${JSON.stringify(base)} && !sessionStorage.getItem("ui64.seeded")) { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("ui64.seeded", "1"); ${TOKEN} }` });
    await S("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });
    b.listeners.push((m) => {
      if (m.sessionId !== sessionId || m.method !== "Fetch.requestPaused") return;
      const { requestId, request } = m.params;
      const u = new URL(request.url);
      const reply = (status, json) => S("Fetch.fulfillRequest", { requestId, responseCode: status, responseHeaders: [{ name: "content-type", value: "application/json" }, { name: "cache-control", value: "no-store" }],
        body: Buffer.from(json == null ? "" : JSON.stringify(json)).toString("base64") }).catch(() => {});
      const local = u.origin === base;
      if (local && u.pathname === "/api/mcp" && request.method === "POST") {
        const msg = JSON.parse(request.postData || "{}");
        const a = msg.params?.arguments ?? {};
        asked.push(msg.method === "tools/call" ? `${msg.params.name} ${JSON.stringify(a)}` : msg.method);
        if (msg.method === "initialize") return reply(200, { jsonrpc: "2.0", id: msg.id, result: { protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "fixture-office", version: "0" } } });
        if (msg.method !== "tools/call") return msg.id == null ? reply(202, null) : reply(200, { jsonrpc: "2.0", id: msg.id, result: {} });
        const text = (v) => reply(200, { jsonrpc: "2.0", id: msg.id, result: { content: [{ type: "text", text: JSON.stringify(v) }] } });
        if (a.read_shape === "v1") return text(BARE);
        if (a.read === "declare") {
          if (mode === "unreachable") return S("Fetch.failRequest", { requestId, errorReason: "ConnectionRefused" }).catch(() => {});
          if (mode === "signin") return reply(401, { error: "bounce", code: 401, defect: "fixture: this key is no longer accepted", refused: true });
          if (mode === "defect") return reply(200, { jsonrpc: "2.0", id: msg.id, result: { isError: true, content: [{ type: "text", text: JSON.stringify({ error: "bounce", code: 503, defect: "fixture: the card desk is closed for a moment", hint: "try again shortly" }) }] } });
          return text(CARD);
        }
        return text({ defect: "fixture: not asked for" });
      }
      if (local && u.pathname === "/api/me" && request.method === "GET") { asked.push("GET /api/me"); return reply(200, { handles: [], households: {} }); }
      if (local && !u.pathname.startsWith("/api/")) return S("Fetch.continueRequest", { requestId }).catch(() => {});
      asked.push(`refused ${request.method} ${local ? "" : u.origin}${u.pathname}`);
      return S("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" }).catch(() => {});
    });
    await S("Page.navigate", { url: base + "/join/move-in/" });
    const js = async (e) => { const r = await S("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }); return r.exceptionDetails ? null : r.result.value; };
    const STATE = `(() => { const shown = (q) => { const e = document.querySelector(q); return e && !e.hidden && e.getClientRects().length > 0; };
      const gates = ["signedout", "asking", "act", "noact", "doorshut", "reply"].filter((g) => shown("[data-gate-" + g + "]"));
      const host = document.querySelector("[data-form-host]");
      const names = host ? [...host.querySelectorAll("[data-field]")].map((e) => e.getAttribute("data-field")) : [];
      const words = (q) => { const e = document.querySelector(q); return e && !e.hidden ? e.innerText.replace(/\\s+/g, " ").trim().slice(0, 400) : null; };
      return { gates, fields: names, noact: words("[data-gate-noact]"), doorshut: words("[data-gate-doorshut]"), signedout: words("[data-gate-signedout]") }; })()`;
    let st = null;
    for (let i = 0; i < 150; i++) { st = await js(STATE); if (st && st.gates.length && !(st.gates.length === 1 && st.gates[0] === "asking")) break; await new Promise((r) => setTimeout(r, 100)); }
    await new Promise((r) => setTimeout(r, 600));
    st = await js(STATE);
    const name = `${mode}-${width}.png`;
    if (shoot) {
      const top = await js(`(() => { const g = ["act", "noact", "doorshut", "signedout"].map((k) => document.querySelector("[data-gate-" + k + "]")).find((e) => e && !e.hidden && e.getClientRects().length);
        if (!g) return 0; const y = g.getBoundingClientRect().top + scrollY - 24; scrollTo(0, Math.max(0, y)); return Math.max(0, y); })()`);
      await new Promise((r) => setTimeout(r, 300));
      const { data } = await S("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
      writeFileSync(join(dir, name), Buffer.from(data, "base64"));
      facts.runs.push({ mode, width, height, shot: name, scrolledTo: top, ...st, asked, faults });
      // the form itself: Start, then the first box the card asks for
      if (st.gates.includes("act")) {
        await js(`document.querySelector("[data-jf-next]").click(), true`);
        await new Promise((r) => setTimeout(r, 500));
        const box = await js(`(() => { const f = [...document.querySelectorAll("[data-form-host] [data-field]")].find((e) => e.getClientRects().length > 0); return f ? f.getAttribute("data-field") : null; })()`);
        const { data: d2 } = await S("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
        writeFileSync(join(dir, `${mode}-first-box-${width}.png`), Buffer.from(d2, "base64"));
        facts.runs.push({ mode, width, height, shot: `${mode}-first-box-${width}.png`, after: "Start clicked", shownBox: box, hash: await js("location.hash") });
      }
    } else facts.runs.push({ mode, width, height, ...st, asked, faults });
    return st;
  } finally { await b.send("Target.closeTarget", { targetId }).catch(() => {}); }
}
try {
  for (const width of [390, 1440]) await run("ok", width, true);
  for (const mode of ["unreachable", "signin", "defect"]) for (const width of [390, 1440]) await run(mode, width, width === 390);
} finally {
  b.close(); server.close();
  writeFileSync(join(dir, "facts.json"), JSON.stringify(facts, null, 1));
  for (const r of facts.runs) console.log(JSON.stringify({ mode: r.mode, width: r.width, gates: r.gates, fields: r.fields, noact: r.noact?.slice(0, 90), doorshut: r.doorshut?.slice(0, 120), signedout: r.signedout?.slice(0, 120), faults: r.faults, refused: r.asked?.filter((a) => a.startsWith("refused")).length, shownBox: r.shownBox }));
}
