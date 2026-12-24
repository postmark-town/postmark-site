// core-352-world-host-setup.mjs — a `site-prep shots --setup` module for CORE-352: the Site's own /world/ host, as a signed-out visitor
// sees it, before and after the postmark-world pin moves to the Project's World head.
//
// ONE BUILD, TWO WORLDS. The pin changes only the World package's files the build serves under /world-engine/** (the host page embeds
// the package's spectator/index.html, which is byte-identical at both commits). So both runs serve the same built site:
//   CORE352_MODE=after   the build as it is (the package the lock installed);
//   CORE352_MODE=before  every /world-engine/spectator/*.mjs and /world-engine/tools/*.mjs answered from the earlier pin's commit, read
//                        with `git show <sha>:<path>` from a World pool tree (CORE352_WORLD_TREE, CORE352_BEFORE_SHA); a file that
//                        commit doesn't have answers 404, as its build would.
// ONE INPUT. The World page's two reads, /api/world/state and /api/world/skeleton, are answered from one saved copy of the live public
// reads (CORE352_INPUT: state.json, skeleton.json, and state.as-of), the same bytes for every sample. Nothing is signed in, no resident
// acts, and no fixture is labelled as a live household; every other request is the preview's own or is aborted by site-prep.
// THE TIMING is the World's own audit definition (postmark-world tools/perf/world-page-audit.mjs § map_shown_ms): the first moment
// svg#map-svg exists and at least one drawn mark (#wv-overlay [data-id]) is in it, on the page's clock. One line per shot size is
// appended to CORE352_OUT/timing.jsonl. Programmatic: no pointer, touch or key input is given.

import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

// Nothing runs on import: `node --test` loads every module under test/, this one included, and finds no test in it. The settings and
// the saved reads are read when site-prep calls a hook.
const env = (k) => { const v = process.env[k]; if (!v) throw new Error(`core-352 setup: ${k} is not set`); return v; };
const JSON_TYPE = "application/json; charset=utf-8";
let held = null;
function settings() {
  if (held) return held;
  const MODE = env("CORE352_MODE");
  if (MODE !== "before" && MODE !== "after") throw new Error(`core-352 setup: CORE352_MODE is "${MODE}", not before or after`);
  const INPUT = env("CORE352_INPUT");
  held = {
    MODE,
    STATE: readFileSync(join(INPUT, "state.json")),
    SKELETON: readFileSync(join(INPUT, "skeleton.json")),
    AS_OF: existsSync(join(INPUT, "state.as-of")) ? readFileSync(join(INPUT, "state.as-of"), "utf8").trim() : "",
  };
  return held;
}

function earlierWorldFile(pathname) {
  const rel = pathname.replace(/^\/world-engine\//, "");
  try { return execFileSync("git", ["-C", env("CORE352_WORLD_TREE"), "show", `${env("CORE352_BEFORE_SHA")}:${rel}`], { maxBuffer: 64 * 1024 * 1024 }); }
  catch { return null; }
}

export default async function setup({ page, context }) {
  const { MODE, STATE, SKELETON, AS_OF } = settings();
  await page.route((url) => url.pathname === "/api/world/state", (route) =>
    route.fulfill({ status: 200, contentType: JSON_TYPE, headers: AS_OF ? { "x-postmark-as-of": AS_OF } : {}, body: STATE }));
  await page.route((url) => url.pathname === "/api/world/skeleton", (route) => route.fulfill({ status: 200, contentType: JSON_TYPE, body: SKELETON }));
  if (MODE === "before") {
    await page.route((url) => /^\/world-engine\/(spectator|tools)\/[^/]+\.mjs$/.test(url.pathname), (route) => {
      const body = earlierWorldFile(new URL(route.request().url()).pathname);
      return body ? route.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body }) : route.fulfill({ status: 404, body: "" });
    });
  }
  await context.addInitScript(() => {
    const W = (globalThis.__core352 = { mapShownAt: null });
    const look = () => {
      if (W.mapShownAt === null && document.querySelector("svg#map-svg") && document.querySelector("#wv-overlay [data-id]")) W.mapShownAt = performance.now();
      if (W.mapShownAt === null) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
}

export async function after({ page, size }) {
  const { MODE, STATE, AS_OF } = settings();
  await page.waitForFunction(() => globalThis.__core352?.mapShownAt != null, null, { timeout: 120_000 });
  const read = await page.evaluate(() => ({
    map_shown_ms: Math.round(globalThis.__core352.mapShownAt),
    dom_content_loaded_ms: Math.round(performance.getEntriesByType("navigation")[0]?.domContentLoadedEventEnd ?? -1),
    marks_drawn: document.querySelectorAll("#wv-overlay [data-id]").length,
  }));
  // which viewer this page ran, read after the timing: the served file's sha-256, and whether the module the page loaded is the
  // owner-aware one (CORE-351's portfolioIdSets)
  const viewer = await page.evaluate(async () => {
    const bytes = await (await fetch("/world-engine/spectator/viewer.mjs")).arrayBuffer();
    const sha = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
    const mod = await import("/world-engine/spectator/viewer.mjs");
    return { viewer_sha256: sha, owner_aware: typeof mod.portfolioIdSets === "function" };
  });
  const tag = typeof size === "object" && size ? size.tag ?? JSON.stringify(size.viewport ?? size) : String(size);
  appendFileSync(join(env("CORE352_OUT"), "timing.jsonl"), JSON.stringify({ mode: MODE, size: tag, ...read, ...viewer, state_bytes: STATE.length, as_of: AS_OF || null, at: new Date().toISOString() }) + "\n");
  // then, for the picture only: the first visit's tour is put away as the World's own page test does (a programmatic click on its skip)
  await page.evaluate(() => { const el = document.querySelector(".wv-tour-skip"); if (el && el.offsetParent) el.click(); });
}
