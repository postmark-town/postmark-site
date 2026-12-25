// hearth-tree.test.mjs — CORE-342: the donors' tree on the Hearth (lib/hearth/tree.mjs), its intake (tools/sync-hearths.mjs § syncTrees), its route, and
// the stage's gates. Every house, handle, design and picture here is INVENTED; the design folders are TEST FIXTURES in a temp town, and none is the town's
// oak (whose pictures and words are the Project's and are not on the site).
//
//   § 1  the designs: only complete ones reach the page; pictures are served by the route at /household-trees/<id>/stage-<n>.<ext>
//   § 2  what to draw: off, loading, error, zero (and corrected to zero), unavailable, the happy path, a preview, and a visitor's off/on boundary
//   § 3  the drawing: the stage's own words as the picture's alt and caption, a ring a month (past twelve), the author through the site's one mention, text only
//   § 4  the reads: the public answer's tree only while switched on; the own read is this house's or nothing; the save goes to the one settings door
//   § 5  the intake: complete folders only; STARTER, incomplete folders, a script, a mislabelled picture are refused by name
//   § 6  the page: the slot is one list's, the default place is outside the design, no owner data in the keyless bundle, no third JSON blob
//
//   node --test test/hearth-tree.test.mjs

import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  treeDesigns, stageOf, growthFrom, publicTreeFrom, ownTreeFrom, treeView, treeWords, paintTree, saveTree, pictureHref, STAGE_AT, RINGS_DRAWN, DEFAULT_TREE,
  treeAuthorHouses, treeCredit,
} from "../src/lib/hearth/tree.mjs";
import { buildHouses, nameplate, houseHref } from "../src/lib/houses.mjs";
import { createHash } from "node:crypto";
import { syncTrees, pictureKind } from "../tools/sync-hearths.mjs";
import { SLOTS, SLOT_TAGS } from "../src/lib/hearth/slots.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TMP = mkdtempSync(join(tmpdir(), "hearth-tree-"));
after(() => rmSync(TMP, { recursive: true, force: true }));

const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108020000009077" + "53de0000000c4944415408d763f8ffff3f0005fe02fea7d6a4" + "0000000049454e44ae426082", "hex");
const row = (id, over = {}) => ({ id, title: `Invented ${id}`, author: "ash", line: "an invented fixture",
  stages: [1, 2, 3, 4].map((n) => ({ words: `Invented words, stage ${n}.`, ext: "png", type: "image/png", data: PNG.toString("base64") })), ...over });
const DESIGNS = treeDesigns([row("test-sapling"), row("oak")]);

// ── a minimal DOM (the v2 painters' shim, with what the tree painter uses) ─────────────────────────────────────────────────────────────────────
class Node {
  constructor(tag, doc) { this.tagName = tag; this.attrs = {}; this.children = []; this.hidden = false; this._text = ""; this.dataset = {}; this.ownerDocument = doc; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  appendChild(c) { this.children.push(c); return c; }
  append(...xs) { for (const x of xs) this.children.push(typeof x === "string" ? new Text(x) : x); }
  set className(v) { this.attrs.class = v; } get className() { return this.attrs.class ?? ""; }
  set textContent(v) { this.children = []; this._text = String(v ?? ""); }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }
  set src(v) { this.attrs.src = v; } get src() { return this.attrs.src; }
  set alt(v) { this.attrs.alt = v; } get alt() { return this.attrs.alt; }
  set width(v) { this.attrs.width = v; } set height(v) { this.attrs.height = v; } set decoding(v) { this.attrs.decoding = v; }
  *walk() { for (const c of this.children) if (c instanceof Node) { yield c; yield* c.walk(); } }
  matches(sel) {
    const m = /^\[([a-z-]+)(?:="([^"]*)")?\]$/.exec(sel);
    if (m) return m[2] === undefined ? m[1] in this.attrs : this.attrs[m[1]] === m[2];
    const c = /^\.([a-z-]+)$/.exec(sel);
    if (c) return this.className.split(/\s+/).includes(c[1]);
    throw new Error("the shim knows [attr], [attr=\"v\"] and .class only, not " + sel);
  }
  querySelectorAll(sel) { return [...this.walk()].filter((n) => n.matches(sel)); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null; }
}
class Text { constructor(t) { this.textContent = String(t); } }
const doc = { createElement: (t) => new Node(t, doc), createTextNode: (t) => new Text(t) };
/** A page with the tree part in the design's place, as HearthSlot.astro draws it. */
function page() {
  const root = new Node("section", doc);
  const box = root.appendChild(new Node("section", doc));
  box.setAttribute("data-hx-tree", ""); box.setAttribute("data-hearth-slot", "tree"); box.hidden = true;
  const body = box.appendChild(new Node("div", doc));
  body.setAttribute("data-hx-tree-body", "");
  return { root, box, body };
}
const CTX = { handles: ["ash", "birch"], faces: { ash: { name: "Ash", accent: "#88aaee" } }, seatHref: (h) => `/residents/${h}/`, people: {}, aliases: {} };

