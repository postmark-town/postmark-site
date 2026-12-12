// review/pos1421/landing.mjs — site-prep's setup module for POS-1421's visitor-landing pictures (local review kit, untracked; never committed).
// The REAL built front page, signed out (a visitor: the landing). No office read is answered (every /api/ call is refused 404, every other
// origin aborted by site-prep): the page shows its build's own words. Nothing is signed in, no resident acts.
//   ?vl=rest   the hero at rest: the frame a visitor first sees; the scroll cue's facts, the brand's gap, the home card's link
//   ?vl=tap    the same, then a REAL press on "See how it works ↓": a touch (CDP Input.dispatchTouchEvent) on the 390 phone, a mouse press
//              (Input.dispatchMouseEvent) at 1440, each at the button's centre after checking the button is what is there; the frame is
//              where the page then is. Also a real touch held 900 ms on the scroll cue (the tester's "a tap selects the word"), and what it selected.
// Facts per page go to $POS1421_OUT/<scene>-<width>-facts.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const OUT = process.env.POS1421_OUT;
const sceneOf = (path) => new URL(path, "http://x").searchParams.get("vl");

export default async function setup({ context, path }) {
  if (!sceneOf(path)) return;
  await context.addInitScript(() => { try { localStorage.removeItem("pm.oauth.token"); sessionStorage.removeItem("pm.oauth.handles"); } catch {} });
  await context.route((u) => /\/api\//.test(u.pathname), (route) => route.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
}

const FACTS = `(() => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== "none";
  const c = document.querySelector(".pm-landing .scroll-cue"), cs = c && getComputedStyle(c), cb = c && c.getBoundingClientRect();
  const how = document.querySelector("[data-landing-how]"), hb = how && how.getBoundingClientRect();
  const brand = document.querySelector(".pm-landing .brand"), world = document.querySelector(".pm-landing .navlinks a");
  const letters = document.getElementById("letters");
  return {
    landing: vis(document.querySelector(".pm-landing")), scrollY: Math.round(scrollY), hash: location.hash,
    lettersTop: letters ? Math.round(letters.getBoundingClientRect().top) : null,
    how: how ? { text: how.textContent.trim(), href: how.getAttribute("href"), box: [Math.round(hb.left), Math.round(hb.top), Math.round(hb.width), Math.round(hb.height)] } : null,
    cue: c ? { text: c.textContent.trim(), ariaHidden: c.getAttribute("aria-hidden"), userSelect: cs.userSelect || cs.webkitUserSelect, pointerEvents: cs.pointerEvents,
      font: cs.fontFamily.split(",")[0], size: cs.fontSize, letterSpacing: cs.letterSpacing, color: cs.color, box: [Math.round(cb.left), Math.round(cb.top), Math.round(cb.width), Math.round(cb.height)],
      inFrame: cb.top >= 0 && cb.bottom <= innerHeight } : null,
    brandGap: brand && world && world.getClientRects().length ? +(world.getBoundingClientRect().left - brand.getBoundingClientRect().right).toFixed(1) : null,
    homeCard: (() => { const a = document.querySelector("[data-p-link]"); return a ? { href: a.getAttribute("href"), owner: document.querySelector('[data-landing-slot="home-chip"] .rm')?.dataset.rm ?? null } : null; })(),
    selection: String(getSelection()), sideways: document.documentElement.scrollWidth > innerWidth + 1,
  };
})()`;

export async function after({ page, context, path, size }) {
  const scene = sceneOf(path);
  if (!scene) return;
  const w = size === "390" ? 390 : 1440;
  await page.waitForSelector(".pm-landing [data-landing-how]", { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.waitForTimeout(800);
  const facts = { scene, width: w, path, rest: await page.evaluate(FACTS) };
  if (scene === "tap") {
    const cdp = await context.newCDPSession(page);
    const centre = (sel) => page.evaluate((s) => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); const x = b.left + b.width / 2, y = b.top + b.height / 2;
      const hit = document.elementFromPoint(x, y); return { x, y, hit: hit ? (hit === e || e.contains(hit) ? "itself" : hit.className || hit.tagName) : null }; }, sel);
    if (w === 390) {
      // FIRST the tester's second line: a touch held 900 ms at the scroll cue's centre, and what the page then has selected (the cue is in the hero,
      // at the page's top); then the selection is cleared and the page put back at its top, untouched, for the button's press
      await page.evaluate(() => document.querySelector(".pm-landing .scroll-cue").scrollIntoView({ block: "center" }));   // on a phone the cue sits under the fold
      await page.waitForTimeout(300);
      const q = await centre(".pm-landing .scroll-cue");
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: q.x, y: q.y }] });
      await page.waitForTimeout(900);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.waitForTimeout(400);
      facts.cueTouch = { at: [Math.round(q.x), Math.round(q.y)], hit: q.hit, selection: await page.evaluate(() => String(getSelection())), scrollY: await page.evaluate(() => Math.round(scrollY)) };
      await page.evaluate(() => { getSelection().removeAllRanges(); scrollTo(0, 0); });
      await page.waitForTimeout(500);
    }
    // THEN the button: a real press at its centre; the frame site-prep takes next is wherever this press left the page
    const c = await centre("[data-landing-how]");
    facts.press = { input: w === 390 ? "touch" : "mouse", at: [Math.round(c.x), Math.round(c.y)], hit: c.hit, scrollYBefore: await page.evaluate(() => Math.round(scrollY)) };
    if (w === 390) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x, y: c.y }] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } else {
      for (const type of ["mousePressed", "mouseReleased"]) await cdp.send("Input.dispatchMouseEvent", { type, x: c.x, y: c.y, button: "left", clickCount: 1 });
    }
    await page.waitForTimeout(1800);
    facts.afterPress = await page.evaluate(FACTS);
    await cdp.detach();
  }
  if (OUT) { mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, `${scene}-${w}-facts.json`), JSON.stringify(facts, null, 2)); }
}
