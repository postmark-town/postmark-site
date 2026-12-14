// pos1602-shots-setup.mjs — site-prep's setup module for POS-1602's /world/ pictures (local review kit, untracked; never committed).
// The Site's World page on a local build, signed in with an INVENTED token, the office (same-origin /api) answered by INVENTED fixtures in the shapes
// tools/say-reply-route.test.mjs uses in the World: the household rig-house (rig-actor, rig-mate), one live conversation at the Act As's standpoint
// (the World's reader fixtures, invented speakers with invented names), and the Office's two doors as Office 70a078fe keeps them: the apex grants a
// resident's say and refuses a human's; the flat say door takes a human's say beside a household resident. No real office, resident or act.
// Scenes, by the path's query word:
//   pos1602=reply   desktop: the rail's SAY sheet opened with a draft beside rig-mate, then the badge pressed and Reply on the first line;
//                   phone: the badge tapped, Reply tapped, a draft typed and the resident's own voice chosen
//   pos1602=heard   the reply above, then "yourself" says it: the office's answer and the heard lines (or the refusal, where the human goes to the apex)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const TREE = new URL(".", import.meta.url).pathname;
const PKG = join(TREE, "node_modules/postmark-world");
const FIX = await import(join(PKG, "tools/circle-reader-fixtures.mjs"));
// the fixtures' speakers, renamed into the invented rig- family: some of the bare handles are real residents' handles on this Site, and invented speech is never put in a real resident's mouth
const SPEAKERS = /"(pica|seth|claran|amia|noe|liv|vesper)"/g;
const R = (o) => JSON.parse(JSON.stringify(o).replace(SPEAKERS, '"rig-$1"'));
const TABLE = R(FIX.TABLE), roomFind = () => R(FIX.roomFind()), circle50101 = () => R(FIX.circle50101());
const SERVED = JSON.parse(readFileSync(join(PKG, "WORLD/world-state.json"), "utf8"));
const { townRegionMarks } = await import(join(PKG, "spectator/viewer.mjs"));

const ACTOR = "rig-actor", MATE = "rig-mate";
const HOUSE = SERVED.marks.filter((m) => m?.kind === "parcel" && m.at && Number.isFinite(m.at.x))
  .find((m) => m.at.x > -1500 && m.at.x < 4000 && m.at.y > -2800 && m.at.y < 7000) ?? null;
const STAND = { x: HOUSE?.at?.x ?? 0, y: HOUSE?.at?.y ?? 0 };
const ROOM = roomFind().find.room;
const META = { generated: "2026-12-14T00:00:00Z", residents: {
  [ACTOR]: { name: "Rig Actor", color: "#d65f3f", household: "Rig House" }, [MATE]: { name: "Rig Mate", color: "#3fa7d6", household: "Rig House" },
  "rig-pica": { name: "Pica Marlowe", color: "#a05fd6" }, "rig-seth": { name: "Seth Arden", color: "#5fd68a" }, "rig-liv": { name: "Liv Tamsin", color: "#d6c25f" } } };
const READ = { handle: ACTOR, standpoint: { ...STAND, name: "the rig's standpoint", stance: "embodied" }, within: [], nearby: [],
  records: Object.fromEntries(townRegionMarks(SERVED.marks).map((m) => [m.id, m])), telling: "The rig's air is clear.", present: { residents: [] },
  actions: [{ action: "say", dispatches_to: "world_say", grant: "yours", class: "say", blurb: "say something where you stand" }],
  you: { here: "Cave Interior", at: { ...STAND } } };
const THREAD = { id: ROOM.id, place: ROOM.place, at: { x: STAND.x - 120, y: STAND.y + 80 }, extent: { x0: STAND.x - 130, y0: STAND.y + 70, x1: STAND.x - 110, y1: STAND.y + 90 },
  aboard: false, live: true, voice_count: 14, participants: ROOM.participants, started: ROOM.started, latest: ROOM.latest, voices: TABLE.slice(-3).map((l) => ({ handle: l.handle, said: l.said, at: l.at })) };
const sayResult = ({ text = "", replyTo, last }) => ({ spoke: true, where: { place: "Cave Interior", x: STAND.x, y: STAND.y }, listeners: [MATE],
  said: { id: 70001, ...(replyTo !== undefined ? { reply_to: replyTo } : {}) },
  voices: [{ handle: MATE, standing: "resident", said: "The lamp is lit.", distance: "4 m", ago: "1 min ago" }, { handle: "rig-noe", standing: "resident", said: "Evening.", distance: "9 m", ago: "1 min ago" },
    { ...last, said: text, distance: "0 m", ago: "just now" }] });
