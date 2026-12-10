// scratch: derive event-pictures.mjs from SITE584's pictures-fix1.mjs (copied beside it), with exact-anchor replacements
import { readFileSync, writeFileSync } from "node:fs";
const f = "/var/tmp/ui55/pos1505/event-pictures.mjs";
let s = readFileSync(f, "utf8");
const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error("anchor: " + a.slice(0, 60)); s = s.replace(a, b); };
const head = s.slice(0, s.indexOf("//   node pictures-fix1.mjs <dist> <out dir> <code sha> after\n") + "//   node pictures-fix1.mjs <dist> <out dir> <code sha> after\n".length);
swap(head, `// POS-1505 pictures: the host's cancel when the office answers "landed, not recorded", BEFORE (78a2e118) and AFTER, at 1440 and 390 (scratch).
// It is SITE584's pictures-fix1.mjs (on pictures/site559-w52-carry-d0f11569 at 55381eb4), itself pictures.mjs from b34539e5, with three changes:
//   · this header;
//   · the invented office answers \`cancel-event\` with the office's own landed-unrecorded shape (events-store.mjs § stakeWindow, pinned at
//     b8a3e5bb): { stake, commit, recorded: false, landed: true, unrecorded { code: "landed-unrecorded", … }, note }, an HTTP 200 with no event
//     view, wrapped as the household door answers. Invented values;
//   · the scenes: 10-cancel-landed (mouse on Cancel, then Yes; the host section) and 10b-rsvp (the same page at the RSVP box). The same steps
//     run on both pins: what differs is how each one's page reads that answer.
// Read every other comment in this file as pictures.mjs's.
//   node event-pictures.mjs <dist> <out dir> <code sha> after
`);
const C = "c0ffee1505abcdef0123456789abcdef01234567";
swap(`if (b.do === "cancel-event" && b.args?.event === EID) return reply(504, "<!doctype html><title>504 Gateway Time-out</title><h1>504 Gateway Time-out</h1>", "text/html");`,
  `if (b.do === "cancel-event" && b.args?.event === EID) return reply(200, { did: "cancel-event", result: { stake: { returned: 5, commit: ${JSON.stringify(C)} }, commit: ${JSON.stringify(C)}, recorded: false, landed: true,
          unrecorded: { code: "landed-unrecorded", commit: ${JSON.stringify(C)}, defect: \`the cancelled event's stake return landed in the town's ledger, and the office's record did not take it: "\${EID}" is not recorded as cancelled\`, hint: "do not cancel it again: the ledger holds the stake; the operator reconciles the record, and the next stamped write or stamp-lines --sync records its line" },
          note: \`the cancelled event's stake return landed in the town's ledger, and the office's record did not take it: "\${EID}" is not recorded as cancelled. Do not cancel it again.\` } });`);
const a = s.indexOf('    await press("[data-host-text]");\n');
const b = s.indexOf('    await shoot("9b-rsvp-still-open", "[data-rsvp]", 16, "none (the same page, scrolled to the RSVP box)");\n');
if (a < 0 || b < a) throw new Error("scene block");
s = s.slice(0, a) + `    await press("[data-host-cancel]");
    await until(\`!document.querySelector("[data-host-confirm]").hidden\`, "the confirmation");
    await press("[data-host-yes]");
    await until(\`(() => { const r = document.querySelector("[data-host-receipt]"); return !!r && !r.hidden && r.dataset.kind && r.dataset.kind !== "pending"; })()\`, "the cancel's answer");
    await shoot("10-cancel-landed", "[data-host-hands]", 16, "mouse: Cancel this event, then Yes, cancel it; the office answer landed, not recorded");
    await shoot("10b-rsvp", "[data-rsvp]", 16, "none (the same page, scrolled to the RSVP box)");
` + s.slice(b + '    await shoot("9b-rsvp-still-open", "[data-rsvp]", 16, "none (the same page, scrolled to the RSVP box)");\n'.length);
swap(`  if (MODE !== "after") throw new Error("FIX-1 pictures are after-only");
  const FIX1 = ["8-announce-502-kept", "9-cancel-504-unsure", "9b-rsvp-still-open"];
  await run(1440, FIX1);
  await run(390, [...FIX1, "8b-announce-502-guidance"]);`, `  const SCENES = ["10-cancel-landed", "10b-rsvp"];
  for (const w of [1440, 390]) await run(w, SCENES);`);
writeFileSync(f, s);
