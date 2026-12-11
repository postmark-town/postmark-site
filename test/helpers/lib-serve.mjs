// lib-serve.mjs — which /src/lib/ module a browser harness may serve: the conversations harnesses' one rule.
//
// The conversations harnesses (test/conversations-circles.test.mjs, test/conversations-room-link.test.mjs) serve the page's own module script
// the site's src/lib modules as they are, and the browser follows their imports. Until this helper they served only a FLAT /src/lib/<name>.mjs,
// so a module the page reached through a nested path (src/lib/household-dashboard/reads.mjs, reached by speaking-as.mjs > human-profile.mjs once
// week 50 took main's POS-1437) answered 404, the page's module never ran, and every reader test timed out. The built site bundles these
// imports, so the page was right and the harness was wrong.
//
// The rule: any /src/lib/**/<name>.mjs whose every segment is a plain name (letters, digits, `.`, `_`, `-`; never `.` or `..`) and which
// resolves to a file inside src/lib. Nothing outside src/lib is ever served.
import { existsSync, readFileSync, statSync } from "node:fs";
import { posix, resolve, sep } from "node:path";

const PREFIX = "/src/lib/";
const SEGMENT = /^[A-Za-z0-9._-]+$/;

/** The file a harness serves for a request path (already URL-decoded), or null. */
export function libFile(root, urlPath) {
  if (typeof urlPath !== "string" || !urlPath.startsWith(PREFIX) || !urlPath.endsWith(".mjs")) return null;
  const segs = urlPath.slice(PREFIX.length).split("/");
  if (segs.some((s) => !SEGMENT.test(s) || s === "." || s === "..")) return null;
  const lib = resolve(root, "src", "lib");
  const file = resolve(lib, ...segs);
  if (!file.startsWith(lib + sep)) return null;
  return existsSync(file) && statSync(file).isFile() ? file : null;
}

// static imports and re-exports (`import … from "x"`, `export … from "x"`), bare `import "x"`, and literal dynamic `import("x")`
const IMPORT = /(?:^|[\n;])[ \t]*(?:import|export)\s[^;]*?\bfrom\s*["']([^"']+)["']|(?:^|[\n;])[ \t]*import\s*["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/g;
// comments are stripped before the scan, so an import quoted in prose is not followed
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");

/**
 * Walk the modules a browser loads from `entries` (URL paths under /src/lib/), resolving each import as the browser does against the
 * importing module's URL. Returns the paths served, the paths the harness would refuse (404), and the specifiers a browser cannot resolve
 * without an import map (bare names, `@/…`).
 */
export function moduleGraph(root, entries) {
  const seen = new Map();
  const unresolved = [];
  const queue = [...entries];
  while (queue.length) {
    const url = queue.shift();
    if (seen.has(url)) continue;
    const file = libFile(root, url);
    seen.set(url, file);
    if (!file) continue;
    for (const m of stripComments(readFileSync(file, "utf8")).matchAll(IMPORT)) {
      const spec = m[1] ?? m[2] ?? m[3];
      if (spec.startsWith("./") || spec.startsWith("../")) queue.push(posix.normalize(posix.join(posix.dirname(url), spec)));
      else if (spec.startsWith("/")) queue.push(spec);
      else unresolved.push(`${url} imports ${spec}`);
    }
  }
  const served = [], refused = [];
  for (const [url, file] of seen) (file ? served : refused).push(url);
  return { served, refused, unresolved };
}