// ── § 1 the designs ─────────────────────────────────────────────────────────

test("§ 1 only COMPLETE designs reach the page, each picture at the route's own address; no picture bytes ride the page", () => {
  assert.deepEqual(DESIGNS.map((d) => d.id), ["test-sapling", "oak"]);
  assert.equal(DESIGNS[0].stages[2].href, "/household-trees/test-sapling/stage-3.png");
  assert.equal(pictureHref("a-b", 4, "webp"), "/household-trees/a-b/stage-4.webp");
  assert.doesNotMatch(JSON.stringify(DESIGNS), /iVBOR|"data"/, "the page carries words and addresses, never the pictures themselves");
  const broken = [row("three-stages", { stages: row("x").stages.slice(0, 3) }), row("no-words", { stages: row("x").stages.map((s, i) => (i === 1 ? { ...s, words: "" } : s)) }),
    row("svg", { stages: row("x").stages.map((s) => ({ ...s, ext: "svg", type: "image/svg+xml" })) }), row("Capital"), { id: "no-title", stages: row("x").stages }];
  assert.deepEqual(treeDesigns(broken), [], "an incomplete design, a picture kind the route will not serve, a capital id and a missing title are left out");
  assert.equal(DEFAULT_TREE, "oak");
});

// ── § 2 what to draw ────────────────────────────────────────────────────────

test("§ 2 stages at 1, 3, 6 and 12 months; a ring a month, past twelve too; the growth is held to its counts", () => {
  assert.deepEqual([...STAGE_AT], [1, 3, 6, 12]);
  assert.deepEqual([0, 1, 2, 3, 5, 6, 11, 12, 40].map(stageOf), [0, 1, 1, 2, 2, 3, 3, 4, 4]);
  assert.deepEqual(growthFrom({ months_given: 40, stage: 1, rings: 2, usd: 900 }), { months_given: 40, stage: 4, rings: 40 }, "the stage and rings follow the months; nothing else rides");
  assert.equal(growthFrom({ months_given: -1 }), null); assert.equal(growthFrom(null), null);
});