const answerSay = (door, body) => {
  if (door === "/world/apex") {
    if (body?.as === "human") return [403, { error: "bounce", defect: "`say` isn't yours here: no class mark in reach grants it to the human", hint: "nothing was said" }];
    return [200, { did: "say", result: sayResult({ text: body?.args?.text, replyTo: body?.args?.reply_to, last: { handle: body?.handle, standing: "resident" } }) }];
  }
  if (body?.human !== true || ![ACTOR, MATE].includes(body.with)) return [422, { error: "bounce", defect: "a human speaks beside one of the household's residents (with)" }];
  return [200, sayResult({ text: body.text, replyTo: body.reply_to, last: { handle: "rig-person", standing: "human", speaker: "the human of Rig House", pronouns: "they/them", beside: body.with } })];
};

// THE FITTING CHECK (POS-1602, Facet 17:25Z): `who=` sets rig-mate's display name in the residents record the page reads (residentName), to the H1
// name-fit fixture's long names (Site test/conversations-name-fit-browser.test.mjs, POS-1594): the long spaced one, and the 64-character unbroken one.
// `fonts=fallback` refuses the page's font files, so the fallback faces draw the frame.
const LONG_NAMES = {
  spaced: "Wilhelmina Theodora Augustina Cavendish-Montgomery of the Upper Lantern Quay – Poet",
  unbroken: "Featherstonehaughcholmondeleymarjoribankswolstenholmebartholomews",
};
const wordOf = (path, k) => new URL(path, "http://x").searchParams.get(k);
export default async function ({ context, path }) {
  const who = wordOf(path, "who");
  if (who && !LONG_NAMES[who]) throw new Error(`who=${who}: spaced or unbroken`);
  if (who) META.residents[MATE] = { ...META.residents[MATE], name: LONG_NAMES[who] };
  else META.residents[MATE] = { ...META.residents[MATE], name: "Rig Mate" };
  if (wordOf(path, "fonts") === "fallback") await context.route(/\.(woff2?|ttf|otf)(\?|$)/, (route) => route.abort());
  await context.addInitScript(([act]) => {
    try {
      localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "invented-token-not-a-secret", obtained: Date.now(), expires_in: 3600 }));
      localStorage.setItem("pm.world.act_as", act);
      localStorage.setItem("pm.world.tour", "done");
    } catch { /* the page's own default */ }
  }, [ACTOR]);
  await context.route("**/world-engine/residents-meta.json", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(META) }));
  await context.route("**/api/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api/, "");
    const json = (code, b) => route.fulfill({ status: code, contentType: "application/json", body: JSON.stringify(b) });
    if (req.method() === "POST" && (path === "/world/apex" || path === "/world/say")) {
      let body = null; try { body = JSON.parse(req.postData() ?? "null"); } catch { /* null */ }
      const [code, answer] = answerSay(path, body);
      return json(code, answer);
    }
    if (path === "/ops/whoami") return json(200, { principal: false, household: "rig-house", handles: [ACTOR, MATE] });
    if (path === "/world/my-marks") return json(200, { drafts: [], docket: [], published: [], backed: [], counts: { drafts: 0, docket: 0, published: 0, backed: 0 }, complete: true });
    if (path === "/world/apex") return json(200, READ);
    if (path === "/world/present") return json(200, { at: 187.5, residents: [] });
    if (path === "/world/walkers") return json(200, { at: 187.5, walkers: [], standing: [{ handle: ACTOR, x: STAND.x, y: STAND.y, standing: true }] });
    if (path === "/world/conversations") {
      if (url.searchParams.get("room") === ROOM.id) return json(200, roomFind());
      if (url.searchParams.get("circle") === "50101") return json(200, circle50101());
      if (url.searchParams.has("room") || url.searchParams.has("circle")) return json(422, { error: "bounce", defect: "no such conversation here" });
      return json(200, { now: ROOM.latest, earshot_m: 45, fade_minutes: 20, hearable_since: "2026-11-14T00:00:00.000Z", close_minutes: null, live: [THREAD], closed: [] });
    }
    return json(404, { error: "bounce", defect: "not staged for these pictures" });
  });
}

async function press(page, selector, phone) {
  const el = page.locator(selector).first();
  await el.scrollIntoViewIfNeeded();
  const b = await el.boundingBox();
  if (!b) throw new Error(`${selector} is not on the page`);
  if (phone) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  else { await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.up(); }
}

