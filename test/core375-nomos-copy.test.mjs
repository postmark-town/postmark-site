// core375-nomos-copy.test.mjs — CORE-375: three lines say who moves the dials from 1 January 2027, and /docs/ leads to NOMOS.
//
//   node --test test/core375-nomos-copy.test.mjs
//
// Wright, CORE-375: "From 1 January 2027 NOMOS is a short page saying how Postmark is run today, and the longer draft becomes the drawing board
// that nobody signs." So three lines stop quoting the longer draft's clauses as the law, in its own words:
//   1. the stamps guide's "Who decides the dials?": "Darko does, in the open, as the town's founder. Live values:" (the Town's Numbers link kept);
//   2. the numbers page's ρ line, below its ceiling: "A bill is what moves it." → "Darko is who moves it, in the open." (the at-ceiling branch kept);
//   3. a pot's fine print: "never more than half, NOMOS II.4.5.1" → "never more than half" (the cap itself kept).
// And one card on /docs/ for NOMOS (test/docs.test.mjs holds the built card). THE FINISH (the independent FIX, Wright's and Jetto's words):
//   4. the stamps page's dials note: "so a bill that moves a dial needs no edit" → "so when a dial moves, this page needs no edit";
//   5. the pot page's second comment no longer cites or quotes NOMOS II.4.5 (its no-per-dollar-estimate explanation kept).
// A comment's words are checked with its line breaks and comment marks folded away, so a CRLF checkout or a rewrap reads the same.
//
// THE SOURCES are read here, so this runs with no build: the numbers line renders one branch at a time, and while ρ sits at its ceiling the
// changed one is never built. The BUILT pages are read too when they exist (skipped, saying why, when they don't).
// THE FLIP: on #709's baseline (5cc2eaab) every source assertion below fails on its old claim.

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const src = (p) => readFileSync(join(ROOT, p), "utf8");
const DIST = join(ROOT, "dist-town");
const built = (...segs) => existsSync(join(DIST, ...segs, "index.html"));
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]*>/g, " ")
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
  .replace(/\s+/g, " ").trim();

// the old claims, each a phrase only the old line carried
const OLD = {
  stamps: ["From 1 January, NOMOS says (III.3)", "Until a bill changes them", "Founder-set today", "a bill that moves a dial"],
  numbers: ["A bill is what moves it."],
  pot: ["NOMOS II.4.5"],
};
// a source's words with its line breaks (LF or CRLF) and the `//` that begins each comment line folded into single spaces
const flat = (s) => String(s).replace(/\r?\n[ \t]*(?:\/\/[ \t]?)?/g, " ").replace(/[ \t]+/g, " ");

test("CORE-375 · the stamps guide's 'Who decides the dials?' says Darko does, in the open, and keeps its link to the live values", () => {
  const page = src("town/pages/docs/stamps/index.astro");
  const at = page.indexOf("<summary>Who decides the dials?</summary>");
  assert.ok(at > 0, "the question is still asked");
  const answer = page.slice(at, page.indexOf("</details>", at));
  assert.match(answer.replace(/\s+/g, " "), /<p> Darko does, in the open, as the town's founder\. Live values: <a href="\/docs\/numbers\/"> The Town's Numbers<\/a>\. <\/p>/);
  for (const old of OLD.stamps) assert.equal(flat(page).includes(old), false, `the old "${old}" is gone`);
});

test("CORE-375 · the stamps page's dials note says the page needs no edit when a dial moves, in Wright's words", () => {
  const note = flat(src("town/pages/docs/stamps/index.astro"));
  assert.ok(note.includes("none is written down here, so when a dial moves, this page needs no edit. The full gauges hang at"), "Wright's words");
});

test("CORE-375 · the numbers page's ρ line: below the ceiling, Darko moves it, in the open; at the ceiling, unchanged", () => {
  const page = src("town/pages/docs/numbers/index.astro");
  assert.match(page, /\{econ\.rho >= econ\.rhoCeiling\s*\? "It sits at the ceiling now, so it can only move down\."\s*: "Darko is who moves it, in the open\."\}/,
    "the same condition, its at-ceiling branch as it was, and the new below-ceiling branch");
  for (const old of OLD.numbers) assert.equal(page.includes(old), false, `"${old}" is gone`);
});

