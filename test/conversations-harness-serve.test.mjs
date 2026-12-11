// conversations-harness-serve.test.mjs — the conversations browser harnesses serve every module the page's own script reaches (no browser).
//
//   node --test test/conversations-harness-serve.test.mjs
//
// WHY. test/conversations-circles.test.mjs and test/conversations-room-link.test.mjs read the page's module script out of
// town/pages/conversations/index.astro and serve it the site's src/lib modules as they are. They served only a FLAT /src/lib/<name>.mjs. When
// week 50 took main at 85c36b1f (Site #599), the page's module reached a nested one: speaking-as.mjs (POS-1439, #588) imports human-profile.mjs,
// which since POS-1437 (#589) imports ./household-dashboard/reads.mjs. The harness answered 404, the module never ran, and 22 reader tests timed
// out in `test` and `built-pages` while the built page was right (the build bundles these imports). Both harnesses now take test/helpers/lib-serve.mjs's
// one rule, and this file holds it:
//   - a nested src/lib module is served, and nothing that escapes src/lib is;
//   - every module the page's script reaches, followed as the browser follows it, is one the harness serves (the falsifier that would have caught
//     #599 before CI: run over #599's head with the flat-only rule, it names household-dashboard/reads.mjs);
//   - TEXT PIN (the weakest instrument, labelled so): both harnesses serve through libFile, and neither keeps the flat-only rule.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { libFile, moduleGraph } from "./helpers/lib-serve.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

// an invented src/lib, so the rule is tested on files this test owns (the real tree changes under it)
const FAKE = mkdtempSync(join(tmpdir(), "lib-serve-"));
after(() => rmSync(FAKE, { recursive: true, force: true }));
mkdirSync(join(FAKE, "src", "lib", "deep", "deeper"), { recursive: true });
writeFileSync(join(FAKE, "src", "lib", "flat.mjs"), 'import { b } from "./deep/b.mjs";\nexport const a = b;\n');
writeFileSync(join(FAKE, "src", "lib", "deep", "b.mjs"), '// import { nope } from "./not-here.mjs";\nimport { c } from "./deeper/c.mjs";\nexport const b = c;\n');
writeFileSync(join(FAKE, "src", "lib", "deep", "deeper", "c.mjs"), 'export const c = 1;\nexport { a } from "../../flat.mjs";\n');
writeFileSync(join(FAKE, "src", "lib", "escapes.mjs"), 'import "../outside.mjs";\nimport x from "some-package";\nexport default x;\n');
writeFileSync(join(FAKE, "src", "outside.mjs"), "export const secret = 1;\n");
writeFileSync(join(FAKE, "package.json"), "{}\n");

test("a nested src/lib module is served, as a flat one is (the flat-only rule answered 404 here)", () => {
  assert.equal(libFile(FAKE, "/src/lib/flat.mjs"), resolve(FAKE, "src", "lib", "flat.mjs"));
  assert.equal(libFile(FAKE, "/src/lib/deep/b.mjs"), resolve(FAKE, "src", "lib", "deep", "b.mjs"), "a module one folder down is served");
  assert.equal(libFile(FAKE, "/src/lib/deep/deeper/c.mjs"), resolve(FAKE, "src", "lib", "deep", "deeper", "c.mjs"), "a module two folders down is served");
});

test("nothing outside src/lib is served: no .., no backslash, no other folder, no other kind of file, no missing file", () => {
  const refused = [
    "/src/lib/../outside.mjs",
    "/src/lib/../../package.json",
    "/src/lib/deep/../../outside.mjs",
    "/src/lib/./flat.mjs",
    "/src/lib//flat.mjs",
    "/src/lib/..\\outside.mjs",
    "/src/lib/deep\\b.mjs",
    "/src/outside.mjs",
    "/package.json",
    "/src/lib/flat.js",
    "/src/lib/deep",
    "/src/lib/missing.mjs",
    "/src/lib/deep/missing.mjs",
  ];
  const answers = Object.fromEntries(refused.map((p) => [p, libFile(FAKE, p)]));
  assert.deepEqual(answers, Object.fromEntries(refused.map((p) => [p, null])));
});

test("the walk follows imports as a browser does: nested and back up, re-exports, comments skipped; an escape is refused and a bare name unresolved", () => {
  const g = moduleGraph(FAKE, ["/src/lib/flat.mjs"]);
  assert.deepEqual(g.served.sort(), ["/src/lib/deep/b.mjs", "/src/lib/deep/deeper/c.mjs", "/src/lib/flat.mjs"]);
  assert.deepEqual(g.refused, [], "an import quoted in a comment is not followed");
  assert.deepEqual(g.unresolved, []);
  const e = moduleGraph(FAKE, ["/src/lib/escapes.mjs"]);
  assert.deepEqual(e.refused, ["/src/outside.mjs"], "an import that climbs out of src/lib is one the harness refuses");
  assert.deepEqual(e.unresolved, ["/src/lib/escapes.mjs imports some-package"]);
});

// the page's module script, sliced as both harnesses slice it
const PAGE_SRC = readFileSync(join(ROOT, "town/pages/conversations/index.astro"), "utf8").replace(/\r\n/g, "\n");
const between = (s, a, b, from = 0) => { const i = s.indexOf(a, from); const j = s.indexOf(b, i + a.length); assert.ok(i > -1 && j > i, `the page still carries ${a}`); return s.slice(i + a.length, j); };
const MODULE = between(PAGE_SRC, "\n  <script>\n", "</script>", PAGE_SRC.indexOf("</script>", PAGE_SRC.indexOf("<script is:inline>")));

test("every module the conversations page's script reaches is one the harnesses serve (the falsifier that would have caught Site #599)", () => {
  const entries = [...MODULE.matchAll(/\bfrom\s*["']@\/lib\/([^"']+)["']/g)].map((m) => `/src/lib/${m[1]}`);
  assert.ok(entries.length > 0, "the page's module script imports from @/lib (presence control: the slice found the script)");
  const g = moduleGraph(ROOT, entries);
  assert.ok(entries.every((e) => g.served.includes(e)), `every module the page names is served (served: ${g.served.join(", ")})`);
  assert.deepEqual(g.refused, [], "a module the page reaches that the harness would answer 404: the page's module would never run");
  assert.deepEqual(g.unresolved, [], "a specifier a browser cannot resolve without an import map");
});

test("TEXT PIN (wiring): both conversations harnesses serve src/lib through libFile, and neither keeps the flat-only rule", () => {
  for (const f of ["test/conversations-circles.test.mjs", "test/conversations-room-link.test.mjs"]) {
    const src = readFileSync(join(ROOT, f), "utf8");
    assert.match(src, /import \{ libFile \} from "\.\/helpers\/lib-serve\.mjs";/, `${f} imports the one rule`);
    assert.match(src, /const lib = libFile\(ROOT, path\);\s*if \(lib\) return send\(200, "text\/javascript", readFileSync\(lib\)\);/, `${f} serves through it`);
    assert.doesNotMatch(src, new RegExp(["\\[A-Za-z0-9._-\\]", "\\+\\\\\\.mjs"].join("")), `${f} keeps no flat-only rule`);
  }
});
