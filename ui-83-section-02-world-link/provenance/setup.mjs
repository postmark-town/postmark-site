// review/ui83/setup.mjs — site-prep's setup module for UI-83's pictures (local review kit, untracked; never committed to the product).
// The real built front page, SIGNED OUT (no token is seeded; every /api/ call is answered "signed out"), so a reader sees the visitor landing.
// After load, the window is scrolled so section 02's END (the bottom of section#homes.chapter) sits at the bottom of the frame: site-prep's
// viewport frame then shows the map, the home's card and, after the change, the World link. Facts go to $UI83_OUT/<width>-facts.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = process.env.UI83_OUT;
const on = (path) => new URL(path, "http://x").searchParams.has("ui83");

export default async function setup({ context, path }) {
  if (!on(path)) return;
  await context.addInitScript(() => { try { localStorage.removeItem("pm.oauth.token"); localStorage.removeItem("pm.oauth.handles.cache"); sessionStorage.removeItem("pm.oauth.handles"); } catch {} });
  await context.route((u) => /\/api\//.test(u.pathname), (route) => route.fulfill({ status: 401, contentType: "application/json",
    headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ defect: "fixture: signed out" }) }));
}

export async function after({ page, path, size }) {
  if (!on(path)) return;
  const w = size === "390" ? 390 : 1440;
  await page.waitForSelector("section#homes.chapter", { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.waitForTimeout(800);
  // section 02's end at the frame's bottom. INSTANT: the landing scrolls smoothly for a visitor (index.astro's scroll-behavior), so a plain
  // scrollTo would still be moving when the frame is taken
  await page.evaluate(() => {
    const r0 = document.querySelector("section#homes.chapter").getBoundingClientRect();
    window.scrollTo({ top: Math.max(0, Math.round(scrollY + r0.bottom - innerHeight)), left: 0, behavior: "instant" });
  });
  await page.waitForTimeout(500);
  const facts = await page.evaluate(() => {
    const homes = document.querySelector("section#homes.chapter");
    const atlas = homes.querySelector(".atlas"), link = homes.querySelector("[data-landing-world]");
    const r = homes.getBoundingClientRect(), a = atlas.getBoundingClientRect(), l = link?.getBoundingClientRect();
    const fig = [...document.querySelectorAll("#letters .stat")].find((s) => s.querySelector("span")?.textContent.trim() === "households");
    const lens = document.documentElement.getAttribute("data-lens");
    return {
      signedOut: lens === null, landingShown: getComputedStyle(document.querySelector(".pm-landing")).display !== "none",
      num: homes.querySelector(".num")?.textContent.trim(), kicker: homes.querySelector(".kicker")?.textContent.trim(),
      scrollY: Math.round(scrollY), innerHeight, section: { top: Math.round(r.top), bottom: Math.round(r.bottom) }, atlasBottom: Math.round(a.bottom),
      sectionEndInFrame: r.bottom <= innerHeight + 1 && r.bottom > 0,
      figure: fig ? fig.querySelector("b").textContent.trim() : null,
      link: link ? { text: link.textContent.trim(), href: link.getAttribute("href"), box: [Math.round(l.left), Math.round(l.top), Math.round(l.width), Math.round(l.height)],
        inFrame: l.width > 0 && l.height > 0 && l.top >= 0 && l.bottom <= innerHeight && l.left >= 0 && l.right <= innerWidth,
        color: getComputedStyle(link).color, font: getComputedStyle(link).fontFamily.split(",")[0], size: getComputedStyle(link).fontSize } : null,
      sectionLinks: [...homes.querySelectorAll("a")].map((x) => x.getAttribute("href")),
      sideways: document.documentElement.scrollWidth > innerWidth,
    };
  });
  await page.waitForTimeout(300);
  if (OUT) { mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, `${w}-facts.json`), JSON.stringify({ width: w, path, ...facts }, null, 2)); }
}