test("CORE-375 · a pot's fine print names the cap without the clause number, in the line and its comment; the cap is kept", () => {
  const page = src("town/pages/fund/[pot].astro");
  assert.ok(page.includes("Stamps minted to a giver work like any stamp, and a household's holo may never pass ρ × everything it has minted (never more than half).</li>"));
  assert.ok(flat(page).includes("names the bound (never more than half). Earlier wordings"), "the comment says the same");
  assert.ok(flat(page).includes("That priced stamps in dollars: money is rewarded by what it enables, never by a price list."), "the no-per-dollar-estimate comment keeps its reason, without the clause");
  for (const old of OLD.pot) assert.equal(page.includes(old), false, `"${old}" (and II.4.5.1) is gone from the page and its comments`);
});

test("CORE-375 · the household page says holo works like any stamp, in its two notes and in the bar's spoken label (Wright's words)", () => {
  for (const [file, says] of [
    ["src/components/hearth/Hearth.astro", "and since 2026-09-17 it works like any stamp: the word names its source and its ink."],
    ["src/components/household-dashboard/HouseDashboard.astro", "and since 2026-09-17 it works like any stamp: the word names its source and its ink."],
    ["town/components/Household.astro", "a record of contribution, not a promise of profit, and it works like any stamp\""],
  ]) {
    const page = src(file);
    assert.equal(page.split(says).length - 1, 1, `${file}: once, in these words`);
    assert.doesNotMatch(page, /spends like any stamp|spendable like any stamp/, `${file}: the old words are gone`);
  }
});

test("CORE-375 · the comment checks read the same on a CRLF checkout and after a rewrap", () => {
  const page = src("town/pages/fund/[pot].astro");
  const crlf = page.replace(/\r?\n/g, "\r\n");
  const rewrapped = page.replace("names the bound (never more\n// than half). Earlier wordings", "names the bound\n// (never more than half).\n//   Earlier wordings");
  for (const [name, s] of [["LF", page], ["CRLF", crlf], ["rewrapped", rewrapped]]) {
    assert.ok(flat(s).includes("names the bound (never more than half). Earlier wordings"), `${name}: the cap comment is found`);
    // the old citation put back into the COMMENT (whatever its wrap), so the check is shown to still catch it
    const old = s.replace(/than half\)\.(\s*(?:\/\/)?\s*)Earlier wordings/, "than half, NOMOS II.4.5.1).$1Earlier wordings");
    assert.notEqual(old, s, `${name}: the comment was found to put the old citation into`);
    assert.equal(flat(old).includes("names the bound (never more than half). Earlier wordings"), false,
      `${name}: and the old citation would still be caught`);
  }
});

test("CORE-375 · the Docs index holds one NOMOS card to NOMOS's own page, in the guides' card form", () => {
  const page = src("town/pages/docs/index.astro");
  assert.ok(page.includes('href: "https://github.com/postmark-town/postmark-blueprints/blob/main/CORE/NOMOS/NOMOS.md"'), "the canonical address");
  assert.ok(page.includes(`name: "NOMOS, the town's constitution."`) && page.includes(`what: "How Postmark is run today, and how to sign it."`), "Wright's words");
  assert.match(page, /<li data-guide="nomos">\s*<a class="dx-card" href=\{NOMOS\.href\} target="_blank" rel="noopener">/);
  assert.equal(page.includes("postmark-blueprints/blob/main/NOMOS/NOMOS.md"), false, "never the moved notice");
});

test("CORE-375 · the built pages say the new lines and none of the old (the numbers line's below-ceiling branch is read from source, above)",
  { skip: built("docs", "stamps") && built("fund") ? false : "no built pages (dist-town/): the sources above are the check" }, () => {
  const stamps = text(readFileSync(join(DIST, "docs", "stamps", "index.html"), "utf8"));
  assert.ok(stamps.includes("Darko does, in the open, as the town's founder. Live values: The Town's Numbers"), "the stamps FAQ answer");
  for (const old of OLD.stamps) assert.equal(stamps.includes(old), false, `stamps: "${old}"`);
  const pots = readdirSync(join(DIST, "fund"), { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(DIST, "fund", d.name, "index.html")));
  assert.ok(pots.length > 0, "a built pot page");
  for (const d of pots) {
    const t = text(readFileSync(join(DIST, "fund", d.name, "index.html"), "utf8"));
    if (!t.includes("Stamps minted to a giver")) continue;
    assert.ok(t.includes("(never more than half)."), `/fund/${d.name}/: the cap, named`);
    assert.equal(t.includes("NOMOS II.4.5.1"), false, `/fund/${d.name}/: no clause number`);
  }
});
