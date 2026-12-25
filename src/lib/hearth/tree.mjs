// tree.mjs — the donors' tree on the Hearth (CORE-342, the build of the signed CORE-284): its designs, what to draw, the drawing, and its save.
//
// A household that has given to any pot in any month may ask for a tree. It is a thank-you and never a purchase: counted by MONTHS and never by
// amount, and it enables nothing. The office folds it fresh from the ledger's named receipts (office src/household-tree.mjs); the site only draws.
//
//   THE DESIGNS   the town's PROJECTS/household-trees/<id>/ folders, copied by tools/sync-hearths.mjs into src/data/postmark/household-trees.json
//                 (four stage pictures, four lines of words, a title, an author and one public line). Only complete designs reach the page, and
//                 each picture is served from this site at /household-trees/<id>/stage-<n>.<ext> (town/pages/household-trees/[id]/[file].js).
//   WHERE         the `<hearth-tree>` slot (slots.mjs), placed by a design; a design that does not place it gets it in the site's default place,
//                 below the design (Hearth.astro `data-hearth-tree-home`). The same part either way (HearthSlot.astro).
//   WHO SEES IT   the house's own sign-in, from the house's OWN read (`household { read: "tree" }`, with the house's bearer: reads.mjs § readOwnTree);
//                 everyone else only once the house has switched it on, from the public households read it already makes (GET /households?h=,
//                 choice.mjs § readSavedHearth): the design there, its growth beside it. Off, a visitor sees nothing at all, not even an empty part.
//                 No owner data rides the keyless Hearth bundle (bundle.mjs); a sign-out, another sign-in and a stale answer clear the owner's tree.
//   ITS SAVE      the house's own human, in the Hearth's settings panel, through the office's one settings door (PATCH /households/<key>/settings
//                 `{ tree }`): exactly whoever can already save the house's Hearth. Picking a design before saving PREVIEWS it (page state, no request).
//
// TEXT ONLY: every string from the town or the office goes in through textContent or the site's one mention (resident-mention.mjs). The stage lines
// are the design's own words, drawn as written; the site's few lines around them are plain system wording.

import { siteWriteHeaders } from "../office-write.mjs";
import { mentionModel, mentionNode } from "../resident-mention.mjs";
import { nearPerson } from "./doorstep.mjs";

/** A design id's own spelling (the office's TREE_ID, migration 107's CHECK). */
export const TREE_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
/** The design asking with no design named chooses (the office's DEFAULT_TREE). */
export const DEFAULT_TREE = "oak";
/** The months given at which stages 1, 2, 3 and 4 are reached (the office's STAGE_AT). */
export const STAGE_AT = Object.freeze([1, 3, 6, 12]);
/** The rings drawn one by one; past this many the part says the count in words beside them. */
export const RINGS_DRAWN = 48;
const EXT = /^(png|webp|jpe?g)$/;

/** Where a design's stage picture is served from (the static route). */
export const pictureHref = (id, stage, ext) => `/household-trees/${encodeURIComponent(id)}/stage-${stage}.${ext}`;

/**
 * The build's designs as the page carries them (no picture bytes: those are served by the route). PURE. A row that is not a complete design
 * (an id, a title, four stages each with words and a picture) is left out, so the page can only offer and draw what the route serves.
 */
export function treeDesigns(rows) {
  const out = [];
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!TREE_ID.test(String(r?.id ?? "")) || typeof r?.title !== "string" || !Array.isArray(r?.stages) || r.stages.length !== 4) continue;
    const whole = (s) => typeof s?.words === "string" && s.words && EXT.test(String(s?.ext ?? "")) && /^image\/(png|jpeg|webp)$/.test(String(s?.type ?? ""))
      && typeof s?.data === "string" && s.data.length > 0;
    const stages = r.stages.map((s, i) => (whole(s) ? { words: s.words, href: pictureHref(r.id, i + 1, s.ext) } : null));
    if (stages.some((s) => !s)) continue;
    out.push({ id: r.id, title: r.title, author: typeof r.author === "string" ? r.author : null, line: typeof r.line === "string" ? r.line : "", stages });
  }
  return out;
}

