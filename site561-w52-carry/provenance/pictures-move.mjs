// SITE561 carry pictures (week 52): the host's section with the Move control, at 1440 and 390. Adapted from Facet's pictures-fix1.mjs
// (pictures/site559-w52-carry-d0f11569 at 55381eb4) for this Windows box (Chrome from CHROME_BIN, killed by taskkill) and for the move.
//   node pictures-move.mjs <dist> <out dir> <code sha> <before|after>
// Serves <dist> (fixture-build.mjs's build: event-pages' invented fixture, the roll plus the invented host readerkeeper-test) on 127.0.0.1 in
// headless Chrome. The INVENTED office answers in the browser's own requests, and nothing else leaves the local server:
//   GET  /api/me                                                  the host's household: one invented resident, readerkeeper-test
//   GET  /api/calendar/readerkeeper-test/reading-by-the-lamp-test  the one-event read: the baked reading (announced)
//   POST /api/household  do "host" with event:                    the FIRST move is HELD (the "moving" frame), then answered with an HTML 502
//                                                                 (a gateway's page, not the office's JSON); the SECOND gets a readable receipt
// The signed-in reader is an invented token in the browser's own storage. No resident, office or real sign-in is involved, nothing is written.
// INPUT, as labelled per frame in facts.json:
//   · "Move it": a REAL MOUSE press (CDP Input.dispatchMouseEvent) at the button's centre, after checking it is the element under that point;
//   · the new time: the datetime-local field's value SET BY SCRIPT (value + an "input" event), a week after the moment the run starts, at
//     the same clock time; a datetime-local field takes no reliable typed text over CDP. The press, not the value, is what sends.
// Scenes:
//   before  0-open          the host section open on the week-52 target (#584): no Move control
//   after   1-open          the host section open: the word to the guests, then "Or move it to another time" with its field prefilled with
//                           the event's own start, the hint (the office tells everyone who RSVPed), "Move it", then Cancel
//           11-moving       a new time set, mouse on Move it, the answer held: "asking the office to move this event as <host>…" (the mention)
//           12-move-unsure  the held answer lands as an HTML 502: unsure, "(502)" in the title, the move's own check-before-retry words
//           13-moved        mouse on Move it again, a readable receipt: "moved", the office's receipt, the coda (the office tells your guests)
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize, sep } from "node:path";
const [DIST, OUT, CODE, MODE] = process.argv.slice(2);
if (!DIST || !OUT || !CODE || !["before", "after"].includes(MODE)) throw new Error("usage: <dist> <out dir> <code sha> <before|after>");
const CHROME = process.env.CHROME_BIN;
if (!CHROME || !existsSync(CHROME)) throw new Error("CHROME_BIN must name Chrome");
mkdirSync(OUT, { recursive: true });
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent((req.url || "/").split("?")[0]);
  let file = normalize(join(DIST, p));
  if (!file.startsWith(normalize(DIST) + sep) && file !== normalize(DIST)) { res.writeHead(403); return res.end(); }
  try { if (statSync(file).isDirectory()) file = join(file, "index.html"); } catch { /* a file */ }
  if (!existsSync(file)) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" }); res.end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;
