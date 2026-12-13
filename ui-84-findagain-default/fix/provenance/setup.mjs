// review/ui84/setup.mjs — site-prep's setup module for UI-84's pictures (local review kit, untracked; never committed to the product).
// The real built household pages of two INVENTED households (/var/tmp/ui55/ui84/stage84.mjs: ui84-many, two residents; ui84-solo, one), neither
// with a Hearth chosen, so each draws Postmark's default. Every office read is answered here with INVENTED rows; nothing leaves the preview (site-prep
// aborts every other origin). The house read's doorstep is POS-1311's shape, as test/hearth-doorstep-browser.test.mjs answers it.
//   ?ui84=<house>-public   signed out: a visitor
//   ?ui84=<house>-owner    signed in holding all the house's residents (an invented token in the page's storage, never a credential)
// Facts per frame go to $UI84_OUT/<scene>-<width>-facts.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = process.env.UI84_OUT;
const HOUSES = { "ui84-many": ["fixture-ash", "fixture-wren"], "ui84-solo": ["fixture-lone"] };
const sceneOf = (path) => new URL(path, "http://x").searchParams.get("ui84");
const keyOf = (scene) => `ui84-${scene.split("-")[0]}`;
const NOW = Date.now();
const iso = (ms) => new Date(ms).toISOString();
let asked = [];

function houseRead(key, handles, held, doorstep) {
  const agg = {
    read: "house", household: key, next_crossing: { crossing: 231, at: iso(NOW + 5 * 3600e3) },
    stakes: { scope: handles, at_risk: 0, next_settlement: { at: iso(NOW + 5 * 3600e3) } },
    residents: Object.fromEntries(handles.map((h, i) => [h, { handle: h, stamps: { assets: 4 + i }, stances: { stances_awaiting: i === 0 ? 1 : 0 },
      awaiting: { summary: { new_inbound: held.includes(h) ? 2 : 0 }, unplaced_bounces: [] } }])),
    outboxes: Object.fromEntries(handles.map((h, i) => [h, i === 0 ? [{ id: `${h}-letter-1`, to: handles[1] ?? "office", delivered_at: iso(NOW - 3600e3),
      first_line: "The lamp is lit on the porch." }] : []])),
    quests: Object.fromEntries(handles.map((h) => [h, { quests: [] }])),
  };
  if (!doorstep) return agg;
  agg.doorstep = { serves: "household.house.doorstep", household: key, as_of: iso(NOW - 60e3), viewer: held.length ? "house" : "town",
    town: { quests: { open: 1, rows: [{ id: "invented-q", class: "quest", title: "An invented quest", reward: null, from: "town.posts" }] }, event: { now: null, next: null },
      votes: { open: 0, rows: [] }, headline: null, lines: [] } };
  if (held.length) Object.assign(agg.doorstep, {
    scope: { held, of: handles.length },
    you: { needs: { count: 1, lines: [{ what: "1 invented letter waits on a word", from: "household.needs-you" }] },
      residents: held.map((h) => ({ handle: h, state: "ready", unread: 2, progress: [] })) },
    here: { residents: held.map((h, i) => ({ handle: h, state: "ready", place: { what: ["the Invented Steps", "the Invented Pier"][i % 2], from: "world.you" },
      nearby: { what: "", from: "world.who", active: [], more_active: 0, quiet: 0 }, happening: [] })) },
  });
  return agg;
}

// THE FIX ROUND (Facet's grouped FIX on #616): two bounded scenes.
//   ?ui84=many-owner&focus=desk   the owner's desk, its cream Needs-you note in the frame, with the note's computed colours read from the page
//   /votes/?ui84v=closed           the Ballot Box with the Hearth ballot CLOSED (an INVENTED read in the closed ballot's shape: `the-hoard` first,
//                                  Postmark's `default` 12, `ledger` 10), each candidate's caption, tally and "see it" read from the page
const VOTES = { topics: [{ topic: "hearth-default", status: "closed", title: "Postmark's default Hearth: which design should every new house open in? (invented read)",
  window: "Staking closed (invented)", cap_per_household_per_candidate: 20, candidates: [
    { candidate: "the-hoard", credit: "the-hoard", staked: 73, backing_households: 6, link: "https://github.com/postmark-town/postmark/tree/main/PROJECTS/household-hearths/the-hoard" },
    { candidate: "default", credit: "postmark", staked: 12, backing_households: 2, link: "https://github.com/postmark-town/postmark/tree/main/PROJECTS/household-hearths/default" },
    { candidate: "ledger", credit: "postmark", staked: 10, backing_households: 2, link: "https://github.com/postmark-town/postmark/tree/main/PROJECTS/household-hearths/ledger" }] }] };