test("§ 2 THE OWNER'S STATES: loading, error, off, zero (and corrected to zero), unavailable, the happy path and a preview", () => {
  const own = (design, months, extra = {}) => ({ design, public: false, available: true, growth: growthFrom({ months_given: months }), ...extra });
  const v = (o, preview = null) => treeView({ owner: true, own: o, pub: null, preview, designs: DESIGNS });
  assert.equal(v(undefined).state, "loading");
  assert.equal(v(null).state, "error");
  assert.equal(v({ design: null, public: false }).state, "off");
  assert.equal(v({ design: null, public: false }).canAsk, true);
  const none = treeView({ owner: true, own: { design: null, public: false }, designs: [] });
  assert.match(treeWords({ ...none, mine: true }).status, /no tree design is on the site yet/, "with no design to offer, the off state does not send the reader to settings that cannot ask (fix S5)");
  assert.doesNotMatch(treeWords({ ...none, mine: true }).status, /Ask for one/);
  assert.deepEqual([v(own("oak", 0)).state, v(own("oak", 0)).months], ["zero", 0], "asked, with no month given (or a correction took the last one away)");
  assert.equal(v(own("gone", 4)).state, "unavailable", "a design this build does not carry");
  assert.equal(v(own("oak", 4, { available: false })).state, "unavailable", "a design the office says the town no longer has complete");
  const happy = v(own("oak", 7));
  assert.deepEqual([happy.state, happy.stage, happy.rings, happy.words, happy.href, happy.shown], ["tree", 3, 7, "Invented words, stage 3.", "/household-trees/oak/stage-3.png", false]);
  const tried = v(own("oak", 7), "test-sapling");
  assert.deepEqual([tried.state, tried.design.id, tried.stage, tried.preview], ["tree", "test-sapling", 3, true], "a preview draws another design at the house's own stage, said to be a preview");
  const sample = v({ design: null, public: false }, "oak");
  assert.deepEqual([sample.state, sample.stage, sample.months, sample.preview], ["sample", 1, 0, true], "an unasked house trying a design sees how it begins, with no months read");
});

test("§ 2 A VISITOR: nothing at all while the tree is off, or not yet read; the tree once the house has switched it on", () => {
  const pub = (design, months) => ({ design, growth: growthFrom({ months_given: months }) });
  const v = (p) => treeView({ owner: false, own: { design: "oak", public: false, growth: growthFrom({ months_given: 9 }) }, pub: p, designs: DESIGNS });
  assert.equal(v(undefined).state, "hidden", "not read (or failed): nothing");
  assert.equal(v(null).state, "hidden", "off: nothing, not even an empty part");
  assert.equal(v({ design: "oak", growth: null }).state, "hidden", "on, but no growth answered: nothing is guessed");
  const on = v(pub("oak", 2));
  assert.deepEqual([on.state, on.stage, on.rings, on.mine], ["tree", 1, 2, false], "the public tree is the public answer's, never the owner's read handed to a visitor");
  assert.equal(treeView({ owner: false, own: undefined, pub: undefined, preview: "oak", designs: DESIGNS }).state, "hidden", "a visitor never previews");
});

test("§ 2 the site's own words are plain system wording; a design's stage lines are drawn as written", () => {
  for (const state of ["loading", "error", "off", "zero"]) assert.equal(typeof treeWords({ state, mine: true }).status, "string");
  assert.equal(treeWords({ state: "tree" }).status, null, "the happy path says nothing of the site's over the design's words");
  assert.doesNotMatch(Object.values({ a: treeWords({ state: "off", mine: true }).status }).join(" "), /\$|usd|dollar|amount: \d/i);
});

// ── § 3 the drawing ─────────────────────────────────────────────────────────

test("§ 3 THE HAPPY PATH: the picture with its stage's own words as alt and caption, the months and stage, a ring a month, the author as the site's mention", () => {
  const { root, box } = page();
  paintTree(root, treeView({ owner: true, own: { design: "oak", public: true, available: true, growth: growthFrom({ months_given: 13 }) }, designs: DESIGNS }), CTX);
  assert.equal(box.hidden, false);
  const img = box.querySelector(".hx-tree-picture");
  assert.equal(img.src, "/household-trees/oak/stage-4.png");
  assert.equal(img.alt, "", "the stage's own words are read once, as the caption (fix S6): the picture adds no second copy");
  assert.equal(box.querySelector(".hx-tree-words").textContent, "Invented words, stage 4.");
  assert.equal(box.querySelector(".hx-tree-months").textContent, "13 months given · stage 4 of 4");
  assert.equal(box.querySelectorAll(".hx-tree-ring").length, 13, "past twelve, still a ring a month");
  assert.equal(box.querySelector(".hx-tree-rings").getAttribute("aria-label"), "13 rings, one for each month given");
  assert.equal(box.querySelector(".hx-tree-rings").getAttribute("role"), "img", "the rings are one image to a reader, with their count, not a list of empty items (fix S6)");
  const credit = box.querySelector(".hx-tree-credit");
  assert.match(credit.textContent, /^Invented oak, by /);
  assert.ok(credit.querySelector(".hx-who"), "the author is drawn through the site's one resident mention (CORE-178), not as bare text");
  assert.equal(box.querySelector(".hx-tree-who").textContent, "Shown on your public Hearth.");
  assert.doesNotMatch(box.textContent, /\$|usd|amount|pot:|rail/i, "no amount, pot or rail is drawn");
});

