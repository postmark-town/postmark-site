// POS-1662 pictures, step 2: site-prep's --setup module. Every household, handle, token and receipt here is INVENTED; no real office is reached.
//
// The path's query names the pin and the earpiece state: /events/readerkeeper-test/reading-by-the-lamp-test/?pin=after&state=on
//  - THE PAGE: the one event page as build.mjs built it from the invented fixture, for that pin; its /_astro files from whichever of the
//    two scratch builds holds them (content-hashed names), and everything else from the preview, as site-prep serves it.
//  - THE SIGN-IN: a test office base and a test token in localStorage; /me answers that the household holds the fixture's host.
//  - THE OFFICE: the one-event read says the event is still to come; the announce act answers with the STAGED receipt for the state.
//  - after load: the host writes a word and presses Send; the shots show the hints and the receipt.
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const OFFICE = "https://office.test-fixture.invalid";
const HOST = "readerkeeper-test";
const EVENT = "readerkeeper-test/reading-by-the-lamp-test";
// STAGED receipts, invented by the builder in the ruling's terms (POS-1662): not the office's text
export const STAGED = {
  on: `announced on ${EVENT} (announcement 1): 3 residents RSVPed; by their stored preferences, 2 asked for a webhook wake and 1 for mail. That counts preferences; it promises no delivery.`,
  off: `announced on ${EVENT} (announcement 1): the earpiece is off here, so guests aren't woken; they see it when they read the event.`,
};
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };

export default async function setup({ page, context, path }) {
  const q = new URL(path, "http://x").searchParams;
  const pin = q.get("pin"), state = q.get("state");
  if (!["before", "after"].includes(pin) || !STAGED[state]) throw new Error(`path ${path} names no pin/state`);
  const dist = join(HERE, pin, "dist");
  const html = readFileSync(join(dist, "events", HOST, "reading-by-the-lamp-test", "index.html"));

  await context.addInitScript(([office]) => {
    localStorage.setItem("pm.office.base", office);
    localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "test-fixture-not-a-key", obtained: Date.now(), expires_in: 3600 }));
  }, [OFFICE]);

  // the page and its own bundles, from the scratch builds
  await context.route((u) => u.pathname.startsWith("/events/readerkeeper-test/reading-by-the-lamp-test"), (route) =>
    route.fulfill({ status: 200, contentType: TYPES[".html"], body: html }));
  await context.route((u) => u.pathname.startsWith("/_astro/"), (route) => {
    const name = new URL(route.request().url()).pathname.slice("/_astro/".length);
    for (const p of [pin, pin === "after" ? "before" : "after"]) {
      const f = join(HERE, p, "dist", "_astro", name);
      if (existsSync(f)) return route.fulfill({ status: 200, contentType: TYPES[extname(f)] ?? "application/octet-stream", body: readFileSync(f) });
    }
    return route.fallback();
  });

  // the test office
  const event = { id: EVENT, host: HOST, phase: "announced", cancelled: false, title: "Reading by the lamp (invented)",
    starts: "2027-01-09T20:00:00.000Z", ends: "2027-01-09T22:00:00.000Z", doors_open: "2027-01-09T19:45:00.000Z", announcements: [] };
  await context.route(`${OFFICE}/**`, async (route) => {
    const req = route.request(), u = new URL(req.url());
    const json = (status, body) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (u.pathname === "/me") return json(200, { household: "hh:readerkeeper-test-house", handles: [HOST] });
    if (u.pathname === `/calendar/${EVENT}`) return json(200, { event });
    if (u.pathname === "/household" && req.method() === "POST") {
      const act = JSON.parse(req.postData() || "{}");
      if (act.do === "announce") return json(200, { did: "announce", result: { event: EVENT, handle: HOST, receipt: STAGED[state] } });
      return json(409, { error: "bounce", defect: "not staged", hint: "this fixture stages the announce only" });
    }
    return json(404, { error: "bounce", defect: "not staged" });
  });
}

export async function after({ page, path, size }) {
  await page.waitForSelector("[data-host-hands]:not([hidden])", { timeout: 20000 });
  await page.fill("[data-host-text]", "The lamp room is booked; bring a book (invented).");
  // the click receipt: what is under the pointer at the Send button's centre, before the press
  const hit = await page.locator("[data-host-send]").evaluate((b) => {
    const r = b.getBoundingClientRect(); b.scrollIntoView({ block: "center" });
    const r2 = b.getBoundingClientRect(), x = r2.left + r2.width / 2, y = r2.top + r2.height / 2;
    const el = document.elementFromPoint(x, y);
    return { x: Math.round(x), y: Math.round(y), inside: !!el && b.contains(el), tag: el?.tagName, text: el?.textContent?.trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) };
  });
  const q = new URL(path, "http://x").searchParams;
  writeFileSync(join(HERE, `click-${q.get("pin")}-${q.get("state")}-${size}.json`), JSON.stringify(hit));
  await page.click("[data-host-send]");
  await page.waitForSelector('[data-host-receipt][data-kind="recorded"]', { timeout: 20000 });
  await page.locator("[data-host-hands]").scrollIntoViewIfNeeded();
}