const votesScene = (path) => new URL(path, "http://x").searchParams.get("ui84v");

export default async function setup({ context, path }) {
  if (votesScene(path)) {
    asked = [];
    await context.route((u) => /\/api\//.test(u.pathname), (route) => {
      const u = new URL(route.request().url()); asked.push(`${route.request().method()} ${u.pathname}`);
      const body = u.pathname.replace(/^\/api/, "") === "/votes" ? VOTES : { defect: "fixture: not asked for" };
      return route.fulfill({ status: body === VOTES ? 200 : 404, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
    });
    return;
  }
  const scene = sceneOf(path);
  if (!scene) return;
  const key = keyOf(scene), handles = HOUSES[key];
  const held = scene.endsWith("-owner") ? handles : [];
  asked = [];
  await context.addInitScript(({ held }) => {
    try {
      if (sessionStorage.getItem("ui84.seeded")) return;
      sessionStorage.setItem("ui84.seeded", "1");
      if (held.length) {
        localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "fixture-not-a-key", obtained: Date.now(), expires_in: 3600 }));
        localStorage.setItem("pm.oauth.handles.cache", JSON.stringify(held));
        sessionStorage.setItem("pm.oauth.handles", JSON.stringify(held));
      } else { localStorage.removeItem("pm.oauth.token"); localStorage.removeItem("pm.oauth.handles.cache"); sessionStorage.removeItem("pm.oauth.handles"); }
    } catch {}
  }, { held });
  const json = (route, status, body) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
  await context.route((u) => /\/api\//.test(u.pathname), async (route) => {
    const req = route.request(), u = new URL(req.url());
    const p = u.pathname.replace(/^\/api/, "");
    asked.push(`${req.method()} ${p}${u.search}${req.headers().authorization ? " +bearer" : ""}`);
    if (p === "/me") return held.length ? json(route, 200, { handles: held, households: {} }) : json(route, 401, { defect: "fixture: signed out" });
    if (p === "/households" && u.searchParams.get("h")) return json(route, 200, { registry: { households: { [key]: { hearth: null } } } });
    if (p === "/household" && u.searchParams.get("read") === "house") return json(route, 200, houseRead(key, handles, held, u.searchParams.get("doorstep") === "true"));
    return json(route, 404, { defect: "fixture: not asked for" });
  });
}

const FACTS = `(() => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden";
  const stage = document.querySelector("[data-hearth-stage]");
  const text = (e) => (e ? e.textContent.replace(/\\s+/g, " ").trim() : null);
  const parts = stage ? [...stage.querySelectorAll("[data-hearth-slot], [data-hx-slot], hearth-doorstep, [data-hx-dq]")] : [];
  const doorstep = stage && (stage.querySelector("[data-hx-dq='doorstep']") || stage.querySelector("[data-hx-dq]"));
  return {
    entry: stage?.getAttribute("data-hearth-entry") ?? null, view: stage?.getAttribute("data-hearth-view") ?? null,
    // the site scopes a design's own class names, so the design is read by its words: Findagain's room headings, the old default's band
    findagain: stage ? [...stage.querySelectorAll("h2")].some((h) => text(h) === "Who lives here") : false,
    oldDefault: stage ? [...stage.querySelectorAll("h2")].some((h) => text(h) === "The residents") : false,
    headings: stage ? [...stage.querySelectorAll("h2")].filter(vis).map(text).slice(0, 14) : [],
    credit: stage ? text([...stage.querySelectorAll("footer p, p")].find((p) => /Findagain is The Hoard's design/.test(p.textContent)) ?? null) : null,
    houseLine: text(stage?.querySelector("[data-hx-house], .hx-house, hearth-house")),
    residents: stage ? [...stage.querySelectorAll(".rm-name, [data-hx-resident] .rm-name")].filter(vis).map(text).slice(0, 6) : [],
    doorstep: doorstep ? { shown: vis(doorstep), text: text(doorstep)?.slice(0, 400) } : null,
    desk: (() => { const h = stage ? [...stage.querySelectorAll("h2")].find((x) => text(x) === "The desk") : null; const d = h?.closest("section");
      return d ? { shown: vis(d), text: text(d)?.slice(0, 300) } : null; })(),
    hoardWords: ["Maria", "Nyx", "Opie", "Ember", "(300, 20)", "dragon"].filter((w) => (stage?.textContent ?? "").includes(w)),
    picker: (() => { const p = document.querySelector("[data-hearth-picker]"); return p ? text(p).slice(0, 200) : null; })(),
    sideways: document.documentElement.scrollWidth > innerWidth + 1,
    stageBox: stage ? (() => { const r = stage.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height)]; })() : null,
  };
})()`;

