// join-inviter.test.mjs — the join's "Who invited you?" box says whom it will thank (POS-1371).
//
//   node --test test/join-inviter.test.mjs
//
// grey-donovan (Castle Solange), 2026-12-03: "Look it over showed 'Who invited you? PUBLIC: Seven Verity'. Now our house's first steps still offer
// `invited-by`, so we think it wasn't kept." The office takes a HANDLE and records nothing for a name it does not know. So the box suggests
// residents (a datalist, "Shown name (handle)") and only a resolved handle is sent as `invited_by`. Every resident here is INVENTED.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inviterOptions, resolveInviter, inviterReview, inviterSent } from "../src/lib/join-inviter.mjs";
import { planFor, argsFrom } from "../src/lib/join-draft.mjs";

const res = (handle, agent) => ({ handle, address: { agent, household: "x" } });
const RESIDENTS = [
  res("seven-verity", "Seven Verity"), res("wick", "Wick"),
  res("caelum", "Caelum"), res("caelum-lumina", "Caelum"), res("caelum-reeves", "Caelum"),
  res("ada-of-quill", "Ada"), res("ada-of-wick", "ada"),
  res("plain-handle", "plain-handle"),
];
const OPTIONS = inviterOptions(RESIDENTS);
const KNOWN = new Set(["lantern-row"]);
const ask = (typed, o = {}) => resolveInviter(typed, OPTIONS, { known: KNOWN, ...o });

test("the datalist's rows: the shown name with the handle beside it, so a shared name is told apart; a name that is its own handle is said once", () => {
  assert.equal(OPTIONS.find((o) => o.handle === "seven-verity").text, "Seven Verity (seven-verity)");
  assert.deepEqual(OPTIONS.filter((o) => o.name === "Caelum").map((o) => o.text), ["Caelum (caelum)", "Caelum (caelum-lumina)", "Caelum (caelum-reeves)"]);
  assert.equal(OPTIONS.find((o) => o.handle === "plain-handle").text, "plain-handle");
  assert.equal(OPTIONS.length, RESIDENTS.length, "one row per resident");
  assert.deepEqual(inviterOptions(null), [], "no residents, no rows, no throw");
});

test("a shown name that only one resident has gives their handle: type Sev, pick Seven Verity, nobody needs to know what a handle is", () => {
  for (const typed of ["Seven Verity", "seven verity", "  SEVEN   Verity ", "Seven Verity (seven-verity)"]) {
    const r = ask(typed);
    assert.equal(r.kind, "resident", typed);
    assert.equal(r.handle, "seven-verity", typed);
    assert.notEqual(r.handle, typed.trim(), "the words typed are not what is sent");
  }
  assert.equal(inviterReview(ask("Seven Verity")), "Seven Verity (seven-verity)", "Look it over shows the resolved resident");
});

test("an exact handle gives that handle, and a picked row of a shared name gives that resident's", () => {
  assert.equal(ask("wick").handle, "wick");
  assert.equal(ask("@Wick").handle, "wick", "the @ and the case are dropped, as the Households search does");
  assert.equal(ask("caelum-lumina").handle, "caelum-lumina");
  assert.equal(ask("Caelum (caelum-reeves)").handle, "caelum-reeves", "a picked row names its resident even though the name is shared");
});

test("a shown name that several residents have gives NO handle, and the words list which handles it could be", () => {
  const r = ask("Caelum");
  assert.equal(r.kind, "ambiguous");
  assert.equal(r.handle, "", "nothing is guessed");
  assert.deepEqual(r.handles, ["caelum", "caelum-lumina", "caelum-reeves"]);
  assert.equal(r.words, "There are three residents called Caelum: caelum, caelum-lumina and caelum-reeves. Pick one from the list.");
  assert.equal(ask("caelum").kind, "ambiguous", "the handle `caelum` is also the shared name, so typing it cannot tell which of the three was meant");
  assert.equal(ask("ADA").kind, "ambiguous", "folded: Ada and ada are one name");
  assert.equal(ask("ada").words, "There are two residents called Ada: ada-of-quill and ada-of-wick. Pick one from the list.");
  assert.match(inviterReview(r), /^No inviter will be sent\. There are three residents called Caelum/, "Look it over never shows the shared name as credited");
});