test("§ 3 many months: the rings are drawn to a bound and the rest counted in words; a visitor's tree says nothing of the owner's", () => {
  const { root, box } = page();
  paintTree(root, treeView({ owner: false, pub: { design: "test-sapling", growth: growthFrom({ months_given: RINGS_DRAWN + 5 }) }, designs: DESIGNS }), CTX);
  assert.equal(box.querySelectorAll(".hx-tree-ring").length, RINGS_DRAWN);
  assert.equal(box.querySelector(".hx-tree-ring-more").textContent, "+5");
  assert.equal(box.querySelector(".hx-tree-who"), null, "a visitor is told nothing about who sees it");
});

test("§ 3 OFF AND CLEARED: a part painted for the owner is emptied and hidden at once by the visitor's view (a sign-out, another sign-in)", () => {
  const { root, box, body } = page();
  paintTree(root, treeView({ owner: true, own: { design: "oak", public: false, available: true, growth: growthFrom({ months_given: 4 }) }, designs: DESIGNS }), CTX);
  assert.match(body.textContent, /4 months given/);
  paintTree(root, treeView({ owner: false, own: undefined, pub: null, designs: DESIGNS }), CTX);
  assert.equal(box.hidden, true); assert.equal(body.textContent, "", "no earlier reader's months are left in the page");
  paintTree(root, treeView({ owner: true, own: { design: null, public: false }, designs: DESIGNS }), CTX);
  assert.equal(box.dataset.hxTreeState, "off"); assert.match(body.textContent, /hasn’t asked for a tree/);
  assert.equal(box.querySelector(".hx-tree-picture"), null);
  paintTree(root, treeView({ owner: true, own: { design: "oak", public: false, available: true, growth: growthFrom({ months_given: 0 }) }, designs: DESIGNS }), CTX);
  assert.equal(box.dataset.hxTreeState, "zero"); assert.equal(box.querySelector(".hx-tree-picture"), null, "no tree is drawn before the first month");
});

// ── § 4 the reads and the save ──────────────────────────────────────────────

test("§ 4 the public answer carries the tree only while switched on; another house's tree is not this one's; the own read is held to its fields", () => {
  const answer = (houses, trees) => ({ read: "households", registry: { households: houses }, ...(trees ? { trees } : {}) });
  assert.equal(publicTreeFrom({}, "ember-lane"), undefined);
  assert.equal(publicTreeFrom(answer({ "ember-lane": { name: "Ember Lane" } }), "ember-lane"), null, "no key: off, or never asked: the same");
  assert.deepEqual(publicTreeFrom(answer({ "ember-lane": { tree: "oak" } }, { "ember-lane": { months_given: 3 } }), "ember-lane"), { design: "oak", growth: { months_given: 3, stage: 2, rings: 3 } });
  assert.equal(publicTreeFrom(answer({ "frost-hall": { tree: "oak" } }, { "frost-hall": { months_given: 3 } }), "ember-lane"), null);
  assert.deepEqual(ownTreeFrom({ household: "ember-lane", tree: { design: null, public: false, asked_at: null } }), { design: null, public: false });
  assert.deepEqual(ownTreeFrom({ household: "ember-lane", tree: { design: "oak", public: true, asked_at: "x", available: true, months_given: 6, stage: 3, rings: 6, words: "w" } }),
    { design: "oak", public: true, available: true, growth: { months_given: 6, stage: 3, rings: 6 } });
  assert.equal(ownTreeFrom({ household: "ember-lane" }), null);
});

