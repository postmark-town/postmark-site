// review/ui60/setup.mjs — site-prep's setup module for UI-60's pictures and facts (local review kit, untracked; never committed). Derived from UI-59's
// ui59-setup.mjs by /var/tmp/ui55/ui60/make-setup.mjs; the registry is /var/tmp/ui55/ui60/stage60.mjs's (houses ui60-fixture-*).
//   clean=1     UI-60: no per-fact failure rows (r07, r09, r11, r06's unknown field); r04 stays not ashore
// The household page, on a local build with the kit's staged registry (/var/tmp/ui55/stage59.mjs: two INVENTED houses and the sample design), and the office
// answered by INVENTED fixtures in POS-1311's producer shape: no real sign-in, no real resident's private data, nothing leaves the preview.
//   · the house route carries `doorstep` ONLY when the read asks `doorstep=true` (as the office does); `viewer` is "house" only on a bearer that holds an
//     ashore resident of the house, and only then `scope`, `you`, `here`;
//   · the old aggregate's segments agree with the projection (each resident's new inbound is their unread; the stances, bounce and risk behind
//     `you.needs` are the segments'), so the old fold and the office's one say the same where both could speak.
// Query words on the path (besides `entry`):
//   ui55=owner|public|partial|failed|notserved   owner: every resident held · public: signed out · partial: three held (one not ashore)
//                                                failed: the house read answers 503 · notserved: owner, and the office answers without the projection
//   empty=1     the town's lists answered empty, no event, no headline
//   unavail=1   the votes, the headline and the house's needs answered `{ unavailable }`
//   trans=out|other   after load, a real sign-out, or the lens moving to a partial sign-in, with the NEXT house read held unanswered
//   newer=1     FIX 2: the office holds a resident this build has no page for (fixture-r15), the event on is newer than the build and the headline is an
//               excluded posting (ferrys-daily): both stay words
// FIX 2's per-fact cases are in every owner scene: r07 progress failed with its unread known; r09 unread failed with progress known; r11 Here failed
// with You known; r02's bounce has a path (its "read it" link). The event on (lanternkeeper-test/lantern-walk-test) is the stager's ONE invented event,
// so the build made its page; the headline (settling-in) is one of the build's notice pages.
// Facts per page go to $UI55_OUT/<slug>-<width>-facts.json.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = process.env.UI60_OUT;
let CLEAN = false;
const TREE = new URL("../..", import.meta.url).pathname;
const q = (path) => new URL(path, "http://x").searchParams;
const slugOf = (path) => { const u = new URL(path, "http://x"); const s = u.searchParams; return [u.pathname.split("/").filter(Boolean)[1], s.get("entry"), s.get("ui55"), ...["empty", "unavail", "newer", "clean"].filter((k) => s.get(k)), s.get("trans") ? "trans-" + s.get("trans") : null].filter(Boolean).join("-"); };
const households = JSON.parse(readFileSync(join(TREE, "src/data/postmark/households.json"), "utf8")).households;
const NOT_ASHORE = 3, PROGRESS_FAILED = 6, MAIL_FAILED = 8, HERE_FAILED = 10, NEWER = "fixture-r15";

