// UI-63 before/after proof kit (untracked, /var/tmp): a scratch copy of the tree's test/join-move-in-browser.test.mjs that also takes PICTURES.
//   node make.mjs <tree>      writes ./proof.test.mjs, reading the tree's CURRENT test file (its office-shaped fixture office: the founding acts offered
//                             in `next`, never listed; begin's answer wrapped), with:
//     · ROOT set to the tree, so it serves that tree's dist-town (a before build or an after build: the PAGE is what changes, the office replies don't);
//     · every page opened at PROOF_WIDTH (390 phone, 1440 desktop), phones at 844 tall;
//     · a picture and the page's state at the two moments UI-63 touches, and at any wait that times out (the before build's failures):
//         "step 1" (test 593, signed in as a visitor: the declaration's first step, or the no-form card)
//         "the co-sign screen" (test 335, J5: the co-sign prompt, or the "no co-sign link" error)
//     saved to $PROOF_OUT/<label>-<width>.png and .json.
import fs from "node:fs";
const tree = process.argv[2];
let s = fs.readFileSync(`${tree}/test/join-move-in-browser.test.mjs`, "utf8");
const swap = (a, b, all = false) => { if (!s.includes(a)) throw new Error("anchor: " + a.slice(0, 70)); s = all ? s.split(a).join(b) : s.replace(a, b); };
swap(`const ROOT = fileURLToPath(new URL("..", import.meta.url));`, `const ROOT = ${JSON.stringify(tree + "/")};`);
swap(`{ width: 1440,`, `{ width: W, height: W < 600 ? 844 : 900,`, true);
swap(`  const until = async (expr, what, ms = 15000) => {
    const t0 = Date.now();
    for (;;) {
      try { if (await js(expr)) return; } catch { /* not yet */ }
      if (Date.now() - t0 > ms) {`, `  const shot = async (label) => {
    const out = process.env.PROOF_OUT; if (!out) return;
    const name = label.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() + "-" + W;
    try {
      const facts = await js(\`JSON.stringify({ label: \${JSON.stringify(label)}, width: innerWidth, hash: location.hash, sideways: document.documentElement.scrollWidth > innerWidth + 1,
        gates: [...document.querySelectorAll("[data-gate-signedout],[data-gate-asking],[data-gate-act],[data-gate-noact],[data-gate-doorshut],[data-gate-reply],[data-gate-in],[data-gate-cosign]")].filter((e) => !e.hidden).map((e) => [...e.attributes].find((a) => a.name.startsWith("data-gate"))?.name),
        noact: document.querySelector("[data-gate-noact]")?.hidden === false ? document.querySelector("[data-gate-noact]").innerText.trim() : null,
        error: document.querySelector("[data-form-error]")?.hidden ? null : (document.querySelector("[data-form-error]")?.innerText.trim() || null),
        step: [...document.querySelectorAll("[data-step]")].filter((e) => !e.hidden).map((e) => e.dataset.step),
        cosign: document.querySelector("[data-gate-cosign]")?.hidden === false ? { handle: document.querySelector("[data-cosign-handle]")?.textContent, link: document.querySelector("[data-cosign-link]")?.getAttribute("href") } : null })\`);
      fs.writeFileSync(\`\${out}/\${name}.json\`, facts);
      await S("Page.bringToFront").catch(() => {});
      const { data } = await S("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
      fs.writeFileSync(\`\${out}/\${name}.png\`, Buffer.from(data, "base64"));
    } catch (e) { fs.writeFileSync(\`\${out}/\${name}.err.txt\`, String(e)); }
  };
  const PROOF_AT = /^step 1$|^the co-sign screen$|^the (unreachable|signin|defect) state$/;
  // the co-sign screen on a phone: its top viewport stops above the office's handle and the raw link, so a second picture is taken with them in view
  const shotLow = async (label) => {
    await js(\`(() => { const e = document.querySelector("[data-cosign-url]") || document.querySelector("[data-cosign-handle]"); if (e) e.scrollIntoView({ block: "center" }); return true; })()\`);
    await new Promise((r) => setTimeout(r, 300));
    await shot(label + " handle and link");
    await js("(() => { window.scrollTo(0, 0); return true; })()");
  };
  const until = async (expr, what, ms = 15000) => {
    const t0 = Date.now();
    for (;;) {
      try { if (await js(expr)) { if (PROOF_AT.test(what)) { await shot(what); if (what === "the co-sign screen") await shotLow(what); } return; } } catch { /* not yet */ }
      if (Date.now() - t0 > ms) {
        await shot("timed out waiting for " + what);`);
s = `import fs from "node:fs";\nconst W = Number(process.env.PROOF_WIDTH || 1440);\n` + s;
fs.writeFileSync(new URL("./proof.test.mjs", import.meta.url), s);
console.log("ok");