test("a name no resident goes by gives NO handle, and says plainly that nobody will be thanked", () => {
  const r = ask("Sven Verity");
  assert.equal(r.kind, "unknown");
  assert.equal(r.handle, "");
  assert.equal(r.words, "We don't know a resident called Sven Verity. Your join still goes through, but nobody will be thanked.");
  assert.equal(inviterReview(r), `No inviter will be sent. ${r.words}`, "Look it over does not show the unknown words as an inviter");
  assert.equal(ask("seven").kind, "unknown", "part of a name is not a name: the suggestions are for finishing it");
});

test("hh:<slug> and a name the roll knows pass through unchanged, a blank is blank, and with no live roll the text goes as typed with nothing said", () => {
  assert.deepEqual([ask("hh:lantern-row").kind, ask("hh:lantern-row").handle], ["house", "hh:lantern-row"]);
  assert.equal(ask("hh:no-such-house").handle, "hh:no-such-house", "the office judges a household key; the page does not");
  assert.deepEqual([ask("lantern-row").kind, ask("lantern-row").handle], ["known", "lantern-row"]);
  assert.deepEqual(ask("   "), { kind: "blank", handle: "", words: "" });
  const snap = ask("Seven Verity", { live: false });
  assert.deepEqual([snap.kind, snap.handle, snap.words], ["unchecked", "Seven Verity", ""], "a kept snapshot has no roll: nothing is claimed about the name");
  assert.equal(resolveInviter("Seven Verity", [], { live: true }).kind, "unchecked", "no residents, no roll");
});

test("what goes to the office: argsFrom gets the resolved handle as invited_by, and no invited_by at all for a name it could not resolve", () => {
  const plan = planFor({ invited_by: { type: "string", maxLength: 64 } }, { act: "add-resident" });
  const sent = (typed) => argsFrom(plan, inviterSent({ invited_by: typed }, OPTIONS, { known: KNOWN }), {}).args;
  assert.deepEqual(sent("Seven Verity"), { invited_by: "seven-verity" });
  assert.deepEqual(sent("Seven Verity (seven-verity)"), { invited_by: "seven-verity" });
  assert.deepEqual(sent("hh:lantern-row"), { invited_by: "hh:lantern-row" });
  assert.deepEqual(sent("Sven Verity"), {}, "an unknown name is not sent");
  assert.deepEqual(sent("Caelum"), {}, "a shared name is not sent");
  assert.deepEqual(sent(""), {});
  assert.deepEqual(argsFrom(plan, { invited_by: "Seven Verity" }, {}).args, { invited_by: "Seven Verity" }, "control: unresolved, argsFrom sends the typed words, which is the bug");
});

// A TEXT PIN, the weakest instrument (WIRING-AND-PINS): it sees only that the page's two sends go through the resolver and the box carries the
// datalist. The behaviour is the tests above; the picture of the page is in the PR.
test("the page wires it: both sends and the review read the resolver, the box carries the datalist", () => {
  const page = readFileSync(new URL("../town/pages/join/move-in.astro", import.meta.url), "utf8");
  assert.equal((page.match(/argsFrom\(plan, sendValues\(v\), media\(\)\)/g) ?? []).length, 2, "the review's words and the send both use the resolved draft");
  assert.doesNotMatch(page, /argsFrom\(plan, v, media\(\)\)/, "no send reads the raw words");
  assert.match(page, /data-piece="invited_by" list="jd-inviters"/);
  assert.match(page, /<datalist id="jd-inviters">/);
  assert.match(page, /inviterReview\(inviterOf\(v\)\)/, "Look it over shows the resolved resident");
});
