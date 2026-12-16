// POS-1669 / Site #649: an UNTRACKED site-prep `shots --setup` module (in review/, kept out of the repo by .gitignore). It opens the
// notification bell's panel on the ACTUAL built page, signed in as an INVENTED household with INVENTED received mail:
//   - an invented token in localStorage (no real key) and an invented /me (household "tern-desk-login", resident "tern-desk");
//   - /data/letters.json and /data/ledger.json answered with invented rows (below), in the browser; every other /api request is logged
//     and refused (404); site-prep aborts anything leaving the preview's origin. Nothing is written anywhere and no resident acts;
//   - "seen" state in localStorage: two of the five letters already read.
// The press is a real pointer input at the bell's centre (CDP mouse click at 1440, CDP touch tap at 390), after checking what receives
// that point. The wait and the checks THROW: the panel must open with exactly the pin's expected rows, badge and bell name.
// POS1669_PIN=main | head picks the expectation (main 4ea73e9b, whose bell source equals the merge base e66eb16b's; head 3228238).

const PIN = process.env.POS1669_PIN;
if (PIN !== "main" && PIN !== "head") throw new Error("POS1669_PIN must be main or head");

const ME = { handles: ["tern-desk"], household: "tern-desk-login", visitor: false };
const L = (id, from, date) => ({ id, from, to: "tern-desk", toList: ["tern-desk"], date, box: "inbox", subject: "invented", body: "invented" });
// the Slow-Boat Snail's shape: pica-wing's newest letter was WRITTEN 12-13 but its boat came in on 12-15, after rook-ledger's
const LETTERS = [
  L("ash-heron-2026-12-11-invented", "ash-heron", "2026-12-11"),
  L("pica-wing-2026-12-12-invented", "pica-wing", "2026-12-12"),
  L("rook-ledger-2026-12-14-invented", "rook-ledger", "2026-12-14"),
  L("pica-wing-2026-12-13-invented", "pica-wing", "2026-12-13"),
  L("quill-wren-2026-12-15-invented", "quill-wren", "2026-12-15"),
];
const D = (id, from, date) => ({ kind: "delivery", date, id, from, to: "tern-desk", thread: null });
// the ledger, one line per delivery in the order the ferry made them (its line order is the delivery order)
const LEDGER = [
  D("ash-heron-2026-12-11-invented", "ash-heron", "2026-12-11"),
  D("pica-wing-2026-12-12-invented", "pica-wing", "2026-12-12"),
  D("rook-ledger-2026-12-14-invented", "rook-ledger", "2026-12-14"),
  D("pica-wing-2026-12-13-invented", "pica-wing", "2026-12-15"),
  D("quill-wren-2026-12-15-invented", "quill-wren", "2026-12-15"),
];
const SEEN = ["ash-heron-2026-12-11-invented", "quill-wren-2026-12-15-invented"];

// what each pin's bell draws for this data (read from the source at each pin): [text, read?]
const ROWS = {
  main: [   // every group by its newest WRITTEN day, read and unread mixed
    ["✉a letter from quill-wren arrived for tern-desk · 2026-12-15", true],
    ["✉a letter from rook-ledger arrived for tern-desk · 2026-12-14", false],
    ["✉2 letters from pica-wing for tern-desk · 2026-12-13", false],
    ["✉a letter from ash-heron arrived for tern-desk · 2026-12-11", true],
  ],
  head: [   // unread above read, each by its newest DELIVERY (ledger line), showing the day that boat came in
    ["✉2 letters from pica-wing for tern-desk · 2026-12-15", false],
    ["✉a letter from rook-ledger arrived for tern-desk · 2026-12-14", false],
    ["✉a letter from quill-wren arrived for tern-desk · 2026-12-15", true],
    ["✉a letter from ash-heron arrived for tern-desk · 2026-12-11", true],
  ],
}[PIN];
const BELL_NAME = { main: "Notifications", head: "Notifications: 3 new letters from 2 senders" }[PIN];

const seen = [];
export default async function setup({ context, size }) {
  seen.length = 0;
  await context.addInitScript(({ seenIds }) => {
    if (sessionStorage.getItem("pos1669.staged")) return;   // stage once per context
    sessionStorage.setItem("pos1669.staged", "1");
    localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "invented-fixture", obtained: Date.now(), expires_in: 3600 }));
    localStorage.setItem("pm.notif.seen.tern-desk-login", JSON.stringify({ ids: seenIds, ts: Date.now() }));
    localStorage.setItem("pm.notif.residency.tern-desk-login", JSON.stringify({ celebrated: true }));
    localStorage.removeItem("pm.notif.mailcache.tern-desk-login");
  }, { seenIds: SEEN });
  await context.route((u) => /\/api\//.test(u.pathname) || u.pathname === "/data/letters.json" || u.pathname === "/data/ledger.json", (route) => {
    const req = route.request();
    const u = new URL(req.url());
    seen.push(`${req.method()} ${u.origin}${u.pathname}`);
    const json = (status, body) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
    if (req.method() === "GET" && u.pathname === "/data/letters.json") return json(200, LETTERS);
    if (req.method() === "GET" && u.pathname === "/data/ledger.json") return json(200, LEDGER);
    if (req.method() === "GET" && /\/api\/me$/.test(u.pathname)) return json(200, ME);
    return json(404, { error: "invented office: nothing else here" });
  });
  console.log(`[pos1669 ${size}] setup: pin=${PIN}, invented household tern-desk-login (tern-desk), 5 invented letters, 2 seen`);
}

