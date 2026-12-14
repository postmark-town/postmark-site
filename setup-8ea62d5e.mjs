// POS-1590 pictures (site-prep shots --setup): the same staged state for the before and the after build.
// An INVENTED office refuses the registration at its limit exactly as the merged office answers (POS-1589, c1d3cd7e): the browser's
// cached client id is a confirmed miss (200 {"valid": false}), and the one registration is 429 slow_down with Retry-After: 1500 and that
// header exposed. No real office, credential or registration is asked. Each door is then clicked once, as a reader would.
const REFUSAL = {
  status: 429, contentType: "application/json",
  headers: { "retry-after": "1500", "access-control-expose-headers": "Retry-After", "access-control-allow-origin": "*", "cache-control": "no-store" },
  body: JSON.stringify({ error: "slow_down", error_description: "registration is limited to 10 attempts per address per rolling hour, refused ones included; try again in 1500s" }),
};

export default async function ({ context }) {
  await context.addInitScript(() => { try { if (!localStorage.getItem("pm.oauth.client_id")) localStorage.setItem("pm.oauth.client_id", "invented-stale-client"); } catch { /* none */ } });
  await context.route("**/api/oauth/client-check**", (r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "cache-control": "no-store" }, body: JSON.stringify({ valid: false }) }));
  await context.route("**/api/oauth/register", (r) => r.fulfill(REFUSAL));
}

const shown = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden"; }, sel);

export async function after({ page, path }) {
  let button = "[data-auth-signin]", label = "Sign in";
  if (path.startsWith("/world")) {
    button = "[data-wa-signin]"; label = "Sign in with GitHub";
    // the first-visit tour, put away as a visitor puts it away
    try {
      await page.waitForSelector(".wv-tour-scrim", { state: "visible", timeout: 6000 });
      await page.keyboard.press("Escape");
      await page.waitForSelector(".wv-tour-scrim", { state: "hidden", timeout: 6000 });
    } catch { /* no tour */ }
    // on a phone the World's door is in its menu
    if (!(await shown(page, button)) && (await shown(page, "[data-wa-menu]"))) await page.click("[data-wa-menu]");
  }
  await page.waitForFunction((s) => { const e = document.querySelector(s); return !!e && !e.hidden && e.getClientRects().length > 0; }, button, { timeout: 15000 });
  await page.click(button);
  await page.waitForFunction(([s, l]) => document.querySelector(s)?.textContent.trim() !== l, [button, label], { timeout: 15000 });
  await page.mouse.move(1, 1);
  const text = await page.evaluate((s) => document.querySelector(s).textContent.trim(), button);
  // provenance (correction 1): the true deadline to the second, beside the minute the door names
  const until = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem("pm.oauth.register_wait") || "null")?.until ?? null; } catch { return null; } });
  console.log(`pos1590 setup: ${path} ${page.viewportSize().width}: the door now reads ${JSON.stringify(text)}; the wait ends ${until ? new Date(until).toString() : "(not stored)"}`);
}