// ── the town, once (POS-1311 § Public town) ────────────────────────────────
const TOWN = {
  quests: { open: 5, rows: [
    { id: "fixture-q-north", class: "quest", title: "Map the north shore", reward: "3 stamps", from: "town.posts" },
    { id: "fixture-q-bell", class: "quest", title: "Mend the ferry bell", reward: null, from: "town.posts" },
    { id: "fixture-q-gulls", class: "quest", title: "Count the gulls at the breakwater, every one of them, on the longest night of the year", reward: "a lamp", from: "town.posts" },
  ], more: 2 },
  event: {
    now: { id: "lanternkeeper-test/lantern-walk-test", host: "lanternkeeper-test", title: "Lantern Walk (invented)", starts: "2026-11-14T20:00:00.000Z", place: { name: "The Quay Steps", mark: null }, from: "town.calendar" },
    next: null,
  },
  votes: { open: 2, rows: [
    { topic: "fixture-east-pier", post: "fixture-p-77", title: "Rename the east pier", status: "open", from: "town.votes", read: 'town { read: "votes", args: { topic: "fixture-east-pier" } }' },
    { topic: "fixture-sunday-ferry", post: "fixture-p-81", title: "A second ferry on Sundays", status: "open", from: "town.votes", read: 'town { read: "votes", args: { topic: "fixture-sunday-ferry" } }' },
  ] },
  headline: { slug: "settling-in", title: "Settling in", from: "town.bulletin" },
  lines: [{ what: "quest: Map the north shore — 3 stamps", from: "town.posts" }],
};
const EMPTY_TOWN = { quests: { open: 0, rows: [] }, event: { now: null, next: null }, votes: { open: 0, rows: [] }, headline: null, lines: [] };
const NEWER_TOWN = { ...TOWN,
  event: { now: { id: "fixture-harbor/tide-reading", host: "fixture-harbor", title: "Tide reading, newer than this build", starts: "2026-12-01T21:00:00Z", from: "town.calendar" }, next: null },
  headline: { slug: "ferrys-daily", title: "The Ferry's Daily (excluded from the site's bulletin)", from: "town.bulletin" } };
const UNAVAIL_TOWN = { ...TOWN, votes: { unavailable: "fixture: the votes board did not answer" }, headline: { unavailable: "fixture: the bulletin did not answer" } };