export async function after({ page, size }) {
  const BELL = "[data-notif-bell]", PANEL = "[data-notif-panel]";
  // the bell shows only once /me answered and the mail was read; the badge is painted closed
  await page.waitForFunction(() => { const r = document.querySelector("[data-notif]"); const b = document.querySelector("[data-notif-badge]"); return !!r && !r.hidden && !!b && !b.hidden; }, null, { timeout: 20000 });
  const b = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { top: r.top, bottom: r.bottom, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; }, BELL);
  const vh = await page.evaluate(() => innerHeight);
  if (!(b.top >= 0 && b.bottom <= vh)) throw new Error(`the bell is not inside the viewport: ${JSON.stringify(b)}`);
  const receiver = await page.evaluate(({ x, y, s }) => { const e = document.elementFromPoint(x, y); const bell = document.querySelector(s);
    return { tag: e?.tagName ?? null, insideBell: !!(bell && e && bell.contains(e)) }; }, { x: b.cx, y: b.cy, s: BELL });
  if (!receiver.insideBell) throw new Error(`the press point is covered: ${JSON.stringify(receiver)}`);
  const closed = await page.evaluate((s) => ({ name: document.querySelector(s).getAttribute("aria-label"), expanded: document.querySelector(s).getAttribute("aria-expanded"), badge: document.querySelector("[data-notif-badge]").textContent }), BELL);
  const input = size === "390" ? "touch tap (CDP Input.dispatchTouchEvent via page.touchscreen.tap)" : "mouse click (CDP Input.dispatchMouseEvent via page.mouse.click)";
  if (size === "390") await page.touchscreen.tap(b.cx, b.cy); else await page.mouse.click(b.cx, b.cy);
  await page.waitForFunction((s) => { const p = document.querySelector(s); return !!p && !p.hidden && p.querySelectorAll(".pm-notif-row").length > 0; }, PANEL, { timeout: 10000 });
  await page.waitForTimeout(300);
  const facts = await page.evaluate(({ P, B }) => {
    const panel = document.querySelector(P), r = panel.getBoundingClientRect(), bell = document.querySelector(B);
    return { rows: [...panel.querySelectorAll(".pm-notif-row")].map((a) => [a.textContent.replace(/\s+/g, " ").trim(), a.classList.contains("pm-notif-read")]),
      heading: panel.querySelector(".pm-notif-heading")?.textContent ?? null, seenButton: !panel.querySelector("[data-notif-seen]").hidden,
      panelRect: [Math.round(r.top), Math.round(r.bottom), Math.round(r.left), Math.round(r.right)], bellName: bell.getAttribute("aria-label"),
      expanded: bell.getAttribute("aria-expanded"), badge: document.querySelector("[data-notif-badge]").textContent, innerWidth, innerHeight, scrollY };
  }, { P: PANEL, B: BELL });
  const fail = [];
  if (JSON.stringify(facts.rows) !== JSON.stringify(ROWS)) fail.push(`rows: expected ${JSON.stringify(ROWS)}`);
  if (facts.bellName !== BELL_NAME) fail.push(`bell name: expected ${JSON.stringify(BELL_NAME)}`);
  if (facts.badge !== "2") fail.push("badge: expected 2 (unread senders)");
  if (facts.expanded !== "true") fail.push("aria-expanded is not true");
  if (!(facts.panelRect[0] >= 0 && facts.panelRect[1] <= facts.innerHeight && facts.panelRect[2] >= 0 && facts.panelRect[3] <= facts.innerWidth)) fail.push("the whole panel is not inside the viewport");
  if (!seen.some((s) => s.endsWith("/data/letters.json"))) fail.push("the bell never read the (invented) letters");
  console.log(`POS1669-BELL-RECEIPT ${JSON.stringify({ pin: PIN, size, closed, pressAt: [Math.round(b.cx), Math.round(b.cy)], receiver, input, ...facts, requests: seen })}`);
  if (fail.length) throw new Error(`POS1669 bell receipt failed: ${fail.join("; ")}`);
}
