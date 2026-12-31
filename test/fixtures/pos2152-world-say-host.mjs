// pos2152-world-say-host.mjs — the setup for POS-2152's pictures of the World page's Say sheet AS THE SITE SERVES IT: `site-prep shots <dir>
// '/world/?show=yourself' '/world/?show=resident' --tree <tree> --setup test/fixtures/pos2152-world-say-host.mjs`, after `site-prep world <tree> <World
// sha>` has staged the World build to be shown. The page ignores `show`; it names the voice this setup picks. At 1440 the sheet is opened from the rail's
// Say; at 390, where the rail is not shown, from a Reply in the conversation column. Every press is the browser's own (a mouse click at 1440, a tap at 390).
//
// THE SCENE IS INVENTED, the World package's own say-reply test town: the residents rig-actor ("Rig Actor") and rig-mate ("Rig Mate") of an invented
// household, the package's own conversation fixtures, and an invented office answering on this page's own origin (pm.office.base), which moves nothing
// anywhere. The live office is never read. The Site's own resident form (CORE-178, through the World page's identity entry) draws a resident it has a
// face for; these residents are not in the town, so the setup adds their two invented faces to the page's served faces (`data-world-faces`) as the page
// is served, and the Site's renderer draws them as it draws any resident: picture, name in their colour, underlined, linked to their page path (which
// does not exist for invented residents). Each picture prints one receipt line, `POS2152-RECEIPT {...}`, to site-prep's output.

import { readFileSync } from "node:fs";

const PKG = new URL("../../node_modules/postmark-world/", import.meta.url);
const { TABLE, roomFind, circle50101 } = await import(new URL("tools/circle-reader-fixtures.mjs", PKG).href);
const { townRegionMarks } = await import(new URL("spectator/viewer.mjs", PKG).href);

const ACTOR = "rig-actor", MATE = "rig-mate", OFFICE_PATH = "/__pos2152-office";
const SERVED = JSON.parse(readFileSync(new URL("WORLD/world-state.json", PKG), "utf8"));
const HOUSE = SERVED.marks.filter((m) => m?.kind === "parcel" && m.at && Number.isFinite(m.at.x)).find((m) => m.at.x > -1500 && m.at.x < 4000 && m.at.y > -2800 && m.at.y < 7000) ?? null;
const STAND = { x: HOUSE?.at?.x ?? 0, y: HOUSE?.at?.y ?? 0 };
const ROOM = roomFind().find.room;
const FACES = { [ACTOR]: { name: "Rig Actor", color: "#d65f3f", avatar: null }, [MATE]: { name: "Rig Mate", color: "#3fa7d6", avatar: null } };
const META = { generated: "2026-12-14T00:00:00Z", residents: { [ACTOR]: { name: "Rig Actor", color: "#d65f3f", household: "Rig House" }, [MATE]: { name: "Rig Mate", color: "#3fa7d6", household: "Rig House" } } };
const READ = {
  handle: ACTOR, standpoint: { ...STAND, name: "the rig's standpoint", stance: "embodied" }, within: [], nearby: [],
  records: Object.fromEntries(townRegionMarks(SERVED.marks).map((m) => [m.id, m])), telling: "The rig's air is clear.", present: { residents: [] },
  actions: [{ action: "say", dispatches_to: "world_say", grant: "yours", class: "say", blurb: "say something where you stand" }],
  you: { here: "Cave Interior", at: { ...STAND } },
};
const THREAD = {
  id: ROOM.id, place: ROOM.place, at: { x: STAND.x + 40, y: STAND.y + 20 }, extent: { x0: STAND.x + 30, y0: STAND.y + 10, x1: STAND.x + 50, y1: STAND.y + 30 },
  aboard: false, live: true, voice_count: 14, participants: ROOM.participants, started: ROOM.started, latest: ROOM.latest,
  voices: TABLE.slice(-3).map((l) => ({ handle: l.handle, said: l.said, at: l.at })),
};
const json = (route, status, body) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body), headers: { "access-control-allow-origin": "*" } });
/** the invented office's answer to one request, as the World package's say-reply test answers it */
function office(route) {
  const req = route.request(), url = new URL(req.url()), p = url.pathname.slice(OFFICE_PATH.length);
  if (req.method() === "POST") return json(route, 422, { error: "bounce", defect: "nothing is said in a picture" });
  if (p === "/ops/whoami") return json(route, 200, { principal: false, household: "rig-house", handles: [ACTOR, MATE] });
  if (p === "/world/my-marks") return json(route, 200, { drafts: [], docket: [], published: [], backed: [], counts: { drafts: 0, docket: 0, published: 0, backed: 0 }, complete: true });
  if (p === "/world/apex") return json(route, 200, READ);
  if (p === "/world/present") return json(route, 200, { at: 187.5, residents: [] });
  if (p === "/world/walkers") return json(route, 200, { at: 187.5, walkers: [], standing: [{ handle: ACTOR, x: STAND.x, y: STAND.y, standing: true }] });
  if (p === "/world/conversations") {
    if (url.searchParams.get("room") === ROOM.id) return json(route, 200, roomFind());
    if (url.searchParams.get("circle") === "50101") return json(route, 200, circle50101());
    if (url.searchParams.has("room") || url.searchParams.has("circle")) return json(route, 422, { error: "bounce", defect: "no such conversation in the picture" });
    return json(route, 200, { now: ROOM.latest, earshot_m: 45, fade_minutes: 20, hearable_since: "2026-11-14T00:00:00.000Z", close_minutes: null, live: [THREAD], closed: [] });
  }
  return json(route, 404, { error: "bounce", defect: "no such door in the picture" });
}
const unattr = (s) => s.replace(/&quot;/g, '"').replace(/&#34;/g, '"').replace(/&amp;/g, "&");
const attrOf = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

export default async function setup({ page, context, base }) {
  const origin = new URL(base).origin;
  await context.addInitScript(([officeBase, actor]) => {
    try {
      localStorage.setItem("pm.office.base", officeBase);
      localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "invented-pos2152-picture", obtained: Date.now(), expires_in: 3600 }));
      localStorage.setItem("pm.world.act_as", actor);
    } catch { /* the page stands without it */ }
  }, [origin + OFFICE_PATH, ACTOR]);
  await page.route(`**${OFFICE_PATH}/**`, office);
  await page.route("**/world-engine/residents-meta.json", (route) => json(route, 200, META));
  // the page as served, with the two invented residents' faces added to the faces it already carries (nothing else in it changes)
  await page.route((u) => u.origin === origin && u.pathname === "/world/", async (route) => {
    const res = await route.fetch();
    const html = await res.text();
    const out = html.replace(/data-world-faces="([^"]*)"/, (_, raw) => { let faces = {}; try { faces = JSON.parse(unattr(raw)) || {}; } catch { faces = {}; } return `data-world-faces="${attrOf(JSON.stringify({ ...faces, ...FACES }))}"`; });
    await route.fulfill({ response: res, body: out, headers: { ...res.headers(), "content-type": "text/html; charset=utf-8" } });
  });
}

