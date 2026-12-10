// SITE584 FIX-1 pictures: the host's section when the office's answer can't be read and isn't a 2xx (a gateway's HTML 502 or 504), at 1440 and 390.
// It is pictures.mjs from pictures/site559-w52-carry-d0f11569 at b34539e5 with three changes only:
//   · this header;
//   · the invented office answers `announce` with an HTML 502 and `cancel-event` with an HTML 504, at once: neither body is the office's JSON;
//   · the scenes below. The fixture, the token, /me, the event read and the input methods are as pictures.mjs.
// Scenes (after only):
//   8-announce-502-kept  words typed (Input.insertText), mouse on Send, the 502 lands: unsure, its status, the revised guidance (look under
//                        Announcements, labelled From the host), and the words still in the box
//   8b-announce-502-guidance  (390 only) the same moment scrolled to the receipt: the revised guidance whole, the draft's end above it
//   9-cancel-504-unsure  mouse on Cancel, then Yes, the 504 lands: unsure, the cancel's own guidance, the confirmation closed and Cancel
//                        offered again; the host line is not "This event is cancelled."
//   9b-rsvp-still-open   the same page scrolled to RSVP: the form is still offered (an unreadable answer closes nothing)
// Read every other comment in this file as pictures.mjs's.
//   node pictures-fix1.mjs <dist> <out dir> <code sha> after
// Serves <dist> (fixture-build.mjs's build: event-pages' invented fixture, the roll plus the invented host readerkeeper-test) on 127.0.0.1 in
// headless Chrome. The INVENTED office answers in the browser's own requests, and nothing else leaves the local server:
//   GET  /api/me                                                 the host's household: one invented resident, readerkeeper-test
//   GET  /api/calendar/readerkeeper-test/reading-by-the-lamp-test the one-event read: the baked reading (announced), cancelled once the act lands
//   POST /api/household                                          do "cancel-event": a readable receipt (the event is then cancelled);
//                                                                do "announce": HELD until the "sending" frame is taken, then answered with a
//                                                                200 whose body is not JSON (an unreadable answer: the act may or may not have landed)
// The signed-in reader is an invented token in the browser's own storage. No resident, office or real sign-in is involved, and nothing is written.
// INPUT, as labelled per frame in facts.json:
//   · "Cancel this event", "Yes, cancel it" and "Send to the guests": a REAL MOUSE press (CDP Input.dispatchMouseEvent) at the control's centre,
//     after checking that it is the element under that point;
//   · "Keep it": the KEYBOARD. After the Cancel press the page puts focus on "Keep it"; the frame records document.activeElement, then a real
//     Enter key event (CDP Input.dispatchKeyEvent) presses it, and focus is recorded again;
//   · the announcement's words: typed with CDP Input.insertText into the focused textarea (focused by a mouse press on it).
// Scenes (`before` shoots 0 only; the target has no host section):
//   0-signed-in-host   the reading, signed in as the host's household: the area above Announcements
//   1-open             the host section: heading, the open line naming the host (the mention), the word-to-guests form, Cancel
//   2-confirm          after the Cancel press: the confirmation, focus on "Keep it", nothing sent
//   3-kept             after Enter on "Keep it": the confirmation closed, focus back on "Cancel this event", nothing sent
//   4-cancelled        Cancel, then Yes: the office's receipt, "This event is cancelled.", the RSVP form given way to the cancelled line
//   5-sending          words typed and Send pressed, the answer held: "asking the office to announce this as <host>…" (the mention)
//   6-unsure-kept      the answer lands unreadable: unsure, the act's own guidance, and the words still in the box
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { homedir, tmpdir } from "node:os";
import { extname, join, normalize, sep } from "node:path";
const [DIST, OUT, CODE, MODE] = process.argv.slice(2);
if (!DIST || !OUT || !CODE || !["before", "after"].includes(MODE)) throw new Error("usage: <dist> <out dir> <code sha> <before|after>");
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
const profile = mkdtempSync(join(tmpdir(), "site559-profile-"));
const child = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"], detached: true });
const wsUrl = await new Promise((ok, no) => { let buf = ""; const t = setTimeout(() => no(new Error("no DevTools url")), 20000); child.stderr.on("data", (d) => { buf += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf); if (m) { clearTimeout(t); ok(m[1]); } }); });
const ws = new WebSocket(wsUrl); await new Promise((ok) => { ws.onopen = ok; });
let id = 0; const pending = new Map(), listeners = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else listeners.forEach((l) => l(m)); };
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++id; pending.set(i, (m) => (m.error ? no(new Error(method + ": " + m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });

const EID = "readerkeeper-test/reading-by-the-lamp-test";
const baked = JSON.parse(readFileSync(join(DIST, "..", "data", "calendar.json"), "utf8"));
const bakedEvent = [...(baked.now ?? []), ...(baked.coming ?? []), ...(baked.ended ?? [])].find((e) => e.id === EID);
if (!bakedEvent) throw new Error("the fixture's reading is gone");
const SIGNED_IN = `localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "invented-site559-token", obtained: Date.now(), expires_in: 3600 }));`;
const facts = { dist: DIST, code: CODE, mode: MODE, office: "invented, in-browser (this script)", frames: [] };
const STATE = `(() => { const h = document.querySelector("[data-host-hands]"); const shown = (e) => !!e && !e.hidden && e.getClientRects().length > 0;
  const kids = (e) => e ? [...e.childNodes].map((n) => n.nodeType === 3 ? { text: n.textContent } : { tag: n.tagName.toLowerCase(), cls: n.className, text: n.textContent }) : null;
  const a = document.activeElement;
  return { hostSection: !!h && shown(h), heading: h?.querySelector("h2")?.textContent ?? null, line: kids(h?.querySelector("[data-host-line]")),
    open: shown(h?.querySelector("[data-host-open]")), confirm: shown(h?.querySelector("[data-host-confirm]")), cancelShown: shown(h?.querySelector("[data-host-cancel]")),
    receipt: shown(h?.querySelector("[data-host-receipt]")) ? { kind: h.querySelector("[data-host-receipt]").dataset.kind, title: kids(h.querySelector("[data-host-receipt] .cal-rsvp-out-title")), text: h.querySelector("[data-host-receipt]").innerText.replace(/\\s+/g, " ").trim() } : null,
    draft: h?.querySelector("[data-host-text]")?.value ?? null,
    focus: a && a !== document.body ? (a.getAttribute("data-host-no") !== null ? "Keep it" : a.getAttribute("data-host-cancel") !== null ? "Cancel this event" : a.tagName.toLowerCase() + (a.className ? "." + a.className : "")) : null,
    rsvpForm: shown(document.querySelector("[data-rsvp-form]")), rsvpLines: [...document.querySelectorAll("[data-rsvp] > p")].filter(shown).map((p) => p.textContent.trim()) }; })()`;

async function run(width, scenes) {
  const st = { cancelled: false, held: null };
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
      if (request.method === "GET" && u.pathname === `/api/calendar/${EID}`) return reply(200, { as_of: baked.as_of, event: { ...bakedEvent, cancelled: st.cancelled } });
      if (request.method === "POST" && u.pathname === "/api/household") {
        const b = JSON.parse(body || "{}");
        // FIX-1: a gateway's HTML pages, not the office's JSON, for both acts (whether the office acted is unknown, so the event stays as it was)
        if (b.do === "cancel-event" && b.args?.event === EID) return reply(504, "<!doctype html><title>504 Gateway Time-out</title><h1>504 Gateway Time-out</h1>", "text/html");
        if (b.do === "announce" && b.args?.event === EID) return reply(502, "<!doctype html><title>502 Bad Gateway</title><h1>502 Bad Gateway</h1>", "text/html");
        if (b.do === "cancel-event" && b.args?.event === EID) { st.cancelled = true; return reply(200, { did: "cancel-event", result: { event: EID, cancelled: true, receipt: `cancelled: ${EID} is marked cancelled; its guests see that (invented receipt).` } }); }
        if (b.do === "announce" && b.args?.event === EID) { st.held = () => reply(200, "<!doctype html><p>a page, not the office's JSON</p>", "text/html"); return; }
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
  const enter = async () => { for (const type of ["keyDown", "keyUp"]) await S("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, ...(type === "keyDown" ? { text: "\r" } : {}) }); };
  const shoot = async (name, anchor, lift, input) => {
    if (!scenes.includes(name)) return;
    await js(`(() => { const a = document.querySelector(${JSON.stringify(anchor)}); a.scrollIntoView({ block: "start", behavior: "instant" }); scrollBy({ top: -${lift}, behavior: "instant" }); return true; })()`);
    await new Promise((r) => setTimeout(r, 600));
    const { data } = await S("Page.captureScreenshot", { format: "png" });
    const file = `${name}-${width}.png`;
    writeFileSync(join(OUT, file), Buffer.from(data, "base64"));
    facts.frames.push({ name: file, page: `/events/${EID}/`, width, input, state: await js(STATE), asked: [...asked] });
  };
  await until(`document.querySelectorAll("[data-rsvp-form]").length === 1 && !document.querySelector("[data-rsvp-form]").hidden`, "the signed-in RSVP form");
  if (MODE === "before") {
    await new Promise((r) => setTimeout(r, 800));
    await shoot("0-signed-in-host", "[data-announcements]", width < 600 ? 260 : 320, "none (the page as it loads, signed in as the host's household)");
  } else {
    await until(`(() => { const h = document.querySelector("[data-host-hands]"); return !!h && !h.hidden && !h.querySelector("[data-host-open]").hidden; })()`, "the host section, open");
    await press("[data-host-text]");
    await S("Input.insertText", { text: "Sorry, all: the lamp's out tonight (invented words)." });
    await press("[data-host-send]");
    await until(`document.querySelector("[data-host-receipt]")?.dataset.kind === "unsure"`, "the unsure announcement");
    await shoot("8-announce-502-kept", "[data-host-hands]", 16, "keyboard text (Input.insertText) into the textarea; mouse: Send to the guests; the office answer an HTML 502");
    // on a phone the receipt's guidance runs below that frame: the same moment, scrolled to the receipt with the draft's end above it
    await shoot("8b-announce-502-guidance", "[data-host-receipt]", 300, "none (the same moment, scrolled to the receipt)");
    await press("[data-host-cancel]");
    await until(`!document.querySelector("[data-host-confirm]").hidden`, "the confirmation");
    await press("[data-host-yes]");
    await until(`document.querySelector("[data-host-receipt]")?.dataset.kind === "unsure" && /cancelled it/.test(document.querySelector("[data-host-receipt]").textContent) && document.querySelector("[data-host-confirm]").hidden`, "the unsure cancel");
    await shoot("9-cancel-504-unsure", "[data-host-hands]", 16, "mouse: Cancel this event, then Yes, cancel it; the office answer an HTML 504");
    await shoot("9b-rsvp-still-open", "[data-rsvp]", 16, "none (the same page, scrolled to the RSVP box)");
  }
  await send("Target.closeTarget", { targetId }).catch(() => {});
}
try {
  if (MODE !== "after") throw new Error("FIX-1 pictures are after-only");
  const FIX1 = ["8-announce-502-kept", "9-cancel-504-unsure", "9b-rsvp-still-open"];
  await run(1440, FIX1);
  await run(390, [...FIX1, "8b-announce-502-guidance"]);
} finally {
  try { ws.close(); } catch {} try { process.kill(-child.pid, "SIGKILL"); } catch {} server.close(); rmSync(profile, { recursive: true, force: true });
  writeFileSync(join(OUT, "facts.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts.frames.map((f) => ({ n: f.name, s: { line: f.state.line, confirm: f.state.confirm, focus: f.state.focus, receipt: f.state.receipt && { kind: f.state.receipt.kind, title: f.state.receipt.title }, draft: f.state.draft, rsvpForm: f.state.rsvpForm, rsvpLines: f.state.rsvpLines, host: f.state.hostSection }, posts: f.asked.filter((a) => a.method === "POST").map((a) => a.body) })), null, 1));
}
