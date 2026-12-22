// stage.mjs — the household page's script: compose a design, read the house, paint the slots (POS-959; the one page, POS-984).
//
// The page is server-rendered with the design it opens on, so the house's baked public face is there
// without a script. This runs after, and does five things:
//
//   CHOOSE   asks the ONE selector, which-design.mjs § whichDesign, which entry to draw: a preview (`?entry=`, the dropdown), else the house's SAVED
//            choice (the office keeps it; read signed out, choice.mjs), else the default. A preview is never saved; the dropdown's save is the one write (POS-962).
//   COMPOSE  puts a registered entry's sanitized markup on the stage and each slot's own part in
//            its place (the same markup HearthSlot.astro rendered into a <template> per slot),
//            sets the entry's sanitized stylesheet, and mounts the approved behaviors. The dropdown
//            and `?entry=<id>` call it: ANY registered entry on ANY household, for ANY reader. A preview is
//            only that: nothing is saved, no office write is made, the URL is the whole state.
//   READ     the reads the household page already makes (reads.mjs), with the reader's bearer only
//            on the doorsteps of residents the reader's own sign-in holds, never anyone else's. The first
//            read paints as each resident's reads arrive (POS-984), not once, at the slowest.
//   PAINT    the dashboard's own paintHouse for the parts it already draws (feed, Needs you, the
//            numbers, the cards, the clocks), then hearth/paint.mjs for the rest.
//   BEHAVE   behaviors.mjs on the template's own markup.
//   TREE     (CORE-342) the donors' tree: placed where the design put <hearth-tree>, else in the site's default place below the design; the house's own
//            sign-in reads its tree with its own bearer (reads.mjs § readOwnTree), a visitor sees it only once the house switched it on (from the saved
//            choice's public answer); a sign-out, another sign-in and a stale answer clear it; its settings preview and save it (tree.mjs).
//   v2       (POS-1024, POS-1028) reads the office's PUBLIC Hearth bundle once, signed out, and the panes origin's list of hung windows, and paints
//            the v2 slots from them (paint-v2.mjs); runs the drawn entry's own script ON THIS PAGE, handing it the same public bundle (script.mjs),
//            and stops it when another entry is drawn. Sets `data-hearth-view` (owner | public) on the stage, a design's styling hook.
//
// THE STRIP (`[data-hearth-bar]`, Hearth.astro) is the site's, above the stage and outside every design. It holds the household's sub-rail
// (HouseRail.astro) with its "+" (add a resident) and its mark for reads still in flight, and in the rail's corner the Hearth dropdown and the
// settings (the likeness answer). This file wires it: the dropdown binds for every reader; the "+", the settings and the save controls show for
// the house's own sign-in only.
//
// The stage root carries `data-hd` and the house's slug so paintHouse works on it unchanged; its
// `data-hd-view` is `public` until the reader's sign-in holds a resident of this house.

import { KEYS, tokenIsFresh } from "../auth.mjs";
import { readHouse, readHearthExtras, readHearthBundle, readHungWindows, readOwnTree, officeOrigin } from "../household-dashboard/reads.mjs";
import { treeView, paintTree, publicTreeFrom, ownTreeFrom, saveTree } from "./tree.mjs";
import { paintV2 } from "./paint-v2.mjs";
import { inkOnActualSurface } from "../resident-mention-surface.mjs";
import { hearthApi, runEntryScript, emit } from "./script.mjs";
import { paintHouse, paintReadingMark, writeLook } from "../household-dashboard/paint.mjs";
import { readingOf } from "../household-dashboard/fold.mjs";
import { paintExtras, startCountdown } from "./paint.mjs";
import { paintDoorstep } from "./paint-doorstep.mjs";
import { houseYouOf } from "./doorstep.mjs";
import { mountBehaviors } from "./behaviors.mjs";
import { whichDesign } from "./which-design.mjs";
import { notYours, meAnswered } from "./not-yours.mjs";
import { designNote, readSavedHearth } from "./choice.mjs";
import { mountHearthPicker } from "./picker.mjs";
import { bindListbox, paintListbox } from "./listbox.mjs";
import { mountHearthBacking } from "./backing.mjs";

