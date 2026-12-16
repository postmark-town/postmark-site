// pos1637-shots-setup.mjs — site-prep's setup module for POS-1637's /mail/ pictures (local review kit, untracked; never committed).
// The page is a local build of the claimed Site tree with INVENTED letters and residents staged where the real page imports them
// (/var/tmp/ui55/pos1637/stage.mjs, restored after the shots). Nothing is fetched from an office; site-prep aborts any off-origin request.
// Scenes, by the path's `pos1637=` word (the page reads no such parameter):
//   cards      the first cards as drawn (scrolled to the list)
//   name       a real pointer press (a touch tap at 390) on the first card's first resident name: the frame is where it lands
//   thread     a real press on the first card's "Open letter thread" link: the frame is where it lands
//   keys       real Tab presses from the top of the page into the first card: each focus stop on the card is recorded with its visible focus
//              style; frames are saved with the name and with the thread link focused; then Enter on the thread link: the frame is where it lands
//   keys-name  Tab to the first card's first resident name, then Enter: the frame is where it lands
// Each scene writes what it did and where it landed to $POS1637_OUT/<scene>-<width>.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = process.env.POS1637_OUT ?? "/var/tmp/ui55/pos1637/out";
const sceneOf = (path) => new URL(path, "http://x").searchParams.get("pos1637") ?? "cards";
const record = (scene, size, data) => { mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, `${scene}-${size}.json`), JSON.stringify(data, null, 1)); };

// what has the focus now, said plainly, with whether it shows a focus ring
const focusNow = (page) => page.evaluate(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return { tag: "body" };
  const card = el.closest(".pm-thread-card");
  const cs = getComputedStyle(el);
  return {
    tag: el.tagName.toLowerCase(), cls: String(el.className?.baseVal ?? el.className ?? ""), href: el.getAttribute("href"),
    text: (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 80), label: el.getAttribute("aria-label"),
    inFirstCard: !!card && card === document.querySelector(".pm-thread-card"),
    focusVisible: el.matches(":focus-visible"), outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`,
    boxShadow: cs.boxShadow,
  };
});

async function press(page, selector, phone) {
  const el = page.locator(selector).first();
  if (!(await el.count())) return { pressed: false, why: `no ${selector}` };
  await el.scrollIntoViewIfNeeded();
  // the element's FIRST line box, not its bounding box: a long name wraps, and the box of a wrapped inline spans both lines, so its middle
  // can fall between them, on the text around the name
  const at = await page.evaluate((sel) => { const r = document.querySelector(sel).getClientRects()[0]; return { x: r.left + Math.min(r.width / 2, 12), y: r.top + r.height / 2 }; }, selector);
  const hit = await page.evaluate(({ x, y, sel }) => { const t = document.elementFromPoint(x, y); const want = document.querySelector(sel); return { hitIsTarget: !!t && !!want && (t === want || want.contains(t)), hit: t ? t.tagName.toLowerCase() + "." + String(t.className?.baseVal ?? t.className) : null }; }, { ...at, sel: selector });
  const before = page.url();
  if (phone) await page.touchscreen.tap(at.x, at.y);
  else { await page.mouse.move(at.x, at.y); await page.mouse.down(); await page.mouse.up(); }
  await page.waitForURL((u) => u.href !== before, { timeout: 15_000 }).catch(() => {});
  await page.waitForLoadState("domcontentloaded").catch(() => {});
  return { pressed: true, at, ...hit, from: before, landed: page.url() };
}

/** After a real Tab, the page scrolls the focused element into view itself, smoothly (postmark.css: `scroll-behavior: smooth`). Wait for that
 *  scroll to settle (scrollY unchanged across five checks 100 ms apart, at most 4 s), then record the active element's box against the viewport
 *  and its outline, and take the frame. Nothing here scrolls or focuses: it only waits and reads. */
async function settledFocusShot(page, path) {
  let last = null, still = 0;
  for (let i = 0; i < 40 && still < 5; i++) {
    const y = await page.evaluate(() => Math.round(scrollY));
    still = y === last ? still + 1 : 0; last = y;
    await page.waitForTimeout(100);
  }
  const at = await page.evaluate(() => {
    const el = document.activeElement, r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return {
      active: { tag: el.tagName.toLowerCase(), cls: String(el.className ?? ""), href: el.getAttribute("href"), text: (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 80) },
      box: { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) },
      viewport: { width: innerWidth, height: innerHeight, scrollY: Math.round(scrollY) },
      inViewport: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth,
      focusVisible: el.matches(":focus-visible"), outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`,
    };
  });
  await page.screenshot({ path });
  return { ...at, settledChecks: still, frame: path };
}