// a household's page on this site, as houses.mjs § houseHref builds it (a key, or a key's readable head and its hash): the only link a credit's house may carry
const HOUSE_HREF = /^\/households\/[A-Za-z0-9._~%-]+\/$/;

/**
 * THE AUTHOR'S HOUSEHOLD, for the credit. A design's `author` is "your-handle-or-household-slug" (the town's PROJECTS/household-trees/README.md,
 * STARTER/tree.md). A resident is drawn as the site's one mention, as before (paintTree, nearPerson). An author that is a DECLARED household's
 * key is that household, in the site's household form: its nameplate, linked to its page (houses.mjs § nameplate and houseHref, as a gift's
 * household on the pot cards and a project's hands are named). `houses` is the build's declared houses as `{ slug, name, href }`. Each design
 * gains `house: { name, href }`, or null for an author no declared house is keyed by (a resident's handle, or a name nobody holds). PURE.
 */
export function treeAuthorHouses(designs, houses = []) {
  const byKey = new Map((Array.isArray(houses) ? houses : []).filter((h) => h && typeof h.slug === "string" && typeof h.name === "string" && h.name && HOUSE_HREF.test(String(h.href ?? "")))
    .map((h) => [h.slug, { name: h.name, href: h.href }]));
  return (Array.isArray(designs) ? designs : []).map((d) => ({ ...d, house: (d?.author && byKey.get(d.author)) || null }));
}

/**
 * Who a design's credit names: `{ kind: "resident", model }` (the site's one mention, for a resident the page knows: nearPerson's answer), else
 * `{ kind: "house", name, href }` (the author's declared household, treeAuthorHouses), else `{ kind: "resident", model }` again, which mentionModel
 * draws as the handle in plain words (an author nobody is: never a guessed person or house). A resident comes first, as the credit always drew
 * them. PURE.
 */
export function treeCredit(design, ctx = {}) {
  const author = typeof design?.author === "string" ? design.author : "";
  if (!author) return null;
  const who = nearPerson({ handle: author }, ctx);
  const h = design?.house;
  if (!who.face && !who.href && h && typeof h.name === "string" && h.name && HOUSE_HREF.test(String(h.href ?? ""))) return { kind: "house", name: h.name, href: h.href };
  return { kind: "resident", model: mentionModel(who) };
}

/** The stage a count of months reaches (0 before the first). PURE. */
export function stageOf(months) {
  const n = Number.isInteger(months) && months > 0 ? months : 0;
  let stage = 0;
  STAGE_AT.forEach((at, i) => { if (n >= at) stage = i + 1; });
  return stage;
}

/** A growth answer held to its three counts, or null when it is not one. PURE. */
export function growthFrom(g) {
  const n = g?.months_given;
  if (!Number.isInteger(n) || n < 0) return null;
  return { months_given: n, stage: stageOf(n), rings: n };
}

/**
 * The public tree in a GET /households answer for this house: `{ design, growth }` while the house has switched it on, null when it has not
 * (no `tree` key: nothing to draw, not even that a tree exists), undefined when the answer is not a registry. PURE.
 */
export function publicTreeFrom(answer, slug) {
  const houses = answer?.registry?.households;
  if (!houses || typeof houses !== "object") return undefined;
  const design = houses[slug]?.tree;
  if (typeof design !== "string" || !TREE_ID.test(design)) return null;
  return { design, growth: growthFrom(answer?.trees?.[slug]) };
}

/** The house's own tree answer (`household { read: "tree" }`), held to its fields, or null when it is not one. PURE. */
export function ownTreeFrom(answer) {
  const t = answer?.tree;
  if (!t || typeof t !== "object") return null;
  const design = typeof t.design === "string" && TREE_ID.test(t.design) ? t.design : null;
  if (design === null) return { design: null, public: false };
  return { design, public: t.public === true, available: t.available !== false, growth: growthFrom(t) };
}

