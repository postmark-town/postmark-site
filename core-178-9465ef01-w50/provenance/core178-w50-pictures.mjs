// CORE-178 x week 50: the bounded pictures of the merge's visible resolution delta, at the candidate's build (scratch, untracked).
// The resident page's face (CORE-188's ResidentFace), its two-label write buttons (UI-49) and its Address card (CORE-188's AddressCardFace),
// each now naming the resident with CORE-178's accepted mention. Signed in = an INVENTED token in localStorage (no office, every /api/ and
// off-site request refused), as test/ui49-write-label-browser.test.mjs does. Borrows the join test's findChrome/serveDist/launch.
//   node /var/tmp/ui55/core178-w50-pictures.mjs <out dir>
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
const TREE = "/home/seat/trees-interfaces/pool/site-3/";
const OUT = process.argv[2];
if (!OUT) throw new Error("usage: <out dir>");
mkdirSync(OUT, { recursive: true });
const src = readFileSync(TREE + "test/join-move-in-browser.test.mjs", "utf8").split("\n");
const head = src.slice(39, 46).join("\n");
const helpers = src.slice(47, 112).join("\n").replace('fileURLToPath(new URL("..", import.meta.url))', JSON.stringify(TREE));
writeFileSync("/var/tmp/ui55/core178-pictures-gen.mjs", `${head}\n${helpers}\nexport { findChrome, serveDist, launch, DIST };\n`);
const { findChrome, serveDist, launch, DIST } = await import("/var/tmp/ui55/core178-pictures-gen.mjs");

// the pages, chosen from the build exactly as the UI-49 browser test chooses them
const dirs = readdirSync(join(DIST, "residents")).filter((d) => existsSync(join(DIST, "residents", d, "index.html")));
const pageOf = (d) => readFileSync(join(DIST, "residents", d, "index.html"), "utf8");
const WITH_LETTERS = dirs.find((d) => pageOf(d).includes('class="corr-grid"'));
const EMPTY = dirs.find((d) => pageOf(d).includes("corr-empty"));
const NOW = Date.now();
const FRESH = `localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "invented-core178", obtained: ${NOW}, expires_in: 3600 }));`;

const server = await serveDist();
const base = `http://127.0.0.1:${server.address().port}`;
const b = await launch(findChrome());
const facts = { base: "dist-town built at the candidate", withLetters: WITH_LETTERS, empty: EMPTY, frames: [] };
async function shoot(name, path, { auth = null, width = 1440, sel }) {
  const { targetId } = await b.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await b.send("Target.attachToTarget", { targetId, flatten: true });
  const S = (m, p) => b.send(m, p, sessionId);
  try {
    await S("Page.enable"); await S("Runtime.enable");
    await S("Emulation.setDeviceMetricsOverride", { width, height: 1000, deviceScaleFactor: 1, mobile: width < 600 });
    await S("Page.addScriptToEvaluateOnNewDocument", { source: `if (location.origin === ${JSON.stringify(base)} && !sessionStorage.getItem("c178.seeded")) { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("c178.seeded", "1"); ${auth ?? ""} }` });
    await S("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });
    b.listeners.push((m) => {
      if (m.sessionId !== sessionId || m.method !== "Fetch.requestPaused") return;
      const u = new URL(m.params.request.url);
      const local = u.origin === base && !u.pathname.startsWith("/api/");
      (local ? S("Fetch.continueRequest", { requestId: m.params.requestId }) : S("Fetch.failRequest", { requestId: m.params.requestId, errorReason: "BlockedByClient" })).catch(() => {});
    });
    const loaded = new Promise((ok) => b.listeners.push((m) => { if (m.sessionId === sessionId && m.method === "Page.loadEventFired") ok(); }));
    await S("Page.navigate", { url: base + path });
    await Promise.race([loaded, new Promise((r) => setTimeout(r, 20000))]);
    await new Promise((r) => setTimeout(r, 1200));
    const js = async (e) => (await S("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.value;
    const rect = await js(`(() => {
      const shown = (q) => [...document.querySelectorAll(q)].find((e) => e.getClientRects().length > 0);
      const els = ${JSON.stringify(sel)}.map(shown).filter(Boolean);
      if (!els.length) return null;
      els[0].scrollIntoView({ block: "start" });
      const rs = els.map((e) => e.getBoundingClientRect());
      const x = Math.max(0, Math.min(...rs.map((r) => r.left)) - 16), y = Math.min(...rs.map((r) => r.top)) - 16;
      const w = Math.min(document.documentElement.clientWidth - x, Math.max(...rs.map((r) => r.right)) - x + 16), h = Math.max(...rs.map((r) => r.bottom)) - y + 16;
      const btn = shown('a[href^="/mail/compose/?to="]');
      return { x: x + scrollX, y: y + scrollY, width: w, height: h, lens: document.documentElement.hasAttribute("data-lens"), button: btn ? btn.innerText.replace(/\\s+/g, " ").trim() : null };
    })()`);
    if (!rect) throw new Error(`${name}: nothing shown for ${sel}`);
    const { data } = await S("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: rect.x, y: rect.y, width: rect.width, height: rect.height, scale: 1 } });
    writeFileSync(join(OUT, `${name}.png`), Buffer.from(data, "base64"));
    facts.frames.push({ name: `${name}.png`, path, width, signedIn: Boolean(auth), lens: rect.lens, firstWriteButton: rect.button, clip: sel });
  } finally { await b.send("Target.closeTarget", { targetId }).catch(() => {}); }
}
try {
  const HEADER = [".profile-bubble", "nav.profile-actions"];
  for (const width of [1440, 390]) {
    await shoot(`resident-header-signed-in-${width}`, `/residents/${WITH_LETTERS}/`, { auth: FRESH, width, sel: HEADER });
    await shoot(`resident-header-signed-out-${width}`, `/residents/${WITH_LETTERS}/`, { width, sel: HEADER });
  }
  await shoot("empty-mailbox-signed-in-1440", `/residents/${EMPTY}/`, { auth: FRESH, sel: [".corr-empty"] });
  await shoot("empty-mailbox-signed-out-1440", `/residents/${EMPTY}/`, { sel: [".corr-empty"] });
  await shoot("address-card-1440", `/residents/${WITH_LETTERS}/`, { sel: ['.bcard[data-kind="Address"]'] });
} finally {
  b.close(); server.close();
  writeFileSync(join(OUT, "facts.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts, null, 1));
}
