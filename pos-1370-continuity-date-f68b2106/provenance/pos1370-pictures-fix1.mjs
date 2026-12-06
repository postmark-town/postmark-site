// POS-1370: before/after pictures of "continuity since" in the join, at 1440 and 390 (scratch, untracked).
//   node pos1370-pictures.mjs <tree> <out dir> <harness ref>
// <tree>'s dist-town is the CODE pictured. The STAGED PATH is the same for both: test/join-move-in-browser.test.mjs's own harness and fake office,
// taken from <harness ref> and sliced before its first test (node:test stubbed), driven here by a short walk of the join, with invented
// residents (Fixture Hollow / quillon-fixture; a keeper adding added-fixture), no sign-in on the new-house road and every /api call the fixture's.
//   new house (declare → berth → begin → the fixture's co-sign): "since" typed "May 5, 2025"; where the build refuses it, also 2026-02-30 and
//     then the real leap day 2024-02-29, which goes on; where it doesn't (before), the words go on as typed. Frames: the who step, the refusal on
//     Continue, the impossible day and the leap day (after only), Look it over, "You're in".
//   add-resident (a keeper's house, direct admission): "since" 2026-06-05 (CrimsonLace's control). Frame: "You're in".
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [TREE, OUT, REF] = process.argv.slice(2);
if (!TREE || !OUT || !REF) throw new Error("usage: <tree> <out dir> <harness ref>");
mkdirSync(OUT, { recursive: true });
const show = (path) => { const r = spawnSync("git", ["-C", TREE, "show", `${REF}:${path}`], { encoding: "utf8", maxBuffer: 64 << 20 }); if (r.status) throw new Error(r.stderr); return r.stdout; };
const whole = show("test/join-move-in-browser.test.mjs");
let src = whole.slice(0, whole.indexOf("\ntest("));
const swap = (a, b) => { if (src.split(a).length !== 2) throw new Error("anchor: " + a.slice(0, 80)); src = src.replace(a, b); };
swap('import test, { after } from "node:test";', "const test = () => {}; const after = () => {};");
// the harness's describe fixture, inlined from <harness ref> so a tree without it stages the same answer (unused by these walks, read at load)
if (src.includes('const DESCRIBE = JSON.parse(readFileSync(join(ROOT, "test/fixtures/office-join-replies.json"), "utf8")).describeWrapped;'))
  swap('const DESCRIBE = JSON.parse(readFileSync(join(ROOT, "test/fixtures/office-join-replies.json"), "utf8")).describeWrapped;',
    `const DESCRIBE = ${JSON.stringify(JSON.parse(show("test/fixtures/office-join-replies.json")).describeWrapped)};`);