/**
 * WHAT TO DRAW. PURE. `owner` is whether the reader's sign-in holds this house AND the own read on hand is that scope's; `own` is the own read
 * (undefined: still out; null: it failed; else ownTreeFrom's); `pub` the public tree (undefined: still out or failed; null: off; else
 * publicTreeFrom's); `preview` a design id the owner is trying in the settings panel (never saved). Answers `{ state, … }`:
 *   hidden       nothing at all (a visitor of a house whose tree is off, or whose public read has not answered)
 *   loading      the owner's own read is still out
 *   error        the owner's own read failed
 *   off          the house has not asked for a tree (the owner only)
 *   unavailable  the design is not on this site (yet, or any more)
 *   zero         a tree with no month given yet, or corrected to none
 *   tree         the happy path: the stage's picture and words, and the rings
 *   sample       the owner of a house that has not asked, trying a design: its first stage, said to be a preview (no months are read before asking)
 */
export function treeView({ owner = false, own, pub, preview = null, designs = [] } = {}) {
  const known = (id) => designs.find((d) => d.id === id) ?? null;
  let design, growth, shown, mine;
  if (owner) {
    if (own === undefined) return { state: "loading" };
    if (own === null) return { state: "error" };
    if (own.design === null && !preview) return { state: "off", canAsk: designs.length > 0 };
    if (own.design === null) {
      const d = known(preview);
      if (!d) return { state: "unavailable", design: null, id: preview, shown: false, mine: true };
      return { state: "sample", design: d, stage: 1, words: d.stages[0].words, href: d.stages[0].href, months: 0, rings: 0, shown: false, mine: true, preview: true };
    }
    design = preview ?? own.design;
    growth = own.growth;
    shown = own.design !== null && own.public;
    mine = true;
    if (own.design !== null && preview === null && own.available === false) return { state: "unavailable", design: null, id: design, shown, mine };
  } else {
    if (!pub) return { state: "hidden" };
    design = pub.design; growth = pub.growth; shown = true; mine = false;
    if (!growth) return { state: "hidden" };
  }
  const d = known(design);
  if (!d) return { state: "unavailable", design: null, id: design, shown, mine };
  if (!growth) return { state: "error" };
  const base = { design: d, months: growth.months_given, rings: growth.rings, shown, mine, preview: owner && preview !== null && preview !== own.design };
  if (growth.stage === 0) return { state: "zero", ...base, stage: 0 };
  const s = d.stages[growth.stage - 1];
  return { state: "tree", ...base, stage: growth.stage, words: s.words, href: s.href };
}

// ── THE DRAWING ──────────────────────────────────────────────────────────────