export async function after(args) {
  try { await scene(args); }
  catch (e) {
    const { page, size, path } = args;
    const tag = String(size) + "-" + (new URL(path, "http://x").searchParams.get("pos1602") ?? "x");
    await page.screenshot({ path: "/var/tmp/ui55/pos1602/dump-" + tag + ".png" }).catch(() => {});
    const now = await page.evaluate(() => ({
      badges: [...document.querySelectorAll("[data-convo]")].map((g) => g.getAttribute("data-convo")),
      disc: (() => { const r = document.querySelector("[data-convo] .wv-convo-disc")?.getBoundingClientRect(); return r ? [r.left, r.top, r.width] : null; })(),
      top: (() => { const r = document.querySelector("[data-convo] .wv-convo-disc")?.getBoundingClientRect(); if (!r) return null; const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return el ? el.tagName + "." + String(el.className?.baseVal ?? el.className) : null; })(),
      column: (() => { const c = document.querySelector(".wv-homecol"); return c ? { hidden: c.hidden, text: c.textContent.slice(0, 200) } : null; })(),
      choose: [...document.querySelectorAll("[data-choose]")].map((b) => b.getAttribute("data-choose")),
      actions: (() => { const a = document.querySelector(".wv-actions"); return a ? { hidden: a.hidden, verbs: [...a.querySelectorAll("[data-action-verb]")].map((b) => b.dataset.actionVerb) } : null; })(),
      pmKey: !!localStorage.getItem("pm_key"), actAs: localStorage.getItem("pm.world.act_as"),
    })).catch((x) => ({ unreadable: x.message }));
    writeFileSync("/var/tmp/ui55/pos1602/dump-" + tag + ".json", JSON.stringify({ error: e.message.split("\n")[0], now }, null, 1));
    throw e;
  }
}
async function scene({ page, path, size }) {
  const phone = String(size?.tag ?? size) === "390";
  const scene = new URL(path, "http://x").searchParams.get("pos1602") ?? "reply";
  await page.evaluate(() => { const el = document.querySelector(".wv-tour-skip"); if (el && el.offsetParent) el.click(); });
  await page.waitForFunction((id) => !!document.querySelector(`[data-convo="${id}"] .wv-convo-disc`), ROOM.id, { timeout: 60_000 });
  if (!phone) {
    await page.waitForSelector('.wv-actions:not([hidden]) [data-action-verb="say"]', { timeout: 30_000 });
    await press(page, '.wv-actions [data-action-verb="say"]', false);
    await page.waitForSelector(".wv-say-sheet .wv-say-text", { timeout: 10_000 });
    await page.locator(".wv-say-sheet .wv-say-shoulder-pick").selectOption(MATE);
    await page.locator(".wv-say-sheet .wv-say-text").click();
    await page.keyboard.type(scene === "heard" ? "Is the sorbet still out?" : "a draft that travels");
  }
  const discAt = (id) => page.evaluate((tid) => { const r = document.querySelector(`[data-convo="${tid}"] .wv-convo-disc`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id);
  // the Site lands with The Telling open beside a narrower map, where the badge sits a few pixels from the Act As body: a reader zooms in over it
  if (!phone) { for (let i = 0; i < 4; i++) { const d = await discAt(ROOM.id); await page.mouse.move(d.x, d.y); await page.mouse.wheel(0, -240); await page.waitForTimeout(400); } await page.waitForTimeout(1200); await page.mouse.move(5, 450); await page.waitForTimeout(300); }
  const disc = await discAt(ROOM.id);
  if (phone) await page.touchscreen.tap(disc.x, disc.y); else { await page.mouse.move(disc.x, disc.y); await page.mouse.down(); await page.mouse.up(); }
  await page.waitForFunction((id) => !!document.querySelector(".wv-homecol:not([hidden]) [data-circle-reader] [data-circle-stub]") || !!document.querySelector(`[data-choose="convo:${id}"]`), ROOM.id, { timeout: 20_000 });
  if (await page.$(`[data-choose="convo:${ROOM.id}"]`)) await press(page, `[data-choose="convo:${ROOM.id}"]`, phone);
  await page.waitForSelector(".wv-homecol:not([hidden]) [data-circle-reader] .cr-reply[data-reply=\"50101\"]", { timeout: 20_000 });
  await press(page, '.wv-homecol .cr-reply[data-reply="50101"]', phone);
  await page.waitForFunction(() => document.querySelector(".wv-say-sheet")?.closest("[data-circle-reader] [data-say]")?.getAttribute("data-say") === "50101", null, { timeout: 10_000 });
  if (phone) {
    if (scene === "heard") await page.locator(".wv-say-sheet .wv-say-shoulder-pick").selectOption(MATE);
    else await press(page, ".wv-say-sheet .wv-say-who-opt:nth-child(2)", true);
    await press(page, ".wv-say-sheet .wv-say-text", true);
    await page.keyboard.type(scene === "heard" ? "Is the sorbet still out?" : "typed on a phone");
  }
  if (scene === "heard") {
    await press(page, ".wv-say-sheet .wv-say-send", phone);
    await page.waitForFunction(() => { const a = document.querySelector(".wv-say-sheet .wv-act-answer"); return !!a && !a.hidden && !/carrying it/.test(a.textContent); }, null, { timeout: 10_000 });
  }
  await page.locator(".wv-say-sheet").scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  if (scene === "heard" && wordOf(path, "who")) {
    // the receipt's layout, read where it is drawn: the paragraph, the sheet, the name's own text boxes, the inherited wrapping rules, the faces used
    await page.locator(".wv-say-sheet .wv-act-answer").scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const fit = await page.evaluate((name) => {
      const sheet = document.querySelector(".wv-say-sheet"), p = sheet?.querySelector(".wv-act-answer");
      const box = (el) => { const r = el.getBoundingClientRect(); return { left: +r.left.toFixed(1), right: +r.right.toFixed(1), top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), width: +r.width.toFixed(1) }; };
      const text = p?.textContent ?? "";
      const at = text.indexOf(name);
      const node = p?.firstChild;
      let rects = [];
      if (node && node.nodeType === 3 && at >= 0) { const rg = document.createRange(); rg.setStart(node, at); rg.setEnd(node, at + name.length); rects = [...rg.getClientRects()].map((r) => ({ left: +r.left.toFixed(1), right: +r.right.toFixed(1), top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1) })); }
      const sb = sheet.getBoundingClientRect(), pb = p.getBoundingClientRect();
      const inside = rects.length > 0 && rects.every((r) => r.left >= sb.left - 0.5 && r.right <= sb.right + 0.5 && r.left >= pb.left - 0.5 && r.right <= pb.right + 0.5 && r.left >= 0 && r.right <= innerWidth);
      // every ancestor up to the page: does any clip sideways, and is anything scrolled sideways?
      const clips = [];
      for (let el = p; el && el !== document.documentElement; el = el.parentElement) {
        const cs = getComputedStyle(el);
        if (cs.overflowX !== "visible" || el.scrollWidth > el.clientWidth + 1) clips.push({ el: el.className || el.tagName, overflowX: cs.overflowX, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, scrollLeft: el.scrollLeft });
      }
      const cs = getComputedStyle(p);
      return {
        viewport: innerWidth, text, nameFound: at >= 0, nameLength: name.length,
        paragraph: { ...box(p), scrollWidth: p.scrollWidth, clientWidth: p.clientWidth, lines: Math.round(pb.height / parseFloat(cs.lineHeight || "0") || 0) },
        sheet: { ...box(sheet), scrollWidth: sheet.scrollWidth, clientWidth: sheet.clientWidth },
        // POS-1612: the companion chooser and the words that name the companion in full
        chooser: (() => { const k = sheet.querySelector(".wv-say-shoulder-pick"), w = sheet.querySelector(".wv-say-shoulder-words"); if (!k) return null; const r = k.getBoundingClientRect(), c = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { ...box(k), inside: r.left >= sb.left - 0.5 && r.right <= sb.right + 0.5 && r.right <= innerWidth + 0.5, reached: c === k, value: k.value, cs: { maxWidth: getComputedStyle(k).maxWidth, minWidth: getComputedStyle(k).minWidth }, words: w ? { text: w.textContent, ...box(w), scrollWidth: w.scrollWidth, clientWidth: w.clientWidth } : null }; })(),
        nameRects: rects, nameWholeInside: inside,
        cascade: { overflowWrap: cs.overflowWrap, wordBreak: cs.wordBreak, whiteSpace: cs.whiteSpace, textOverflow: cs.textOverflow, overflowX: cs.overflowX, lineClamp: cs.webkitLineClamp, display: cs.display, fontFamily: cs.fontFamily, fontSize: cs.fontSize },
        fontsUsed: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
        ancestorsThatClipOrScroll: clips,
        pageScrollX: document.documentElement.scrollWidth > innerWidth,
      };
    }, LONG_NAMES[wordOf(path, "who")]);
    const tag = `${String(size)}-${wordOf(path, "who")}-${wordOf(path, "fonts") ?? "fonts"}`;
    writeFileSync(`${process.env.POS1612_FIT_OUT ?? "/var/tmp/ui55/pos1602"}/fit-${tag}.json`, JSON.stringify(fit, null, 1));
  }
}