test("§ 4 the own read NAMES this page's house and is sent with the bearer; the office's 403 (a house the key does not hold) is this reader's visitor view; never keyless", async () => {
  const seen = [];
  let status = 200;
  globalThis.fetch = async (url, init) => { seen.push({ url, auth: init?.headers?.authorization ?? null }); return { ok: status < 300, status, json: async () => ({ household: "frost-hall", tree: { design: "oak" } }) }; };
  try {
    const { readOwnTree } = await import("../src/lib/household-dashboard/reads.mjs");
    assert.equal(await readOwnTree("ember-lane", null), null, "no bearer: no read at all");
    assert.equal(seen.length, 0);
    assert.equal(await readOwnTree("ember-lane", "tok"), false, "the bearer's house is another: not this page's tree");
    assert.match(seen[0].url, /\/household\?read=tree&household=ember-lane$/, "the page's own house, by its registry key (fix S3)"); assert.equal(seen[0].auth, "Bearer tok");
    assert.equal((await readOwnTree("frost-hall", "tok")).household, "frost-hall");
    status = 403;
    assert.equal(await readOwnTree("frost-hall", "tok"), false, "a house the key does not hold: not this reader's tree, and not a failure");
    status = 503;
    assert.equal(await readOwnTree("frost-hall", "tok"), null, "a door that did not answer is a failure");
  } finally { delete globalThis.fetch; }
});

test("§ 4 THE SAVE goes to the office's one settings door with the human's bearer; the office's refusal is passed on in its words; an unreadable success is unconfirmed", async () => {
  const calls = [];
  const fetchImpl = (status, body) => async (url, init) => { calls.push({ url, init }); return { ok: status < 300, status, json: async () => body }; };
  assert.deepEqual(await saveTree({ key: "ember-lane", tree: {}, token: null, api: "/api", fetchImpl: fetchImpl(200, {}) }), { ok: false, status: 401, message: "Sign in to ask for this house’s tree." });
  assert.equal(calls.length, 0);
  const ok = await saveTree({ key: "ember-lane", tree: { design: "oak", public: true }, token: "tok", api: "/api",
    fetchImpl: fetchImpl(200, { household: "ember-lane", settings: { tree: { design: "oak", public: true, asked_at: "x" } } }) });
  assert.deepEqual(ok, { ok: true, status: 200, tree: { design: "oak", public: true } });
  assert.equal(calls[0].url, "/api/households/ember-lane/settings");
  assert.equal(calls[0].init.method, "PATCH");
  assert.deepEqual(JSON.parse(calls[0].init.body), { tree: { design: "oak", public: true } }, "only the tree is sent: the other settings are left as they are");
  const refused = await saveTree({ key: "ember-lane", tree: {}, token: "tok", api: "/api", fetchImpl: fetchImpl(422, { defect: "x", hint: "choose one of: (none yet)" }) });
  assert.deepEqual(refused, { ok: false, status: 422, message: "choose one of: (none yet)" });
  assert.equal((await saveTree({ key: "ember-lane", tree: null, token: "tok", api: "/api", fetchImpl: fetchImpl(200, { odd: 1 }) })).unconfirmed, true);
  assert.equal((await saveTree({ key: "ember-lane", tree: null, token: "tok", api: "/api", fetchImpl: async () => { throw new Error("down"); } })).unconfirmed, true);
});

// ── § 5 the intake ──────────────────────────────────────────────────────────

