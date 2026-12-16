// Truey review frames for POS-1669 (site#651), untracked and removed before release. An office that never answers the poll's
// one read (/api/residents/alden is held open, never fulfilled); nothing else is mocked, nothing leaves the preview origin
// (site-prep aborts it), no sign-in, no act. alden: a resident page in this build's committed data (leo-hart is not in it).
const HANDLE = "alden";
const BTN = `[data-fresh-poll="${HANDLE}"]`;
const held = [];

export default async function ({ context, base }) {
  const origin = new URL(base).origin;
  await context.route((u) => u.origin === origin && u.pathname === `/api/residents/${HANDLE}`, (route) => { held.push(route); /* never answered */ });
}

export async function after({ page, size }) {
  await page.waitForSelector(BTN, { timeout: 30000 });
  await page.evaluate(`document.querySelector('${BTN}').scrollIntoView({ block: "center", behavior: "instant" })`);
  // focus is placed on the button programmatically; the press itself is a real key event (CDP Input.dispatchKeyEvent)
  await page.focus(BTN);
  const state = () => page.evaluate(`(() => { const b = document.querySelector('${BTN}'), l = document.querySelector('[data-fresh-line="${HANDLE}"]'), a = document.activeElement;
    return { disabled: b.disabled, line: l && !l.hidden ? l.textContent : null, active: a === b ? "the Poll button" : a === document.body ? "body" : (a ? a.tagName + (a.className ? "." + a.className : "") : null) }; })()`);
  console.log(`[review ${size}] before press: ${JSON.stringify(await state())}`);
  page.on("pageerror", (e) => console.log(`[review ${size}] pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log(`[review ${size}] console.${m.type()}: ${m.text().slice(0, 200)}`); });
  await page.evaluate(`(() => { window.__rv = []; const b = document.querySelector('${BTN}'); new MutationObserver(() => window.__rv.push([Math.round(performance.now()), b.disabled])).observe(b, { attributes: true, attributeFilter: ["disabled"] }); })()`);
  const t0 = Date.now();
  await page.keyboard.press("Enter");
  let last = "";
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(500);
    const s = JSON.stringify(await state());
    if (s !== last) console.log(`[review ${size}] ${((Date.now() - t0) / 1000).toFixed(1)} s after Enter: ${s} · held requests ${held.length}`);
    last = s;
    if (i >= 19 && !JSON.parse(s).disabled) break;
  }
  console.log(`[review ${size}] disabled toggles (page ms): ${JSON.stringify(await page.evaluate("window.__rv"))} · visibility ${await page.evaluate("document.visibilityState")}`);
}