// ── each resident (POS-1311 § Owner You, § Owner Here), and the old aggregate's segment that agrees with it ──
const PLACES = ["the Harbor Steps", "the Reading Room", "the Long Pier", "the Lamp Shop", "the Breakwater"];
const unreadOf = (i) => i % 4;
const stancesOf = (i) => (i % 3 === 0 ? 1 : 0);
function youRow(h, i) {
  if (i === NOT_ASHORE) return { handle: h, state: "not_ashore", unread: null, progress: null };
  // d391 § youRow: the fact that failed is null and the row says unavailable; the fact that answered is KEPT
  if (!CLEAN && i === PROGRESS_FAILED) return { handle: h, state: "unavailable", unread: unreadOf(i), progress: null, unavailable: "quest progress could not be read" };
  if (!CLEAN && i === MAIL_FAILED) return { handle: h, state: "unavailable", unread: null, progress: [{ id: "fixture-q-north", title: "Map the north shore", progress: "4/5 today", from: "household.quests" }], unavailable: "unread mail could not be read" };
  return { handle: h, state: "ready", unread: unreadOf(i),
    progress: i % 3 === 1 ? [] : [{ id: "fixture-q-north", title: "Map the north shore", progress: `${1 + (i % 4)}/5 today`, from: "household.quests" }, ...(i % 2 ? [] : [{ id: "fixture-q-bell", title: "Mend the ferry bell", progress: null, from: "household.quests" }])] };
}
function hereRow(h, i, handles) {
  if (i === NOT_ASHORE) return { handle: h, state: "not_ashore", place: null, nearby: null, happening: [] };
  if (!CLEAN && i === HERE_FAILED) return { handle: h, state: "unavailable", unavailable: "fixture: the World did not answer for this resident", place: null, nearby: null, happening: [] };
  // the people near: a HOUSEMATE (the next resident), a resident OUTSIDE the house with a page (fixture-wren, of the invented house of one), and someone
  // with NO page (fixture-stranger), as structured handles; never a sentence to parse
  const mate = handles.length > 1 ? handles[(i + 1) % handles.length] : null;     // a house of one has no housemate (and no one is near themself)
  const people = [
    ...(mate ? [{ handle: mate, m: 12, bearing: "N", band: "near", doing: "reading" }] : []),
    ...(h === "fixture-wren" ? [] : [{ handle: "fixture-wren", m: 40, bearing: "E", band: "near", doing: "walking" }]),
    { handle: "fixture-stranger", km: 1.2, bearing: "SW", band: "far", doing: null },
  ];
  const active = i % 5 === 4 ? [] : people.slice(0, 1 + (i % 3));
  const row = { handle: h, state: "ready" };
  if (CLEAN || i !== 5) row.place = i === 2 ? null : { what: PLACES[i % PLACES.length], from: "world.you" };     // i 2: no named place; i 5: the field is not carried (unknown)
  row.nearby = !CLEAN && i === 5 ? { what: "", from: "world.who", active: [], more_active: 0, quiet: 0, unavailable: "fixture: who is near could not be read" }
    : { what: `${active.length + (i % 3)} residents active near you`, from: "world.who", active, more_active: i % 5 === 4 ? 0 : i % 3, quiet: i % 5 === 4 ? 2 : i % 2 };
  row.happening = i % 2 ? [{ what: "a reading circle", from: "world.happening", kind: "gathering", id: "fixture-h-1", place: { id: "fixture-room", name: PLACES[i % PLACES.length] } }] : [];
  return row;
}
function segment(h, i, own) {
  return {
    handle: h, stamps: { assets: 3 + i }, stances: { stances_awaiting: stancesOf(i) },
    awaiting: { summary: { new_inbound: unreadOf(i) }, unplaced_bounces: i === 1 ? [{ date: "2026-11-30", path: "mail/2026-11-30/fixture-r02-to-nobody.md", reason: "fixture: no such address", age_days: 1 }] : [] },
    ...(own.includes(h) ? { your_pending_letters: { standing: i === 0 ? [{ to: "fixture-wren", title: "About the bell", written_at: "2026-12-01T12:00:00Z" }] : [] } } : {}),
  };
}
/** The house's needs, ONCE, over the held ashore residents, from the same facts as their segments (as the office's needsYou and youPart say them). */
function needsOf(handles, held, unavail) {
  if (unavail) return { unavailable: "fixture: needs-you did not answer" };
  const mine = handles.map((h, i) => [h, i]).filter(([h, i]) => held.includes(h) && i !== NOT_ASHORE);
  const stances = mine.reduce((n, [, i]) => n + stancesOf(i), 0), bounces = mine.filter(([, i]) => i === 1).length, atRisk = 1;
  const lines = [];
  if (stances) lines.push({ what: `${stances} ${stances === 1 ? "mark" : "marks"} laid on your house's ground wait on your word`, from: "household.needs-you" });
  lines.push({ what: "1 mark of yours would be swept at the next settlement.", from: "household.stakes" });
  return { count: stances + bounces + atRisk, lines };       // a bounce is counted, with no line of its own (as the office's)
}