// any CSS colour as painted bytes (a 1x1 canvas), and the contrast of a foreground over the first opaque background behind an element
const COLOURS = `(() => {
  const rgba = (s) => { const c = document.createElement("canvas"); c.width = c.height = 1; const x = c.getContext("2d"); x.fillStyle = "rgba(0,0,0,0)"; x.fillStyle = s; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2); };
  const ground = (e) => { for (let x = e; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); if (c.a > 0.5) return { c, at: x.className || x.tagName }; } return null; };
  const hex = (c) => "#" + [c.r, c.g, c.b].map((v) => v.toString(16).padStart(2, "0")).join("");
  return (e) => { if (!e) return null; const g = ground(e), f = rgba(getComputedStyle(e).color); return { text: e.textContent.replace(/\\s+/g, " ").trim().slice(0, 80), fg: hex(f), bg: g && hex(g.c), on: g && g.at, contrast: g ? ratio(f, g.c) : null,
    shown: e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden" }; };
})()`;

export async function after({ page, path, size }) {
  const w = size === "390" ? 390 : 1440;
  if (votesScene(path)) {
    await page.waitForSelector(".votes .v-cand", { timeout: 20000 }).catch(() => null);
    await page.waitForTimeout(800);
    const facts = await page.evaluate(`(() => {
      const topic = [...document.querySelectorAll(".votes .v-topic")].find((t) => /Hearth/.test(t.textContent)) ?? null;
      if (topic) window.scrollTo({ top: Math.max(0, Math.round(topic.getBoundingClientRect().top + scrollY - 16)), left: 0, behavior: "instant" });
      const cands = topic ? [...topic.querySelectorAll(".v-cand")].map((c) => { const a = c.querySelector("a.v-cand-link");
        return { name: c.querySelector(".v-cand-name")?.textContent.replace(/\\s+/g, " ").trim() ?? null, staked: c.querySelector(".v-cand-n")?.textContent.replace(/\\s+/g, " ").trim() ?? null,
          link: a ? { href: a.getAttribute("href"), livePreview: a.getAttribute("data-hearth-preview"), rel: a.getAttribute("rel") } : null }; }) : [];
      return { closedShown: !!topic && /closed/i.test(topic.textContent), title: topic?.querySelector("h3")?.textContent.trim() ?? null, candidates: cands,
        sideways: document.documentElement.scrollWidth > innerWidth + 1 };
    })()`);
    await page.waitForTimeout(300);
    if (OUT) { mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, `votes-closed-${w}-facts.json`), JSON.stringify({ width: w, path, ...facts, asked }, null, 2)); }
    return;
  }
  const scene = sceneOf(path);
  if (!scene) return;
  const focus = new URL(path, "http://x").searchParams.get("focus");
  await page.waitForSelector("[data-hearth-stage]", { timeout: 20000 }).catch(() => null);
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.waitForTimeout(2000);
  // the frame starts at the Hearth's own top (the design's first room), or (focus=desk) at the desk's room, scrolled instantly
  await page.evaluate((focus) => {
    const s = document.querySelector("[data-hearth-stage]");
    const desk = focus === "desk" && s ? [...s.querySelectorAll("h2")].find((h) => h.textContent.trim() === "The desk") : null;
    const at = desk ?? s;
    if (at) window.scrollTo({ top: Math.max(0, Math.round(at.getBoundingClientRect().top + scrollY - 12)), left: 0, behavior: "instant" });
  }, focus);
  await page.waitForTimeout(400);
  const facts = { scene, focus, width: w, path, held: scene.endsWith("-owner") ? HOUSES[keyOf(scene)] : [], ...(await page.evaluate(FACTS)), asked };
  // the cream Needs-you note: its heading, caption, body and any mention, each colour as painted, over the note's own background
  facts.needs = await page.evaluate(`(() => { const C = ${COLOURS}; const n = document.querySelector("[data-hearth-stage] [data-hearth-slot='needs-you']");
    if (!n) return null; const r = n.getBoundingClientRect();
    return { shown: n.getClientRects().length > 0 && !n.hidden, box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], inFrame: r.top >= 0 && r.bottom <= innerHeight,
      heading: C(n.querySelector("h2")), caption: C(n.querySelector(".hd-meta, [data-hearth-part='caption']")), body: C(n.querySelector("p, li")),
      names: [...n.querySelectorAll(".rm .rm-name")].slice(0, 3).map(C) }; })()`);
  if (OUT) { mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, `${scene}${focus ? "-" + focus : ""}-${w}-facts.json`), JSON.stringify(facts, null, 2)); }
}
