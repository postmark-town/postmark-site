// POS-1622 picture supplement: site-prep's --setup module for the REAL built Conversations page (town/pages/conversations/index.astro, served by
// site-prep's astro preview of the tree at the pin under test, with the full Site frame, styles and viewport meta).
//
// EVERYTHING THE OFFICE SAYS IS INVENTED, and is the same invented town test/conversations-speak-beside.test.mjs uses (its LINES, thread(),
// conversations(), circle read, /me and apex answers, and RESIDENTS_META). The say door answers a reply with the week-52 office's refusal word
// for word (postmark-office src/circles.mjs § resolveReplyTo). The page's office is same-origin `/api` (src/lib/auth.mjs § OFFICE), so the
// module answers it on the preview's own origin. No real office, household, key or resident is reached, and site-prep aborts anything else
// that leaves the preview.
//
// The path's query names the scene: /conversations/?scene=refused or ?scene=cleared. After load, with REAL input at the control's centre
// (Playwright's mouse at 1440, its touchscreen at 390), the module chooses the human beside Moss Tern, presses Reply on Pica's first line,
// types a draft, presses Speak, and waits for the refusal. For "cleared" it then presses Clear and waits for the box to go home. It then
// centres the speak box and writes a receipt beside itself: innerWidth, devicePixelRatio, each press's centre-inside check, the refusal and
// the draft. POS1622_PIN (from the environment) names the pin in the receipt's file name.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const ROOM = "t1-the-swallets";
const T0 = Date.parse("2026-12-10T18:00:00.000Z"), MIN = 60_000;
const line = (id, handle, said, k, over = {}) => ({ id, handle, standing: "resident", said, at: new Date(T0 + k * MIN).toISOString(), at_ms: T0 + k * MIN, circle: over.reply_to ? 61001 : id, ...over });
const LINES = () => [
  line(61001, "pica", "Has anyone seen the ferry this morning?", 1),
  line(61002, "human-of-tern-hollow", "It came in an hour ago.", 2, { reply_to: 61001, speaker: "Rowan, of Tern Hollow", town_name: "Rowan", pronouns: "they/them", house: "Tern Hollow", house_slug: "tern-hollow", beside: "moss-tern" }),
  line(61003, "human-of-tern-hollow", "Before the shoulder was kept.", 3, { reply_to: 61001, speaker: "Rowan, of Tern Hollow", house: "Tern Hollow", house_slug: "tern-hollow" }),
  line(61004, "moss-tern", "And it left again at noon.", 4, { reply_to: 61001, beside: "ink-wren" }),
  line(61005, "pica", "A second circle, opened here.", 5),
];
const thread = (lines = LINES()) => ({ id: ROOM, live: true, place: "the Swallets", at: { x: 812, y: -240 }, started: lines[0].at, latest: lines.at(-1).at, voice_count: lines.length,
  participants: [...new Set(lines.map((l) => l.handle))], voices: lines });
const conversations = (threads) => ({ now: 1, earshot_m: 60, settlement_since: "2026-12-10T06:00:00.000Z", live: threads, closed: [], pinned: [], earlier: { source: "memory", remaining: 0, before: null } });
const PLACES = { "moss-tern": { at: { x: 812, y: -240 }, here: "the Swallets" }, "ink-wren": { at: { x: 1400, y: 5600 }, here: "aboard the Post Office" } };
const RESIDENTS_META = { residents: { "moss-tern": { name: "Moss Tern", avatar: null, color: "#5a8f6a" }, "ink-wren": { name: "Ink Wren", avatar: null, color: "#8a5ac0" }, pica: { name: "Pica", avatar: null, color: "#2f5aa8" } } };

