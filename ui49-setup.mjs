// ui49-setup.mjs: site-prep `shots --setup` module for UI-49's before/after pictures, the same module on both sides (main 78130359, the fix).
//
// Two staged states, by the path's query, and nothing else:
//   ?signed    an INVENTED sign-in in this browser's own storage (the token is the string "invented-ui49-camera"), which the layout's first
//              paint reads; site-prep aborts every off-origin request and /api/ answers nothing here, so no office ever sees it and the
//              signed-in state stands ungreeted. No handles are stored: the corner says "signed in", the lens is "signed-in".
//   ?noscript  the compose desk as a browser WITHOUT JavaScript draws it: the page's own HTML with its <script> elements taken out and its
//              <noscript> unwrapped (the content a no-script browser renders), its stylesheets unchanged. Playwright cannot turn scripts off
//              in a context site-prep has already made, so this is the supported route-staging of that real branch, not a mockup.
// After goto: every picture is waited for, and the page's facts are logged (UI49-FACTS): the lens, each named write control's shown words,
// how many captions are drawn, and pictures shown/loaded.

export default async function setup({ context, path, base }) {
  const u = new URL(path, base);
  if (u.searchParams.has("signed")) {
    await context.addInitScript(() => {
      localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "invented-ui49-camera", obtained: Date.now(), expires_in: 3600 }));
    });
  }
  if (u.searchParams.has("noscript")) {
    await context.route((url) => url.origin === u.origin && url.pathname === u.pathname, async (route) => {
      if (route.request().resourceType() !== "document") return route.fallback();
      const res = await route.fetch();
      const html = (await res.text()).replace(/<script\b[\s\S]*?<\/script>/g, "").replace(/<noscript>([\s\S]*?)<\/noscript>/g, "$1");
      return route.fulfill({ response: res, body: html, headers: { ...res.headers(), "content-type": "text/html; charset=utf-8" } });
    });
  }
}

export async function after({ page, path, size }) {
  // THE CHANGED AREA IN FRAME (Facet's train brief: whole frames showing it, not a phone viewport that ends above it): the drawn control or
  // caption host each page changes is scrolled to the frame's middle before site-prep takes the viewport frame (its -full frame is the whole page)
  await page.evaluate(() => {
    const drawn = (sel) => [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length);
    const target = drawn(".corr-empty") ?? drawn(".profile-actions") ?? drawn(".fr-gate-note") ?? drawn(".mail-compose-cta") ?? drawn(".desk-card.gate");
    if (target) { document.documentElement.style.scrollBehavior = "auto"; target.scrollIntoView({ block: "center", behavior: "instant" }); }
  });
  await page.evaluate(async () => {
    const imgs = [...document.images].filter((i) => i.getClientRects().length);
    await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((ok) => { i.addEventListener("load", ok, { once: true }); i.addEventListener("error", ok, { once: true }); setTimeout(ok, 5000); }))));
  });
  const facts = await page.evaluate(() => {
    // a household's page draws every resident's card and shows the active one: read the DRAWN control
    const shownText = (sel) => { const e = [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length); return e ? e.innerText.replace(/\s+/g, " ").trim() : null; };
    const imgs = [...document.images].filter((i) => i.getClientRects().length);
    return {
      lens: document.documentElement.getAttribute("data-lens"),
      actionRow: shownText('.profile-actions a[href^="/mail/compose/?to="]'),
      emptyMailbox: shownText('.corr-empty a[href^="/mail/compose/?to="]'),
      rail: shownText(".rail-write"),
      captions: [...document.querySelectorAll("[data-write-gate-note], .write-gate-note")].filter((e) => e.getClientRects().length).length,
      pictures: { shown: imgs.length, loaded: imgs.filter((i) => i.complete && i.naturalWidth > 0).length },
      sideways: document.documentElement.scrollWidth > innerWidth,
    };
  });
  console.log(`UI49-FACTS ${JSON.stringify({ path, size, ...facts })}`);
}
