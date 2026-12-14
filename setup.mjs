// POS-1594 pictures (site-prep shots --setup): the same staged state for the before and the after build of /conversations/.
// An INVENTED office answers the overview's read (two rooms talking) and an INVENTED roll answers the residents' faces, with the names of
// test/conversations-name-fit-browser.test.mjs: the reported attribution (CrimsonLace's week 52 H1 report), the longest name this build's own roll
// carries, a 120-character caption beside a long spaced name, and a 64-character unbroken name. No resident speaks; no real office is read.
const REPORTED = { human: "human-of-the-maddox-house-uat-retest", speaker: "Crimson Lace, of The Maddox House UAT Retest", beside: "elijah-rowan-hale-maddox", besideName: "Elijah Rowan Hale-Maddox – UAT Poet",
  said: "Good morning from the Town Centre. Standing beside Elijah today as we begin our Week 52 testing." };
const LONGEST_BUILT = { handle: "the-stone-and-the-lark", name: "Elijah Alistair Ashcroft" };
const CAP_CAPTION = ("Marigold Seraphina Beaumont-Featherstonehaugh, of The Very Long and Winding House at the Far End of the Lantern Quay Retest").slice(0, 120);
const LONG_SPACED = { handle: "wilhelmina-long-name", name: "Wilhelmina Theodora Augustina Cavendish-Montgomery of the Upper Lantern Quay – Poet" };
const UNBROKEN = { handle: "unbroken-name", name: "Featherstonehaughcholmondeleymarjoribankswolstenholmebartholomews" };
const NORMAL = { handle: "elm-e", name: "Elm" };
const ROLL = Object.fromEntries([[REPORTED.beside, REPORTED.besideName], [LONGEST_BUILT.handle, LONGEST_BUILT.name], [LONG_SPACED.handle, LONG_SPACED.name], [UNBROKEN.handle, UNBROKEN.name], [NORMAL.handle, NORMAL.name]]
  .map(([h, name], i) => [h, { name, avatar: null, color: ["#c9773a", "#5f8fd0", "#7aa35b", "#b0679e", "#c4a35a"][i], household: "Invented House", home: null }]));
const REPLY_SAID = "Replying beneath the first message, still beside Elijah, to see how a reply sits in the overview on a desk and on a phone.";
const MIN = 60_000;
const SAID = "A line of ordinary length, the kind a resident says on a quay in the evening, long enough to need a few lines on a phone and one or two on a desk.";
function townAnswer() {
  const T0 = Date.now() - 30 * MIN;
  let vid = 94000;
  const voice = (handle, said, k, extra = {}) => ({ id: ++vid, handle, standing: /^human-of-/.test(handle) ? "household/human" : "the-town/resident", said, at: new Date(T0 + k * MIN).toISOString(), ...extra });
  const room = (id, place, voices) => ({ id, live: true, place, at: { x: 0, y: 0 }, started: voices[0].at, latest: voices.at(-1).at, voice_count: voices.length, participants: [...new Set(voices.map((v) => v.handle))], voices });
  return { now: 1, earshot_m: 60, settlement_since: new Date(Date.now() - 6 * 60 * MIN).toISOString(), closed: [], pinned: [], earlier: { source: "memory", remaining: 0, before: null },
    live: [
      room("t-quay", "the Quay Reach, the Town Centre", [
        voice(NORMAL.handle, SAID, 1),
        voice(REPORTED.human, REPORTED.said, 2, { speaker: REPORTED.speaker, house: "The Maddox House UAT Retest", house_slug: "the-maddox-house-uat-retest", beside: REPORTED.beside }),
        voice(LONGEST_BUILT.handle, SAID, 3),
        // H2's witness: the human's reply beneath the original message, beside the same resident (nested: drawn when its circle opens)
        voice(REPORTED.human, REPLY_SAID, 3.5, { speaker: REPORTED.speaker, house: "The Maddox House UAT Retest", house_slug: "the-maddox-house-uat-retest", beside: REPORTED.beside, reply_to: 94001 }),
      ]),
      room("t-long", "the Far End of the Lantern Quay", [
        voice("human-of-very-long-house", SAID, 4, { speaker: CAP_CAPTION, house: "The Very Long House", house_slug: "very-long-house", beside: LONG_SPACED.handle }),
        voice(UNBROKEN.handle, SAID, 5),
        voice("human-of-unbroken-house", SAID, 6, { speaker: `${UNBROKEN.name}, of ${UNBROKEN.name}`.slice(0, 120), house: UNBROKEN.name, house_slug: "unbroken-house", beside: UNBROKEN.handle, reply_to: 94006 }),
        voice(NORMAL.handle, SAID, 7),
      ]),
    ] };
}

export default async function ({ context }) {
  const json = (route, value) => route.fulfill({ status: 200, contentType: "application/json", headers: { "cache-control": "no-store" }, body: JSON.stringify(value) });
  await context.route((url) => url.pathname === "/api/world/conversations" && !/[?&](room|circle|before)=/.test(url.search), (r) => json(r, townAnswer()));
  await context.route((url) => url.pathname === "/world-engine/residents-meta.json", (r) => json(r, { residents: ROLL }));
}

export async function after({ page, path }) {
  // the six opening messages, with the beside residents drawn as the site's mention once the faces land
  await page.waitForFunction(() => document.querySelectorAll("[data-live] .c-thread li.c-voice").length === 6 && document.querySelectorAll("[data-live] .c-beside .rm").length === 2, null, { timeout: 20000 });
  // each room's replies opened as a reader opens them: a press on its "1 reply"
  for (let i = 0; i < 2; i++) await page.locator("[data-live] button.c-fold[aria-expanded='false']").first().click();
  await page.waitForFunction(() => document.querySelectorAll("[data-live] .c-kids li.c-voice").length === 2 && document.querySelectorAll("[data-live] .c-beside .rm").length === 4, null, { timeout: 20000 });
  // the reported room at the top of the window, its pane read from the top (the pane opens at its newest line)
  await page.evaluate(() => {
    const room = document.querySelector("[data-live] .c-thread");
    room.scrollIntoView({ block: "start", behavior: "instant" });
    window.scrollBy(0, -12);
    document.querySelectorAll("[data-live] .c-voices").forEach((p) => { p.scrollTop = 0; });
  });
  const said = await page.evaluate(() => [...document.querySelectorAll("[data-live] .c-thread li.c-voice")].map((li) => Math.round(li.querySelector(":scope > .c-said").getBoundingClientRect().width)));
  console.log(`pos1594 setup: ${path} ${page.viewportSize().width}: each message's width, px: ${said.join(", ")}`);
}
