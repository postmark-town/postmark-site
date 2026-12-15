// POS-1662 pictures, step 1 (run under run-heavy): build the one event page twice from the INVENTED fixture test/fixtures/events.sample.json,
// the house's own route (test/event-pages.test.mjs § the BUILT pages): the page file is COPIED into this scratch folder with its data imports
// pointed at the fixture, and built with Astro's programmatic build. Nothing tracked is touched.
//   after:  the page as it stands in this tree, with this tree's src/lib/event-host.mjs
//   before: the same page with event-host.mjs as it is at the base pin (git show <base>:src/lib/event-host.mjs), its two relative imports
//           pointed at this tree's src/lib (the only bytes that differ from the base's file; printed below)
// Usage: node build.mjs <base sha>
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const ROOT = join(HERE, "..", "..");
const BASE = process.argv[2];
if (!/^[0-9a-f]{40}$/.test(BASE ?? "")) throw new Error("usage: node build.mjs <40-hex base sha>");
const sha = (s) => createHash("sha256").update(s).digest("hex");

const FX = JSON.parse(readFileSync(join(ROOT, "test/fixtures/events.sample.json"), "utf8"));
const data = join(HERE, "data");
mkdirSync(data, { recursive: true });
writeFileSync(join(data, "calendar.json"), JSON.stringify(FX.calendar));
writeFileSync(join(data, "events.json"), JSON.stringify(FX.events));

// the base's event-host.mjs, its relative imports made absolute so it runs from here
const baseHost = execFileSync("git", ["-C", ROOT, "show", `${BASE}:src/lib/event-host.mjs`], { encoding: "utf8" });
const lib = join(ROOT, "src", "lib");
const beforeHost = baseHost.replace('from "./office-write.mjs"', `from ${JSON.stringify(join(lib, "office-write.mjs"))}`)
  .replace('from "./rsvp.mjs"', `from ${JSON.stringify(join(lib, "rsvp.mjs"))}`);
const changed = baseHost.split("\n").filter((l, i) => l !== beforeHost.split("\n")[i]);
if (changed.length !== 2) throw new Error(`expected exactly the two import lines to change, got ${changed.length}`);
mkdirSync(join(HERE, "before-lib"), { recursive: true });
writeFileSync(join(HERE, "before-lib", "event-host.mjs"), beforeHost);
console.log(`before: event-host.mjs at ${BASE} (sha256 ${sha(baseHost)}), only its import lines re-pointed:\n  ${changed.join("\n  ")}`);

const PAGE = readFileSync(join(ROOT, "town/pages/events/[host]/[slug].astro"), "utf8");
const point = (t) => t.replaceAll('"@/data/postmark/calendar.json"', JSON.stringify(join(data, "calendar.json")))
  .replaceAll('"@/data/postmark/events.json"', JSON.stringify(join(data, "events.json")));
const { build } = await import("astro");
for (const pin of ["after", "before"]) {
  const out = join(HERE, pin);
  const src = join(out, "town", "pages", "events", "[host]");
  mkdirSync(src, { recursive: true });
  mkdirSync(join(out, "public"), { recursive: true });
  let page = point(PAGE);
  if (pin === "before") page = page.replaceAll('"@/lib/event-host.mjs"', JSON.stringify(join(HERE, "before-lib", "event-host.mjs")));
  writeFileSync(join(src, "[slug].astro"), page);
  await build({
    root: ROOT, configFile: false, srcDir: join(out, "town"), outDir: join(out, "dist"), publicDir: join(out, "public"), site: "https://postmark.town",
    logLevel: "warn", vite: { resolve: { alias: [{ find: "@", replacement: join(ROOT, "src") }] }, logLevel: "warn" },
  });
  const html = join(out, "dist", "events", "readerkeeper-test", "reading-by-the-lamp-test", "index.html");
  if (!existsSync(html)) throw new Error(`${pin}: no page built at ${html}`);
  console.log(`${pin}: built ${html}`);
}
