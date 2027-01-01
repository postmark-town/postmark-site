// Dev's site and the pull requests' previews reach the box with a key of their own (DEV_WEB_KEY), which can do nothing else
// there. TEXT PINS: no test here runs Actions or has a box; these hold the lines a later edit could quietly undo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..", ".github", "workflows");
const code = (f) => readFileSync(join(DIR, f), "utf8").split(/\r?\n/).filter((l) => !/^\s*#/.test(l)).join("\n");
const files = readdirSync(DIR).filter((f) => /\.ya?ml$/.test(f));

test("no workflow asks for the old key, and only the two that write to Dev ask for Dev's", () => {
  assert.ok(files.length > 3, `read ${files.length} workflows`);
  assert.deepEqual(files.filter((f) => /secrets\.EC2_/.test(code(f))), []);
  assert.deepEqual(files.filter((f) => /secrets\.DEV_WEB_/.test(code(f))).sort(), ["deploy.yml", "pr-preview.yml"]);
});

test("every copy to the box names one of the door's two places, and never a path of the box's", () => {
  const to = files.flatMap((f) => [...code(f).matchAll(/"\$USER@\$HOST:([^"]*)"/g)].map((m) => `${f} ${m[1]}`)).sort();
  assert.deepEqual(to, ["deploy.yml site/", "pr-preview.yml pr/$PR/"]);
  const asked = files.flatMap((f) => [...code(f).matchAll(/"\$USER@\$HOST" "([^"]*)"/g)].map((m) => m[1])).sort();
  assert.deepEqual(asked, ["remove-preview $PR", "size-preview $PR"]);
});

test("a copy sends plain files only, and never writes in place: a preview shares Dev's own files", () => {
  const copies = files.flatMap((f) => [...code(f).matchAll(/^ *rsync (.*(?:\\\n.*)*)/gm)].map((m) => m[1]));
  assert.equal(copies.length, 2);
  for (const c of copies) { assert.match(c, /^-rt?z --delete /); assert.doesNotMatch(c, /--inplace|--link-dest/); }
});

test("the release lane still has no step that writes to the box", () => {
  const step = code("deploy.yml").split(/^ {6}- /m).filter((s) => s.includes("secrets.DEV_WEB_KEY"));
  assert.equal(step.length, 1);
  assert.match(step[0], /if: .*steps\.lane\.outputs\.channel != 'release'/);
});
