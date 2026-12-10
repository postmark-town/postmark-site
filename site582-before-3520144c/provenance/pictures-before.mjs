// SITE582 BEFORE pictures (Facet's POS-1495 ask): scene 1 only, on the BASELINE train/2026-w52 3520144c (before #558), at 1440 and 390 (scratch).
// It is pictures.mjs from pictures/site558-w52-carry-b5beca28 at 2ca37b50 with three changes only:
//   · this header;
//   · a signed-in scene waits for the RSVP form, not for a take-back button the baseline doesn't have;
//   · only scene 1's RSVP frame is shot.
// The invented office, the token, the fixture page and the frame are as the after pictures had them. The baseline page simply never asks for
// what it doesn't use.
//   node pictures-before.mjs <dist> <out dir> <code sha>
// Serves <dist> (fixture-build.mjs's build of event-pages' invented fixture, plus its one invented cancelled reading) on 127.0.0.1, in headless
// Chrome. The INVENTED office answers here, in the browser's own requests, and nothing else leaves the local server:
//   GET  /api/me                         a household with one invented resident, walker-test (signed-in scenes only)
//   GET  /api/calendar/<host>/<slug>     the one-event read: the guest list as it is now (walker-test on it until they take it back) and the baked
//                                        announcements (the reading's is the office's own notice, office: true)
//   POST /api/household                  the take-back: the office's withdraw answer, as test/rsvp.test.mjs invents it
// The signed-in reader is an invented token in this browser's own storage. No resident, office or real sign-in is involved.
// Scenes:
//   1 open, on the list        the reading (announced), signed in as walker-test: the form, the take-back button, and "From the office"
//   2 taken back               the same, after a real click on the button: the office's receipt, and the button gone (the list re-read without them)
//   3 cancelled, on the list   the rained-off reading (cancelled, still to come): the closed line, the cancelled take-back line and its button
//   4 signed out               the reading, nobody signed in: the sign-in button, no take-back box
import { spawn } from "node:child_process";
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
const profile = mkdtempSync(join(tmpdir(), "site558-profile-"));
const child = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"], detached: true });
const wsUrl = await new Promise((ok, no) => { let buf = ""; const t = setTimeout(() => no(new Error("no DevTools url")), 20000); child.stderr.on("data", (d) => { buf += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf); if (m) { clearTimeout(t); ok(m[1]); } }); });
const ws = new WebSocket(wsUrl); await new Promise((ok) => { ws.onopen = ok; });
let id = 0; const pending = new Map(), listeners = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else listeners.forEach((l) => l(m)); };
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++id; pending.set(i, (m) => (m.error ? no(new Error(method + ": " + m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });

const baked = JSON.parse(readFileSync(join(DIST, "..", "data", "calendar.json"), "utf8"));
const bakedEvent = (eid) => [...(baked.now ?? []), ...(baked.coming ?? []), ...(baked.ended ?? [])].find((e) => e.id === eid);
const SIGNED_IN = `localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "invented-site558-token", obtained: Date.now(), expires_in: 3600 }));`;
const facts = { dist: DIST, code: CODE, office: "invented, in-browser (this script)", frames: [] };

const RSVP = `(() => { const box = document.querySelector("[data-rsvp]"); if (!box) return null; const shown = (e) => !!e && !e.hidden && e.getClientRects().length > 0;
  return { signin: shown(box.querySelector("[data-rsvp-signin]")), form: shown(box.querySelector("[data-rsvp-form]")), closed: box.querySelector("[data-rsvp-closed]")?.textContent.trim() ?? null,
    leaveShown: shown(box.querySelector("[data-rsvp-leave]")), leaveLine: box.querySelector("[data-rsvp-leave] p")?.textContent.trim() ?? null,
    buttons: [...box.querySelectorAll("[data-rsvp-leave-as]")].map((b) => b.textContent.replace(/\\s+/g, " ").trim()),
    receipt: shown(box.querySelector("[data-rsvp-receipt]")) ? box.querySelector("[data-rsvp-receipt]").innerText.replace(/\\s+/g, " ").trim() : null }; })()`;
const ANN = `[...document.querySelectorAll("[data-announcements] [data-ann-list] li")].map((li) => ({ source: li.dataset.annSource ?? null, from: li.querySelector(".cal-ann-from")?.textContent ?? null }))`;

async function scene(name, slug, { signedIn, press = false, frames }) {
  const eid = `readerkeeper-test/${slug}`;
  let onList = ["walker-test"];
  for (const width of [1440, 390]) {
    onList = ["walker-test"];
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const S = (m, p) => send(m, p, sessionId);
    await S("Page.enable"); await S("Runtime.enable");
    await S("Emulation.setDeviceMetricsOverride", { width, height: width < 600 ? 844 : 1000, deviceScaleFactor: 1, mobile: width < 600 });
    await S("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.clear(); sessionStorage.clear(); ${signedIn ? SIGNED_IN : ""} } catch {}` });
    await S("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });
    const asked = [];
    listeners.push(async (m) => {
      if (m.sessionId !== sessionId || m.method !== "Fetch.requestPaused") return;
      const { requestId, request } = m.params;
      const u = new URL(request.url);
      const answer = (status, body) => S("Fetch.fulfillRequest", { requestId, responseCode: status, responseHeaders: [{ name: "content-type", value: "application/json" }, { name: "cache-control", value: "no-store" }],
        body: Buffer.from(JSON.stringify(body)).toString("base64") }).catch(() => {});
      if (u.origin === base && u.pathname.startsWith("/api/")) {
        const body = request.postData ?? (request.postDataEntries ?? []).map((e) => Buffer.from(e.bytes ?? "", "base64").toString()).join("");
        asked.push({ method: request.method, path: u.pathname, ...(body ? { body: JSON.parse(body) } : {}) });
        if (u.pathname === "/api/me" && request.method === "GET") return signedIn ? answer(200, { handles: ["walker-test"], household: "hh:walker-test-house" }) : answer(401, { error: "unauthorized" });
        if (u.pathname === `/api/calendar/readerkeeper-test/${slug}` && request.method === "GET")
          return answer(200, { as_of: baked.as_of, event: { ...bakedEvent(eid), rsvps: { total: onList.length, residents: [...onList] } } });
        if (u.pathname === "/api/household" && request.method === "POST") {
          const b = JSON.parse(body || "{}");
          if (b.do === "rsvp" && b.args?.withdraw === true && b.args?.event === eid) {
            onList = onList.filter((h) => h !== b.args.handle);
            return answer(200, { did: "rsvp", result: { event: eid, handle: b.args.handle, withdrawn: true, receipt: `withdrawn: ${b.args.handle} is off the guest list of ${eid}.` } });
          }
          return answer(422, { error: "fixture: not the take-back this scene expects" });
        }
        return answer(404, { error: "fixture: not part of this scene" });
      }
      (u.origin === base ? S("Fetch.continueRequest", { requestId }) : S("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" })).catch(() => {});
    });
    const loaded = new Promise((ok) => listeners.push((m) => { if (m.sessionId === sessionId && m.method === "Page.loadEventFired") ok(); }));
    await S("Page.navigate", { url: `${base}/events/readerkeeper-test/${slug}/` });
    await Promise.race([loaded, new Promise((r) => setTimeout(r, 20000))]);
    const js = async (e) => (await S("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.value;
    const until = async (e, what) => { const end = Date.now() + 15000; while (!(await js(e))) { if (Date.now() > end) throw new Error(`${name} at ${width}: timed out waiting for ${what}`); await new Promise((r) => setTimeout(r, 80)); } };
    if (signedIn) await until(`(() => { const f = document.querySelector("[data-rsvp-form]"); return !!f && !f.hidden && f.getClientRects().length > 0; })()`, "the signed-in RSVP form");
    else await until(`(() => { const b = document.querySelector("[data-rsvp-signin]"); return !!b && b.getClientRects().length > 0; })()`, "the sign-in button");
    if (press) {
      const c = await js(`(() => { const b = document.querySelector("[data-rsvp-leave-as]"); b.scrollIntoView({ block: "center", behavior: "instant" }); const r = b.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const hit = document.elementFromPoint(x, y); return { x, y, hit: !!hit && (hit === b || b.contains(hit)) }; })()`);
      if (!c.hit) throw new Error(`${name} at ${width}: the button is not under its own centre`);
      for (const type of ["mousePressed", "mouseReleased"]) await S("Input.dispatchMouseEvent", { type, x: c.x, y: c.y, button: "left", clickCount: 1 });
      await until(`(() => { const r = document.querySelector("[data-rsvp-receipt]"); return !!r && !r.hidden && /off the guest list/.test(r.textContent) && document.querySelectorAll("[data-rsvp-leave-as]").length === 0; })()`, "the receipt, and the button gone");
    }
    await new Promise((r) => setTimeout(r, 600));   // fonts and the layout's own paint settle
    for (const [frame, anchor] of frames) {
      await js(`(() => { document.querySelector(${JSON.stringify(anchor)}).scrollIntoView({ block: "start", behavior: "instant" }); scrollBy({ top: -16, behavior: "instant" }); return true; })()`);
      await new Promise((r) => setTimeout(r, 300));
      const { data } = await S("Page.captureScreenshot", { format: "png" });
      const file = `${name}${frame}-${width}.png`;
      writeFileSync(join(OUT, file), Buffer.from(data, "base64"));
      facts.frames.push({ name: file, page: `/events/readerkeeper-test/${slug}/`, width, scrolledTo: anchor, signedIn, rsvp: await js(RSVP), announcements: await js(ANN), asked: [...asked] });
    }
    await send("Target.closeTarget", { targetId }).catch(() => {});
  }
}
try {
  await scene("1-open-on-list", "reading-by-the-lamp-test", { signedIn: true, frames: [["", "[data-rsvp]"]] });
} finally {
  try { ws.close(); } catch {} try { process.kill(-child.pid, "SIGKILL"); } catch {} server.close(); rmSync(profile, { recursive: true, force: true });
  writeFileSync(join(OUT, "facts.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts.frames.map((f) => ({ n: f.name, rsvp: f.rsvp, ann: f.announcements.map((a) => a.from), asked: f.asked.map((a) => `${a.method} ${a.path}${a.body ? " " + JSON.stringify(a.body.args) : ""}`) })), null, 1));
}
