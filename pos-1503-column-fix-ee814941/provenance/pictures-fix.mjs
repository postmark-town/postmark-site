// POS-1503 FIX pictures: the refreshed AFTER frames at the column fix's head, the real BUILT page (scratch). Derived from pictures.mjs at 36f9a767:
//   · only the frames the fix touches are shot: 1-lists, 2-pinned and 3-paused at 1440 (the running and sticky line), plus 2-pinned at 390
//     (replacing a9355dff's torn capture). The script stops at 390 once that frame is taken;
//   · every frame waits until it is SETTLED: the page's scroll and the boxes measured (the Pause line, the rooms' column, the pinned card, its
//     messages pane and last line) are the same on two reads 400 ms apart, at most 20 tries, and those bounds are recorded in facts.json.
// The office, the input (real mouse presses at checked centres) and the scenes are otherwise as pictures.mjs.
//   node pictures-fix.mjs <dist-town> <out dir> <code sha> after
// Serves <dist-town> (that commit's own `npm run build`) on 127.0.0.1 in headless Chrome. The INVENTED office answers here, in the browser's own
// requests, and nothing else leaves the local server. GET /api/world/conversations answers an invented town: three rooms talking at once (invented
// places, residents and words, timed from now) and one invented notice, in the office's order (live conversations newest voice first), in the shape
// test/conversations-pin.test.mjs invents. Nobody is signed in, and nothing is written. Every other /api/ read is refused (404), as is anything off
// this server. The page polls on its own every 7 s; a scene that changes the town waits for that real poll.
// INPUT: the Pin and "Pause updates" controls are pressed with REAL MOUSE EVENTS (CDP Input.dispatchMouseEvent, pressed and released) at the
// control's centre, after checking it is the element under that point. The phone frames emulate a 390x844 mobile viewport (mobile: true) and
// are pressed with the mouse too.
// Scenes (`before` shoots 1 only; the controls don't exist there):
//   1-lists            the page as it loads: the notice, the speaking box's end, Happening now and the three rooms
//   2-pinned           the Mill Steps pinned (mouse on its Pin): the Pinned box above Happening now
//   3-paused           paused (mouse on "Pause updates"), then two rooms speak, and the next poll is held: "Paused. New talk in 2 conversations."
//   4-paused-notices   (390 only) still paused, the office adds a second notice: "… The notices have changed too."
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { homedir, tmpdir } from "node:os";
import { extname, join, normalize, sep } from "node:path";
const [DIST, OUT, CODE, MODE] = process.argv.slice(2);
if (!DIST || !OUT || !CODE || !["before", "after"].includes(MODE)) throw new Error("usage: <dist-town> <out dir> <code sha> <before|after>");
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
const profile = mkdtempSync(join(tmpdir(), "pos1503-profile-"));
const child = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"], detached: true });
const wsUrl = await new Promise((ok, no) => { let buf = ""; const t = setTimeout(() => no(new Error("no DevTools url")), 20000); child.stderr.on("data", (d) => { buf += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf); if (m) { clearTimeout(t); ok(m[1]); } }); });
const ws = new WebSocket(wsUrl); await new Promise((ok) => { ws.onopen = ok; });
let id = 0; const pending = new Map(), listeners = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else listeners.forEach((l) => l(m)); };
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++id; pending.set(i, (m) => (m.error ? no(new Error(method + ": " + m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });

// ── the invented town (as test/conversations-pin.test.mjs invents it, timed from now so the ages read as a live gathering) ──
const MIN = 60_000;
const NOTICE = { title: "The ferry runs late tonight", text: "An invented notice for these pictures.", place: "the Quay" };
const NOTICE_2 = { title: "The well is open again", text: "A second invented notice.", place: "the Mill Steps" };
const ROOMS = [["t-inn", "the Lantern Inn", ["ash-a", "birch-b", "cedar-c"]], ["t-mill", "the Mill Steps", ["elm-e", "fern-f", "gale-g"]], ["t-quay", "the Quay", ["heath-h", "iris-i", "juniper-j"]]];
function town() {
  const T0 = Date.now() - 40 * MIN;
  let vid = 70000;
  const rooms = {};
  ROOMS.forEach(([rid, place, people], k) => {
    rooms[rid] = { id: rid, place, voices: Array.from({ length: 8 }, (_, i) => ({ id: ++vid, handle: people[i % people.length], standing: "the-town/resident", said: `${place}: invented line ${i + 1}.`, at_ms: T0 + k * 7 * MIN + i * 3 * MIN })) };
  });
  const st = { rooms, pinned: [NOTICE] };
  st.say = (rid, said) => { const r = st.rooms[rid]; r.voices.push({ id: ++vid, handle: r.voices[0].handle, standing: "the-town/resident", said, at_ms: Date.now() }); };
  return st;
}
const iso = (ms) => new Date(ms).toISOString();
const threadOf = (r, live) => ({ id: r.id, live, place: r.place, at: { x: 0, y: 0 }, started: iso(r.voices[0].at_ms), latest: iso(r.voices.at(-1).at_ms), voice_count: r.voices.length,
  participants: [...new Set(r.voices.map((v) => v.handle))], voices: r.voices.map((v) => ({ ...v, at: iso(v.at_ms) })) });
const answer = (st) => ({ now: 1, earshot_m: 60, settlement_since: iso(Date.now() - 6 * 60 * MIN),
  live: Object.values(st.rooms).sort((a, b) => b.voices.at(-1).at_ms - a.voices.at(-1).at_ms).map((r) => threadOf(r, true)),
  closed: [], pinned: st.pinned, earlier: { source: "memory", remaining: 0, before: null } });

const WANT = { 1440: ["1-lists", "2-pinned", "3-paused"], 390: ["2-pinned"] };
const facts = { dist: DIST, code: CODE, mode: MODE, office: "invented, in-browser (this script)", input: "CDP Input.dispatchMouseEvent at the control's checked centre", frames: [] };
const STATE = `({ updates: (() => { const u = document.querySelector("[data-updates]"); return u && !u.hidden ? { words: u.querySelector("[data-updates-words]").textContent, button: u.querySelector("[data-pause]").textContent, pressed: u.querySelector("[data-pause]").getAttribute("aria-pressed"), sticky: getComputedStyle(u).position } : null; })(),
  pinButtons: document.querySelectorAll(".c-thread [data-pin]").length,
  held: [...document.querySelectorAll("[data-held] .c-thread")].map((c) => c.getAttribute("data-thread")),
  live: [...document.querySelectorAll("[data-live] .c-thread")].map((c) => c.getAttribute("data-thread")),
  notices: [...document.querySelectorAll("[data-pinned] .c-pin-title")].map((h) => h.textContent),
  lines: Object.fromEntries([...document.querySelectorAll(".c-thread")].map((c) => [c.getAttribute("data-thread"), c.querySelectorAll(".c-voice").length])) })`;

async function run(width) {
  const st = town();
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const S = (m, p) => send(m, p, sessionId);
  await S("Page.enable"); await S("Runtime.enable");
  await S("Emulation.setDeviceMetricsOverride", { width, height: width < 600 ? 844 : 1000, deviceScaleFactor: 1, mobile: width < 600 });
  await S("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.clear(); sessionStorage.clear(); } catch {}` });
  await S("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });
  const asked = [];
  let polls = 0;
  listeners.push((m) => {
    if (m.sessionId !== sessionId || m.method !== "Fetch.requestPaused") return;
    const { requestId, request } = m.params;
    const u = new URL(request.url);
    const reply = (status, body) => S("Fetch.fulfillRequest", { requestId, responseCode: status, responseHeaders: [{ name: "content-type", value: "application/json" }, { name: "cache-control", value: "no-store" }],
      body: Buffer.from(JSON.stringify(body)).toString("base64") }).catch(() => {});
    if (u.origin === base && u.pathname.startsWith("/api/")) {
      asked.push(`${request.method} ${u.pathname}${u.search}`);
      if (request.method === "GET" && u.pathname === "/api/world/conversations" && !/[?&](room|circle|before)=/.test(u.search)) { polls++; return reply(200, answer(st)); }
      return reply(404, { error: "bounce", code: 404, defect: "invented office: not part of these pictures" });
    }
    (u.origin === base ? S("Fetch.continueRequest", { requestId }) : S("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" })).catch(() => {});
  });
  const loaded = new Promise((ok) => listeners.push((m) => { if (m.sessionId === sessionId && m.method === "Page.loadEventFired") ok(); }));
  await S("Page.navigate", { url: `${base}/conversations/` });
  await Promise.race([loaded, new Promise((r) => setTimeout(r, 20000))]);
  const js = async (e) => (await S("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.value;
  const until = async (e, what, ms = 20000) => { const end = Date.now() + ms; while (!(await js(e))) { if (Date.now() > end) throw new Error(`${MODE} ${width}: timed out waiting for ${what}`); await new Promise((r) => setTimeout(r, 100)); } };
  const press = async (sel) => {
    const c = await js(`(() => { const b = ${sel}; if (!b) return null; b.scrollIntoView({ block: "center", behavior: "instant" }); const r = b.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const hit = document.elementFromPoint(x, y); return { x, y, hit: !!hit && (hit === b || b.contains(hit)) }; })()`);
    if (!c?.hit) throw new Error(`${MODE} ${width}: ${sel} is not under its own centre`);
    for (const type of ["mousePressed", "mouseReleased"]) await S("Input.dispatchMouseEvent", { type, x: c.x, y: c.y, button: "left", clickCount: 1 });
  };
  const BOUNDS = `(() => { const r = (e) => { if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
    const card = document.querySelector("[data-held] .c-thread"); const voices = card && card.querySelector(".c-voices"); const lines = card ? card.querySelectorAll(".c-voice") : [];
    return { scrollY: Math.round(scrollY), line: r(document.querySelector("[data-updates]")), column: r(document.querySelector("section.c-live")),
      pinnedCard: r(card), pinnedPane: r(voices), pinnedLastLine: r(lines[lines.length - 1]), paneScroll: voices ? [Math.round(voices.scrollTop), voices.scrollHeight, voices.clientHeight] : null }; })()`;
  const shoot = async (name, anchor, lift) => {
    await js(`(() => { const a = ${anchor}; a.scrollIntoView({ block: "start", behavior: "instant" }); scrollBy({ top: -${lift}, behavior: "instant" }); return true; })()`);
    if (!WANT[width].includes(name)) return;
    // SETTLED: the same scroll and boxes on two reads 400 ms apart (a capture mid-layout tore a9355dff's phone pinned frame)
    let bounds = null, prev = null, tries = 0;
    for (; tries < 20; tries++) {
      await new Promise((r) => setTimeout(r, 400));
      bounds = await js(BOUNDS);
      if (prev && JSON.stringify(prev) === JSON.stringify(bounds)) break;
      prev = bounds;
    }
    if (tries === 20) throw new Error(`${name} at ${width}: never settled`);
    const { data } = await S("Page.captureScreenshot", { format: "png" });
    const file = `${name}-${width}.png`;
    writeFileSync(join(OUT, file), Buffer.from(data, "base64"));
    facts.frames.push({ name: file, page: "/conversations/", width, state: await js(STATE), bounds, settledAfterReads: tries + 1, polls, asked: [...asked] });
  };
  await until(`document.querySelectorAll("[data-live] .c-thread").length === 3 && document.querySelectorAll("[data-pinned] .c-pin").length === 1`, "three rooms and the notice");
  await new Promise((r) => setTimeout(r, 800));
  const LIVE = `document.querySelector("section.c-live")`;
  await shoot("1-lists", LIVE, width < 600 ? 120 : 160);
  if (MODE === "after") {
    await press(`document.querySelector('[data-thread="t-mill"] [data-pin]')`);
    await until(`!!document.querySelector('[data-held] [data-thread="t-mill"]')`, "the Mill Steps pinned");
    await shoot("2-pinned", `document.querySelector("[data-held-section]")`, width < 600 ? 70 : 100);
    if (width < 600) { await send("Target.closeTarget", { targetId }).catch(() => {}); return; }   // the phone's paused frames are untouched by the fix: a9355dff's stand
    await press(`document.querySelector("[data-pause]")`);
    await until(`document.querySelector("[data-pause]").getAttribute("aria-pressed") === "true"`, "paused");
    const before = polls;
    st.say("t-inn", "the Lantern Inn: a new invented line, held while paused.");
    st.say("t-quay", "the Quay: a new invented line, held while paused.");
    await until(`/New talk in 2 conversations/.test(document.querySelector("[data-updates-words]").textContent)`, "the paused line counting two rooms", 30000);
    if (polls <= before) throw new Error("no poll came while paused");
    await shoot("3-paused", `document.querySelector('[data-live] .c-thread:nth-of-type(2)') || ${LIVE}`, 0);
    if (width < 600) {
      st.pinned = [NOTICE, NOTICE_2];
      await until(`/The notices have changed too/.test(document.querySelector("[data-updates-words]").textContent)`, "the notices sentence", 30000);
      await shoot("4-paused-notices", `document.querySelector('[data-live] .c-thread:nth-of-type(2)') || ${LIVE}`, 0);
    }
  }
  await send("Target.closeTarget", { targetId }).catch(() => {});
}
try {
  for (const width of [1440, 390]) await run(width);
} finally {
  try { ws.close(); } catch {} try { process.kill(-child.pid, "SIGKILL"); } catch {} server.close(); rmSync(profile, { recursive: true, force: true });
  writeFileSync(join(OUT, "facts.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts.frames.map((f) => ({ n: f.name, polls: f.polls, s: f.state })), null, 1));
}