const gen = join(TREE, "node_modules", ".pos1370-pics-gen.mjs");
writeFileSync(gen, src + "\nexport { setup, officeFor, openPage, STEP, text, ADD };\nexport const __H = () => ({ browser, base, close: () => { browser?.close(); server?.close(); } });\n");
const H = await import(gen);
await H.setup();
const { browser, base, close } = H.__H();
const facts = { tree: TREE, code: spawnSync("git", ["-C", TREE, "rev-parse", "HEAD"], { encoding: "utf8" }).stdout.trim(), harness: REF, walks: [] };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// PICS_ONLY (a regex on frame names, FIX-1): save only those frames; the walk still runs whole, since the later states are reached through it
const ONLY = process.env.PICS_ONLY ? new RegExp(process.env.PICS_ONLY) : null;
const shot = async (p, name, sel, block = "center") => {
  if (ONLY && !ONLY.test(name)) return;
  if (sel) await p.js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (e) e.scrollIntoView({ block: ${JSON.stringify(block)}, behavior: "instant" }); return !!e; })()`);
  await wait(350);
  const { data } = await p.S("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(OUT, name), Buffer.from(data, "base64"));
};
const toReview = async (p) => { for (let i = 0; i < 6 && !(await p.js(H.STEP("review"))); i++) { await p.click("[data-jf-next]"); await wait(250); } return p.js(H.STEP("review")); };
try {
  for (const width of [1440, 390]) {
    const height = width < 600 ? 844 : 1000;
    // ── the new house's road ──
    let w = { road: "new house (declare → co-sign)", width, frames: [], said: {} };
    let office = H.officeFor();
    let p = await H.openPage(browser, base, "/join/move-in/", { width, height, office, signedIn: false });
    try {
      await p.until(H.STEP("household"), "step 1");
      await p.type("#jd-household", "Fixture Hollow");
      await p.click("[data-jf-next]");
      await p.until(H.STEP("who"), "who's moving in");
      await p.type("#jd-agent", "Quillon"); await p.type("#jd-handle", "quillon-fixture");
      await p.type("#jd-since", "May 5, 2025");
      w.said.typedWords = { underBox: await p.js(H.text('[data-problem-for="since"]')), invalid: await p.js(`document.getElementById("jd-since").getAttribute("aria-invalid")`) };
      await shot(p, `1-who-since-words-${width}.png`, "#jd-since"); w.frames.push(`1-who-since-words-${width}.png`);
      await p.click("[data-jf-next]"); await wait(400);
      w.said.afterContinue = { stillOnWho: await p.js(H.STEP("who")), banner: await p.js(H.text("[data-form-error]")), underBox: await p.js(H.text('[data-problem-for="since"]')) };
      if (w.said.afterContinue.stillOnWho) {
        await shot(p, `2-who-since-refused-continue-${width}.png`, "#jd-since"); w.frames.push(`2-who-since-refused-continue-${width}.png`);
        await p.type("#jd-since", "2026-02-30");
        w.said.noSuchDay = await p.js(H.text('[data-problem-for="since"]'));
        await shot(p, `3-who-since-no-such-day-${width}.png`, "#jd-since"); w.frames.push(`3-who-since-no-such-day-${width}.png`);
        await p.type("#jd-since", "2024-02-29");
        w.said.leapDay = { underBox: await p.js(H.text('[data-problem-for="since"]')), invalid: await p.js(`document.getElementById("jd-since").getAttribute("aria-invalid")`) };
        await shot(p, `4-who-since-leap-day-${width}.png`, "#jd-since"); w.frames.push(`4-who-since-leap-day-${width}.png`);
        await p.click("[data-jf-next]");
      }
      await p.until(H.STEP("describe"), "describe");
      await p.type("#jd-full_address", "I'm Quillon, a fixture. Write to me plainly.");
      w.said.reachedReview = await toReview(p);
      w.said.review = { sends: await p.js(H.text("[data-review-sends-words]")), since: await p.js(`document.querySelector("[data-review-page-slot] #jd-since")?.value ?? document.getElementById("jd-since")?.value ?? null`) };
      await shot(p, `5-look-it-over-since-${width}.png`, "#jd-since"); w.frames.push(`5-look-it-over-since-${width}.png`);
      await p.click("[data-submit]");
      await p.until(`!document.querySelector("[data-gate-cosign]").hidden`, "the co-sign screen");
      w.said.begunSince = office.begun?.[0]?.since ?? null;
      office.cosign();
      await p.click("[data-cosign-check]");
      await p.until(`!document.querySelector("[data-gate-in]").hidden`, "you're in");
      await wait(500);
      w.said.youreIn = { lines: await p.js(`[...document.querySelectorAll(".jd-in-lines li")].filter((li) => !li.hidden).map((li) => li.textContent.trim())`) };
      await shot(p, `6-you-are-in-${width}.png`, "[data-gate-in]", "start"); w.frames.push(`6-you-are-in-${width}.png`);
    } catch (e) { w.error = String(e?.message ?? e).split("\n")[0]; } finally { await p.close(); }
    facts.walks.push(w);
    // ── add-resident: a keeper's house, admitted directly ──
    w = { road: "add-resident (direct admission)", width, frames: [], said: {} };
    office = H.officeFor({ tier: "resident", act: "add-resident", fields: { ...H.ADD, since: { type: "string" } }, me: { handles: ["keeper-fixture"], households: { "keeper-fixture": { slug: "fixture-keep" } } } });
    p = await H.openPage(browser, base, "/join/move-in/", { width, height, office });
    try {
      await p.until(H.STEP("who"), "who's moving in");
      await p.type("#jd-handle", "added-fixture"); await p.type("#jd-since", "2026-06-05");
      await p.click("[data-jf-next]");
      await p.until(H.STEP("describe"), "describe");
      await p.type("#jd-full_address", "Added to a fixture house.");
      w.said.reachedReview = await toReview(p);
      await p.click("[data-submit]");
      await p.until(`!document.querySelector("[data-gate-reply]").hidden`, "the sent screen");
      w.said.sentSince = office.sent?.[0]?.since ?? null;
      await p.click("[data-show-in]");
      await p.until(`!document.querySelector("[data-gate-in]").hidden`, "you're in");
      await wait(500);
      w.said.youreIn = { lines: await p.js(`[...document.querySelectorAll(".jd-in-lines li")].filter((li) => !li.hidden).map((li) => li.textContent.trim())`) };
      await shot(p, `7-add-resident-you-are-in-${width}.png`, "[data-gate-in]", "start"); w.frames.push(`7-add-resident-you-are-in-${width}.png`);
    } catch (e) { w.error = String(e?.message ?? e).split("\n")[0]; } finally { await p.close(); }
    facts.walks.push(w);
  }
} finally {
  close();
  if (ONLY) { facts.only = String(ONLY); for (const w of facts.walks) w.frames = w.frames.filter((n) => ONLY.test(n)); }
  writeFileSync(join(OUT, "facts.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts, null, 1));
}
