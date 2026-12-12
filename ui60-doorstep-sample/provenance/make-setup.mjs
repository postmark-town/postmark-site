// UI-60: derive site-prep's setup module (the site tree's untracked review/ui60/setup.mjs) from UI-59's /var/tmp/ui55/ui59-setup.mjs. Scratch.
// Changes, each an anchored swap: the facts go to $UI60_OUT; `clean=1` turns off UI-59's per-fact failure rows (r07, r09, r11 and r06's unknown
// field) so the sample's look is read without them (the not-ashore resident stays: a distinct state the doorstep must say); the facts add the
// design the stage drew, the picker's selected entry and the page's design note (week 50's own fallback words for an unregistered `?entry=`).
import fs from "node:fs";
const SRC = "/var/tmp/ui55/ui59-setup.mjs", OUT = "/home/seat/trees-interfaces/pool/site-3/review/ui60/setup.mjs";
let s = fs.readFileSync(SRC, "utf8");
const swap = (a, b) => { const i = s.indexOf(a); if (i < 0 || s.indexOf(a, i + 1) >= 0) throw new Error("anchor: " + a.slice(0, 80)); s = s.replace(a, b); };
swap("// ui59-setup.mjs — site-prep's setup module for UI-59's pictures and facts (local review kit, untracked; never committed).",
  "// review/ui60/setup.mjs — site-prep's setup module for UI-60's pictures and facts (local review kit, untracked; never committed). Derived from UI-59's\n// ui59-setup.mjs by /var/tmp/ui55/ui60/make-setup.mjs; the registry is /var/tmp/ui55/ui60/stage60.mjs's (houses ui60-fixture-*).\n//   clean=1     UI-60: no per-fact failure rows (r07, r09, r11, r06's unknown field); r04 stays not ashore");
swap("const OUT = process.env.UI55_OUT;", "const OUT = process.env.UI60_OUT;\nlet CLEAN = false;");
swap(`...["empty", "unavail", "newer"].filter((k) => s.get(k))`, `...["empty", "unavail", "newer", "clean"].filter((k) => s.get(k))`);
swap("  if (i === PROGRESS_FAILED) return", "  if (!CLEAN && i === PROGRESS_FAILED) return");
swap("  if (i === MAIL_FAILED) return", "  if (!CLEAN && i === MAIL_FAILED) return");
swap("  if (i === HERE_FAILED) return", "  if (!CLEAN && i === HERE_FAILED) return");
swap("  if (i !== 5) row.place =", "  if (CLEAN || i !== 5) row.place =");
swap("  row.nearby = i === 5 ?", "  row.nearby = !CLEAN && i === 5 ?");
swap("  const s = q(path), mode = s.get(\"ui55\"), trans = s.get(\"trans\");\n  if (!mode) return;", "  const s = q(path), mode = s.get(\"ui55\"), trans = s.get(\"trans\");\n  if (!mode) return;\n  CLEAN = !!s.get(\"clean\");");
swap("    return { view: stage.dataset.hdView, entry: stage.dataset.hearthEntry,",
  "    const pick = document.querySelector(\"select[data-hearth-pick], [data-hearth-picker] select, select[name=entry]\");\n" +
  "    const noteEl = document.querySelector(\"[data-hearth-note]\"); const note = noteEl && !noteEl.hidden ? [noteEl.textContent.trim()] : [];\n    const lb = document.querySelector(\"[data-hearth-lb-btn]\")?.textContent.replace(/\\s+/g, \" \").trim() ?? null;\n" +
  "    return { view: stage.dataset.hdView, entry: stage.dataset.hearthEntry, picked: pick ? { value: pick.value, text: pick.selectedOptions?.[0]?.textContent.trim() ?? null } : null, pickerButton: lb, designNote: [...new Set(note)],\n" +
  "      stageSlots: [...stage.querySelectorAll(\"[data-hearth-slot]\")].map((e) => e.dataset.hearthSlot),");
fs.mkdirSync(OUT.replace(/\/[^/]+$/, ""), { recursive: true });
fs.writeFileSync(OUT, s);
console.log(OUT, s.length);
