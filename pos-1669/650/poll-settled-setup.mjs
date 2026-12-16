// POS-1669 / Site #650: an UNTRACKED site-prep `shots --setup` module (in review/, which .gitignore keeps out of the repo), adapted from the
// author's committed recipe test/fixtures/poll-capture-setup.mjs at 35392d01 (POLL_SCENE=settled). The VARIATIONS, named:
//   1. the same invented settled card, answered the same way; every other /api request is logged and refused (404), so the page sends
//      nothing anywhere and nothing is written;
//   2. the press is a real pointer input at the button's centre: a CDP mouse click at 1440 and a CDP touch tap at 390 (the 390 context is
//      site-prep's isMobile/hasTouch phone). Before it, a labelled user scroll (CDP mouse wheel) brings the button and the space under it
//      into view, and the element at the press point is checked to be the button. No locator.click(): it would scroll by itself;
//   3. the wait THROWS: the line must leave "Asking the office…", read exactly the pin's expected all-clear, and (at the PR head) carry
//      role="status", with the button enabled and both the button and the whole answer inside the viewport. The recipe's
//      .catch(() => {}) would have let a failed wait take a picture anyway.
// POS1669_PIN=main | head picks the expected text. Invented data only: no sign-in, no household, no resident act, no credential.

const PIN = process.env.POS1669_PIN;
if (PIN !== "main" && PIN !== "head") throw new Error("POS1669_PIN must be main or head");

const SETTLED_CARD = {   // byte for byte the recipe's SETTLED_CARD
  freshness: {
    tense: "settled",
    settled_as_of: "0381f9d4c0ffee00", // invented record id
    fields: {
      "address.body": { tense: "settled", act: "address-body" },
      "address.data": { tense: "settled", act: "address-fields" },
      home: { tense: "settled", act: "home" },
      profile: { tense: "settled", act: "profile" },
      window_state: { tense: "settled", act: "window" },
    },
  },
};

// the all-clear each pin's src/lib/freshness.mjs::describePoll returns for that card (read from the source at each pin)
const EXPECT = {
  main: "Polled just now — nothing has moved. The office is serving exactly what this page was built from (record 0381f9d4).",
  head: "Polled just now — on their papers (card, home page, profile and window) nothing has moved. On those papers, the office is serving exactly what this page was built from (record 0381f9d4). Letters aren't part of this check: new mail reaches this page when it is next rebuilt.",
}[PIN];
const ROLE = { main: null, head: "status" }[PIN];

const seen = [];
export default async function setup({ context, size }) {
  seen.length = 0;   // one context per size
  await context.route(/\/api\//, (route) => {
    const req = route.request();
    const u = new URL(req.url());
    seen.push(`${req.method()} ${u.origin}${u.pathname}`);
    if (req.method() === "GET" && /\/api\/residents\/[^/?#]+$/.test(u.pathname))
      return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(SETTLED_CARD) });
    return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "invented office: nothing else here" }) });
  });
  console.log(`[pos1669 ${size}] setup: pin=${PIN}, the resident door answers the invented settled card; every other /api request 404s`);
}

const rectOf = (page, sel) => page.evaluate((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right, cx: r.left + r.width / 2, cy: r.top + r.height / 2 } : null; }, sel);