/** the centre of `sel`, checked to be what is drawn there, then the browser's own press */
async function press(page, size, sel) {
  const el = page.locator(sel).first();
  await el.scrollIntoViewIfNeeded();
  const b = await el.boundingBox();
  if (!b) throw new Error(`${sel} is not on the page`);
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  const hits = await page.evaluate(([s, px, py]) => { const e = document.querySelector(s), at = document.elementFromPoint(px, py); return !!e && !!at && (e.contains(at) || at.contains(e)); }, [sel, x, y]);
  if (!hits) throw new Error(`nothing of ${sel} is drawn at its centre`);
  if (size === "390") await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
}

export async function after({ page, path, size }) {
  const show = new URL(path, "http://x").searchParams.get("show") || "yourself";
  await page.waitForFunction(() => !!window.__pmViewer, null, { timeout: 60000 });
  await page.evaluate(() => { const el = document.querySelector(".wv-tour-skip"); if (el && el.offsetParent) el.click(); });
  await page.waitForFunction((id) => !!document.querySelector(`[data-convo="${id}"] .wv-convo-disc`), ROOM.id, { timeout: 30000 });
  if (size === "390") {
    const disc = await page.evaluate((id) => { const r = document.querySelector(`[data-convo="${id}"] .wv-convo-disc`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, ROOM.id);
    await page.touchscreen.tap(disc.x, disc.y);
    await page.waitForFunction((id) => !!document.querySelector(".wv-homecol:not([hidden]) [data-circle-reader]") || !!document.querySelector(`[data-choose="convo:${id}"]`), ROOM.id, { timeout: 10000 }).catch(() => {});
    if (await page.$(`[data-choose="convo:${ROOM.id}"]`)) await press(page, size, `[data-choose="convo:${ROOM.id}"]`);
    await page.waitForSelector('.wv-homecol .cr-reply[data-reply="50101"]', { timeout: 20000 });
    await press(page, size, '.wv-homecol .cr-reply[data-reply="50101"]');
  } else {
    await page.waitForSelector('.wv-actions:not([hidden]) [data-action-verb="say"]', { timeout: 60000 });
    await press(page, size, '.wv-actions [data-action-verb="say"]');
  }
  await page.waitForSelector(".wv-say-sheet .wv-say-who-opt", { timeout: 10000 });
  await page.waitForFunction(() => /Cave Interior/.test(document.querySelector(".wv-say-sheet .wv-say-shoulder-words")?.textContent ?? document.querySelector(".wv-say-sheet .wv-say-shoulder")?.textContent ?? ""), null, { timeout: 15000 });
  if (show === "resident") {
    await press(page, size, ".wv-say-sheet .wv-say-who-opt:nth-child(2)");
    await page.waitForFunction(() => document.querySelector('.wv-say-sheet .wv-say-who-opt[aria-pressed="true"]')?.dataset.sayVoice === "resident", null, { timeout: 5000 });
  }
  await page.locator(".wv-say-sheet .wv-say-text").click();
  await page.keyboard.type("The lamp by the door is lit.");
  await page.evaluate(() => document.querySelector(".wv-say-sheet .wv-say-send")?.scrollIntoView({ block: "nearest" }));
  await page.waitForTimeout(400);
  const state = await page.evaluate(() => {
    const s = document.querySelector(".wv-say-sheet"), row = s?.querySelector(".wv-say-shoulder"), w = s?.querySelector(".wv-say-shoulder-words");
    const mention = row?.querySelector(".rm-speaker, .rm");
    return {
      voice: s?.querySelector('.wv-say-who-opt[aria-pressed="true"]')?.dataset.sayVoice ?? null,
      choices: [...(s?.querySelectorAll(".wv-say-who-opt") ?? [])].map((b) => b.textContent),
      line: row && !row.hidden ? (w?.textContent ?? row.textContent).replace(/\s+/g, " ").trim() : null,
      mention: mention ? { tag: mention.tagName.toLowerCase(), href: mention.getAttribute("href"), text: mention.textContent.replace(/\s+/g, " ").trim(), color: getComputedStyle(mention).color, underline: getComputedStyle(mention).textDecorationLine } : null,
      sideways: document.documentElement.scrollWidth > innerWidth,
      viewer: document.querySelector("#app") ? "mounted" : "missing",
    };
  });
  console.log(`POS2152-RECEIPT ${JSON.stringify({ size, show, ...state })}`);
}
