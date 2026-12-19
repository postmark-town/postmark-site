// pos1620-shots-setup.mjs — site-prep's setup module for POS-1620's pictures (local review kit, untracked; never committed).
// The calendar on a local build of the claimed Site tree, with the INVENTED December staged by /var/tmp/ui55/pos1620/stage-calendar.mjs (restored
// after). The reader: their clock fixed at 12:00 on 15 December in Los Angeles (20:00 UTC; Playwright's clock.setFixedTime: Date reads it, timers
// run), their zone Los Angeles (Emulation.setTimezoneOverride), so the reader's day is not the UTC day the page bakes. Nothing is scrolled or
// focused by this module: the frame is where the page itself opens. Each page writes what it saw to $POS1620_OUT/<tag>-<page>-<size>.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = process.env.POS1620_OUT ?? "/var/tmp/ui55/pos1620/out";
const TAG = process.env.POS1620_TAG ?? "after";
const NOW = new Date("2026-12-15T20:00:00.000Z");

export default async function ({ page, context }) {
  await context.clock.setFixedTime(NOW);
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setTimezoneOverride", { timezoneId: "America/Los_Angeles" });
}

export async function after({ page, path, size }) {
  // settled, as a reader would find it: two frames after load and a moment for the page's one look
  await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 400)))));
  const seen = await page.evaluate(() => {
    const list = document.querySelector("[data-cal-agenda]");
    const first = list && [...list.querySelectorAll(":scope > [data-cal-item]")].find((li) => { const r = li.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; });
    return { y: Math.round(scrollY), list: list ? getComputedStyle(list).display : null, firstOnScreen: first?.dataset.calItem ?? null,
      firstWhen: first?.querySelector("time")?.textContent ?? null, zone: document.querySelector("[data-cal-zone]")?.textContent ?? null,
      today: document.querySelector("[data-cal-grid] td[data-today]")?.dataset.date ?? null, focused: document.activeElement === document.body ? "nothing" : document.activeElement?.tagName,
      now: new Date().toString() };
  });
  mkdirSync(OUT, { recursive: true });
  const name = path.replace(/^\/|\/$/g, "").replace(/[^a-z0-9-]+/gi, "-") || "root";
  writeFileSync(join(OUT, `${TAG}-${name}-${size}.json`), JSON.stringify(seen, null, 1));
}
