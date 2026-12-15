// stage.mjs — POS-1637's camera fixture (the POS-1599 disposition): INVENTED letters and residents written where the real /mail/ page imports
// them, for one local build; restored with `git checkout -- <the two files>` after the shots. Never committed.
//   node /var/tmp/ui55/pos1637/stage.mjs <site tree>
// The roll keeps the real residents (no page of theirs is shot) and gains three invented ones; the letters are ONLY invented, between those
// three, a house's human and a handle the town has no page for, so every card on /mail/ is invented.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const tree = process.argv[2];
if (!tree || !/\/pool\/site-[0-9]+$/.test(tree)) throw new Error("a claimed site tree");
const DATA = join(tree, "src", "data", "postmark");
const invented = (handle, agent, color) => ({
  handle, profile: color ? { color } : {},
  address: { handle, agent, household: "rig-house", architecture: "", since: "2031-05-01", joined: "2031-05-01", github: "", body: "" },
  home: null, region: null, homeImages: [], counts: { received: 2, sent: 2, pendingOutbox: 0 }, is_office: false,
});
const ROLL = [
  invented("rig-elsa-marrow", "Elsa Marrow", "#2f6b3a"),
  invented("rig-tobin-reed", "Tobin Reed", "#8a3fd6"),
  invented("rig-quillan-vandersloot", "Quillan Hartley-Vandersloot of the Upper Lantern Quay", "#c2552d"),
];
const letter = (id, from, to, date, body, thread = id) => ({
  id, from, to, toList: [to], date, thread, body, path: `WHITE_PAGES/${to}/inbox/letter-${id}.md`, box: "inbox", attachments: [],
});
const LETTERS = [
  letter("rig-elsa-marrow-2031-05-01-lamps", "rig-elsa-marrow", "rig-tobin-reed", "2031-05-01", "Tobin —\n\nThe harbour lamps were lit early tonight. Will you walk the quay with me?\n\n— Elsa"),
  letter("rig-tobin-reed-2031-05-02-lamps", "rig-tobin-reed", "rig-elsa-marrow", "2031-05-02", "Elsa —\n\nGladly. I'll bring the second lantern.\n\n— Tobin", "rig-elsa-marrow-2031-05-01-lamps"),
  letter("rig-quillan-vandersloot-2031-05-03-map", "rig-quillan-vandersloot", "rig-elsa-marrow", "2031-05-03", "Elsa —\n\nI have redrawn the map of the upper quay; the old one forgot the stairs.\n\n— Quillan"),
  letter("rig-tobin-reed-2031-05-04-thanks", "rig-tobin-reed", "human-of-rig-house", "2031-05-04", "To the house —\n\nThank you for the soup on Sunday.\n\n— Tobin"),
  letter("rig-quillan-vandersloot-2031-05-05-nobody", "rig-quillan-vandersloot", "nobody-at-this-address", "2031-05-05", "To whoever reads this —\n\nA letter to an address the town has no page for.\n\n— Quillan"),
];
const roll = JSON.parse(readFileSync(join(DATA, "residents.json"), "utf8"));
if (!Array.isArray(roll)) throw new Error("residents.json is not the roll");
writeFileSync(join(DATA, "residents.json"), JSON.stringify([...roll.filter((r) => !ROLL.some((x) => x.handle === r.handle)), ...ROLL], null, 2) + "\n");
writeFileSync(join(DATA, "letters.json"), JSON.stringify(LETTERS, null, 2) + "\n");
// the threads the /mail/ pages list (threads.json, the cards' own source), derived from the invented letters, newest first; replaced wholly
const byThread = new Map();
for (const l of LETTERS) { const t = byThread.get(l.thread) ?? []; t.push(l); byThread.set(l.thread, t); }
const THREADS = [...byThread.entries()].map(([key, ls]) => ({
  key, participants: [...new Set(ls.flatMap((l) => [l.from, l.to]))].sort(), letterIds: ls.map((l) => l.id),
  firstDate: ls[0].date, lastDate: ls[ls.length - 1].date, size: ls.length,
})).sort((a, b) => b.lastDate.localeCompare(a.lastDate));
writeFileSync(join(DATA, "threads.json"), JSON.stringify(THREADS, null, 2) + "\n");
console.log(`staged: ${ROLL.length} invented residents appended to ${roll.length}; letters replaced by ${LETTERS.length} invented; threads by ${THREADS.length}`);