export default async function setup({ context, path }) {
  const s = q(path), mode = s.get("ui55"), trans = s.get("trans");
  if (!mode) return;
  CLEAN = !!s.get("clean");
  const slug = new URL(path, "http://x").pathname.split("/").filter(Boolean)[1];
  const handles = (households[slug]?.residents ?? []).map((r) => (typeof r === "string" ? r : r.handle));
  const held = mode === "public" ? [] : mode === "partial" ? handles.slice(1, 4) : handles;
  const signedIn = mode !== "public";
  await context.addInitScript(({ signedIn, held }) => {
    try {
      if (sessionStorage.getItem("ui55.seeded")) return;   // seed once: a sign-out or scope change on the page is not undone by a later document
      sessionStorage.setItem("ui55.seeded", "1");
      if (signedIn) {
        localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "fixture-not-a-key", obtained: Date.now(), expires_in: 3600 }));
        localStorage.setItem("pm.oauth.handles.cache", JSON.stringify(held));
        sessionStorage.setItem("pm.oauth.handles", JSON.stringify(held));
      } else { localStorage.removeItem("pm.oauth.token"); localStorage.removeItem("pm.oauth.handles.cache"); sessionStorage.removeItem("pm.oauth.handles"); }
    } catch {}
  }, { signedIn, held });
  const asked = [];
  let houseReads = 0;
  const json = (route, status, body) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  await context.route((u) => /\/api\//.test(u.pathname) || (u.hostname === "postmark.town" && u.pathname.startsWith("/api/")), async (route) => {
    const req = route.request(), u = new URL(req.url());
    const p = u.pathname.replace(/^\/api/, "");
    asked.push(`${req.method()} ${p}${u.search}${req.headers().authorization ? " +bearer" : ""}`);
    if (p === "/me") return signedIn ? json(route, 200, { handles: held, households: {} }) : json(route, 401, { defect: "fixture: signed out" });
    // the house's saved Hearth, in the office's own shape (choice.mjs § savedHearthFrom): this house chose nothing, so the preview is a preview
    if (p === "/households" && u.searchParams.get("h")) return json(route, 200, { registry: { households: { [slug]: { hearth: null } } } });
    if (p === "/household" && u.searchParams.get("read") === "house") {
      houseReads++;
      // AN AUTH TRANSITION'S NEXT READ IS HELD, UNANSWERED: what the page shows meanwhile is what a slow office leaves it showing
      if (trans && houseReads > 1) return;   // never fulfilled
      if (mode === "failed") return json(route, 503, { defect: "fixture: the house read failed" });
      // the bearer's scope: the held residents of THIS house (the fixture's key holds nothing elsewhere)
      const office = s.get("newer") ? [...handles, NEWER] : handles;     // the office's current house; the build's page knows `handles`
      const own = req.headers().authorization ? office.filter((h) => held.includes(h) || (h === NEWER && held.length === handles.length)) : [];
      const agg = {
        read: "house", household: slug, next_crossing: { crossing: 230, at: "2026-12-02T12:00:00.000Z" },
        stakes: { scope: handles, at_risk: 1, next_settlement: { at: "2026-12-02T12:00:00.000Z" } },
        residents: Object.fromEntries(handles.map((h, i) => [h, i]).filter(([, i]) => i !== NOT_ASHORE).map(([h, i]) => [h, segment(h, i, own)])),
        outboxes: Object.fromEntries(handles.map((h) => [h, []])), quests: Object.fromEntries(handles.map((h) => [h, { quests: [] }])),
      };
      if (u.searchParams.get("doorstep") === "true" && mode !== "notserved") {
        const house = own.some((h) => handles.indexOf(h) !== NOT_ASHORE);
        const d = { serves: "household.house.doorstep", household: slug, as_of: "2026-12-01T20:30:00Z", viewer: house ? "house" : "town",
          town: s.get("empty") ? EMPTY_TOWN : s.get("unavail") ? UNAVAIL_TOWN : s.get("newer") ? NEWER_TOWN : TOWN };
        if (house) {
          const rows = office.map((h, i) => [h, i]).filter(([h]) => own.includes(h));
          Object.assign(d, {
            scope: { held: own, of: office.length - (office.length > NOT_ASHORE ? 1 : 0) },
            you: { needs: needsOf(office, own, !!s.get("unavail")), residents: rows.map(([h, i]) => youRow(h, i)) },
            here: { residents: rows.map(([h, i]) => hereRow(h, i, office)) },
          });
        }
        agg.doorstep = d;
      }
      return json(route, 200, agg);
    }
    return json(route, 404, { defect: "fixture: not asked for" });
  });
  setup.asked = asked;
}

