// pos2056-fund-choice-showing.mjs — the setup for POS-2056's second-half SHOWING: the choice at stake, its words and its look. Run as
// `site-prep shots <dir> '/fund/keeping-ec2/?show=initial' '/fund/keeping-ec2/?show=stay' '/fund/keeping-ec2/?show=key' --tree <tree>
// --setup test/fixtures/pos2056-fund-choice-showing.mjs`. The page ignores the query; it only names which state this setup stages:
//   initial  the form as it opens, "comes home at the close" picked
//   stay     "stays from month to month" picked by the browser's own input: a tap on a phone, a mouse click on a desktop, at the centre of
//            its row, after checking that the row is what is drawn there
//   key      the same pick by keyboard: a click into the stamps box, then Tab into the choice and ArrowDown
// The scene is the first half's invented one (pos2056-fund-stake-shots.mjs: an invented reader and household, the live office never read).
// Nothing can be staked here: a submit is stopped before the page's own handler sees it, and every other office request is refused.
// Each staged pick prints one receipt line, `POS2056-RECEIPT {...}`, to site-prep's output.

import scene, { after as drawn } from "./pos2056-fund-stake-shots.mjs";

export default async function setup(args) {
  await args.context.addInitScript(() => {
    window.addEventListener("submit", (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); console.log("POS2056 submit stopped"); }, true);
    window.__pos2056 = [];
    for (const type of ["pointerdown", "touchstart", "mousedown", "click", "keydown", "change"]) {
      window.addEventListener(type, (ev) => {
        if (ev.target?.closest?.("[data-stake-keep], [name=stamps]")) window.__pos2056.push({ type, trusted: ev.isTrusted, on: ev.target.name ? `${ev.target.name}=${ev.target.value || "(box)"}` : ev.target.tagName.toLowerCase(), key: ev.key });
      }, true);
    }
  });
  await scene(args);
  args.page.on("request", (r) => { if (r.method() !== "GET") console.log(`POS2056-RECEIPT ${JSON.stringify({ size: args.size, sent: `${r.method()} ${r.url()}` })}`); });
}

const stateOf = (page) => page.evaluate(() => ({
  picked: document.querySelector("[data-stake-keep] input:checked")?.value ?? null,
  focus: document.activeElement?.name ? `${document.activeElement.name}=${document.activeElement.value || "(box)"}` : document.activeElement?.tagName.toLowerCase(),
  events: window.__pos2056,
}));

/** The centre of `sel`, and whether what is drawn at that point is inside it (the input a person would actually hit). */
async function centreOf(page, sel) {
  await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "center", behavior: "instant" }), sel);
  await page.waitForTimeout(300);
  return page.evaluate((s) => {
    const el = document.querySelector(s), r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const hit = document.elementFromPoint(x, y);
    return { x, y, hits: !!hit && el.contains(hit), drawn: hit ? hit.tagName.toLowerCase() + (hit.className ? "." + String(hit.className).split(" ")[0] : "") : null };
  }, sel);
}

export async function after(args) {
  const { page, path, size } = args;
  await drawn(args);
  const show = new URL(path, "http://x").searchParams.get("show") || "initial";
  const receipt = { size, show, before: await stateOf(page) };
  if (show === "stay") {
    const c = await centreOf(page, "[data-stake-keep] label:has(input[value=stay])");
    receipt.centre = c;
    if (c.hits) { if (size === "390") await page.touchscreen.tap(c.x, c.y); else await page.mouse.click(c.x, c.y); }
  } else if (show === "key") {
    const c = await centreOf(page, "[name=stamps]");
    receipt.centre = c;
    if (c.hits) {
      if (size === "390") await page.touchscreen.tap(c.x, c.y); else await page.mouse.click(c.x, c.y);
      await page.keyboard.press("Tab");
      receipt.afterTab = (await stateOf(page)).focus;
      await page.keyboard.press("ArrowDown");
    }
  }
  await page.waitForTimeout(200);
  receipt.after = await stateOf(page);
  console.log(`POS2056-RECEIPT ${JSON.stringify(receipt)}`);
  // the choice, the button and the fine print in the window together
  await page.evaluate(() => document.querySelector(".f-stake-form button[type=submit]")?.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(400);
}
