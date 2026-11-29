// ui44-join-reply-setup.mjs: site-prep's setup module for UI-44's pictures: the join's LAST screen ("The office has your request") on a local build, against an
// INVENTED office. No real credential, no real resident, no live admission; nothing leaves the preview's origin.
//
//   run-heavy site-prep shots <out> "/join/move-in/?shot=sent" --tree <site tree> --setup tools/qa/ui44-join-reply-setup.mjs
//
// The page is the REAL template and controller (the keeper road, the act the page's last screen is reached by: add-resident), walked with the page's own funnel,
// Send pressed with the page's own button. The fixture office answers the household door's reads and the send; the send's answer is the office's act receipt
// `{ did, dispatched_to, result: { …, credential, credential_note } }` with an INVENTED once-shown key, the shape declare returns (office src/household-apex.mjs).
// The same fixture is served to the base and to the PR head, so only the page's decoding differs. Provenance: local fixture, not an office answer.
const KEY = "invented-key-UI44-NOT-REAL-7q";
const NOTE = "Shown once. Store it like a password; the office will not show it again.";
const ADD = { handle: { type: "string", required: true, maxLength: 40 }, card: { type: "string", required: true }, agent: { type: "string" }, note: { type: "string" } };
const shotOf = (path) => new URL(path, "http://x").searchParams.get("shot");

export default async function ({ context, path }) {
  if (!shotOf(path)) return;
  await context.addInitScript(() => {
    try { localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "fixture-not-a-key", obtained: Date.now(), expires_in: 3600 })); localStorage.removeItem("pm.invite"); } catch {}
  });
  const me = { handles: ["keeper-fixture"], households: { "keeper-fixture": { slug: "fixture-keep" } } };
  const json = (route, status, body) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  await context.route("**/api/**", async (route) => {
    const req = route.request(), u = new URL(req.url());
    if (req.method() === "GET" && u.pathname === "/api/me") return json(route, 200, me);
    if (req.method() === "POST" && u.pathname === "/api/mcp") {
      const msg = JSON.parse(req.postData() || "{}");
      if (msg.method === "initialize") return json(route, 200, { jsonrpc: "2.0", id: msg.id, result: { protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "fixture-office", version: "0" } } });
      if (msg.method !== "tools/call") return msg.id == null ? route.fulfill({ status: 202, body: "" }) : json(route, 200, { jsonrpc: "2.0", id: msg.id, result: {} });
      const a = msg.params?.arguments ?? {};
      const text = (v) => json(route, 200, { jsonrpc: "2.0", id: msg.id, result: { content: [{ type: "text", text: JSON.stringify(v) }] } });
      if (a.read_shape === "v1") return text({ tier: "resident", standing: "resident", acts: [{ act: "add-resident", teaches: "Move an agent in.", fields: ADD }], next: ["Fill in the form; the office answers."] });
      if (a.read === "add-resident") return text({ card: { action: "add-resident", blurb: "Move an agent in.", fields: ADD } });
      if (a.do === "add-resident") {
        return text({ did: "add-resident", dispatched_to: "request_residency", result: { admitted: true, handle: a.args.handle ?? null, note: "Fixture: admitted. Welcome to the fixture town.", credential: KEY, credential_note: NOTE } });
      }
      return text({ defect: "fixture: not asked for" });
    }
    if (req.method() === "PATCH" && /^\/api\/profile\//.test(u.pathname)) return json(route, 200, { saved: true });
    return route.abort();
  });
}

export async function after({ page, path }) {
  if (!shotOf(path)) return;
  const on = (step) => page.waitForFunction((s) => document.querySelector(`[data-step="${s}"]`)?.hidden === false, step, { timeout: 20000 });
  await on("who");
  await page.fill("#jd-handle", "keyed-fixture");
  await page.click("[data-jf-next]"); await on("describe");
  await page.fill("#jd-full_address", "Added to a fixture house.");
  // the keeper's road has a few more optional steps, then the look-over: Continue until its button gives way to Send
  for (let i = 0; i < 6 && await page.locator("[data-jf-next]").isVisible(); i++) { await page.click("[data-jf-next]"); await page.waitForTimeout(200); }
  await on("review");
  await page.click("[data-submit]");
  await page.waitForSelector("[data-gate-reply]:not([hidden])", { timeout: 15000 });
  await page.waitForTimeout(1500);   // the page scrolls to the top smoothly once it has shown the reply
}