export async function after({ page, size }) {
  const BTN = "[data-fresh-poll]", LINE = "[data-fresh-line]";
  await page.waitForSelector(BTN, { state: "visible", timeout: 20000 });
  const vh = await page.evaluate(() => innerHeight);
  // a user's scroll (CDP mouse wheel), in steps, until the button sits in the upper part of the viewport with room for the answer below
  const y0 = await page.evaluate(() => scrollY);
  for (let i = 0; i < 40; i++) {
    const r = await rectOf(page, BTN);
    const want = vh * 0.25;
    if (r.top >= 0 && Math.abs(r.top - want) < 40) break;
    await page.mouse.move(Math.min(200, (await page.evaluate(() => innerWidth)) / 2), vh / 2);
    await page.mouse.wheel(0, Math.max(-300, Math.min(300, r.top - want)));
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(300);
  const y1 = await page.evaluate(() => scrollY);
  const b = await rectOf(page, BTN);
  if (!(b.top >= 0 && b.bottom <= vh)) throw new Error(`the Poll button is not inside the viewport after the scroll: ${JSON.stringify(b)}`);
  // what receives a press at the button's centre (no tour, drawer or banner over it)
  const receiver = await page.evaluate(({ x, y, s }) => { const e = document.elementFromPoint(x, y); const btn = document.querySelector(s);
    return { tag: e?.tagName ?? null, text: (e?.textContent || "").trim().slice(0, 40), insideButton: !!(btn && e && btn.contains(e)) }; }, { x: b.cx, y: b.cy, s: BTN });
  if (!receiver.insideButton) throw new Error(`the press point is covered: ${JSON.stringify(receiver)}`);
  const before = await page.evaluate((s) => ({ disabled: document.querySelector(s).disabled, text: document.querySelector(s).textContent.trim() }), BTN);
  const input = size === "390" ? "touch tap (CDP Input.dispatchTouchEvent via page.touchscreen.tap)" : "mouse click (CDP Input.dispatchMouseEvent via page.mouse.click)";
  const asked = Date.now();
  if (size === "390") await page.touchscreen.tap(b.cx, b.cy); else await page.mouse.click(b.cx, b.cy);
  // THROWS on time-out: no picture of a wait that failed
  await page.waitForFunction((s) => { const l = document.querySelector(s); return !!l && !l.hidden && !/^Asking the office/.test(l.textContent || "") && (l.textContent || "").trim().length > 0; }, LINE, { timeout: 15000 });
  await page.waitForTimeout(200);
  const facts = await page.evaluate(({ L, B }) => {
    const line = document.querySelector(L), btn = document.querySelector(B), r = line.getBoundingClientRect(), br = btn.getBoundingClientRect(), a = document.activeElement;
    return { line: (line.textContent || "").replace(/\s+/g, " ").trim(), lineRole: line.getAttribute("role"), lineClass: line.className, lineHidden: line.hidden,
      lineRect: [Math.round(r.top), Math.round(r.bottom)], buttonRect: [Math.round(br.top), Math.round(br.bottom)], buttonDisabled: btn.disabled,
      focus: a === btn ? "the Poll button" : a === document.body ? "the page body" : (a?.tagName || "none"), innerWidth, innerHeight, scrollY };
  }, { L: LINE, B: BTN });
  const fail = [];
  if (facts.line !== EXPECT) fail.push(`text: expected ${JSON.stringify(EXPECT)}`);
  if (facts.lineRole !== ROLE) fail.push(`role: expected ${ROLE}`);
  if (facts.buttonDisabled) fail.push("the button is still disabled");
  if (!(facts.lineRect[0] >= 0 && facts.lineRect[1] <= facts.innerHeight)) fail.push("the whole answer is not inside the viewport");
  if (!(facts.buttonRect[0] >= 0 && facts.buttonRect[1] <= facts.innerHeight)) fail.push("the button is not inside the viewport");
  const residentCalls = seen.filter((s) => /^GET .*\/api\/residents\//.test(s)).length;
  if (residentCalls < 1) fail.push("the page never asked the (invented) resident door");
  console.log(`POS1669-RECEIPT ${JSON.stringify({ pin: PIN, size, scroll: { method: "user wheel scroll (CDP mouseWheel)", from: y0, to: y1 }, buttonBefore: before, pressAt: [Math.round(b.cx), Math.round(b.cy)], receiver, input, waited_ms: Date.now() - asked, ...facts, api: seen })}`);
  if (fail.length) throw new Error(`POS1669 receipt failed: ${fail.join("; ")}`);
}