test("§ 5 THE INTAKE copies complete designs only; STARTER is never published; an incomplete folder, a script, a mislabelled picture and a link are refused by name", () => {
  const town = join(TMP, "town");
  const dir = join(town, "PROJECTS", "household-trees");
  const make = (id, edit = () => {}) => {
    const d = join(dir, id);
    mkdirSync(d, { recursive: true });
    writeFileSync(join(d, "tree.md"), `---\ntitle: Invented ${id}\nauthor: ash\n---\n\nAn invented fixture.\n`);
    for (let n = 1; n <= 4; n++) { writeFileSync(join(d, `stage-${n}.md`), `Invented words ${n}.\n`); writeFileSync(join(d, `stage-${n}.png`), PNG); }
    edit(d);
  };
  make("STARTER"); make("whole"); make("2027"); make("no-stage", (d) => rmSync(join(d, "stage-2.png"))); make("a-script", (d) => writeFileSync(join(d, "grow.js"), "x"));
  make("lies", (d) => writeFileSync(join(d, "stage-1.png"), "GIF89a")); make("two-lines", (d) => writeFileSync(join(d, "stage-3.md"), "a\nb\n"));
  symlinkSync(join(dir, "whole"), join(dir, "linked"));
  const warn = console.warn; console.warn = () => {};
  let out;
  try { out = syncTrees(town); } finally { console.warn = warn; }
  assert.deepEqual(out.rows.map((r) => r.id), ["2027", "whole"], "a digit-only id is a design, as the Town and the Office take it (fix S4); only a capital-named folder is infrastructure");
  assert.deepEqual(out.rows[1].stages.map((s) => [s.words, s.ext, s.type]), [1, 2, 3, 4].map((n) => [`Invented words ${n}.`, "png", "image/png"]));
  assert.equal(Buffer.from(out.rows[1].stages[0].data, "base64").equals(PNG), true);
  assert.deepEqual(Object.fromEntries(out.refused.map((r) => [r.id, r.reason])), {
    "a-script": "is not part of a design (four pictures, four stage lines and tree.md): refused",
    linked: "is a symbolic link",
    lies: "is not a picture, not what its name says: refused",
    "no-stage": "needs exactly one picture (found 0): refused",
    "two-lines": "is not one line of words: refused",
  });
  assert.deepEqual(treeDesigns(out.rows).map((d) => d.id), ["2027", "whole"], "what the intake keeps, the page draws");
  assert.equal(pictureKind(PNG), "png"); assert.equal(pictureKind(Buffer.from("RIFF0000WEBPVP8 ")), "webp"); assert.equal(pictureKind(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), "jpeg");
  assert.deepEqual(syncTrees(join(TMP, "no-town")).rows, [], "a town with no designs folder has none");
});

// ── § 6 the page ────────────────────────────────────────────────────────────

// ── § 7 THE REAL OAK (CORE-342: Shard House's design, the town's Project branch) ────────────────────────────────────────────────────────────────
// The build's household-trees.json is the site's own intake (tools/sync-hearths.mjs § syncTrees) over the town's Project branch at e99b40d3 (town
// #5841 merged as eb3601aa, then #5844's credit line). Pinned here to the producer's own words and git blob ids, so a lost, swapped or re-encoded
// picture, a changed line or a dropped stage fails without the town checkout.
const REAL = JSON.parse(readFileSync(join(ROOT, "src", "data", "postmark", "household-trees.json"), "utf8"));
const OAK_WORDS = [
  "An acorn has split where it fell, and one green shoot is up.",
  "A seedling oak, ankle-high, with a handful of lobed leaves.",
  "A sapling oak, taller than the gate now, its branches still thin.",
  "A young oak with a crown of its own, wide enough to sit under.",
];
const OAK_BLOBS = ["44782455d0304f388d2dc72b099e6965e68281f8", "5174959fb62abe201224f1e293b52cfe9c15de2e", "eb1af2694f6f0f832a70664fca60a3937e411e19", "cbfdee0d763b3edf45f91a321bad0ede986b89c8"];
const blobId = (bytes) => createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
// the build's declared houses, as Hearth.astro hands them to treeAuthorHouses
const HOUSES = (() => {
  const idx = buildHouses(JSON.parse(readFileSync(join(ROOT, "src", "data", "postmark", "residents.json"), "utf8")), JSON.parse(readFileSync(join(ROOT, "src", "data", "postmark", "households.json"), "utf8")));
  return [...idx.bySlug.values()].filter((h) => h.declared).map((h) => ({ slug: h.slug, name: nameplate(h), href: houseHref(h) }));
})();

