// review/ui88/setup.mjs — site-prep's setup module for UI-88's pictures (local review kit, git-ignored; never committed to the product).
// The real built landing with /var/tmp/ui55/ui88/kit/stage88.mjs's staged PUBLIC register (an anonymous reader's, 13 December). The hero's pictures
// are the media door's own -256 copies of the five newest, served here from local copies fetched anonymously from the door (the camera refuses
// every off-site request); a scene can make chosen copies fail. Nobody signs in; nothing is sent.
//   ?ui88=first     every copy answers: the newest picture on, its credit, after its fade (the before tree has no pictures: its default hero)
//   ?ui88=bright    only the brightest copy answers (the white-paper watercolour, window 333): the four others FAIL, the bright one is shown
//   ?ui88=fade      only the 4th and 5th answer: the 4th on, then caught mid-crossfade into the brightest
//   ?ui88=reduced   reduced motion, every copy answers: one picture, held well past its turn; how many copies were asked for
//   ?ui88=none      every copy fails: the default stays, no credit, no blank
// Facts go to $UI88_OUT/<scene>-<width>-facts.json, and a BACKDROP shot (the hero with its words hidden in place, same layout) to
// <scene>-<width>-backdrop.png, from which the PR's contrast is measured behind each word.
import { mkdirSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const OUT = process.env.UI88_OUT;
const COPIES = "/var/tmp/ui55/ui88/originals"; // the gallery's own pictures (Facet's choice C), fetched anonymously from the door
const BRIGHT = "d90df503504f18b31813fa98fec025010e199bd234eaaa2dfebaa894540645c8.jpg";
const FOURTH = "71f768d4310c4deac0d8a46d38f6f3f92c6c7f3c644f3dab81c4c50ee372424f.jpg";
const sceneOf = (path) => new URL(path, "http://x").searchParams.get("ui88");
const ANSWERS = { first: null, reduced: null, keys: null, resume: null, resumekeys: null, bright: [BRIGHT], fade: [FOURTH, BRIGHT], none: [] }; // null: every copy answers
//   ?ui88=resume      (UI-88 final FIX, 32114d04) REAL pointer input on the button: at 1440 the mouse (page.mouse.click: CDP Input.dispatchMouseEvent
//                     press and release at the button's centre), at 390 a touch tap (page.touchscreen.tap: CDP Input.dispatchTouchEvent). Pause; wait
//                     past a turn; Resume with the pointer/finger left where it was and NO other click; record focus, the button's words and the
//                     picture at once and a turn later. An at-the-moment crop of the button and credit after Resume.
//   ?ui88=resumekeys  the KEYBOARD only (page.keyboard.press: CDP Input.dispatchKeyEvent): Tab from the top to the button, Enter (Pause), wait
//                     past a turn, Enter (Resume) with focus left on the button; the picture at once and a turn later.
//   ?ui88=keys      (Darko's Pause/Resume) the KEYBOARD only: Tab from the top of the page until focus is on the Pause button, Enter, Tab on out of
//                   the credit and away, wait past two turns; Shift+Tab back, Space (Resume). Each step's focus, the button's words and the picture.
let asked = [];

export default async function setup({ page, context, path }) {
  const scene = sceneOf(path);
  if (!scene) return;
  asked = [];
  if (scene === "reduced") await page.emulateMedia({ reducedMotion: "reduce" });
  await context.addInitScript(() => { try { localStorage.removeItem("pm.oauth.token"); sessionStorage.removeItem("pm.oauth.handles"); } catch {} });
  await context.route((u) => u.host === "media.postmark.town", (route) => {
    const name = new URL(route.request().url()).pathname.split("/").pop();
    const ok = (ANSWERS[scene] === null || ANSWERS[scene].includes(name)) && readdirSync(COPIES).includes(name);
    asked.push({ name, at: Date.now(), ok });
    if (!ok) return route.fulfill({ status: 404, contentType: "text/plain", body: "fixture: this copy fails in this scene" });
    return route.fulfill({ status: 200, contentType: name.endsWith(".webp") ? "image/webp" : "image/jpeg", body: readFileSync(join(COPIES, name)) });
  });
  await context.route((u) => /\/api\//.test(u.pathname), (route) => route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ defect: "fixture: signed out" }) }));
}

const BOXES = () => {
  const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  const css = (e, k) => (e ? getComputedStyle(e)[k] : null);
  const h1 = document.querySelector(".pm-landing .hero h1"), solid = document.querySelector("[data-landing-join]"), ghost = document.querySelector("[data-landing-how]");
  const credit = [...document.querySelectorAll("[data-hero-credit]")].find((c) => !c.hidden) ?? null;
  const frames = [...document.querySelectorAll("[data-hero-spark]")];
  return {
    hero: box(document.querySelector(".pm-landing .hero")),
    h1: { box: box(h1), color: css(h1, "color") }, solid: { box: box(solid), color: css(solid, "color"), bg: css(solid, "backgroundImage") }, ghost: { box: box(ghost), color: css(ghost, "color"), border: css(ghost, "borderTopColor") },
    credit: credit ? { box: box(credit), text: credit.textContent.replace(/\s+/g, " ").trim(), link: credit.querySelector("a[data-hero-credit-link]")?.getAttribute("href"), mention: !!credit.querySelector(".rm"), bg: css(credit, "backgroundColor") } : null,
    creditsShown: [...document.querySelectorAll("[data-hero-credit]")].filter((c) => !c.hidden).length,
    on: document.querySelector("[data-hero-sparks]")?.dataset.on ?? null,
    pause: (() => { const b = document.querySelector("[data-hero-pause]"); return b ? { shown: !b.hidden && b.getClientRects().length > 0, name: b.getAttribute("aria-label"), word: b.querySelector("[data-hero-pause-word]")?.textContent, paused: b.dataset.paused, box: box(b), color: css(b, "color"), bg: css(b, "backgroundColor") } : null; })(),
    focus: (() => { const a = document.activeElement; return a && a !== document.body ? (a.getAttribute("data-hero-pause") !== null ? "pause button" : a.getAttribute("data-hero-credit-link") !== null ? "credit link" : a.closest("[data-hero-credits]") ? "in the credit: " + a.tagName : a.tagName + " " + (a.textContent || "").replace(/\s+/g, " ").trim().slice(0, 30)) : "body"; })(),
    frames: frames.map((f) => ({ on: f.classList.contains("on"), opacity: Number(getComputedStyle(f).opacity).toFixed(3), src: f.querySelector("img")?.getAttribute("src")?.split("/").pop() ?? null })),
    loadEventEnd: performance.timing.loadEventEnd, reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
};

async function backdrop(page, file) {
  await page.addStyleTag({ content: ".pm-landing .hero > :not(.hero-sparks){visibility:hidden !important}", }).then((h) => h.evaluate((s) => s.setAttribute("data-ui88-hide", ""))).catch(() => null);
  // the whole hero, even where it runs past a phone's first screen (the buttons do at 390), in page coordinates (scrolled to the top)
  const h = await page.evaluate(() => Math.ceil(document.querySelector(".pm-landing .hero").getBoundingClientRect().bottom + scrollY));
  const w = await page.evaluate(() => document.documentElement.clientWidth);
  await page.screenshot({ path: file, fullPage: true, clip: { x: 0, y: 0, width: w, height: h } });
  await page.evaluate(() => document.querySelectorAll("[data-ui88-hide]").forEach((s) => s.remove()));
}

export async function after({ page, path, size }) {
  const scene = sceneOf(path);
  if (!scene) return;
  const w = size === "390" ? 390 : 1440;
  mkdirSync(OUT, { recursive: true });
  await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
  const hasFrames = await page.evaluate(() => !!document.querySelector("[data-hero-sparks]"));
  const onSet = () => page.waitForFunction(() => document.querySelector("[data-hero-sparks]")?.dataset.on !== undefined, null, { timeout: 20000 }).then(() => true, () => false);
  const facts = { scene, width: w, path, hasFrames, t0: Date.now() };
  if (scene === "first" || scene === "bright") {
    facts.came = hasFrames ? await onSet() : false;
    await page.waitForTimeout(2900); // the 2.4 s fade, done
  } else if (scene === "fade") {
    facts.came = await onSet();
    await page.waitForFunction(() => document.querySelector("[data-hero-sparks]")?.dataset.on === "4", null, { timeout: 30000 }).catch(() => null);
    await page.waitForTimeout(700); // into the crossfade
    facts.midFade = await page.evaluate(BOXES);
    await backdrop(page, join(OUT, `${scene}-${w}-backdrop.png`));
    facts.midFadeShotAt = Date.now();
  } else if (scene === "reduced") {
    facts.came = await onSet();
    const firstOn = await page.evaluate(BOXES);
    facts.onAtStart = firstOn.on;
    await page.waitForTimeout(12000); // past a whole turn (9 s)
  } else if (scene === "none") {
    await page.waitForTimeout(4000);
  } else if (scene === "resume" || scene === "resumekeys") {
    facts.came = await onSet();
    await page.waitForTimeout(2900);
    const step = async (what) => { const s = await page.evaluate(BOXES); (facts.steps ??= []).push({ what, at: Date.now() - facts.t0, focus: s.focus, on: s.on, pause: s.pause && { shown: s.pause.shown, word: s.pause.word, name: s.pause.name, paused: s.pause.paused } }); return s; };
    await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo({ top: 0, left: 0, behavior: "instant" }); });
    let s = await step("start");
    let press;
    if (scene === "resume") {
      // the button's centre, in the viewport: scroll it into view first if a phone's first screen does not reach it
      await page.evaluate(() => document.querySelector("[data-hero-pause]").scrollIntoView({ block: "center", behavior: "instant" }));
      const b = await page.evaluate(() => { const r = document.querySelector("[data-hero-pause]").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      facts.action = w === 390 ? "page.touchscreen.tap at the button's centre (CDP Input.dispatchTouchEvent)" : "page.mouse.click at the button's centre (CDP Input.dispatchMouseEvent: move, press, release); the mouse then stays there";
      press = async () => (w === 390 ? page.touchscreen.tap(b.x, b.y) : page.mouse.click(b.x, b.y));
    } else {
      let tabs = 0;
      while (s.focus !== "pause button" && tabs < 80) { await page.keyboard.press("Tab"); tabs++; s = await page.evaluate(BOXES); }
      facts.tabsToPause = tabs;
      facts.action = `page.keyboard.press (CDP Input.dispatchKeyEvent): ${tabs} x Tab to the button, then Enter; focus is never moved again`;
      press = async () => page.keyboard.press("Enter");
    }
    await press();
    await step("pressed once (Pause)");
    await page.waitForTimeout(11000); // past a whole turn (9 s): the next picture is waiting
    await step("11 s later, paused");
    await press();
    await step("pressed again (Resume), the pointer or focus left where it was, no other click");
    // the at-the-moment witness: the button and the credit just after Resume (a crop of the page, labelled as one)
    const r = await page.evaluate(() => { const c = document.querySelector("[data-hero-credits]").getBoundingClientRect(); return { x: Math.max(0, c.left - 16), y: Math.max(0, c.top + scrollY - 16), w: Math.min(document.documentElement.clientWidth - Math.max(0, c.left - 16), c.width + 32), h: c.height + 32 }; });
    await page.screenshot({ path: join(OUT, `${scene}-${w}-after-resume-crop.png`), fullPage: true, clip: { x: r.x, y: r.y, width: r.w, height: r.h } });
    await page.waitForTimeout(10500); // a turn later
    await step("10.5 s after Resume, nothing else done");
    await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
  } else if (scene === "keys") {
    facts.came = await onSet();
    await page.waitForTimeout(2900);
    const step = async (what) => { const s = await page.evaluate(BOXES); (facts.steps ??= []).push({ what, focus: s.focus, on: s.on, pause: s.pause && { shown: s.pause.shown, word: s.pause.word, name: s.pause.name, paused: s.pause.paused } }); return s; };
    await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo({ top: 0, left: 0, behavior: "instant" }); });
    let tabs = 0, s = await step("start");
    while (s.focus !== "pause button" && tabs < 80) { await page.keyboard.press("Tab"); tabs++; s = await page.evaluate(BOXES); }
    facts.tabsToPause = tabs;
    await step(`after ${tabs} Tab presses`);
    await page.keyboard.press("Enter");
    await step("Enter on the button");
    // Tab on out of the credit (its title link, the maker's mention) and on into the page, so neither focus nor pointer holds any more
    for (let k = 0; k < 6; k++) { await page.keyboard.press("Tab"); s = await page.evaluate(BOXES); if (!/credit|pause/.test(s.focus)) break; }
    await step("tabbed out of the credit");
    await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
    await page.waitForTimeout(19000); // two whole turns (9 s each)
    await step("19 s later, paused, focus elsewhere");
    for (let k = 0; k < 8; k++) { await page.keyboard.press("Shift+Tab"); s = await page.evaluate(BOXES); if (s.focus === "pause button") break; }
    await step("Shift+Tab back to the button");
    await page.keyboard.press("Space");
    await step("Space on the button");
    await page.keyboard.press("Tab"); await page.keyboard.press("Tab"); await page.keyboard.press("Tab");
    await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
    await page.waitForTimeout(10500);
    await step("resumed, focus moved on, 10.5 s later");
    for (let k = 0; k < 8; k++) { await page.keyboard.press("Shift+Tab"); s = await page.evaluate(BOXES); if (s.focus === "pause button") break; }
    await step("Shift+Tab back to the button (the frame shows its keyboard focus)");
    // the focus ring, read and pictured AT this moment (the camera's own frame comes later, after a viewport reset)
    facts.focusRing = await page.evaluate(() => { const b = document.querySelector("[data-hero-pause]"); const cs = getComputedStyle(b); return { active: document.activeElement === b, focusVisible: b.matches(":focus-visible"), outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`, offset: cs.outlineOffset, hasFocus: document.hasFocus() }; });
    const r = await page.evaluate(() => { const b = document.querySelector("[data-hero-pause]").getBoundingClientRect(); return { x: Math.max(0, b.left - 24), y: Math.max(0, b.top + scrollY - 24), w: Math.min(document.documentElement.clientWidth - Math.max(0, b.left - 24), b.width + 360), h: b.height + 48 }; });
    await page.screenshot({ path: join(OUT, `keys-${w}-focus.png`), fullPage: true, clip: { x: r.x, y: r.y, width: r.w, height: r.h } });
    await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
  }
  const b = await page.evaluate(BOXES);
  Object.assign(facts, b, { asked: asked.map((a) => ({ ...a, afterLoad: b.loadEventEnd ? a.at - b.loadEventEnd : null })) });
  if (scene !== "fade") await backdrop(page, join(OUT, `${scene}-${w}-backdrop.png`));
  writeFileSync(join(OUT, `${scene}-${w}-facts.json`), JSON.stringify(facts, null, 2));
}