/** Tab from the top until the focus is on `want` inside the first card (or leaves the card after entering it); every stop on the card recorded */
async function tabTo(page, want, { max = 400, shot = null } = {}) {
  const stops = [];
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const f = await focusNow(page);
    if (f.inFirstCard) {
      stops.push({ tab: i + 1, ...f });
      if (shot && f.cls.split(/\s+/).includes(shot.cls)) { shot.measured = await settledFocusShot(page, shot.path); shot.taken = true; }
      if (want(f)) return { reached: true, stops };
    } else if (stops.length) return { reached: false, stops, left: f };
  }
  return { reached: false, stops };
}

export default async function () { /* the build is the fixture: nothing to route */ }

export async function after({ page, path, size }) {
  const phone = String(size) === "390", scene = sceneOf(path);
  await page.waitForSelector(".pm-thread-card", { timeout: 30_000 });
  const cards = await page.evaluate(() => [...document.querySelectorAll(".pm-thread-card")].slice(0, 3).map((c) => ({
    tag: c.tagName.toLowerCase(), href: c.getAttribute("href"),
    names: [...c.querySelectorAll(".t-meta .rm")].map((m) => ({ tag: m.tagName.toLowerCase(), handle: m.dataset.rm, href: m.getAttribute("href"), name: m.querySelector(".rm-name")?.textContent })),
    plain: (c.querySelector(".t-meta")?.textContent ?? "").replace(/\s+/g, " ").trim().split(" — ")[0],
    open: c.querySelector(".t-open") ? { href: c.querySelector(".t-open").getAttribute("href"), text: c.querySelector(".t-open").textContent, label: c.querySelector(".t-open").getAttribute("aria-label") } : null,
  })));
  if (scene === "cards") { await page.locator(".thread-list").scrollIntoViewIfNeeded(); record(scene, size, { cards }); return; }
  if (scene === "name") { const r = await press(page, ".pm-thread-card .t-meta .rm", phone); record(scene, size, { cards, ...r, wanted: cards[0]?.names?.[0] ?? null }); return; }
  if (scene === "thread") { const r = await press(page, ".pm-thread-card .t-open", phone); record(scene, size, { cards, ...r, wanted: cards[0]?.open ?? null }); return; }
  if (scene === "keys" || scene === "keys-name") {
    await page.mouse.move(2, 2);   // the pointer off the page's controls; the page's own first Tab begins at the top
    const nameShot = { cls: "rm", path: join(OUT, `focus-name-${size}.png`) };
    const toName = await tabTo(page, (f) => f.cls.split(/\s+/).includes("rm"), { shot: nameShot });
    if (scene === "keys-name") {
      const before = page.url();
      await page.keyboard.press("Enter");
      await page.waitForURL((u) => u.href !== before, { timeout: 15_000 }).catch(() => {});
      record(scene, size, { cards, toName, from: before, landed: page.url() });
      return;
    }
    // on from the name to the thread's own link, Tab by Tab
    const stops = [...toName.stops]; let reachedOpen = false, threadShot = null;
    for (let i = 0; i < 12 && !reachedOpen; i++) {
      await page.keyboard.press("Tab");
      const f = await focusNow(page);
      stops.push({ tab: "+" + (i + 1), ...f });
      if (f.cls.split(/\s+/).includes("t-open")) { reachedOpen = true; threadShot = await settledFocusShot(page, join(OUT, `focus-thread-${size}.png`)); }
      if (!f.inFirstCard) break;
    }
    const before = page.url();
    if (reachedOpen) { await page.keyboard.press("Enter"); await page.waitForURL((u) => u.href !== before, { timeout: 15_000 }).catch(() => {}); }
    record(scene, size, { cards, reachedName: toName.reached, reachedOpen, stops, focusShots: { name: nameShot.measured ?? null, thread: threadShot }, from: before, landed: page.url() });
  }
}