test("§ 7 THE REAL OAK: the build carries Shard House's design whole, the producer's four pictures byte for byte and its four lines as written", () => {
  assert.deepEqual(REAL.map((r) => r.id), ["oak"], "one design, the oak (STARTER is infrastructure)");
  const oak = REAL[0];
  assert.equal(oak.title, "Oak, from an acorn");
  assert.equal(oak.author, "shard-house", "the authored slug, kept as written");
  assert.equal(oak.line, "An oak from an acorn: a shoot, a seedling, a sapling beside the gate, and a young tree with shade enough to sit in. Pictures by Ethan, words by Kogane.",
    "the public line as town #5844 published it, unrewritten");
  assert.deepEqual(oak.stages.map((s) => s.words), OAK_WORDS, "Kogane's four lines, as written");
  for (const [i, st] of oak.stages.entries()) {
    const bytes = Buffer.from(st.data, "base64");
    assert.deepEqual([st.ext, st.type, pictureKind(bytes)], ["jpg", "image/jpeg", "jpeg"], `stage ${i + 1}: a JPEG, as its name says`);
    assert.equal(blobId(bytes), OAK_BLOBS[i], `stage ${i + 1}: the producer's own picture (town eb3601aa/e99b40d3 blob)`);
  }
  const [d] = treeDesigns(REAL);
  assert.deepEqual(d.stages.map((x) => x.href), [1, 2, 3, 4].map((n) => `/household-trees/oak/stage-${n}.jpg`), "each picture at the route's own address");
  assert.equal(DEFAULT_TREE, "oak", "the design asking with no design named chooses (the office's DEFAULT_TREE) is this one");
});

test("§ 7 THE REAL OAK GROWS at the existing thresholds: stage n's own picture and words at 1, 3, 6 and 12 months; a ring a month", () => {
  const designs = treeDesigns(REAL);
  for (const [months, stage] of [[1, 1], [2, 1], [3, 2], [5, 2], [6, 3], [11, 3], [12, 4], [13, 4]]) {
    const p = page();
    paintTree(p.root, treeView({ owner: true, own: { design: "oak", public: false, available: true, growth: growthFrom({ months_given: months }) }, designs }), CTX);
    assert.equal(p.box.querySelector(".hx-tree-picture").src, `/household-trees/oak/stage-${stage}.jpg`, `${months} months: stage ${stage}`);
    assert.equal(p.box.querySelector(".hx-tree-words").textContent, OAK_WORDS[stage - 1]);
    assert.equal(p.box.querySelectorAll(".hx-tree-ring").length, months);
  }
});

