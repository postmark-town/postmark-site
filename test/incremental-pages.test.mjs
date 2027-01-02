// incremental-pages.test.mjs — a converted page reads only its props (POS-1085).
//
//   node --test test/incremental-pages.test.mjs
//
// LAW (POS-1085, Darko 2026-11-16 13:53 EST): "incremental builds is a must". A route
// is skipped when the hash of its params and props is unchanged, so what the page
// reads outside its props is a hidden input no key can see. Every page that builds
// incrementally therefore imports no data/postmark JSON, no resident-pages (which
// reads the residents and renames files), and reads no clock: those lookups happen
// in getStaticPaths (src/lib/mail-routes.mjs, resident-routes.mjs, household-routes.mjs) and ride in as props.
//
// LABEL: these are TEXT PINS (the weakest instrument, WIRING-AND-PINS). The
// behavioural reader beside them is test/incremental-build.test.mjs, which builds
// a fixture whose page reads a neighbour's title only through props and proves the
// neighbour rebuilds; the full-site proof is the PR's measured before/after build.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PAGES = join(ROOT, "town", "pages");

function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

// Code only: strip comments so a page may explain what it no longer reads.
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

// the suppliers: the one place a converted page's data comes from, called from its getStaticPaths and nowhere else
const SUPPLIERS = ["mail-routes.mjs", "resident-routes.mjs", "household-routes.mjs"];

const converted = walk(PAGES)
  .filter((f) => SUPPLIERS.some((s) => readFileSync(f, "utf8").includes(`@/lib/${s}`)))
  .map((f) => relative(PAGES, f).split(sep).join("/"))
  .sort();

test("the converted pages are the seven the mail families are made of, a resident's three and a household's three (POS-1445)", () => {
  assert.deepEqual(converted, [
    "[...moved].astro",
    "households/[slug].astro",
    "households/[slug]/faces.json.js",
    "households/[slug]/hearth.astro",
    "mail/[thread].astro",
    "mail/[thread]/older/[part].astro",
    "mail/[thread]/older/[part].json.js",
    "mail/with/[pair].astro",
    "mail/with/[pair]/older/[part].astro",
    "mail/with/[pair]/older/[part].json.js",
    "residents/[handle].astro",
    "residents/[handle]/appearance.astro",
    "residents/[handle]/view/[rendition].astro",
  ]);
});