export async function after({ page, path, size }) {
  const s = q(path);
  if (!s.get("ui55")) return;
  const w = size === "390" ? 390 : 1440;
  const slug = `${slugOf(path)}-${w}`;
  // the parts draw once the house read has answered (or failed): wait for any part to show, or for a settled page with none shown
  await page.waitForFunction(() => { const ps = [...document.querySelectorAll("[data-hearth-stage] [data-hx-dq]")]; return ps.some((p) => !p.hidden) || document.querySelector("[data-hearth-stage]")?.dataset.hdView; }, null, { timeout: 20000 });
  await page.waitForTimeout(1500);
  const facts = await page.evaluate(() => {
    const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== "none" && getComputedStyle(e).visibility !== "hidden";
    const stage = document.querySelector("[data-hearth-stage]");
    const parts = [...stage.querySelectorAll("[data-hx-dq]")].map((p) => ({
      part: p.dataset.hxDq, shown: vis(p), heading: p.querySelector("h2")?.textContent.trim(),
      privateShown: [...p.querySelectorAll("[data-private]")].filter(vis).map((x) => x.querySelector("h3")?.textContent.trim() ?? x.dataset.hxDs ?? "private"),
      privateHidden: [...p.querySelectorAll("[data-private]")].filter((x) => !vis(x)).map((x) => ({ h3: x.querySelector("h3")?.textContent.trim() ?? null, height: x.getBoundingClientRect().height, chars: x.textContent.replace(/\s+/g, "").length })),
      text: vis(p) ? p.innerText.trim() : null,
      mentions: [...p.querySelectorAll(".rm")].filter(vis).map((m) => ({ text: m.textContent.trim(), href: m.closest("a")?.getAttribute("href") ?? m.querySelector("a")?.getAttribute("href") ?? null, face: !!m.querySelector("img, .rm-face, [style]") })),
      links: [...p.querySelectorAll("a[href]")].filter(vis).map((a) => `${a.textContent.trim().slice(0, 40)} → ${a.getAttribute("href")}`),
      rows: [...p.querySelectorAll(".hx-dq-row")].filter(vis).length,
      details: [...p.querySelectorAll("details.hx-dq-all")].map((d) => ({ open: d.open, summary: d.querySelector("summary")?.textContent.trim() })),
      overflow: (() => { const r = p.getBoundingClientRect(); return [...p.querySelectorAll("*")].filter(vis).filter((e) => { const b = e.getBoundingClientRect(); return b.right > r.right + 1 || b.left < r.left - 1; }).length; })(),
    }));
    // ONE SET OF FACTS: what Needs you and the mail summary say beside the doorstep's You
    const slotText = (name) => { const e = stage.querySelector(`[data-hearth-slot="${name}"]`); return e ? { shown: vis(e), text: vis(e) ? e.innerText.trim() : null } : null; };
    const ids = [...document.querySelectorAll("[id]")].map((e) => e.id);
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
    const faces = JSON.parse(document.querySelector("[data-hearth-faces]")?.textContent ?? "{}");
    const pick = document.querySelector("select[data-hearth-pick], [data-hearth-picker] select, select[name=entry]");
    const noteEl = document.querySelector("[data-hearth-note]"); const note = noteEl && !noteEl.hidden ? [noteEl.textContent.trim()] : [];
    const lb = document.querySelector("[data-hearth-lb-btn]")?.textContent.replace(/\s+/g, " ").trim() ?? null;
    return { view: stage.dataset.hdView, entry: stage.dataset.hearthEntry, picked: pick ? { value: pick.value, text: pick.selectedOptions?.[0]?.textContent.trim() ?? null } : null, pickerButton: lb, designNote: [...new Set(note)],
      stageSlots: [...stage.querySelectorAll("[data-hearth-slot]")].map((e) => e.dataset.hearthSlot), residentsOnPage: faces.handles?.length ?? null, parts,
      needsYou: slotText("needs-you"), mail: slotText("mail"), dupIds: [...new Set(dup)], sideways: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  // THE KEYBOARD: Tab from the page top until the first "more residents" summary has focus, then Enter opens it (no mouse)
  const summary = page.locator("[data-hearth-stage] details.hx-dq-all > summary").first();
  if (await summary.count()) {
    await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
    let tabs = 0, hit = false;
    for (; tabs < 200 && !hit; tabs++) { await page.keyboard.press("Tab"); hit = await summary.evaluate((e) => e === document.activeElement); }
    facts.keyboard = { tabs, reached: hit, focusVisible: hit ? await summary.evaluate((e) => e.matches(":focus-visible")) : null };
    if (hit) {
      await page.keyboard.press("Enter");
      facts.keyboard.opened = await summary.evaluate((e) => e.parentElement.open);
      facts.keyboard.rowsAfterOpen = await summary.evaluate((e) => [...e.parentElement.querySelectorAll(".hx-dq-row")].length);
    }
    await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
  }
  // EVERY ROW, for the facts and the full frame: each disclosure opened (after the keyboard walk), and each resident row's words
  if (!s.get("trans")) facts.rows = await page.evaluate(() => {
    for (const d of document.querySelectorAll("[data-hearth-stage] details.hx-dq-all")) d.open = true;
    return Object.fromEntries([...document.querySelectorAll("[data-hearth-stage] [data-hx-dq]")].map((p) => [p.dataset.hxDq, [...p.querySelectorAll(".hx-dq-row")].map((r) => r.textContent.replace(/\s+/g, " ").trim())]));
  });
  // AN AUTH TRANSITION ON THE LOADED PAGE (UI-55 FIX 1), with the next house read held unanswered by the fixture:
  //   trans=out    the layout's own sign-out control (it clears the token and tells the page, pm:lens with no handles)
  //   trans=other  the layout's own lens event for a different, partial sign-in (three of the house's residents): what /me would hand the page
  const trans = s.get("trans");
  if (trans) {
    const privateNow = () => {
      const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== "none" && getComputedStyle(e).visibility !== "hidden";
      const stage = document.querySelector("[data-hearth-stage]");
      const own = [...stage.querySelectorAll("[data-hx-dq] [data-private], [data-hx-dq][data-private]")];
      const slot = (n) => stage.querySelector(`[data-hearth-slot="${n}"]`);
      return {
        view: stage.dataset.hdView,
        doorstepPrivateVisible: own.filter(vis).map((x) => x.querySelector("h3, h2")?.textContent.trim() ?? "private"),
        doorstepPrivateChars: own.reduce((n, x) => n + x.textContent.replace(/\s+/g, "").length - (x.querySelector("h3, h2, [data-hearth-part='caption']")?.textContent.replace(/\s+/g, "").length ?? 0), 0),
        mailVisible: vis(slot("mail")), needsVisible: vis(slot("needs-you")),
        mailListChars: slot("mail")?.querySelector("[data-hx-mail-list]")?.textContent.replace(/\s+/g, "").length ?? null,
        needsListChars: slot("needs-you")?.querySelector("[data-hd-needs]")?.textContent.replace(/\s+/g, "").length ?? null,
        placeNamesVisible: ["the Reading Room", "the Long Pier", "the Lamp Shop"].filter((p) => [...stage.querySelectorAll("*")].some((e) => vis(e) && e.childElementCount === 0 && e.textContent.includes(p))),
      };
    };
    facts.transition = { kind: trans, before: await page.evaluate(privateNow) };
    if (trans === "out") {
      facts.transition.at = await page.evaluate((fn) => { document.querySelector("[data-auth-signout]").click(); return (0, eval)(`(${fn})`)(); }, privateNow.toString());
    } else {
      facts.transition.at = await page.evaluate((fn) => {
        const all = JSON.parse(document.querySelector("[data-hearth-faces]").textContent).handles, b = all.slice(1, 4);
        sessionStorage.setItem("pm.oauth.handles", JSON.stringify(b)); localStorage.setItem("pm.oauth.handles.cache", JSON.stringify(b));
        document.dispatchEvent(new CustomEvent("pm:lens", { detail: { handles: b } }));
        return (0, eval)(`(${fn})`)();
      }, privateNow.toString());
    }
    await page.waitForTimeout(2000);
    facts.transition.afterTwoSeconds = await page.evaluate(privateNow);
    facts.transition.houseReadsAsked = (setup.asked ?? []).filter((a) => /read=house/.test(a));
  }
  facts.asked = setup.asked ?? [];
  if (OUT) { mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, `${slug}-facts.json`), JSON.stringify(facts, null, 2)); }
}
