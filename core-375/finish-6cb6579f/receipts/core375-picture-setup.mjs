// core375-picture-setup.mjs — CORE-375's picture scenes for `site-prep shots --setup` (untracked: a method file, never committed).
//
// It frames, on each surface, the sentence CORE-375 changes (or the card it adds), with its disclosure opened the way a reader opens it:
//   /docs/stamps/  the FAQ "Who decides the dials?" opened by a click on its summary, the answer brought to the middle of the window;
//   /docs/numbers/ the ρ dial's paragraph ("… constitutional ceiling …") brought to the middle (the build's economy.json decides which branch it
//                  says; the numbers pictures come from a build whose economy.json was set below the ceiling, labelled in the index);
//   /fund/<pot>/   "the fine print" opened by a click on its summary, its last bullet (the cap) brought to the middle;
//   /docs/         the guide cards brought to the middle; and, when the NOMOS card is there, reached with the keyboard (Tab, from the top),
//                  so the frame shows its focus ring, and its href read from the page.
//   /docs/stamps/  (bare; the finish) the dials note under the stamps gauges ("… needs no edit …") brought to the middle.
// No sign-in, no fixture, no office: every request off the preview's origin is aborted by site-prep. What each scene found is logged.

export async function after({ page, path, size }) {
  const log = (o) => console.log(`core375 scene ${path} at ${size}: ${JSON.stringify(o)}`);
  if (path === "/docs/stamps/") {
    // (the finish) the dials note under the stamps gauges, brought to the middle of the window
    const p = page.locator("p.m-note", { hasText: "needs no edit" }).first();
    await p.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    log({ note: (await p.innerText()).replace(/\s+/g, " ").trim(), visible: await p.isVisible() });
  } else if (path.startsWith("/docs/stamps/")) {
    const s = page.locator("details.s-faq > summary", { hasText: "Who decides the dials?" });
    await s.scrollIntoViewIfNeeded();
    await s.click();
    const p = page.locator("details.s-faq[open] > summary", { hasText: "Who decides the dials?" }).locator("xpath=following-sibling::p[1]");
    await p.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    log({ open: await page.locator("details.s-faq[open]").count(), answer: (await p.innerText()).replace(/\s+/g, " ").trim() });
  } else if (path.startsWith("/docs/numbers/")) {
    const p = page.locator("p", { hasText: "constitutional ceiling" }).first();
    await p.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    log({ line: (await p.innerText()).replace(/\s+/g, " ").trim() });
  } else if (path.startsWith("/fund/")) {
    const s = page.locator("details.f-fine-fold > summary");
    await s.scrollIntoViewIfNeeded();
    await s.click();
    const li = page.locator("details.f-fine-fold[open] li", { hasText: "Stamps minted to a giver" });
    await li.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    log({ open: await page.locator("details.f-fine-fold[open]").count(), cap: (await li.innerText()).replace(/\s+/g, " ").trim() });
  } else if (path === "/docs/") {
    const nomos = page.locator('li[data-guide="nomos"] a.dx-card');
    if (await nomos.count()) {
      let presses = 0;
      for (; presses < 80; presses++) {
        await page.keyboard.press("Tab");
        if (await nomos.evaluate((a) => document.activeElement === a)) break;
      }
      const reached = await nomos.evaluate((a) => document.activeElement === a);
      await nomos.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
      const box = await nomos.boundingBox();
      log({ card: (await nomos.innerText()).replace(/\s+/g, " ").trim(), href: await nomos.getAttribute("href"), target: await nomos.getAttribute("target"),
        keyboard: reached ? `focused after ${presses + 1} Tab presses` : "NOT reached in 80 presses", box });
    } else {
      const list = page.locator("ul.dx-guides");
      await list.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
      log({ card: null, guides: await page.locator("ul.dx-guides > li").count() });
    }
  }
}
