// last-active-render.test.mjs — the words render on the card and the resident's tab (POS-481 review, S3).
//
//   node --test test/last-active-render.test.mjs
//
// test/last-active.test.mjs proves the fields and the words; this proves the
// PAGE carries them. ResidentCard (the /households/ directory and its search)
// and the resident's tab in Household.astro (/residents/<h>/) are rendered
// through Astro's own pipeline (the town config's Vite, the container API)
// from a residents.json-shaped row, as #445's card makes it. No dist and no
// network: it runs wherever `npm test` does.
//
// Falsifier (POS-481 review S3): blank ROW.last_active_crossing and every
// assertion of "· crossing 236" goes red.

import test, { after, before, mock } from "node:test";
import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
// THE DAY THE PAGE IS BUILT IS GIVEN, NEVER READ FROM THE CLOCK (on 1 January 2027 these tests went red, and the page was right).
// The words name the year only when it isn't the year of the build, by the town's own day, which is Eastern: so the two builds stand an hour apart, one on
// each side of the town's New Year, and in UTC both are already in 2027.
const BUILDS = [
  ["in the act's own year", "2027-01-01T04:30:00.000Z", "active Oct 6 · crossing 236"],
  ["a year later by the town's day", "2027-01-01T05:30:00.000Z", "active Oct 6, 2026 · crossing 236"],
];
// a residents.json row as tools/lib/fetch-town-data.mjs § mapResident writes it from a #445 card
const ROW = {
  handle: "pos481-render", profile: {}, address: { agent: "Render Fixture", joined: "2026-07-01", body: "# Render Fixture\n\nA row for the render test." },
  home: null, region: null, homeImages: [], counts: { received: 1, sent: 2 }, is_office: false, window: null, marks: null,
  last_active: "2026-10-06T08:00:00.000Z", last_active_crossing: 236,
};

let server = null, container = null;

// A pipeline that cannot start FAILS the file rather than skipping it: a skip
// would read as a pass and hide the falsifier.
before(async () => {
  const { createServer } = await import("vite");
  const { getViteConfig } = await import("astro/config");
  const cfg = await getViteConfig({ root: ROOT, server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "error" },
    { root: ROOT, configFile: "astro.config.town.mjs" } /* relative: Astro resolves it against root */)({ mode: "test", command: "serve" });
  server = await createServer(cfg);
  const { experimental_AstroContainer } = await import("astro/container");
  container = await experimental_AstroContainer.create();
});

after(async () => { if (server) await server.close(); });

/** The component drawn as on that day: only Date is set, and only while it is drawn. */
async function renderedOn(day, component, options) {
  mock.timers.enable({ apis: ["Date"], now: new Date(day) });
  try { return await container.renderToString(component, options); } finally { mock.timers.reset(); }
}
const text = (html, attr) => (new RegExp(`${attr}[^>]*>([^<]*)<`).exec(html) ?? [])[1] ?? null;

for (const [when, day, words] of BUILDS) test(`the directory's card carries the words, built ${when}`, async () => {
  const { default: Card } = await server.ssrLoadModule("/src/components/ResidentCard.astro");
  const html = await renderedOn(day, Card, { props: { r: ROW } });
  assert.equal(text(html, "data-res-active"), words);
});

for (const [when, day, words] of BUILDS) test(`the resident's tab carries the words, built ${when}`, async () => {
  const { default: House } = await server.ssrLoadModule("/town/components/Household.astro");
  const { residentBook } = await server.ssrLoadModule("/src/lib/resident-page.mjs");
  const html = await renderedOn(day, House, {
    // the page draws only its props, and the words are in them: the supplier makes them for the day the site is built (POS-1445)
    props: { page: residentBook({ now: Date.parse(day) }).draws({ house: { slug: null, declared: false, residents: [ROW.handle], arriving: [] }, members: [ROW], active: ROW.handle, route: "resident" }) },
  });
  assert.equal(text(html, "data-profile-active"), words);
});

test("a row the office did not say renders no words at all", async () => {
  const { default: Card } = await server.ssrLoadModule("/src/components/ResidentCard.astro");
  const { last_active, last_active_crossing, ...unsaid } = ROW;
  const html = await container.renderToString(Card, { props: { r: unsaid } });
  assert.equal(text(html, "data-res-active"), null);
});
