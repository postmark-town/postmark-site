// chrome-launch.test.mjs: POS-1526, the shared Chrome launcher (test/helpers/chrome.mjs) cleans up on every way a launch can fail.
//
// LAW (POS-1526, the ask): "Make the launcher clean up on every exit path … on the timeout, kill the child and close its pipes before
// rejecting." Its falsifier: "a launch that never prints its DevTools url must leave no live child and let the process exit."
//
// Before this, auth-flow-browser's launcher rejected its 20 s timeout and left the detached Chrome and its piped stderr alive, so the test
// process never exited and Site #593's built-pages job hung for about three hours on 10 December (CORE-144 was the same class, fixed for
// conversations-circles only). Each case here runs a launch in a process of its own, against a node stand-in for Chrome, and asserts that
// the process EXITS on its own within a bound: that is the property CI depends on, read directly rather than through a count of handles.
// No Chrome is needed, so this runs everywhere (Linux CI, the Windows box) and never skips.

import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const HELPER = pathToFileURL(join(import.meta.dirname, "helpers", "chrome.mjs")).href;

// The stand-in "Chrome": does what its mode says, and never prints a DevTools url unless told to. It ends on its own after 120 s, so a
// failed run leaves nothing for long.
const STAND_IN = `const mode = process.env.STAND_IN_MODE;
if (mode === "exits") process.exit(3);
if (mode === "refuses") process.stderr.write("DevTools listening on ws://127.0.0.1:" + process.env.STAND_IN_PORT + "/devtools/browser/stand-in\\n");
setTimeout(() => process.exit(0), 120_000);
`;

// The driver: one launch, its rejection and the pid of every child it spawned printed as JSON, and then nothing: if the launch left a child
// or a pipe behind, this process cannot exit. The pid is read at the spawn itself, so the check doesn't depend on how soon the stand-in runs
// on a busy machine (a stand-in killed before its first line is still a child that must be gone).
const DRIVER = `import cp from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
const spawned = [];
const real = cp.spawn;
cp.spawn = function (...a) { const c = real.apply(this, a); spawned.push(c.pid); return c; };
syncBuiltinESMExports();
const { launch } = await import(${JSON.stringify(HELPER)});
let outcome;
try { await launch([process.execPath, process.env.STAND_IN_FILE], { startMs: Number(process.env.START_MS) }); outcome = { launched: true }; }
catch (e) { outcome = { error: e.message }; }
console.log(JSON.stringify({ ...outcome, spawned }));
`;

const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => ok(port)); }); });

/** Run one launch in its own process against the stand-in in `mode`; resolve with how (and whether) that process ended within `boundMs`. */
async function failedLaunch(mode, { startMs = 20_000, boundMs = 30_000, port = 0 } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "pos1526-launch-"));
  const files = { standIn: join(dir, "stand-in-chrome.mjs"), driver: join(dir, "driver.mjs") };
  writeFileSync(files.standIn, STAND_IN);
  writeFileSync(files.driver, DRIVER);
  const env = { ...process.env, STAND_IN_FILE: files.standIn, STAND_IN_MODE: mode, STAND_IN_PORT: String(port), START_MS: String(startMs) };
  const driver = spawn(process.execPath, [files.driver], { env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  let out = "", err = "";
  driver.stdout.on("data", (d) => { out += d; });
  driver.stderr.on("data", (d) => { err += d; });
  const started = Date.now();
  const ended = await new Promise((ok) => {
    const t = setTimeout(() => ok(null), boundMs);
    driver.on("close", (code, signal) => { clearTimeout(t); ok({ code, signal }); });
  });
  const ms = Date.now() - started;
  let report = null;
  try { report = JSON.parse(out.trim().split("\n").at(-1)); } catch { /* the driver printed nothing readable */ }
  const live = (report?.spawned ?? []).filter(alive);
  // Only reached with something left running when the launch failed to clean up: stop what this test itself started, and say so.
  if (!ended) { try { driver.kill("SIGKILL"); } catch { /* gone */ } }
  for (const pid of live) { try { process.kill(pid, "SIGKILL"); } catch { /* gone */ } }
  try { rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch { /* left in the temp dir */ }
  return { ended, ms, report, live, err: err.trim() };
}

function assertCleanFailure(r, error, why) {
  assert.ok(r.report, `${why}: the driver reported nothing (stderr: ${r.err})`);
  assert.equal(r.report.spawned.length, 1, `${why}: the launch spawned one browser`);
  assert.ok(r.ended, `${why}: the process holding the failed launch did NOT exit within the bound (${r.ms} ms); the launch left its browser or its pipe behind (${r.live.length ? `browser ${r.live.join(", ")} still alive` : "no browser alive"})`);
  assert.equal(r.ended.code, 0, `${why}: the driver did not exit cleanly (stderr: ${r.err})`);
  assert.equal(r.report.error, error, `${why}: the launch's real error, unchanged`);
  assert.deepEqual(r.live, [], `${why}: the spawned browser (${r.report.spawned.join(", ")}) is still alive after the failed launch`);
}

test("POS-1526: a launch that never prints its DevTools url rejects with that error, leaves no live child, and lets the process exit", async () => {
  const r = await failedLaunch("silent", { startMs: 1_000 });
  assertCleanFailure(r, "no DevTools url within 1 s", "the start timeout");
});

test("POS-1526: a browser that exits before its DevTools url rejects with its exit code, and the process exits", async () => {
  const r = await failedLaunch("exits");
  assertCleanFailure(r, "the browser exited early (3)", "an early exit");
});

test("POS-1526: a DevTools url whose socket refuses the connection rejects, kills the browser that printed it, and the process exits", async () => {
  const port = await freePort();
  const r = await failedLaunch("refuses", { port });
  assertCleanFailure(r, `the DevTools socket did not open: it refused the connection (ws://127.0.0.1:${port}/devtools/browser/stand-in)`, "a refused socket");
});