function office(method, path, body) {
  if (path.startsWith("/world/conversations?closed=") || path === "/world/conversations") return [200, conversations([thread()])];
  let m;
  if ((m = /^\/world\/conversations\?circle=(\d+)/.exec(path))) {
    const lines = thread().voices.map((v) => ({ ...v, depth: v.reply_to ? 1 : 0 })).filter((v) => v.circle === Number(m[1]));
    return [200, { now: 1, find: { circle: Number(m[1]), history: "complete", source: "record", room: { id: ROOM, live: true, place: "the Swallets", at: { x: 812, y: -240 }, participants: ["pica"], voice_count: 5 },
      circle_read: { circle: Number(m[1]), path: [Number(m[1])], says: lines.length, people: 3, lines, next: null, complete: true, budget: { bytes: 8192, used: 1 } }, sparks: null } }];
  }
  if (path === "/me") return [200, { handles: ["ink-wren", "moss-tern"], household: "tern-login", households: { "ink-wren": { slug: "tern-hollow" }, "moss-tern": { slug: "tern-hollow" } } }];
  if ((m = /^\/world\/apex\?handle=([^&]+)&read_shape=v2$/.exec(path)) && method === "GET") {
    const who = decodeURIComponent(m[1]);
    return PLACES[who] ? [200, { you: { handle: who, ...PLACES[who], within: [], holding: [] } }] : [422, { error: "bounce", code: 422, defect: `the world doesn't know where ${who} stands yet` }];
  }
  if (path === "/world/say" && method === "POST") {
    const b = JSON.parse(body || "{}");
    if (!String(b.text ?? "").trim()) return [200, { spoke: false, where: { place: "the Swallets", x: 812, y: -240 }, listeners: [], voices: [] }];
    if (b.reply_to != null) return [422, { spoke: false, error: "bounce", code: 422, defect: `say ${b.reply_to} is not in a conversation you can hear from where you stand`, hint: `a reply answers a say in an open conversation within earshot of you, and joins that conversation (call 21): walk back within earshot of it, or read it with say { circle: ${b.reply_to} }` }];
    return [200, { spoke: true, where: { place: "the Swallets", x: 812, y: -240 }, listeners: ["pica"] }];
  }
  return [404, { error: "bounce", code: 404, defect: "not in this invented office" }];
}

export default async function setup({ context, base }) {
  const origin = new URL(base).origin;
  await context.addInitScript(() => {
    localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "invented-not-a-key", obtained: Date.now(), expires_in: 3600 }));
    localStorage.setItem("pm.world.act_as", "moss-tern");
    localStorage.removeItem("pm.office.base");
  });
  await context.route((u) => u.origin === origin && u.pathname === "/world-engine/residents-meta.json", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(RESIDENTS_META) }));
  await context.route((u) => u.origin === origin && u.pathname.startsWith("/api/"), (route) => {
    const req = route.request(), u = new URL(req.url());
    const [status, body] = office(req.method(), u.pathname.replace(/^\/api/, "") + u.search, req.postData());
    return route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  });
}

export async function after({ page, path, size }) {
  const scene = new URL(path, "http://x").searchParams.get("scene");
  const touch = size === "390";
  const receipt = { pin: process.env.POS1622_PIN ?? null, scene, size, presses: [] };
  const press = async (sel, what) => {
    const el = page.locator(sel).first();
    await el.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    const at = await el.evaluate((e) => { const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const hit = document.elementFromPoint(x, y);
      return { x: Math.round(x), y: Math.round(y), inside: !!hit && (hit === e || e.contains(hit)) }; });
    receipt.presses.push({ what, ...at, input: touch ? "touch" : "mouse" });
    if (!at.inside) throw new Error(`${what}: the centre (${at.x}, ${at.y}) is not inside the control`);
    if (touch) await page.touchscreen.tap(at.x, at.y); else await page.mouse.click(at.x, at.y);
  };
  await page.waitForSelector("[data-say-form]:not([hidden])", { timeout: 30000 });
  await page.selectOption("[data-say-as]", "__human__");
  await page.waitForFunction(() => document.querySelector("[data-say-with]")?.value === "moss-tern" && !document.querySelector("[data-say-send]").disabled, null, { timeout: 30000 });
  const REPLY = '.c-voice[data-say="61001"] [data-reply]';
  await page.waitForSelector(REPLY, { timeout: 30000 });
  await press(REPLY, "Reply");
  await page.waitForFunction(() => !document.querySelector("[data-say-reply]").hidden, null, { timeout: 10000 });
  await page.keyboard.insertText("is anyone still at the Swallets?");
  await press("[data-say-send]", "Speak");
  await page.waitForFunction(() => !document.querySelector("[data-say-bounce]").hidden, null, { timeout: 10000 });
  if (scene === "cleared") {
    await press("[data-say-reply-clear]", "Clear");
    await page.waitForFunction(() => document.querySelector("[data-say-reply]").hidden, null, { timeout: 10000 });
    await page.waitForTimeout(400);
  }
  await page.locator("section[data-say]").evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
  Object.assign(receipt, await page.evaluate(() => {
    const bounce = document.querySelector("[data-say-bounce]");
    return { innerWidth: window.innerWidth, devicePixelRatio: window.devicePixelRatio, viewportMeta: document.querySelector('meta[name="viewport"]')?.content ?? null,
      bounceShown: !bounce.hidden, bounceText: bounce.textContent, draft: document.querySelector("[data-say-text]").value,
      replyChosen: !document.querySelector("[data-say-reply]").hidden, boxHome: !document.querySelector("section[data-say]").closest(".c-voice") };
  }));
  writeFileSync(join(HERE, `receipt-${receipt.pin}-${scene}-${size}.json`), JSON.stringify(receipt, null, 1));
}
