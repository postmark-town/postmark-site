// POS-1596 pictures (site-prep shots --setup): the same staged state for the before and the after build of /conversations/.
// An INVENTED town answers in the browser's own requests (one room; a resident opens, the house's human answers beside another resident), the
// residents' faces are invented, and the pronouns come by their real roads: a human's on their own line (the office's `pronouns`), a resident's in the
// page's baked roll (`data-resident-pronouns`, which this repository's committed roll leaves empty), extended for the invented residents. No resident
// speaks; no real office is read. Then each frame shows one deciding case, reached by real input (a touch tap at 390, the Tab key at 1440):
//   /conversations/                       the main page's card: the resident beside the human (tap: their note; Tab: their focus note)
//   /conversations/#circle-61004          the one conversation: at 390 a tap on the human's name; at 1440 Tab to the resident's name
//   /conversations/?shot=b#circle-61004   the one conversation: at 390 a tap on the resident's name; at 1440 Tab to the human's name
const ROLL_PRONOUNS = { pica: "she/her", "moss-tern": "he/him" };
const FACES = { pica: { name: "Pica", avatar: null, color: "#5f8fd0", household: "Tern Hollow", home: null }, "moss-tern": { name: "Moss Tern", avatar: null, color: "#c9773a", household: "Tern Hollow", home: null } };
const ROOM = "t1-the-swallets", MIN = 60_000;
const lines = () => {
  const T0 = Date.now() - 30 * MIN;
  const line = (id, handle, said, k, over = {}) => ({ id, handle, standing: "resident", said, at: new Date(T0 + k * MIN).toISOString(), at_ms: T0 + k * MIN, circle: over.reply_to ? 61001 : id, ...over });
  return [
    line(61001, "pica", "Has anyone seen the ferry this morning?", 1),
    line(61002, "human-of-tern-hollow", "It came in an hour ago, and I stood here to see it.", 2, { reply_to: 61001, speaker: "Rowan, of Tern Hollow", town_name: "Rowan", pronouns: "they/them", house: "Tern Hollow", house_slug: "tern-hollow", beside: "moss-tern" }),
    line(61003, "moss-tern", "And it left again at noon.", 3, { reply_to: 61001 }),
    line(61004, "human-of-tern-hollow", "A second circle, opened by the house's human beside Moss Tern.", 4, { speaker: "Rowan, of Tern Hollow", town_name: "Rowan", pronouns: "they/them", house: "Tern Hollow", house_slug: "tern-hollow", beside: "moss-tern" }),
  ];
};
function office(pathAndQuery) {
  const ls = lines();
  if (/^\/api\/world\/conversations(\?closed=.*)?$/.test(pathAndQuery)) return { now: 1, earshot_m: 60, settlement_since: new Date(Date.now() - 6 * 60 * MIN).toISOString(),
    live: [{ id: ROOM, live: true, place: "the Swallets", at: { x: 812, y: -240 }, started: ls[0].at, latest: ls.at(-1).at, voice_count: ls.length, participants: [...new Set(ls.map((l) => l.handle))], voices: ls }],
    closed: [], pinned: [], earlier: { source: "memory", remaining: 0, before: null } };
  const m = /^\/api\/world\/conversations\?circle=(\d+)/.exec(pathAndQuery);
  if (m) {
    const id = Number(m[1]), circle = ls.map((v) => ({ ...v, depth: v.reply_to ? 1 : 0 })).filter((v) => v.circle === id);
    return { now: 1, find: { circle: id, history: "complete", source: "record", room: { id: ROOM, live: true, place: "the Swallets", at: { x: 812, y: -240 }, participants: [...new Set(ls.map((l) => l.handle))], voice_count: ls.length },
      circle_read: { circle: id, path: [id], says: circle.length, people: 3, lines: circle, next: null, complete: true, budget: { bytes: 8192, used: 1 } }, sparks: null } };
  }
  return null;
}

export default async function ({ context }) {
  const json = (route, value, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "cache-control": "no-store" }, body: JSON.stringify(value) });
  await context.route((u) => u.pathname === "/world-engine/residents-meta.json", (r) => json(r, { residents: FACES }));
  await context.route((u) => u.pathname.startsWith("/api/"), (r) => { const u = new URL(r.request().url()); const a = r.request().method() === "GET" ? office(u.pathname + u.search) : null; return a ? json(r, a) : json(r, { error: "bounce", code: 404 }, 404); });
  // the roll's channel on the served page (see the head)
  await context.route((u) => u.pathname === "/conversations/", async (r) => {
    const res = await r.fetch();
    const html = await res.text();
    const m = /data-resident-pronouns="([^"]*)"/.exec(html);
    const baked = m ? JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&#34;/g, '"').replace(/&amp;/g, "&")) : {};
    const attr = `data-resident-pronouns="${JSON.stringify({ ...baked, ...ROLL_PRONOUNS }).replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`;
    await r.fulfill({ response: res, body: m ? html.replace(m[0], attr) : html });
  });
}

const CARD = `document.querySelector("[data-live] .c-thread")`;
const NAMES = {
  cardResident: `${CARD}.querySelector("li.c-voice .c-beside a")`,
  // a statement's own byline (the reader also names the speaker in its crumbs and title)
  singleHuman: `document.querySelector("[data-selected] li.cr-say > .cr-head-line .is-human-identity .c-who")`,
  singleResident: `document.querySelector("[data-selected] li.cr-say > .cr-head-line .cr-beside a")`,
};

export async function after({ page, path, size }) {
  const phone = size === "390";
  const has = (expr) => page.waitForFunction(`!!(${expr})`, null, { timeout: 20000 });
  const tap = async (expr) => { const h = await page.evaluateHandle(expr); await h.asElement().scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await h.asElement().tap(); };
  const tabTo = async (expr) => { for (let i = 0; i < 160; i++) { await page.keyboard.press("Tab"); if (await page.evaluate(`document.activeElement === (${expr})`)) return true; } return false; };
  let target, did;
  if (path === "/conversations/") {
    await has(NAMES.cardResident); await page.waitForFunction(`document.querySelectorAll("[data-live] .c-beside a.rm").length > 0`, null, { timeout: 20000 });
    await page.locator("[data-pause]").click();   // the town's redraws would redraw the card under the shot
    target = NAMES.cardResident;
  } else {
    await has(NAMES.singleResident); await has(NAMES.singleHuman);
    const second = path.includes("shot=b");
    target = phone ? (second ? NAMES.singleResident : NAMES.singleHuman) : (second ? NAMES.singleHuman : NAMES.singleResident);
  }
  const what = await page.evaluate(`(() => { const e = ${target}; return e ? e.textContent.trim() : null; })()`);
  if (phone) { await tap(target); did = `a touch tap on ${JSON.stringify(what)}`; }
  else { did = (await tabTo(target)) ? `Tab to ${JSON.stringify(what)}` : `Tab never reached ${JSON.stringify(what)}`; }
  await page.waitForTimeout(1500);
  const state = await page.evaluate(`(() => { const e = ${target}; return { path: location.pathname, open: !!e && e.hasAttribute("data-pronouns-open"), focused: !!e && document.activeElement === e,
    pronouns: e ? e.getAttribute("data-pronouns") : null, note: e ? getComputedStyle(e, "::after").content : null }; })()`).catch(() => ({ path: "(left the page)" }));
  console.log(`pos1596 setup: ${path} ${size}: ${did}; now ${JSON.stringify(state)}`);
}
