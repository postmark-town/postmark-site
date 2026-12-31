// pos2056-fund-choice-wired.mjs — the setup for POS-2056's pictures of the choice at stake, wired: `site-prep shots <dir>
// '/fund/keeping-ec2/?show=…' --tree <tree> --setup test/fixtures/pos2056-fund-choice-wired.mjs`. The page ignores the query; it only names what
// this setup does, with the browser's own input (a tap on a phone, a mouse click on a desktop, at the centre of what is drawn there, and keys):
//   default      the form as it opens, "comes home at the close" picked; nothing pressed
//   home         3 stamps typed and the stake pressed as it opens: the request carries no choice
//   stay         "stays from month to month" picked, 3 typed, the stake pressed: the look and the stake both carry keep: "stay"
//   keys         the same by keyboard alone after one tap into the stamps box: 3, Tab, ArrowDown, Tab, Enter
//   unsure       stays, pressed, and no clear answer comes back; pressed again, the page sends nothing and offers another
//   unsure-home  then "comes home" picked: the offer goes, and nothing is sent
//   again        then the offer pressed: the second stake goes out with the choice it was offered with
// The scene is the first half's invented one (pos2056-fund-stake-shots.mjs: an invented reader and household, the live office never read). The
// office's stake door is answered here, in its own shape, by an invented office that moves nothing anywhere. Every request the page sends to it
// is recorded, and each picture prints one receipt line, `POS2056-RECEIPT {...}`, to site-prep's output.

import scene, { after as drawn } from "./pos2056-fund-stake-shots.mjs";

const COMES_BACK = { stay: "not at a close until you change it: it stays in the pot from close to close, and counts at each one", home: "whole, at the next close" };

export default async function setup(args) {
  const { page, path } = args;
  const show = new URL(path, "http://x").searchParams.get("show") || "default";
  await scene(args);
  const sent = (args.sent = []);
  let liquid = 12, stakes = 0;
  // registered after the scene's, so it answers first; anything that isn't the stake door falls through to the scene
  await page.route("**/api/**", (route) => {
    const req = route.request();
    if (req.method() !== "POST") return route.fallback();
    let body = null;
    try { body = JSON.parse(req.postData() || "null"); } catch { /* recorded as null */ }
    if (body?.do !== "stake") return route.fallback();
    const a = body.args || {};
    sent.push(a);
    const keep = a.keep ?? null;
    const choice = { keep, comes_back: keep === "stay" ? COMES_BACK.stay : COMES_BACK.home };
    const reply = (status, b) => route.fulfill({ status, contentType: "application/json", body: b === null ? "" : JSON.stringify(b) });
    if (a.preview) return reply(200, { did: "stake", result: { preview: true, did: "stake", if_liquid: liquid, stamps: { you_hold: { liquid, staked: 0 }, this_act: { stamps: Math.min(a.stamps, liquid) } }, choice } });
    stakes++;
    // the unsure scenes: the first stake gets no clear answer (a gateway's 504, nothing moved); a second, on the reader's word, lands
    if (show.startsWith("unsure") || (show === "again" && stakes === 1)) return reply(504, null);
    const n = Math.min(a.stamps, liquid);
    liquid -= n;
    return reply(200, { did: "stake", result: { did: "stake", requested: a.stamps, applied: n, balance_after: liquid, mode: { says: "a stake on a funding pot" }, choice: { ...choice, ...(keep === "stay" ? { lot: "invented-lot" } : {}) } } });
  });
}

/** The centre of `sel` and whether what is drawn there is inside it; then the browser's own press at that point. */
async function hit({ page, size }, sel) {
  await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "center", behavior: "instant" }), sel);
  await page.waitForTimeout(250);
  const c = await page.evaluate((s) => {
    const el = document.querySelector(s), r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, at = document.elementFromPoint(x, y);
    return { x, y, hits: !!at && el.contains(at) };
  }, sel);
  if (!c.hits) throw new Error(`nothing of ${sel} is drawn at its centre`);
  if (size === "390") await page.touchscreen.tap(c.x, c.y); else await page.mouse.click(c.x, c.y);
  return c.hits;
}

const STAY = "[data-stake-keep] label:has(input[value=stay])", HOME = "[data-stake-keep] label:has(input[value=back])";
const STAMPS = "[data-stake-form] [name=stamps]", BUTTON = "[data-stake-form] button[type=submit]", AGAIN = "[data-stake-again]";
const receiptText = (page) => page.evaluate(() => { const r = document.querySelector("[data-stake-receipt]"); return r && !r.hidden ? r.textContent : ""; });
/** Waits for an answer other than `was` that isn't the page's own "staking…". */
const answered = (page, was) => page.waitForFunction((w) => { const r = document.querySelector("[data-stake-receipt]"); return !!r && !r.hidden && r.textContent !== w && !/staking…/.test(r.textContent); }, was, { timeout: 15000 });

export async function after(args) {
  const { page, path, size } = args;
  await drawn(args);
  const show = new URL(path, "http://x").searchParams.get("show") || "default";
  const hits = [];
  const type3 = async () => { hits.push(await hit(args, STAMPS)); await page.keyboard.type("3"); };
  const press = async (sel = BUTTON) => { const was = await receiptText(page); hits.push(await hit(args, sel)); await answered(page, was); };
  if (show === "home") { await type3(); await press(); }
  if (show === "stay") { hits.push(await hit(args, STAY)); await type3(); await press(); }
  if (show === "keys") {
    await type3();
    const was = await receiptText(page);
    await page.keyboard.press("Tab"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Tab"); await page.keyboard.press("Enter");
    await answered(page, was);
  }
  if (show.startsWith("unsure") || show === "again") {
    hits.push(await hit(args, STAY)); await type3(); await press(); await press();
    await page.waitForSelector(`${AGAIN}:not([hidden])`, { timeout: 15000 });
    if (show === "unsure-home") { hits.push(await hit(args, HOME)); await page.waitForTimeout(300); }
    if (show === "again") await press(AGAIN);
  }
  await page.waitForTimeout(300);
  const state = await page.evaluate(() => {
    const r = document.querySelector("[data-stake-receipt]"), again = document.querySelector("[data-stake-again]");
    return {
      picked: document.querySelector("[data-stake-keep] input:checked")?.value ?? null,
      receipt: r && !r.hidden ? r.textContent.replace(/\s+/g, " ").trim() : null,
      offer: again && !again.hidden ? again.textContent.replace(/\s+/g, " ").trim() : null,
      fine: document.querySelector(".f-stake-fine")?.textContent.replace(/\s+/g, " ").trim(),
      sideways: document.documentElement.scrollWidth > innerWidth,
    };
  });
  console.log(`POS2056-RECEIPT ${JSON.stringify({ size, show, centreHits: hits.length && hits.every(Boolean) ? hits.length : 0, sent: args.sent, ...state })}`);
  // what the scene is about in the window: the receipt when there is one, else the choice, its button and its line
  await page.evaluate(() => {
    const r = document.querySelector("[data-stake-receipt]");
    (r && !r.hidden ? r : document.querySelector("[data-stake-form] button[type=submit]"))?.scrollIntoView({ block: "center", behavior: "instant" });
  });
  await page.waitForTimeout(400);
}