test("§ 7 THE CREDIT: a household author is its household, in the site's household form (nameplate, linked to its page); a resident stays the site's mention", () => {
  const designs = treeAuthorHouses(treeDesigns(REAL), HOUSES);
  assert.deepEqual(designs[0].house, { name: "Shard House", href: "/households/shard-house/" }, "shard-house is a declared household: its nameplate and its page");
  const p = page();
  paintTree(p.root, treeView({ owner: true, own: { design: "oak", public: true, available: true, growth: growthFrom({ months_given: 3 }) }, designs }), CTX);
  const credit = p.box.querySelector(".hx-tree-credit");
  assert.equal(credit.textContent, "Oak, from an acorn, by Shard House");
  const a = credit.querySelector(".hx-tree-house");
  assert.ok(a, "the household, as a link");
  assert.deepEqual([a.tagName, a.href, a.textContent], ["a", "/households/shard-house/", "Shard House"]);
  assert.equal(credit.querySelector(".hx-who"), null, "not drawn as a person: no resident mention for a household");
  // a resident author keeps the site's one mention, whether of this house or another the build made a page for; a resident comes first even
  // when a household shares the word
  const asResident = treeCredit({ author: "ash", house: { name: "Ash House", href: "/households/ash/" } }, CTX);
  assert.equal(asResident.kind, "resident");
  assert.equal(asResident.model.kind, "resident");
  assert.equal(asResident.model.href, "/residents/ash/");
  const other = treeCredit({ author: "rowan", house: null }, { ...CTX, people: { rowan: ["Rowan", "#336699", null, "/residents/rowan/"] } });
  assert.deepEqual([other.kind, other.model.kind, other.model.href, other.model.name], ["resident", "resident", "/residents/rowan/", "Rowan"]);
  // nobody: the handle as words, no face, no link, never a guessed house
  const nobody = treeCredit({ author: "no-such-author", house: null }, CTX);
  assert.deepEqual([nobody.kind, nobody.model.kind, nobody.model.text], ["resident", "text", "no-such-author"]);
  assert.equal(treeCredit({ author: null }, CTX), null);
  // only a declared house, and only a household page address
  assert.deepEqual(treeAuthorHouses([{ id: "x", author: "nobody-declared" }], HOUSES)[0].house, null);
  assert.deepEqual(treeAuthorHouses([{ id: "x", author: "evil" }], [{ slug: "evil", name: "Evil", href: "https://elsewhere.example/" }])[0].house, null);
  assert.equal(treeCredit({ author: "evil", house: { name: "Evil", href: "javascript:alert(1)" } }, CTX).kind, "resident", "a house link that is not a household page is not drawn");
});

test("§ 6 THE PAGE: one slot list; a default place outside the design; the keyless bundle and the page carry no owner tree; two JSON blobs still", () => {
  assert.equal(SLOTS.tree.private, false, "a mixed part: its privacy is the painter's (the house's own, or switched on), like quests and the doorstep");
  assert.equal(SLOT_TAGS["hearth-tree"], "tree");
  const read = (p) => readFileSync(join(ROOT, p), "utf8");
  const hearth = read("src/components/hearth/Hearth.astro");
  const home = hearth.indexOf("data-hearth-tree-home");
  assert.ok(home > hearth.indexOf("<!--/hearth-entry-->"), "the default place is the site's, after the entry's region (tools/lib/hearth-csp.mjs)");
  assert.equal((hearth.match(/type="application\/json"/g) ?? []).length, 2, "the designs ride the faces blob: no third JSON blob");
  const bundle = read("src/lib/hearth/bundle.mjs");
  assert.doesNotMatch(bundle, /tree/i, "the keyless Hearth bundle carries nothing of the tree");
  const stage = read("src/lib/hearth/stage.mjs");
  assert.match(stage, /document\.addEventListener\("pm:lens", \(\) => \{ readTree\(\); drawTree\(\);/, "a sign-in change clears the tree at once, before any read");
  assert.match(stage, /if \(seq !== treeSeq \|\| treeFor !== scopeKey\(\)\) return;/, "a stale own read is dropped");
  const reads = read("src/lib/household-dashboard/reads.mjs");
  assert.match(reads, /if \(!key \|\| !token\) return null;[\s\S]{0,400}?fetch\(`\$\{officeOrigin\(\)\}\/household\?read=tree&household=\$\{encodeURIComponent\(key\)\}`, \{ headers: \{ accept: "application\/json", authorization: "Bearer " \+ token \} \}\)/,
    "the own read is only ever sent with a bearer, and names the page's house");
  // (oak integration) the credit's household: the build's declared houses, by the site's nameplate and household page address
  assert.match(hearth, /const trees = treeAuthorHouses\(treeDesigns\(treeRows\), declaredHouses\(\)\.filter\(\(h: any\) => h\.declared\)\n  \.map\(\(h: any\) => \(\{ slug: h\.slug, name: nameplate\(h\), href: houseHref\(h\) \}\)\)\);/);
  const route = read("town/pages/household-trees/[id]/[file].js");
  assert.match(route, /treeDesigns\(rows\)/, "the route serves exactly the designs the page draws");
});
