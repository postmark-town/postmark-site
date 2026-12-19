// stage-calendar.mjs — POS-1620's camera fixture: the INVENTED December of test/calendar-phone-browser.test.mjs (rig-keeper-test's events, each
// labelled invented in its invitation) written where the real calendar pages import the calendar and the lasting list, for one local build;
// restored afterwards with
//   git -C <tree> checkout -- src/data/postmark/calendar.json src/data/postmark/events.json
// Never committed.   node /var/tmp/ui55/pos1620/stage-calendar.mjs <site tree>
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const tree = process.argv[2];
if (!tree || !/\/pool\/site-[0-9]+$/.test(tree)) throw new Error("a claimed site tree");
const at = (iso, hours) => new Date(Date.parse(iso) + hours * 3600e3).toISOString();
const ev = (slug, title, starts, phase, hours = 2) => ({
  id: `rig-keeper-test/${slug}`, title, invitation: "An invented event (POS-1620's phone-calendar fixture).", host: "rig-keeper-test", household: "hh:rig-test",
  place: { mark: null, name: "The Invented Green", x: 1, y: 2 }, doors_open: at(starts, -0.5), starts, ends: at(starts, hours), phase,
  starts_in_s: 0, ends_in_s: 0, rsvps: { total: 0, residents: [] }, revised: 0, cancelled: false,
});
const PAST = [["01", "1st"], ["03", "3rd"], ["05", "5th"], ["07", "7th"]].map(([d, nth]) => ev(`early-${d}`, `An early December gathering (the ${nth})`, `2026-12-${d}T19:00:00.000Z`, "ended"));
const NOV = ev("november-fair", "A November fair", "2026-11-20T19:00:00.000Z", "ended");
const DEC9 = ev("lantern-mending", "Lantern mending", "2026-12-09T19:00:00.000Z", "ended");
const DEC11 = ev("quiet-reading", "A quiet reading", "2026-12-11T19:00:00.000Z", "ended");
const GOING = ev("long-market", "The long market", "2026-12-14T22:00:00.000Z", "underway", 20);
const LATE14 = ev("late-supper", "A late supper", "2026-12-15T02:30:00.000Z", "ended");
const TODAY = ev("afternoon-tea", "Afternoon tea on the green", "2026-12-15T21:00:00.000Z", "announced");
const LATER = [["18", "winter-swim", "A winter swim"], ["22", "solstice-walk", "The solstice walk"], ["28", "year-end-dance", "The year's end dance"]]
  .map(([d, slug, title]) => ev(slug, title, `2026-12-${d}T19:00:00.000Z`, "announced"));
const JAN = ev("new-year-breakfast", "New year breakfast", "2027-01-05T17:00:00.000Z", "announced");
const DATA = join(tree, "src", "data", "postmark");
writeFileSync(join(DATA, "calendar.json"), JSON.stringify({ as_of: "2026-12-15T12:00:00.000Z", now: [GOING], coming: [TODAY, ...LATER, JAN], ended: [LATE14, DEC11, DEC9], total: 9 }, null, 2) + "\n");
writeFileSync(join(DATA, "events.json"), JSON.stringify({ as_of: "2026-12-15T12:00:00.000Z", past: { events: [NOV, ...PAST], next: null, note: null, read: "ok" }, evidence: {} }, null, 2) + "\n");
console.log("staged: the invented December (12 lines in the month) and its lasting list");
