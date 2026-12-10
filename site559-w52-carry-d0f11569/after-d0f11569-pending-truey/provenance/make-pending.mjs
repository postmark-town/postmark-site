// Truey f3 (Site #584 review): derive a ONE-scene copy of the carry's own provenance/pictures.mjs (b34539e5). The only behaviour change: the
// invented office HOLDS its cancel-event answer, so the page's "pending" line ("asking the office to cancel this event as <host>…") can be shot,
// then releases the same readable receipt the original answers at once. Runs only 390, scenes 7-pending and 4-cancelled.
import fs from "node:fs";
let s = fs.readFileSync("/var/tmp/t584-pics/pictures.mjs", "utf8");
const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error("anchor not unique: " + a.slice(0, 80)); s = s.replace(a, b); };
// 1. hold the cancel answer (same receipt, released later)
swap('if (b.do === "cancel-event" && b.args?.event === EID) { st.cancelled = true; return reply(200, ',
     'if (b.do === "cancel-event" && b.args?.event === EID) { st.heldCancel = () => { st.cancelled = true; reply(200, ');
swap('its guests see that (invented receipt).` } }); }',
     'its guests see that (invented receipt).` } }); }; return; }');
// 2. after Yes: wait for the pending line, shoot it, release, then the cancelled state as before
swap('    await press("[data-host-yes]");\n',
     '    await press("[data-host-yes]");\n    await until(`document.querySelector("[data-host-receipt]")?.dataset.kind === "pending"`, "the pending line");\n    await shoot("7-pending", "[data-host-receipt]", 360, "mouse: Cancel this event, then Yes, cancel it; the office\'s cancel answer held");\n    st.heldCancel?.(); st.heldCancel = null;\n');
// 3. only 390, only these two scenes
swap('else { await run(1440, ["1-open", "2-confirm", "3-kept", "4-cancelled", "5-sending", "6-unsure-kept"]); await run(390, ["1-open", "2-confirm", "4-cancelled", "6-unsure-kept"]); }',
     'else { await run(390, ["7-pending", "4-cancelled"]); }');
fs.writeFileSync("/var/tmp/t584-probe/pictures-pending.mjs", s);
console.log("ok");