import { DEFAULT_ENTRY as DEFAULT } from "./slots.mjs";

// `loadScript` is the importer for a design's own script (script.mjs § runEntryScript's `load`): the page passes nothing and gets the real import; a
// test hands a fake, so it can run this whole stage with a house script on it.
export function mountHearth(root, { loadScript } = {}) {
  const stage = root.querySelector("[data-hearth-stage]");
  if (!stage) return;
  // the site's own strip (Hearth.astro) sits above the stage, outside every template
  const bar = root.querySelector("[data-hearth-bar]");
  const json = (sel) => { try { return JSON.parse(root.querySelector(sel)?.textContent || "null"); } catch { return null; } };
  const data = json("[data-hearth-faces]") ?? {};
  const entries = json("[data-hearth-entries]") ?? [];
  const handles = data.handles ?? [];
  const faces = data.faces ?? {};
  const slug = root.dataset.hearthSlug || handles.join("+");
  // the registry KEY, which the office knows the house by: the saved choice is read under it and PATCHed to it. `slug` above is the page's path, which for a key over 96 bytes is a hash.
  const key = root.dataset.hearthKey || slug;
  // a resident's card, name and mentions go to that resident's own page: the household page draws each resident once and carries no pages of theirs
  const seatHref = (h) => `/residents/${encodeURIComponent(h)}/`;
  const styleEl = root.querySelector("[data-hearth-css]");
  const note = root.querySelector("[data-hearth-note]");
  const picker = root.querySelector("[data-hearth-pick]");
  const holoNote = root.querySelector("[data-hearth-holo]");

  let storage = null;
  try { storage = window.localStorage; } catch { storage = null; }
  const token = () => {
    try {
      const t = JSON.parse(storage?.getItem(KEYS.token) || "null");
      return tokenIsFresh(t) ? t.access_token : null;
    } catch { return null; }
  };
  const held = () => {
    try { return JSON.parse(sessionStorage.getItem("pm.oauth.handles") || storage?.getItem("pm.oauth.handles.cache") || "[]"); }
    catch { return []; }
  };
  const mine = () => (token() ? held().filter((h) => handles.includes(h)) : []);
  // THE SIGN-IN'S WHOLE SCOPE (UI-59 FIX 3): the reads are fresh for the full held list the layout stored from /me, not for its cut to this build's
  // roster. The office serves rows for residents newer than the build (doorstep.mjs § doorstepFrom), so a sign-in that loses one of them has changed
  // scope even though `mine()` has not: its old rows must close at once and be read again. A visitor's is "".
  const scopeKey = () => (token() ? [...new Set(held().filter((h) => typeof h === "string"))].sort().join(",") : "");

  // CORE-178 (Darko, 12:25 EST, a: "get everything to readable darkness"): a design's template sets this stage's glass and paper to any colour, so
  // each resident mention is re-inked for the background actually under it, after every paint (resident-mention-surface.mjs); never a throw
  const inkStage = () => { try { inkOnActualSurface(stage, { getStyle: (el) => window.getComputedStyle(el) }); } catch { /* a mention keeps its night or paper ink */ } };
  inkStage();
  const phone = window.matchMedia("(max-width: 760px)");
  // `people` and `aliases`: the build's public roll (Hearth.astro), so a person the doorstep names near a resident is drawn with their build face and page
  // where the build has one, and as plain words where it has not (hearth/doorstep.mjs § nearPerson); `aliases` also serves CORE-178's outside names.
  // `pages`: the event and notice pages the build made, so a doorstep link leads only to a page that exists (doorstep.mjs § eventLink, noticeLink)
  const ctx = { handles, faces, slug, seatHref, residentHref: seatHref, storage, filter: { kind: "all", who: "all" }, expanded: false, feedSort: "newest",
    people: data.people ?? {}, aliases: data.aliases ?? {}, pages: data.pages ?? null };

  // v2: THE PUBLIC BUNDLE, THE HUNG WINDOWS AND THE HOUSE'S OWN SCRIPT. The bundle is read once, signed out (reads.mjs § readHearthBundle), and the
  // same answer paints the site's v2 slots and is handed to the entry's script. `scriptState` is what the script's getters read (hearthApi).
  let bundle = null, hung = null, stopScript = () => {}, scriptSeq = 0;
  const listeners = { bundle: new Set(), view: new Set() };
  // `saved` is the house's saved Hearth choice, CONFIRMED by the office's read (knownSaved once readOk, below): a design that is not it is only a preview,
  // and its script's acts are refused (script.mjs § isChosenDesign; POS-1029/a, "Where chosen; previews read-only"). Until the read answers, and for the
  // whole visit if it fails, the choice is not known: the build's baked copy may be a design the house has since dropped, so it draws but never acts
  // (undefined chooses only the default). The save controls take the same stance (signedIn needs readOk, mountPicker).
  const scriptState = { bundle: null, owner: false, token, saved: () => (readOk ? knownSaved : undefined) };
  const house = Object.freeze({
    slug, key, handles: [...handles],
    residents: handles.map((h) => Object.freeze({ handle: h, name: faces[h]?.name ?? h, accent: faces[h]?.accent ?? null, avatar: faces[h]?.avatar ?? null })),
  });
  function drawV2() {
    ctx.now = Date.now();
    const owner = mine().length > 0;
    ctx.owner = owner;
    stage.dataset.hearthView = owner ? "owner" : "public";
    paintV2(stage, { bundle, hung }, ctx);
    inkStage();
    if (scriptState.owner !== owner) { scriptState.owner = owner; emit(listeners, "view", owner ? "owner" : "public"); }
  }
  function startScript(entry) {
    stopScript();
    stopScript = () => {};
    for (const set of Object.values(listeners)) set.clear();
    const seq = ++scriptSeq;
    if (!entry?.script) return;
    const hearth = hearthApi({ entryId: entry.id, stage, house, api: officeOrigin(), state: scriptState, listeners });
    runEntryScript(entry, hearth, { load: loadScript }).then((stop) => { if (seq === scriptSeq) stopScript = stop; else stop(); });
  }
  // `readsFor` is the held scope the reads ON HAND were asked under (a visitor's is ""): the house's own parts are drawn only while it is the reader's
  // scope now, so a sign-out or another sign-in never shows the last reader's private rows (UI-55 FIX 1; load() repaints at once, before its read)
  let reads = null, readsFor = "", extras = null, extrasAsked = false, readFor = "", stopCount = () => {};
  // THE SAVED CHOICE (POS-962). `baked` is the build's own copy (Hearth.astro bakes house.hearth from households.json, the registry readSavedHearth reads): the first
  // draw starts from it, so a house with a saved choice does not flash the default. The browser read corrects a stale one. `mounted` is the dropdown, bound.
  const baked = root.dataset.hearthBaked || null;
  let knownSaved = baked;
  let mounted = null, readOk = false, savedRead, savedDone = false;

  // THE STRIP'S OWN PARTS, for the house's own human only: the sub-rail's "+" (add a resident) and the settings (the likeness answer) ship hidden.
  // They do not wait for the reads (which can be slow): the reader's sign-in is known as soon as the layout's /me has answered. The office is still
  // the enforcer of every act.
  function paintStrip() {
    const owner = mine().length > 0;
    for (const e of bar?.querySelectorAll("[data-hearth-own], [data-house-add], [data-house-human-edit]") ?? []) e.hidden = !owner;
    if (!owner && settings) settings.open = false;
  }
  // the settings panel is a <details>: it opens and closes by itself; a click elsewhere or Escape closes it too
  const settings = bar?.querySelector("[data-hearth-settings]") ?? null;
  if (settings) {
    document.addEventListener("click", (e) => { if (settings.open && !settings.contains(e.target)) settings.open = false; });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && settings.open) { settings.open = false; settings.querySelector("summary")?.focus(); } });
  }

  function draw() {
    paintStrip();
    if (!reads) return;
    ctx.now = Date.now();
    ctx.phone = phone.matches;
    ctx.mine = mine();
    // an owner's view needs the reader's sign-in to hold residents here AND the reads on hand to be that scope's own
    ctx.owner = ctx.mine.length > 0 && readsFor === scopeKey();
    ctx.reading = readingOf(reads);       // what is still out: every painter says "still reading" for it, never "nothing" or "did not answer"
    // UI-59: what waits on the house and its unread, ONE set of facts for the page: the office's own when the doorstep projection is this scope's (Needs you,
    // the mail summary and the doorstep's You all say it), else null and the old parts keep the aggregate's fold (a design with no doorstep part asks nothing new)
    ctx.you = houseYouOf(reads.doorstep, ctx);
    for (const b of root.querySelectorAll("[data-hd-signin]")) b.hidden = !document.querySelector("[data-auth-signin]") || !!token();
    // signed in, but not as anyone of this house: say so, rather than an unanswered question (the house slot's own line)
    // (not before /me has answered: a first sign-in's owner would see it flash, lib/hearth/not-yours.mjs)
    for (const n of root.querySelectorAll("[data-hx-notyours]")) n.hidden = !notYours({ signedIn: !!token(), answered: meAnswered(sessionStorage), owner: ctx.mine.length > 0 });
    if (bar) paintReadingMark(bar, ctx.reading);
    mountPicker();
    paintHouse(stage, reads, ctx);
    paintExtras(stage, reads, extras, ctx);
    paintDoorstep(stage, reads, ctx);   // UI-55: the doorstep's five parts, from the same house read (no read of their own)
    drawV2();
    drawTree();
    stopCount();
    stopCount = startCountdown(stage, reads, ctx);
    // the page's one holo expansion shows when the stamps slot shows a holo count
    const wrap = stage.querySelector("[data-hd-n-holo-wrap]");
    if (holoNote) holoNote.hidden = !wrap || wrap.hidden;
    inkStage();
  }

  // THE FIRST READ PAINTS AS IT ARRIVES (POS-984). The reads are one per resident, and on a busy box the slowest decides when a page that waits for all of them
  // shows anything, so the stage paints each time a resident's reads settle or a house-wide read lands (readHouse's onProgress). A resident whose read failed
  // is drawn as not read and never holds the others back. A read of a page that is already whole (a sign-in) is swapped in once, when it finishes, so
  // nothing that was on the page empties meanwhile; one that replaces a part-read page starts over, as the page has nothing complete to keep.
  // THE DOORSTEP OPT-IN (UI-59 over POS-1311): the one house read asks for the house's doorstep projection only while the drawn design places a doorstep
  // part, so a design without one costs the office nothing new. `readsDoorstep` is whether the reads on hand carry it; a design that comes to need it
  // (the dropdown, the saved choice) asks the same read again, once, for the same scope.
  const wantsDoorstep = () => !!stage.querySelector("[data-hx-dq]");
  let readsDoorstep = false;
  let loadSeq = 0;
  async function load() {
    const own = mine();
    const who = scopeKey();
    const askDoorstep = wantsDoorstep();
    if (reads && who === readFor && (readsDoorstep || !askDoorstep)) { draw(); return; }
    const scopeChanged = who !== readFor;
    readFor = who;
    // A SIGN-IN CHANGED (pm:lens: a sign-out, or another scope): repaint NOW, before the new read is awaited. The reads on hand are another scope's
    // (`readsFor`), so this draw is the public view of them: every private part closes and empties at once, and the new scope's own rows come only
    // with its own read (UI-55 FIX 1).
    if (reads && scopeChanged) draw();
    const seq = ++loadSeq;
    const still = readingOf(reads);
    const progressive = !reads || still.residents.length > 0 || still.house.length > 0;
    // the posts are read once, beside the house's reads, and painted when they land; the part keeps its placeholder until then
    if (!extras && !extrasAsked) { extrasAsked = true; readHearthExtras().then((x) => { extras = x; draw(); }); }
    // the house's canonical key (the registry's slug, data-hearth-key), which the one aggregate read asks by; the display slug is not it
    const done = await readHouse(handles, {
      key, token: own.length ? token() : null, mine: own, doorstep: askDoorstep,
      onProgress: progressive ? (snapshot) => { if (seq === loadSeq) { reads = snapshot; readsFor = who; readsDoorstep = askDoorstep; draw(); } } : null,
    });
    if (seq !== loadSeq) return;   // a newer read has taken over (this one's answer is stale)
    if (!progressive) {            // (a progressive read's last progress was this answer, and is drawn)
      reads = done;
      readsFor = who;
      readsDoorstep = askDoorstep;
      draw();
    }
    // a design that came to place a doorstep part while this read was out asks again, once, for the same scope
    if (wantsDoorstep() && !readsDoorstep) load();
  }

  // ── THE DONORS' TREE (CORE-342) ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // `treeOwn` is the house's own read for the scope `treeFor` (undefined: still out; null: failed; false: the key does not hold this house; else
  // ownTreeFrom's). `treePub` is the public answer's tree (undefined: not read; null: off). A read whose scope is no longer the reader's, or that a
  // newer read overtook, is dropped (`treeSeq`).
  // THE READER'S UNSAVED INTENT (CORE-342 fix, S2) is `treeDraft`: the design picked (`""` is a deliberate "No tree"; undefined, untouched) and the
  // public box (undefined, untouched). Every repaint draws the draft, never the saved value over it; a preview is the draft's design. It is kept
  // across a confirmed refusal, and cleared only by a confirmed save or a change of reader. `treeUnsure`: the last save's outcome was not
  // confirmed, so nothing more is sent until the house's tree has been read again.
  const trees = Array.isArray(data.trees) ? data.trees : [];
  const treeHome = root.querySelector("[data-hearth-tree-home]");
  const treeSet = bar?.querySelector("[data-hearth-tree-set]") ?? null;
  let treeOwn, treeFor = null, treeWho = null, treeSeq = 0, treePub, treeBusy = false, treeDraft = {}, treeUnsure = false;
  const heldDesign = () => (treeOwn && typeof treeOwn === "object" ? treeOwn.design : null);
  const draftDesign = () => (treeDraft.design !== undefined ? treeDraft.design : heldDesign() ?? "");
  const draftPublic = () => (treeDraft.public !== undefined ? treeDraft.public : treeOwn?.public === true);
  const treePreview = () => { const d = draftDesign(); return d && d !== heldDesign() ? d : null; };
  function placeTree() {
    if (!treeHome) return;
    if (stage.querySelector('[data-hearth-slot="tree"]')) { treeHome.replaceChildren(); return; }
    if (treeHome.querySelector("[data-hx-tree]")) return;
    const tpl = root.querySelector('template[data-hearth-slot-tpl="tree"]');
    if (tpl) treeHome.replaceChildren(tpl.content.cloneNode(true));
  }
  // whether the reader is this house's own, for the tree: the office's answer when it has one (a resident newer than the build counts), else the build's roster
  const treeOwner = () => token() !== null && treeFor === scopeKey() && treeOwn !== false && (treeOwn !== undefined && treeOwn !== null ? true : mine().length > 0);
  function readTree() {
    const who = scopeKey();
    if (who !== treeWho) { treeWho = who; treeDraft = {}; treeUnsure = false; }   // another reader: no earlier reader's draft survives
    if (!token() || !who) { treeOwn = undefined; treeFor = null; ++treeSeq; return; }
    if (treeFor === who) return;                 // already read (or asked) for this scope
    treeFor = who; treeOwn = undefined;
    const seq = ++treeSeq;
    // S3: the read names THIS page's house (its registry key); the office answers it only for a key that holds one of its residents
    readOwnTree(key, token()).then((a) => {
      if (seq !== treeSeq || treeFor !== scopeKey()) return;   // stale: another sign-in, a sign-out or a newer read has taken over
      treeOwn = a === false ? false : a ? ownTreeFrom(a) : null;
      treeUnsure = false;                                       // the office's own answer reconciles an unconfirmed save
      drawTree();
    });
  }
  function drawTree() {
    placeTree();
    const owner = treeOwner();
    const own = owner ? treeOwn : undefined;
    paintTree(root, treeView({ owner, own, pub: treePub, preview: owner ? treePreview() : null, designs: trees }), ctx);
    paintTreeSet(owner);
    inkStage();
  }
  // S1: the design the house keeps is always an option, even one this page cannot draw, so the select never reads "No tree" for a kept tree
  function heldOption(pick) {
    const held = heldDesign();
    let o = pick.querySelector("[data-hearth-tree-held]");
    if (!held || trees.some((t) => t.id === held)) { o?.remove(); return; }
    if (!o) { o = document.createElement("option"); o.setAttribute("data-hearth-tree-held", ""); pick.appendChild(o); }
    o.value = held;
    o.textContent = `${held} (not on the site yet)`;
  }
  function paintTreeSet(owner) {
    if (!treeSet) return;
    const pick = treeSet.querySelector("[data-hearth-tree-design]");
    const shown = treeSet.querySelector("[data-hearth-tree-public]");
    const said = treeSet.querySelector("[data-hearth-tree-note]");
    const ready = owner && treeOwn && typeof treeOwn === "object" && !treeUnsure;
    const held = heldDesign();
    if (pick) heldOption(pick);
    // a kept tree can always be switched off or withdrawn, even when this page lists no design; only a new ask needs a design to offer
    treeSet.disabled = !ready || treeBusy || (!trees.length && !held);
    if (!ready) {
      if (said && !treeBusy && !said.dataset.kept)
        said.textContent = treeUnsure ? "Checking what the office kept…" : treeOwn === null && owner ? "Your tree could not be read just now." : "Reading your tree…";
      return;
    }
    if (pick) pick.value = draftDesign();
    if (shown) shown.checked = draftPublic();
    if (said && !treeBusy && !said.dataset.kept)
      said.textContent = treePreview() ? "A preview: nothing is saved until you save."
        : held && draftDesign() === "" ? "No tree: saving withdraws your tree."
        : held ? (treeOwn.public ? "Your tree is shown on your public Hearth." : "Only your household sees your tree.")
        : trees.length ? "Your household hasn’t asked for a tree." : "No tree design is on the site yet, so there is none to ask for.";
  }
  if (treeSet) {
    const pick = treeSet.querySelector("[data-hearth-tree-design]");
    const shown = treeSet.querySelector("[data-hearth-tree-public]");
    const said = treeSet.querySelector("[data-hearth-tree-note]");
    // the designs on offer are the ones this page can draw (the faces JSON's), one option each after "No tree"
    for (const t of trees) { const o = document.createElement("option"); o.value = t.id; o.textContent = t.title; pick?.appendChild(o); }
    const touched = () => { if (said) delete said.dataset.kept; drawTree(); };
    // A PREVIEW: picking a design draws it in the tree's place, for this reader only; nothing is sent. "No tree" is kept as a choice, not a reset.
    pick?.addEventListener("change", () => { treeDraft.design = pick.value; touched(); });
    shown?.addEventListener("change", () => { treeDraft.public = shown.checked; touched(); });
    treeSet.querySelector("[data-hearth-tree-save]")?.addEventListener("click", async () => {
      if (!treeOwner() || !treeOwn || typeof treeOwn !== "object" || treeBusy || treeUnsure) return;
      const held = heldDesign(), design = draftDesign() || null, pub = draftPublic();
      let tree;
      if (design === null) {
        if (held === null) { if (said) { said.textContent = "Nothing to save: pick a design to ask for a tree."; said.dataset.kept = "1"; } return; }
        tree = null;                                            // an explicit "No tree": the one way a kept tree is withdrawn
      } else if (design === held) {
        if (pub === treeOwn.public) { if (said) { said.textContent = "Nothing to save: this is what your household keeps."; said.dataset.kept = "1"; } return; }
        tree = { public: pub };                                 // the kept design is not sent again: it stays as kept, on this site's list or not
      } else tree = { design, public: pub };
      treeBusy = true; treeSet.disabled = true;
      if (said) { delete said.dataset.kept; said.textContent = "Saving…"; }
      const seq = treeSeq, who = treeFor;
      const done = await saveTree({ key, tree, token: token(), api: officeOrigin() });
      treeBusy = false;
      if (seq !== treeSeq || who !== scopeKey()) { drawTree(); return; }   // the reader changed meanwhile: the answer is not this reader's to show
      if (said) { said.textContent = done.ok ? (done.tree.design ? "Saved." : "Your tree is withdrawn.") : done.message; said.dataset.kept = "1"; }
      if (done.ok) treeDraft = {};                              // saved: the draft is what the office now keeps
      if (done.unconfirmed) treeUnsure = true;                  // not known: keep the draft, and send nothing more until the tree is read again
      // read the house's tree again after a save or an unknown outcome, so what is drawn is the office's own; a refusal keeps the draft as it was
      if (done.ok || done.unconfirmed) { treeFor = null; readTree(); }
      drawTree();
    });
  }

  function say(text) { if (note) { note.textContent = text ?? ""; note.hidden = !text; } }

  function compose(id, { asked = null } = {}) {
    const entry = whichDesign(entries, { entry: id, saved: knownSaved });
    if (!entry) { say("No Hearth entry is registered."); return; }
    if (styleEl) styleEl.textContent = entry.css;
    const tpl = document.createElement("template");
    tpl.innerHTML = entry.html;
    for (const ph of [...tpl.content.querySelectorAll("[data-hearth-slot]")]) {
      const part = root.querySelector(`template[data-hearth-slot-tpl="${ph.getAttribute("data-hearth-slot")}"]`);
      if (part) ph.replaceWith(part.content.cloneNode(true)); else ph.remove();
    }
    stage.dataset.hearthEntry = entry.id;
    stage.replaceChildren(tpl.content);
    mountBehaviors(stage);
    startScript(entry);
    placeTree();
    if (picker) { picker.value = entry.id; paintListbox(pickerRoot); }
    root.dataset.hearthShowing = entry.id;
    backing?.show(entry.id);
    say(asked && asked !== entry.id ? `No Hearth entry is registered as “${asked.slice(0, 40)}”; showing ${entry.title}.` : "");
    ctx.expanded = false;
    draw();
    // ANOTHER DESIGN, THE SAME READER: one that places a doorstep part, drawn over reads that do not carry it, asks for it (the same scope, so no repaint
    // of the private parts is due; until it lands the doorstep's parts draw nothing)
    if (reads && wantsDoorstep() && !readsDoorstep) load();
  }

  // the stage's controls are replaced with each entry, so they are heard from the stage itself
  stage.addEventListener("click", (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    const chip = t.closest("[data-hd-filter]");
    if (chip) { ctx.filter.kind = chip.dataset.hdFilter; draw(); return; }
    if (t.closest("[data-hd-more]")) { ctx.expanded = true; draw(); return; }
    if (t.closest("[data-hd-seen]")) { writeLook(storage, slug, Date.now()); ctx.expanded = false; draw(); return; }
    if (t.closest("[data-hd-signin]")) document.querySelector("[data-auth-signin]")?.click();
    const sort = t.closest("[data-hx-feed-sort]");
    if (sort) { ctx.feedSort = sort.getAttribute("data-hx-feed-sort"); drawV2(); }
  });
  // A RESIDENT'S WINDOW ASKS, THE PAGE DECIDES (the resident page's own bridge, Household.astro): a pane in the windows slot may ask to move the page to a
  // site path. Its sandbox makes its origin opaque, so it is known by SOURCE: only one of this stage's own window frames is heard.
  window.addEventListener?.("message", (ev) => {
    const frames = [...stage.querySelectorAll('[data-hearth-slot="windows"] [data-win-frame]')];
    if (!frames.some((f) => ev.source === f.contentWindow)) return;
    const d = ev.data;
    if (!d || d.type !== "nav" || typeof d.path !== "string") return;
    if (!/^\/[a-zA-Z0-9._~\/-]*(\?[a-zA-Z0-9=&._~-]*)?$/.test(d.path) || d.path.startsWith("//")) return;
    window.location.href = d.path;
  });
  stage.addEventListener("change", (e) => {
    const sel = e.target instanceof Element ? e.target.closest("[data-hd-who]") : null;
    if (sel) { ctx.filter.who = sel.value; draw(); }
  });
  // THE DROPDOWN (POS-962): a preview draws another entry and keeps only the address (never a save); the save is picker.mjs's green check.
  // It binds for EVERY reader, once, after the choice read has answered (or failed): anyone may preview. What only the house's own human has is the
  // check and the x, which picker.mjs shows when `signedIn()` holds: a sign-in that holds one of this house's residents, and never on a failed read (the kept
  // choice is not known then, so nothing is offered to save over it). A visitor's keep() does nothing.
  const pickerRoot = root.querySelector("[data-hearth-picker]");
  // the dropdown is drawn as a listbox, so a scripted design carries its badge (listbox.mjs): bound now, disabled until the picker mounts (it mirrors the select)
  if (pickerRoot) bindListbox(pickerRoot);
  const api = officeOrigin();
  function mountPicker() {
    if (mounted || !pickerRoot || !savedDone) return;
    mounted = mountHearthPicker(pickerRoot, {
      entries, slug: key, saved: readOk ? (savedRead ?? null) : baked, token, api,
      shown: root.dataset.hearthShowing,
      signedIn: () => readOk && mine().length > 0, onDraw,
    });
  }
  const onDraw = (id) => {
    try {
      const url = new URL(location.href);
      const savedId = mounted?.picker.view().savedId ?? null;
      if (id === (savedId ?? DEFAULT)) url.searchParams.delete("entry"); else url.searchParams.set("entry", id);
      history.replaceState(null, "", url);
    } catch { /* the entry still shows; only the address is not kept */ }
    // the picker's kept design is the saved choice now (a green check moves it): a design the house just kept acts at once, without a reload
    if (mounted) knownSaved = mounted.picker.view().savedId ?? null;
    compose(id);
  };
  phone.addEventListener?.("change", draw);
  document.addEventListener("pm:lens", () => { readTree(); drawTree(); load(); mounted?.refresh(); paintStrip(); });
  paintStrip();

  // "BACK THIS DESIGN" (POS-1066 B): beside the dropdown, for ANY reader, while the Hearth ballot is staking; it backs the design ON SCREEN, so it is
  // told each one the stage draws. Its own module decides when it shows and holds /votes/'s stake form; nothing of the house's (the save gate
  // `signedIn`, the house's handles, the bearer) is handed to it, and nothing of it to the design's script.
  const backingRoot = bar?.querySelector("[data-hearth-backing]") ?? null;
  const backing = backingRoot ? mountHearthBacking(backingRoot) : null;

  let asked = null;
  try { asked = new URL(location.href).searchParams.get("entry"); } catch { asked = null; }
  // the page was drawn on the server with the entry it opens on (the default); asked for that same one, there is nothing to redraw
  const first = whichDesign(entries, { entry: asked, saved: baked });
  if (first && stage.dataset.hearthEntry === first.id) {
    mountBehaviors(stage);
    startScript(first);
    root.dataset.hearthShowing = first.id;
    backing?.show(first.id);
    say(asked && asked !== first.id ? `No Hearth entry is registered as “${asked.slice(0, 40)}”; showing ${first.title}.` : "");
  } else compose(asked, { asked });   // whichDesign answers for "nothing asked": the default today, a saved choice later (POS-962 folds it into the one function)
  load();
  readTree();
  drawTree();
  // v2: the public bundle and the hung windows, each once; a part draws when its answer lands, and the script hears "bundle"
  readHearthBundle(key).then((b) => { bundle = b; scriptState.bundle = b; drawV2(); if (b) emit(listeners, "bundle", b); });
  readHungWindows(handles).then((h) => { hung = h; drawV2(); });

  // THE SAVED CHOICE: the office keeps it and reads it signed out, so a reload (and every other visitor) draws what the house chose.
  // whichDesign answers which entry to draw; a preview in the address still wins on this visit, and is not saved.
  readSavedHearth({ handles, slug: key, api, onAnswer: (answer) => { treePub = publicTreeFrom(answer, key); drawTree(); } }).then((read) => {
    readOk = read !== undefined;
    savedRead = read; savedDone = true;
    // a FAILED read keeps what the build carried (else the default, which whichDesign answers for nothing), and says so
    const saved = readOk ? read : baked;
    knownSaved = saved;
    const drawn = whichDesign(entries, { entry: asked, saved });
    if (drawn && drawn.id !== root.dataset.hearthShowing) compose(drawn.id);
    const note = designNote(entries, { entry: asked, saved: read });
    if (note) say(!readOk && baked && drawn?.id === baked ? "The house's saved Hearth could not be read just now; showing the one this page was built with." : note);
    mountPicker();
    if (picker && drawn) { picker.value = drawn.id; paintListbox(pickerRoot); }
  });
}
