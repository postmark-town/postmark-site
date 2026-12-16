// stage-events.mjs — POS-1666's camera fixture for the event page: the INVENTED events fixture (test/fixtures/events.sample.json, "No resident, room,
// picture or spark here is real") written where the real event page imports its two lists, for one local build; restored with
//   git -C <tree> checkout -- src/data/postmark/calendar.json src/data/postmark/events.json
// after the shots. Never committed.
//   node /var/tmp/ui55/pos1666/stage-events.mjs <site tree>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const tree = process.argv[2];
if (!tree || !/\/pool\/site-[0-9]+$/.test(tree)) throw new Error("a claimed site tree");
const FX = JSON.parse(readFileSync(join(tree, "test/fixtures/events.sample.json"), "utf8"));
if (!/INVENTED/.test(FX._about)) throw new Error("not the invented fixture");
const DATA = join(tree, "src", "data", "postmark");
writeFileSync(join(DATA, "calendar.json"), JSON.stringify(FX.calendar, null, 2) + "\n");
writeFileSync(join(DATA, "events.json"), JSON.stringify(FX.events, null, 2) + "\n");
const ids = [...(FX.calendar.ended ?? []), ...(FX.calendar.coming ?? []), ...(FX.calendar.now ?? [])].map((e) => e.id);
console.log(`staged: the invented calendar (${ids.length} events: ${ids.join(", ")}) and the lasting list with ${Object.keys(FX.events.evidence ?? {}).length} evidence reads`);
