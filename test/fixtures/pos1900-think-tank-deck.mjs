// pos1900-think-tank-deck.mjs — the setup for POS-1900's pictures: the Think Tank's "?" deck on the town page, one slide per picture. Run as
// `site-prep shots <dir> '/town/?slide=1' '/town/?slide=2' '/town/?slide=3' '/town/?slide=4' --tree <tree>
// --setup test/fixtures/pos1900-think-tank-deck.mjs`. The page ignores the query; it only names the slide this setup opens. The page is the
// anonymous one, so nothing is mocked and nothing is signed in. The deck is opened the way a reader opens it: a click on the Think Tank's
// building, then on its "?", then "next →" until the slide is showing. Each picture prints one receipt line, `POS1900-RECEIPT {...}`, to site-prep's output.

export async function after({ page, path, size }) {
  const want = Number(new URL(path, "http://x").searchParams.get("slide") || "1");
  // the Think Tank's building in the quarter shows its panel, and the panel's "?" opens the deck
  await page.click('.cq-b[data-lane="ideas"]');
  await page.click("#ask-ideas");
  const deck = page.locator("#tut-ideas");
  await deck.waitFor({ state: "visible", timeout: 15000 });
  for (let i = 1; i < want; i++) await deck.locator(".c-tut-next").click();
  await page.waitForTimeout(300);
  const shown = await page.evaluate(() => {
    const d = document.querySelector("#tut-ideas"), s = d?.querySelector(".c-tut-slide:not([hidden])");
    const code = s?.querySelector(".c-tut-call"), box = d?.getBoundingClientRect();
    return {
      open: !!d?.open,
      slide: s ? Number(s.dataset.slide) + 1 : null,
      step: s?.querySelector(".c-tut-step")?.textContent.replace(/\s+/g, " ").trim() ?? null,
      // a call is all there when its box shows every line it has: nothing cut off sideways or downward
      callWhole: code ? code.scrollWidth <= code.clientWidth && code.scrollHeight <= code.clientHeight + 1 : null,
      dialogInView: box ? box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight : null,
      sideways: document.documentElement.scrollWidth > innerWidth,
    };
  });
  console.log(`POS1900-RECEIPT ${JSON.stringify({ size, want, ...shown })}`);
}
