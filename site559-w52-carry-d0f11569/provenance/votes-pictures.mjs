// POS-1505 pictures: /votes/'s stake form when the office answers a confirm "landed, not recorded", BEFORE and AFTER, at 1440 and 390 (scratch).
//   node votes-pictures.mjs <dist-town> <out dir> <code sha>
// Serves <dist-town> (that commit's own `npm run build`) on 127.0.0.1 in headless Chrome. The INVENTED office answers in the browser's own
// requests, as test/ballot-box-browser.test.mjs's stand-in does, and nothing else leaves the local server:
//   GET  /api/votes             one staking ballot, "hearth-names" (invented choices), in the office's shape
//   GET  /api/me                an invented household with one resident, rei
//   POST /api/household         a preview: the office's preview answer; the CONFIRM: the office's landed-unrecorded answer (ballots-store.mjs
//                               § stakeLandedUnrecorded, pinned at b8a3e5bb: the moved fields without act_id or choice, plus commit,
//                               recorded: false, landed: true, unrecorded and note), wrapped as the household door answers
//   GET  /api/votes/hearth-names  the standing read (unused unless a page asks)
// The signed-in reader is an invented token in the browser's storage. No resident, office or real sign-in is involved.
// INPUT: the stamps box is focused by a real mouse press and filled with CDP Input.insertText (after selecting its old text with a
// triple-click); "Preview" and "Confirm" are real mouse presses (CDP Input.dispatchMouseEvent) at their centres, each checked to be the element
// under that point. The resident and choice selects keep their first options (rei; the ballot's first choice).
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
const profile = mkdtempSync(join(tmpdir(), "pos1505-profile-"));
const child = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"], detached: true });
const wsUrl = await new Promise((ok, no) => { let buf = ""; const t = setTimeout(() => no(new Error("no DevTools url")), 20000); child.stderr.on("data", (d) => { buf += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf); if (m) { clearTimeout(t); ok(m[1]); } }); });
const ws = new WebSocket(wsUrl); await new Promise((ok) => { ws.onopen = ok; });
let id = 0; const pending = new Map(), listeners = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else listeners.forEach((l) => l(m)); };
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++id; pending.set(i, (m) => (m.error ? no(new Error(method + ": " + m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });

const COMMIT = "c0ffee1505abcdef0123456789abcdef01234567";
const BALLOT = { topic: "hearth-names", status: "staking", title: "Name the Hearth (invented)", cap_per_household_per_candidate: 20, window: "invented window words",
  candidates: [{ candidate: "Emberlight", staked: 14 }, { candidate: "Kettle Song", staked: 0 }, { candidate: "The Long Table", staked: 31 }] };
const preview = (a) => ({ result: { preview: true, handle: a.from, candidate: a.candidate, requested: a.stamps, applied: a.stamps, clipped: false,
  household_headroom_before: 11, household_headroom_after: 11 - a.stamps, balance_before: 15, balance_after: 15 - a.stamps, vote_minted: false } });
const landed = (a) => ({ did: "stake-vote", result: { handle: a.from, requested: a.stamps, applied: a.stamps, clipped: false, household_headroom_before: 11,
  household_headroom_after: 11 - a.stamps, balance_before: 15, balance_after: 15 - a.stamps, vote_minted: false, commit: COMMIT, recorded: false, landed: true,
  unrecorded: { code: "landed-unrecorded", commit: COMMIT, defect: "the stake landed in the town's ledger, and the office's record did not take its vote or its ledger lines",
    hint: "do NOT stake it again: the ledger holds it; the backfill records the vote (node tools/ballots-backfill.mjs --check names it until then)" },
  note: `the stake landed in the town's ledger at ${COMMIT}; the office has not recorded its vote yet. Do not stake it again.` } });
const facts = { dist: DIST, code: CODE, office: "invented, in-browser (this script)", frames: [] };
const OUTSTATE = `(() => { const o = document.querySelector(".bs-out"); const c = document.querySelector(".bs-confirm"); const k = document.querySelector(".bs-check");
  return { out: o ? { cls: o.className, title: o.querySelector(".bs-title")?.textContent ?? null, lines: [...o.querySelectorAll(".bs-line")].map((l) => l.textContent) } : null,
    confirmShown: !!c && !c.hidden, checkShown: !!k && !k.hidden }; })()`;

async function run(width) {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const S = (m, p) => send(m, p, sessionId);
  await S("Page.enable"); await S("Runtime.enable");
  await S("Emulation.setDeviceMetricsOverride", { width, height: width < 600 ? 844 : 1000, deviceScaleFactor: 1, mobile: width < 600 });
  await S("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.clear(); localStorage.setItem("pm.office.base", "/api"); localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "invented-pos1505-token", obtained: Date.now(), expires_in: 3600 })); } catch {}` });
  await S("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });
  const asked = [];
  listeners.push((m) => {
    if (m.sessionId !== sessionId || m.method !== "Fetch.requestPaused") return;
    const { requestId, request } = m.params;
    const u = new URL(request.url);
    const reply = (status, body) => S("Fetch.fulfillRequest", { requestId, responseCode: status, responseHeaders: [{ name: "content-type", value: "application/json" }, { name: "cache-control", value: "no-store" }],
      body: Buffer.from(JSON.stringify(body)).toString("base64") }).catch(() => {});
    if (u.origin === base && u.pathname.startsWith("/api/")) {
      const body = request.postData ? JSON.parse(request.postData) : null;
      asked.push({ method: request.method, path: u.pathname, ...(body ? { body } : {}) });
      if (request.method === "GET" && u.pathname === "/api/votes") return reply(200, { topics: [BALLOT], note: "stakes are escrow (invented)" });
      if (request.method === "GET" && u.pathname === "/api/me") return reply(200, { handles: ["rei"], household: "hh:rei-house" });
      if (request.method === "GET" && u.pathname === "/api/votes/hearth-names") return reply(200, { candidates: BALLOT.candidates, your_household: { headroom: { Emberlight: 11 } } });
      if (request.method === "POST" && u.pathname === "/api/household" && body?.do === "stake-vote") return reply(200, body.args?.preview ? preview(body.args) : landed(body.args));
      return reply(404, { error: "bounce", code: 404, defect: "invented office: not part of these pictures" });
    }
    (u.origin === base ? S("Fetch.continueRequest", { requestId }) : S("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" })).catch(() => {});
  });
  const loaded = new Promise((ok) => listeners.push((m) => { if (m.sessionId === sessionId && m.method === "Page.loadEventFired") ok(); }));
  await S("Page.navigate", { url: `${base}/votes/` });
  await Promise.race([loaded, new Promise((r) => setTimeout(r, 20000))]);
  const js = async (e) => (await S("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.value;
  const until = async (e, what, ms = 15000) => { const end = Date.now() + ms; while (!(await js(e))) { if (Date.now() > end) throw new Error(`${width}: timed out waiting for ${what}`); await new Promise((r) => setTimeout(r, 80)); } };
  const centre = async (sel) => {
    const c = await js(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return null; b.scrollIntoView({ block: "center", behavior: "instant" }); const r = b.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const hit = document.elementFromPoint(x, y); return { x, y, hit: !!hit && (hit === b || b.contains(hit)) }; })()`);
    if (!c?.hit) throw new Error(`${width}: ${sel} is not under its own centre`);
    return c;
  };
  const press = async (sel, clickCount = 1) => { const c = await centre(sel); for (const type of ["mousePressed", "mouseReleased"]) await S("Input.dispatchMouseEvent", { type, x: c.x, y: c.y, button: "left", clickCount }); };
  await until(`(() => { const f = document.querySelector(".bs-form"); return !!f && !f.hidden && f.querySelector("select[name=from]")?.value === "rei"; })()`, "the signed-in stake form");
  await press(".bs-form input[name=stamps]", 3);
  await S("Input.insertText", { text: "2" });
  await press(".bs-form button[type=submit]");
  await until(`!document.querySelector(".bs-confirm").hidden`, "the preview, and the confirm offered");
  await press(".bs-confirm");
  await until(`(() => { const o = document.querySelector(".bs-out"); return !!o && !/pending/.test(o.className) && /staked|landed|zero/.test(o.className); })()`, "the confirm's answer");
  await js(`(() => { const s = document.querySelector(".bs"); s.scrollIntoView({ block: "start", behavior: "instant" }); scrollBy({ top: -${width < 600 ? 120 : 200}, behavior: "instant" }); return true; })()`);
  await new Promise((r) => setTimeout(r, 600));
  const { data } = await S("Page.captureScreenshot", { format: "png" });
  const file = `votes-confirm-landed-${width}.png`;
  writeFileSync(join(OUT, file), Buffer.from(data, "base64"));
  facts.frames.push({ name: file, page: "/votes/", width, input: "mouse: triple-click the stamps box, Input.insertText '2'; mouse: Preview; mouse: Confirm", state: await js(OUTSTATE), asked: [...asked] });
  await send("Target.closeTarget", { targetId }).catch(() => {});
}
try { for (const w of [1440, 390]) await run(w); }
finally {
  try { ws.close(); } catch {} try { process.kill(-child.pid, "SIGKILL"); } catch {} server.close(); rmSync(profile, { recursive: true, force: true });
  writeFileSync(join(OUT, "facts.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts.frames.map((f) => ({ n: f.name, s: f.state, posts: f.asked.filter((a) => a.method === "POST").map((a) => a.body.args.preview ? "preview" : "confirm") })), null, 1));
}