for (const rel of converted) {
  test(`${rel} reads nothing outside its props`, () => {
    const src = code(readFileSync(join(PAGES, rel), "utf8"));
    assert.doesNotMatch(src, /data\/postmark/, "imports a data/postmark file");
    assert.doesNotMatch(src, /resident-pages/, "imports resident-pages (its link table reads the residents and renames files)");
    assert.doesNotMatch(src, /Date\.now\(|new Date\(\s*\)/, "reads the clock"); // date arithmetic on a prop (new Date(x)) is fine
    assert.doesNotMatch(src, /process\.env|import\.meta\.env/, "reads the environment");
    assert.match(src, /getStaticPaths\(\)\s*\{\s*return \w+Paths\(\);\s*\}/, "getStaticPaths is not the one-line call into its supplier");
  });
}

const BUILDERS = { "mail-routes.mjs": 7, "resident-routes.mjs": 3, "household-routes.mjs": 3 };
const families = [];
for (const [file, n] of Object.entries(BUILDERS)) test(`every route builder in ${file} goes through incremental()`, () => {
  const src = code(readFileSync(join(ROOT, "src", "lib", file), "utf8"));
  const builders = [...src.matchAll(/export function (\w+Paths)\(\)/g)].map((m) => m[1]);
  assert.equal(builders.length, n);
  for (const b of builders) {
    const body = src.slice(src.indexOf(`export function ${b}(`)).split(/\nexport function /)[0];
    assert.match(body, /return incremental\("[a-z-]+", /, `${b} does not return incremental(...)`);
  }
  families.push(...[...src.matchAll(/return incremental\("([a-z-]+)"/g)].map((m) => m[1]));
});
test("each family name is used once in all the suppliers, so two route files never share a manifest file", () => {
  assert.equal(families.length, 13);
  assert.equal(new Set(families).size, families.length, families.join(","));
});

// ── the whole import graph, not only the page file ───────────────────────────
// LAW (POS-1085, Truey's finding on #451): a read hidden in a component, a layout or a
// helper the page imports is as invisible to the route key as one in the page. So
// nothing a converted page can reach by import, except the one supplier
// (mail-routes.mjs, which getStaticPaths calls and whose data rides in as props),
// may import a data JSON file.
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { after } from "node:test";
import { importGraph } from "./helpers/import-graph.mjs";

const SCRATCH = mkdtempSync(join(tmpdir(), "incr-graph-"));
after(() => rmSync(SCRATCH, { recursive: true, force: true })); // the temp folder this file made itself

test("control: the walker finds a data import hidden three imports deep, and a clean tree is clean", () => {
  const w = (rel, text) => { const p = join(SCRATCH, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); return p; };
  w("src/data/postmark/residents.json", "[]");
  w("src/lib/names.mjs", 'import people from "@/data/postmark/residents.json";\nexport const n = people.length;\n');
  w("src/lib/clean.mjs", "export const c = 1;\n");
  w("src/components/Footer.astro", '---\nimport { n } from "../lib/names.mjs";\n---\n<p>{n}</p>\n');
  w("src/components/Plain.astro", '---\nimport { c } from "../lib/clean.mjs";\n---\n<p>{c}</p>\n');
  w("src/layouts/Layout.astro", '---\nimport Footer from "../components/Footer.astro";\n---\n<slot /><Footer />\n');
  w("src/layouts/Clean.astro", '---\nimport Plain from "../components/Plain.astro";\n---\n<slot /><Plain />\n');
  const page = w("town/pages/p.astro", '---\nimport Layout from "@/layouts/Layout.astro";\n---\n<Layout />\n');
  const clean = w("town/pages/q.astro", '---\nimport Layout from "@/layouts/Clean.astro";\n// import x from "@/data/postmark/residents.json"; (a comment)\n---\n<Layout />\n');
  const hidden = importGraph(page, { root: SCRATCH });
  assert.equal(hidden.json.length, 1);
  assert.match(hidden.json[0].spec, /residents\.json$/);
  assert.ok(hidden.files.length >= 4, hidden.files.join("\n"));
  const ok = importGraph(clean, { root: SCRATCH });
  assert.deepEqual(ok.json, []);
  assert.ok(ok.files.length >= 4, "the clean walk must have walked something");
  // a dynamic import and a script's import are followed too
  w("src/components/Late.astro", '---\n---\n<script>\n  const m = await import("../lib/names.mjs");\n</script>\n');
  const late = w("town/pages/r.astro", '---\nimport Late from "@/components/Late.astro";\n---\n<Late />\n');
  assert.equal(importGraph(late, { root: SCRATCH }).json.length, 1);
  // the supplier is the one door left open: its imports are not entered
  w("src/lib/supplier.mjs", 'import people from "@/data/postmark/residents.json";\nexport const s = people;\n');
  const viaSupplier = w("town/pages/s.astro", '---\nimport { s } from "@/lib/supplier.mjs";\n---\n<p>{s.length}</p>\n');
  assert.equal(importGraph(viaSupplier, { root: SCRATCH, stop: ["supplier.mjs"] }).json.length, 0);
  assert.equal(importGraph(viaSupplier, { root: SCRATCH }).json.length, 1);
});

for (const rel of converted) {
  test(`${rel}: nothing it imports (components, layout, helpers) imports a data JSON`, () => {
    const g = importGraph(join(PAGES, rel), { root: ROOT, stop: SUPPLIERS });
    assert.deepEqual(g.json.map((j) => `${relative(ROOT, j.from).split(sep).join("/")} imports ${j.spec}`), []);
    assert.deepEqual(g.unresolved.map((u) => `${relative(ROOT, u.from).split(sep).join("/")} imports ${u.spec}`), [], "an import the walker could not resolve is a read it could not see");
    if (rel.endsWith(".astro") && !rel.startsWith("[...moved]") && rel !== "households/[slug]/hearth.astro") assert.ok(g.files.length > 5, `the walk reached only ${g.files.length} modules: the layout was not followed`);
  });
}

// A RESIDENT'S PAGE, READ FROM DISK (POS-1445). The walk above sees an import of a data file, not a file read by its path. funding.mjs reads the gifts that way
// and the resident page still takes two sentences from it, so what it takes is pinned: the sentences, and no loader.
test("a resident's and a household's page take only words from funding.mjs, never a loader, and no page or component of theirs opens a file", () => {
  for (const f of ["town/components/Household.astro", "src/components/hearth/Hearth.astro"])
    assert.match(code(readFileSync(join(ROOT, f), "utf8")), /import \{ HOLO_LINE, HOLO_NAME_LINE \} from "@\/lib\/funding\.mjs";/, f);
  for (const rel of converted.filter((r) => /^(residents|households)\//.test(r))) {
    const g = importGraph(join(PAGES, rel), { root: ROOT, stop: SUPPLIERS });
    for (const f of g.files.filter((x) => x.endsWith(".astro"))) {
      const src = code(readFileSync(f, "utf8")), where = relative(ROOT, f).split(sep).join("/");
      assert.doesNotMatch(src, /readFileSync|node:fs/, `${where} opens a file`);
      if (!/Layout\.astro$/.test(f)) assert.doesNotMatch(src.split(/^---$/m)[1] ?? "", /Date\.now\(|new Date\(\s*\)/, `${where} reads the clock while it is built`);
    }
  }
});

test("a mention the page never decided is an error, not a look-up", () => {
  const src = code(readFileSync(join(ROOT, "src", "components", "ResidentMentionOnPage.astro"), "utf8"));
  assert.match(src, /if \(!face && !decided\) throw new Error/);
  assert.doesNotMatch(src, /resident-mentions\.mjs|data\/postmark/);
});
