// review/ui87fit/setup.mjs — site-prep's setup for UI-87's Address-face FIT geometry (local review kit, git-ignored; never committed to the product).
// The real built resident pages of elide (the 332-character legacy line Facet measured) and illuminator (the narrow shared row), anonymous,
// nothing sent. site-prep shoots 390 and 1440; this module ALSO resizes the same page to 320 and 478 and records the geometry there (it then
// hands the viewport back to site-prep, which resets it for its own frames). For each width: the VISIBLE Address face (a household page
// carries every member's; only the shown one counts), its text box and card, the line's own line boxes and last line, the card row against
// what follows it, and (at 320) the face folded by opening another card with a REAL mouse click and unfolded by clicking it again.
// Facts: $UI87FIT_OUT/<slug>-<size>-geometry.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = process.env.UI87FIT_OUT;
export default async function setup({ context }) {
  await context.addInitScript(() => { try { localStorage.removeItem("pm.oauth.token"); sessionStorage.removeItem("pm.oauth.handles"); } catch {} });
  await context.route((u) => /\/api\//.test(u.pathname), (route) => route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ defect: "fixture: signed out" }) }));
}

const MEASURE = async (label) => {
  const faces = [...document.querySelectorAll('.rpage button.bcard[data-kind="Address"]')].filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== "hidden");
  const face = faces[0];
  if (!face) return { label, found: false, vw: innerWidth };
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const lineEl = face.querySelector(".bcard-line"), txt = face.querySelector(".bcard-txt");
  const R = (e) => e.getBoundingClientRect();
  const range = document.createRange(); range.selectNodeContents(lineEl);
  const lines = [...range.getClientRects()];
  const row = face.closest(".cards"), next = row?.nextElementSibling;
  const cs = getComputedStyle(txt), ls = getComputedStyle(lineEl);
  const lastLineBottom = Math.max(...lines.map((r) => r.bottom));
  return {
    label, found: true, vw: innerWidth, addressCards: document.querySelectorAll('.rpage .bcard[data-kind="Address"]').length, visibleFaces: faces.length,
    cardsInRow: row ? [...row.children].filter((c) => c.getClientRects().length).length : null,
    card: { w: Math.round(R(face).width), h: Math.round(R(face).height), bottom: +R(face).bottom.toFixed(1) },
    txt: { maxHeight: cs.maxHeight, overflow: cs.overflow, clientHeight: txt.clientHeight, scrollHeight: txt.scrollHeight, bottom: +R(txt).bottom.toFixed(1), opacity: cs.opacity },
    line: { chars: lineEl.textContent.length, fontFamily: ls.fontFamily, fontSize: ls.fontSize, lineHeight: ls.lineHeight, lineBoxes: new Set(lines.map((r) => Math.round(r.top))).size, lastLineBottom: +lastLineBottom.toFixed(1) },
    clipped: txt.scrollHeight > txt.clientHeight + 1 || lastLineBottom > R(txt).bottom + 0.5, lastLineInside: lastLineBottom <= R(txt).bottom + 0.5 && R(txt).bottom <= R(face).bottom + 0.5,
    rowBottom: row ? +R(row).bottom.toFixed(1) : null, nextTop: next && next.getClientRects().length ? +R(next).top.toFixed(1) : null,
    textTail: lineEl.textContent.slice(-40),
  };
};

export async function after({ page, path, size }) {
  mkdirSync(OUT, { recursive: true });
  const slug = path.replace(/^\/|\/$/g, "").replace(/\//g, "-");
  const facts = { path, size, renderer: "site-prep shots on the built tree (npm run build), Chromium via Playwright", widths: [] };
  await page.waitForSelector(".rpage .bcard", { timeout: 20000 }).catch(() => null);
  const at = async (w, label) => {
    await page.setViewportSize({ width: w, height: 900 });
    await page.waitForTimeout(300);
    facts.widths.push(await page.evaluate(MEASURE, label));
  };
  if (size === "390") {
    await at(390, "standard-390");
    await at(320, "w320");
    // at 320: open another card with a real click (the face folds), then click it again (it unfolds)
    // another card in the VISIBLE face's own row (each member's row has its own card script; a hidden member's cards do nothing here)
    const other = await page.evaluate(() => {
      const face = [...document.querySelectorAll('.rpage button.bcard[data-kind="Address"]')].find((b) => b.getClientRects().length && getComputedStyle(b).visibility !== "hidden");
      const b = [...(face?.closest("[data-cards]")?.querySelectorAll('button.bcard[data-card-open]:not([data-card-open="address"])') ?? [])].find((c) => c.getClientRects().length && getComputedStyle(c).visibility !== "hidden");
      if (!b) return null; b.setAttribute("data-ui87-other", ""); return b.dataset.cardOpen; });
    if (!other) facts.opened = "this member's row shows no other card to open (a one-card row): nothing to fold";
    if (other) {
      const sel = "[data-ui87-other]";
      const clickReal = async () => { await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "center", behavior: "instant" }), sel); const b = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel); await page.mouse.click(b.x, b.y); await page.waitForTimeout(500); };
      await clickReal();
      facts.opened = { card: other, hasOpen: await page.evaluate(() => !!document.querySelector(".rpage .cards.has-open")), face: await page.evaluate(MEASURE, "w320-another-card-open") };
      await clickReal();
      facts.closed = { hasOpen: await page.evaluate(() => !!document.querySelector(".rpage .cards.has-open")), face: await page.evaluate(MEASURE, "w320-closed-again") };
    }
    await at(478, "narrowest-shared-row");
  } else {
    await at(1440, "standard-1440");
  }
  await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
  writeFileSync(join(OUT, `${slug}-${size}-geometry.json`), JSON.stringify(facts, null, 2));
}