const profile = mkdtempSync(join(tmpdir(), "site561-profile-"));
const child = spawn(CHROME, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const wsUrl = await new Promise((ok, no) => { let buf = ""; const t = setTimeout(() => no(new Error("no DevTools url")), 30000); child.stderr.on("data", (d) => { buf += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf); if (m) { clearTimeout(t); ok(m[1]); } }); });
const ws = new WebSocket(wsUrl); await new Promise((ok) => { ws.onopen = ok; });
let id = 0; const pending = new Map(), listeners = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else listeners.forEach((l) => l(m)); };
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++id; pending.set(i, (m) => (m.error ? no(new Error(method + ": " + m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });

const EID = "readerkeeper-test/reading-by-the-lamp-test";
const baked = JSON.parse(readFileSync(join(DIST, "..", "data", "calendar.json"), "utf8"));
const bakedEvent = [...(baked.now ?? []), ...(baked.coming ?? []), ...(baked.ended ?? [])].find((e) => e.id === EID);
if (!bakedEvent) throw new Error("the fixture's reading is gone");
const SIGNED_IN = `localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "invented-site561-token", obtained: Date.now(), expires_in: 3600 }));`;
const facts = { dist: DIST, code: CODE, mode: MODE, office: "invented, in-browser (this script)", baked: { starts: bakedEvent.starts, ends: bakedEvent.ends, doors_open: bakedEvent.doors_open ?? null }, frames: [] };
const STATE = `(() => { const h = document.querySelector("[data-host-hands]"); const shown = (e) => !!e && !e.hidden && e.getClientRects().length > 0;
  const kids = (e) => e ? [...e.childNodes].map((n) => n.nodeType === 3 ? { text: n.textContent } : { tag: n.tagName.toLowerCase(), cls: n.className, text: n.textContent }) : null;
  return { hostSection: !!h && shown(h), heading: h?.querySelector("h2")?.textContent ?? null, line: kids(h?.querySelector("[data-host-line]")),
    open: shown(h?.querySelector("[data-host-open]")), move: shown(h?.querySelector("[data-host-move]")), when: h?.querySelector("[data-host-when]")?.value ?? null,
    hint: h?.querySelector("[data-host-move] .soft")?.textContent ?? null, cancelShown: shown(h?.querySelector("[data-host-cancel]")),
    receipt: shown(h?.querySelector("[data-host-receipt]")) ? { kind: h.querySelector("[data-host-receipt]").dataset.kind, title: kids(h.querySelector("[data-host-receipt] .cal-rsvp-out-title")), text: h.querySelector("[data-host-receipt]").innerText.replace(/\\s+/g, " ").trim() } : null,
    draft: h?.querySelector("[data-host-text]")?.value ?? null }; })()`;

async function run(width, scenes) {
  const st = { moves: 0, held: null };
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const S = (m, p) => send(m, p, sessionId);
  await S("Page.enable"); await S("Runtime.enable");
  await S("Emulation.setDeviceMetricsOverride", { width, height: width < 600 ? 844 : 1000, deviceScaleFactor: 1, mobile: width < 600 });
  await S("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.clear(); sessionStorage.clear(); ${SIGNED_IN} } catch {}` });
  await S("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });
  const asked = [];
  listeners.push((m) => {
    if (m.sessionId !== sessionId || m.method !== "Fetch.requestPaused") return;
    const { requestId, request } = m.params;
    const u = new URL(request.url);
    const reply = (status, body, type = "application/json") => S("Fetch.fulfillRequest", { requestId, responseCode: status, responseHeaders: [{ name: "content-type", value: type }, { name: "cache-control", value: "no-store" }],
      body: Buffer.from(typeof body === "string" ? body : JSON.stringify(body)).toString("base64") }).catch(() => {});
    if (u.origin === base && u.pathname.startsWith("/api/")) {
      const body = request.postData ?? (request.postDataEntries ?? []).map((e) => Buffer.from(e.bytes ?? "", "base64").toString()).join("");
      asked.push({ method: request.method, path: u.pathname, ...(body ? { body: JSON.parse(body) } : {}) });
      if (request.method === "GET" && u.pathname === "/api/me") return reply(200, { handles: ["readerkeeper-test"], household: "hh:reader-test-house" });
      if (request.method === "GET" && u.pathname === `/api/calendar/${EID}`) return reply(200, { as_of: baked.as_of, event: bakedEvent });
      if (request.method === "POST" && u.pathname === "/api/household") {
        const b = JSON.parse(body || "{}");
        if (b.do === "host" && b.args?.event === EID) {
          st.moves++;
          if (st.moves === 1) { st.held = () => reply(502, "<!doctype html><title>502 Bad Gateway</title><h1>502 Bad Gateway</h1>", "text/html"); return; }
          return reply(200, { did: "host", result: { event: { ...bakedEvent, starts: b.args.starts, ends: b.args.ends, doors_open: b.args.doors_open }, act_id: 9, amended: ["starts", "ends", "doors_open"],
            receipt: `amended: ${EID} (starts, ends, doors_open) — revision 1, visible on the calendar as one (invented receipt)` } });
        }
        return reply(422, { error: "bounce", defect: "invented office: not an act these pictures expect" });
      }
      return reply(404, { error: "bounce", code: 404, defect: "invented office: not part of these pictures" });
    }
    (u.origin === base ? S("Fetch.continueRequest", { requestId }) : S("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" })).catch(() => {});
  });
  const loaded = new Promise((ok) => listeners.push((m) => { if (m.sessionId === sessionId && m.method === "Page.loadEventFired") ok(); }));
  await S("Page.navigate", { url: `${base}/events/${EID}/` });
  await Promise.race([loaded, new Promise((r) => setTimeout(r, 20000))]);
  const js = async (e) => (await S("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.value;
  const until = async (e, what, ms = 15000) => { const end = Date.now() + ms; while (!(await js(e))) { if (Date.now() > end) throw new Error(`${MODE} ${width}: timed out waiting for ${what}`); await new Promise((r) => setTimeout(r, 80)); } };
  const press = async (sel) => {
    const c = await js(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return null; b.scrollIntoView({ block: "center", behavior: "instant" }); const r = b.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const hit = document.elementFromPoint(x, y); return { x, y, hit: !!hit && (hit === b || b.contains(hit)) }; })()`);
    if (!c?.hit) throw new Error(`${MODE} ${width}: ${sel} is not under its own centre`);
    for (const type of ["mousePressed", "mouseReleased"]) await S("Input.dispatchMouseEvent", { type, x: c.x, y: c.y, button: "left", clickCount: 1 });
  };
  const shoot = async (name, anchor, lift, input) => {
    if (!scenes.includes(name)) return;
    await js(`(() => { const a = document.querySelector(${JSON.stringify(anchor)}); a.scrollIntoView({ block: "start", behavior: "instant" }); scrollBy({ top: -${lift}, behavior: "instant" }); return true; })()`);
    await new Promise((r) => setTimeout(r, 600));
    const { data } = await S("Page.captureScreenshot", { format: "png" });
    const file = `${name}-${width}.png`;
    writeFileSync(join(OUT, file), Buffer.from(data, "base64"));
    facts.frames.push({ name: file, page: `/events/${EID}/`, width, input, state: await js(STATE), asked: [...asked] });
  };
  await until(`(() => { const h = document.querySelector("[data-host-hands]"); return !!h && !h.hidden && !h.querySelector("[data-host-open]").hidden; })()`, "the host section, open");
  await new Promise((r) => setTimeout(r, 500));
  if (MODE === "before") {
    await shoot("0-open", "[data-host-hands]", 16, "none (the page as it loads, signed in as the host's household)");
  } else {
    await shoot("1-open", "[data-host-hands]", 16, "none (the page as it loads, signed in as the host's household)");
    // the new time: a week from now at the same clock time, in the reader's own zone (the field is datetime-local)
    const set = await js(`(() => { const f = document.querySelector("[data-host-when]"); const d = new Date(Date.now() + 7 * 86400000); d.setSeconds(0, 0);
      const p = (n) => String(n).padStart(2, "0"); f.value = d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes());
      f.dispatchEvent(new Event("input", { bubbles: true })); return f.value; })()`);
    facts.setWhen = set;
    await press("[data-host-move-btn]");
    await until(`document.querySelector("[data-host-receipt]")?.dataset.kind === "pending"`, "the moving line");
    await shoot("11-moving", "[data-host-move]", 16, "the field's value set by script; mouse: Move it; the office's answer held");
    st.held?.();
    await until(`document.querySelector("[data-host-receipt]")?.dataset.kind === "unsure"`, "the unsure move");
    await shoot("12-move-unsure", "[data-host-move]", 16, "none (the held answer lands: an HTML 502)");
    await press("[data-host-move-btn]");
    await until(`document.querySelector("[data-host-receipt]")?.dataset.kind === "recorded"`, "the moved receipt");
    await shoot("13-moved", "[data-host-move]", 16, "mouse: Move it again; a readable receipt");
  }
  await send("Target.closeTarget", { targetId }).catch(() => {});
}
try {
  const ALL = MODE === "before" ? ["0-open"] : ["1-open", "11-moving", "12-move-unsure", "13-moved"];
  await run(1440, ALL);
  await run(390, ALL);
} finally {
  try { ws.close(); } catch {}
  spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  server.close();
  facts.profile = profile;   // its own temp profile, left in place and named for cleanup
  writeFileSync(join(OUT, "facts.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts.frames.map((f) => ({ n: f.name, s: { line: f.state.line, move: f.state.move, when: f.state.when, hint: f.state.hint, receipt: f.state.receipt && { kind: f.state.receipt.kind, text: f.state.receipt.text, title: f.state.receipt.title }, draft: f.state.draft }, posts: f.asked.filter((a) => a.method === "POST").map((a) => a.body) })), null, 1));
}