const el = (doc, tag, cls, text) => {
  const e = doc.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const months = (n) => `${n} ${n === 1 ? "month" : "months"}`;

/** The words the site says around the design's own (system wording only; a design's stage lines are its own). PURE. */
export function treeWords(v) {
  switch (v.state) {
    case "loading": return { status: "Reading your tree…" };
    case "error": return { status: "Your tree could not be read just now." };
    case "off": return { status: v.canAsk === false
      ? "Your household hasn’t asked for a tree, and no tree design is on the site yet. A tree counts the months the house has given to any pot, never the amounts."
      : "Your household hasn’t asked for a tree. A tree counts the months the house has given to any pot, never the amounts. Ask for one in this page’s settings." };
    case "unavailable": return { status: v.mine ? `Your tree’s design, “${String(v.id ?? "").slice(0, 40)}”, isn’t on the site yet.` : "This house’s tree isn’t on the site yet." };
    case "zero": return { status: v.mine ? "No month given yet: your tree begins with the first month the house gives to any pot." : "No month given yet." };
    case "tree": return { status: null };
    default: return { status: null };
  }
}

/** Paint every tree part on the page (the design's place, or the site's default place) with one view. */
export function paintTree(root, view, ctx = {}) {
  for (const box of root.querySelectorAll("[data-hx-tree]")) paintOne(box, view, ctx);
}

function paintOne(box, v, ctx) {
  const doc = box.ownerDocument;
  const body = box.querySelector("[data-hx-tree-body]");
  if (!body) return;
  body.textContent = "";
  box.dataset.hxTreeState = v.state;
  if (v.state === "hidden") { box.hidden = true; return; }
  box.hidden = false;
  const said = treeWords(v);
  if (said.status) body.appendChild(el(doc, "p", "hx-tree-status", said.status));
  if (v.state === "tree" || v.state === "sample") {
    const fig = el(doc, "figure", "hx-tree-figure");
    const img = el(doc, "img", "hx-tree-picture");
    img.src = v.href;
    img.alt = "";                                       // the stage's own words are the caption, read once (S6): the picture adds no second copy
    img.width = 160; img.height = 160;
    img.decoding = "async";
    fig.appendChild(img);
    fig.appendChild(el(doc, "figcaption", "hx-tree-words", v.words));
    body.appendChild(fig);
  }
  if (v.state === "tree" || v.state === "zero" || v.state === "sample") {
    if (v.state === "sample") body.appendChild(el(doc, "p", "hx-tree-months", "How this design begins, at its first stage. Once your household asks, the tree counts the months it has given."));
    else body.appendChild(el(doc, "p", "hx-tree-months", v.state === "zero" ? "0 months given" : `${months(v.months)} given · stage ${v.stage} of 4`));
    if (v.rings > 0) {
      const ol = el(doc, "ol", "hx-tree-rings");
      // one image to a reader (S6): its label says the rings, and the drawn rings are not read as empty list items
      ol.setAttribute("role", "img");
      ol.setAttribute("aria-label", `${v.rings} ${v.rings === 1 ? "ring" : "rings"}, one for each month given`);
      for (let i = 0; i < Math.min(v.rings, RINGS_DRAWN); i++) ol.appendChild(el(doc, "li", "hx-tree-ring"));
      if (v.rings > RINGS_DRAWN) ol.appendChild(el(doc, "li", "hx-tree-ring-more", `+${v.rings - RINGS_DRAWN}`));
      body.appendChild(ol);
    }
    const credit = el(doc, "p", "hx-tree-credit");
    credit.append(`${v.design.title}`);
    const by = treeCredit(v.design, ctx);
    if (by) {
      credit.append(", by ");
      if (by.kind === "house") {
        // the household form (treeAuthorHouses): its nameplate, linked to its page, as words
        const a = doc.createElement("a");
        a.className = "hx-tree-house";
        a.href = by.href;
        a.textContent = by.name;
        credit.appendChild(a);
      } else credit.appendChild(mentionNode(doc, by.model, { cls: "hx-who" }));
    }
    body.appendChild(credit);
  }
  if (v.mine && v.state !== "loading" && v.state !== "error" && v.state !== "off") {
    const line = v.preview ? "A preview: nothing is saved until you save it in this page’s settings."
      : v.shown ? "Shown on your public Hearth." : "Only your household sees this tree.";
    body.appendChild(el(doc, "p", "hx-tree-who", line));
  }
}

// ── THE SAVE ─────────────────────────────────────────────────────────────────

/**
 * THE ONLY WRITE: the house's own signed-in human asks for a tree, changes it, switches it on or off, or withdraws it (`tree: null`), through the
 * office's one settings door. The office decides who may (exactly the Hearth's credential). Answers `{ ok: true, tree }` with what the office now
 * keeps, or `{ ok: false, status, message, unconfirmed? }` in the office's own words; an answer that cannot be read is said as unconfirmed.
 */
export async function saveTree({ key, tree, token, api, fetchImpl = globalThis.fetch } = {}) {
  if (!token) return { ok: false, status: 401, message: "Sign in to ask for this house’s tree." };
  try {
    const r = await fetchImpl(`${api}/households/${encodeURIComponent(key)}/settings`, {
      method: "PATCH",
      headers: siteWriteHeaders(token),
      body: JSON.stringify({ tree }),
    });
    const body = await r.json().catch(() => undefined);
    if (!r.ok) return { ok: false, status: r.status, message: String(body?.hint ?? body?.defect ?? "The office could not keep that.").slice(0, 300) };
    const t = body?.settings?.tree;
    if (!t || typeof t !== "object" || !Object.hasOwn(t, "design")) return { ok: false, unconfirmed: true, status: r.status, message: "The office answered, but its answer could not be read, so this save could not be confirmed. Reload the page to see the tree this house has." };
    return { ok: true, status: r.status, tree: { design: typeof t.design === "string" ? t.design : null, public: t.public === true } };
  } catch {
    return { ok: false, unconfirmed: true, status: 0, message: "The office did not answer, so this save could not be confirmed. Reload the page to see the tree this house has." };
  }
}
