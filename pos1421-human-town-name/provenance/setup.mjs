// review/pos1421/setup.mjs — site-prep's setup module for POS-1421's pictures and facts (local review kit, untracked; never committed).
// The front page, on a local build with /var/tmp/ui55/pos1421/stage1421.mjs's INVENTED households, signed in by an invented token the office
// stand-in below answers: no real sign-in, nothing leaves the preview.
//   ?pos1421=named   signed in holding fixture-ash and fixture-birch (their household's public town name: "Marigold Vane")
//   ?pos1421=plain   signed in holding fixture-wren (no town name: the fallback "Wren's human")
//   ?pos1421=public  signed out
//   &trans=out       after the facts, a REAL sign-out with the layout's own control: the frame shows the town's own hero back (the frames without
//                    it stay plain sign-ins)
// Facts per page go to $POS1421_OUT/<scene>-<width>-facts.json: the hero's words, its link, the button, whether the whole name is inside the
// frame and its box, the line after one turn of the household's cycle (9 s), and a real sign-out's reset.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const OUT = process.env.POS1421_OUT;
const HELD = { named: ["fixture-ash", "fixture-birch"], plain: ["fixture-wren"], public: [] };
const sceneOf = (path) => new URL(path, "http://x").searchParams.get("pos1421");
const transOf = (path) => new URL(path, "http://x").searchParams.get("trans");
let asked = [];

export default async function setup({ context, path }) {
  const scene = sceneOf(path);
  if (!scene) return;
  const held = HELD[scene];
  asked = [];
  await context.addInitScript(({ held }) => {
    try {
      if (sessionStorage.getItem("pos1421.seeded")) return;
      sessionStorage.setItem("pos1421.seeded", "1");
      if (held.length) {
        localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "fixture-not-a-key", obtained: Date.now(), expires_in: 3600 }));
        localStorage.setItem("pm.oauth.handles.cache", JSON.stringify(held));
        sessionStorage.setItem("pm.oauth.handles", JSON.stringify(held));
      } else { localStorage.removeItem("pm.oauth.token"); localStorage.removeItem("pm.oauth.handles.cache"); sessionStorage.removeItem("pm.oauth.handles"); }
    } catch {}
  }, { held });
  const json = (route, status, body) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  await context.route((u) => /\/api\//.test(u.pathname), async (route) => {
    const req = route.request(), u = new URL(req.url());
    const p = u.pathname.replace(/^\/api/, "");
    asked.push(`${req.method()} ${p}${u.search}${req.headers().authorization ? " +bearer" : ""}`);
    if (p === "/me") return held.length ? json(route, 200, { handles: held, households: {} }) : json(route, 401, { defect: "fixture: signed out" });
    return json(route, 404, { defect: "fixture: not asked for" });
  });
}

export async function after({ page, path, size }) {
  const scene = sceneOf(path);
  if (!scene) return;
  const w = size === "390" ? 390 : 1440;
  if (scene !== "public") await page.waitForFunction(() => document.querySelector("[data-hero-title]")?.textContent === "Welcome back,", null, { timeout: 15000 });
  await page.waitForTimeout(1200);   // the slide settles
  const hero = () => {
    const t = document.querySelector("[data-hero-title]"), u = document.querySelector("[data-hero-under]"), c = document.querySelector("[data-hero-cta]");
    const r = u.getBoundingClientRect();
    return { title: t.textContent, under: u.textContent, underHtml: u.innerHTML, human: u.getAttribute("data-hero-human"),
      links: [...u.querySelectorAll("a")].map((a) => ({ text: a.textContent, href: a.getAttribute("href") })),
      cta: c ? { text: c.textContent.trim(), href: c.getAttribute("href") } : null,
      box: { top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY), left: Math.round(r.left), right: Math.round(r.right) },
      inFrame: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, clipped: u.scrollWidth > u.clientWidth + 1,
      sideways: document.documentElement.scrollWidth > innerWidth + 1, reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches };
  };
  const trans = transOf(path);
  const facts = { scene, trans, width: w, path, held: HELD[scene], at: await page.evaluate(hero) };
  if (scene === "named") {     // one turn of the household's cycle (8 s): one human, one name, no second slide
    await page.waitForTimeout(9000);
    facts.afterCycle = await page.evaluate(hero);
  }
  if (trans === "out") {    // a REAL sign-out, with the layout's own control: the town's own hero comes back, nothing of the name kept
    const f = await page.evaluate(() => { const b = document.querySelector("[data-auth-signout]"); if (!b) return false; b.click(); return true; });
    if (f) { await page.waitForTimeout(800); facts.afterSignOut = await page.evaluate(hero); }
  }
  facts.asked = asked;
  if (OUT) { mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, `${scene}${trans ? "-trans-" + trans : ""}-${w}-facts.json`), JSON.stringify(facts, null, 2)); }
  await page.evaluate(() => window.scrollTo(0, 0));
}
