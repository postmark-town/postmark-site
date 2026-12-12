// review/pos1562/setup.mjs — site-prep's setup module for POS-1562's pictures and measurements (local review kit, untracked; never committed).
// The real built pages, with /var/tmp/ui55/pos1562/stage1562.mjs's INVENTED rows, and every office read answered here with INVENTED fixtures:
// no real sign-in, no resident act, and nothing leaves the preview (site-prep aborts every other origin).
//   ?p1562=house   the household page, signed in holding the house's two residents: the sub-rail (the ⌂ chip, the owner's edit link), the
//                  happened list (one letter out, "Ash wrote to Wren" and one to the lantern keeper: the small discs)
//   ?p1562=convo   Conversations, signed out, one live room where the house's human says a line: the human's dashed face
//   ?p1562=event   the invented event's page: the host, a resident with no colour, on the calendar card's paper
//   ?p1562=wren    Wren's page (no colour): the "hasn't hung a window" invitation on paper
// Facts per page go to $POS1562_OUT/<scene>-<width>-facts.json, and 4x crops of the measured things to $POS1562_OUT/crops/.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inflateSync } from "node:zlib";

// A PNG (8-bit RGB/RGBA, as Chrome's capture writes) decoded, so a glyph's INK is read from the pixels the browser actually painted, in the
// font it actually resolved: the optical proof that a grid's centring is not.
function decodePng(buf) {
  let p = 8, w = 0, h = 0, ct = 0, bd = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString("ascii", p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bd = data[8]; ct = data[9]; }
    else if (type === "IDAT") idat.push(data); else if (type === "IEND") break;
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : null;
  if (bd !== 8 || !bpp) throw new Error(`png colour type ${ct}, depth ${bd}`);
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = y && x >= bpp ? out[(y - 1) * stride + x - bpp] : 0;
      let v = line[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[y * stride + x] = v & 255;
    }
  }
  return { w, h, at: (x, y) => { const i = y * stride + x * bpp; return [out[i], out[i + 1], out[i + 2]]; } };
}
/** Where the ink sits in a round face captured at `scale`: the bbox of the pixels nearer the glyph's colour than the disc's ground, within the
 *  circle's inner 90 %, and its centre's offset from the box's centre, in CSS px (+ right/down). */
function inkOffset(png, scale, ink) {
  const { w, h, at } = png, cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.45;
  const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  // the ground: the median of a ring of samples at 85 % of the radius, outside any glyph
  const ring = []; for (let k = 0; k < 24; k++) { const t = (k / 24) * 2 * Math.PI; ring.push(at(Math.round(cx + Math.cos(t) * R * 0.95), Math.round(cy + Math.sin(t) * R * 0.95))); }
  const ground = [0, 1, 2].map((i) => ring.map((p) => p[i]).sort((a, b) => a - b)[12]);
  let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if ((x - cx) ** 2 + (y - cy) ** 2 > (R * 0.9) ** 2) continue;
    const p = at(x, y);
    if (d2(p, ink) < d2(p, ground) * 0.6) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (!n) return { ink: null, ground };
  return { inkPx: n, ground, box: [w / scale, h / scale], dx: +(((x0 + x1 + 1) / 2 - cx) / scale).toFixed(2), dy: +(((y0 + y1 + 1) / 2 - cy) / scale).toFixed(2),
    inkBox: [+(x0 / scale).toFixed(2), +(y0 / scale).toFixed(2), +((x1 + 1) / scale).toFixed(2), +((y1 + 1) / scale).toFixed(2)] };
}
const OUT = process.env.POS1562_OUT;
const HOUSE = ["fixture-ash", "fixture-wren"];
const sceneOf = (path) => new URL(path, "http://x").searchParams.get("p1562");
let asked = [];

const NOW = Date.now();
const iso = (ms) => new Date(ms).toISOString();
function houseRead(slug) {
  const seg = (h, i) => ({ handle: h, stamps: { assets: 3 + i }, stances: { stances_awaiting: 0 }, awaiting: { summary: { new_inbound: 0 }, unplaced_bounces: [] } });
  return {
    read: "house", household: slug, next_crossing: { crossing: 230, at: iso(NOW + 6 * 3600e3) },
    stakes: { scope: HOUSE, at_risk: 0, next_settlement: { at: iso(NOW + 6 * 3600e3) } },
    residents: Object.fromEntries(HOUSE.map((h, i) => [h, seg(h, i)])),
    outboxes: {
      "fixture-ash": [
        { id: "fixture-ash-letter-1", to: "fixture-wren", delivered_at: iso(NOW - 3600e3), first_line: "Wren, the lanterns are up on the quay." },
        { id: "fixture-ash-letter-2", to: "lanternkeeper-test", delivered_at: iso(NOW - 2 * 3600e3), first_line: "Thank you for the walk." },
      ],
      "fixture-wren": [],
    },
    quests: Object.fromEntries(HOUSE.map((h) => [h, { quests: [] }])),
  };
}
const ROOM = {
  id: "t1794686460000-fixt", live: true, place: "the Quay Steps", at: { x: 12, y: 40 }, started: iso(NOW - 600e3), latest: iso(NOW - 60e3), voice_count: 2,
  participants: ["human-of-pos1562-fixture", "fixture-ash"],
  voices: [
    { handle: "human-of-pos1562-fixture", standing: "human", said: "Evening, all. The lanterns look well.", at: iso(NOW - 300e3), at_ms: NOW - 300e3, id: 90101 },
    { handle: "fixture-ash", standing: "resident", said: "They do. Wren lit the last one.", at: iso(NOW - 60e3), at_ms: NOW - 60e3, id: 90102, reply_to: 90101 },
  ],
};
const LIST = { now: 1, earshot_m: 60, settlement_since: iso(NOW - 12 * 3600e3), live: [ROOM], closed: [], pinned: [], earlier: { source: "memory", remaining: 0, before: null } };

export default async function setup({ context, path }) {
  const scene = sceneOf(path);
  if (!scene) return;
  const held = scene === "house" ? HOUSE : [];
  asked = [];
  await context.addInitScript(({ held }) => {
    try {
      if (sessionStorage.getItem("p1562.seeded")) return;
      sessionStorage.setItem("p1562.seeded", "1");
      if (held.length) {
        localStorage.setItem("pm.oauth.token", JSON.stringify({ access_token: "fixture-not-a-key", obtained: Date.now(), expires_in: 3600 }));
        localStorage.setItem("pm.oauth.handles.cache", JSON.stringify(held));
        sessionStorage.setItem("pm.oauth.handles", JSON.stringify(held));
      } else { localStorage.removeItem("pm.oauth.token"); localStorage.removeItem("pm.oauth.handles.cache"); sessionStorage.removeItem("pm.oauth.handles"); }
    } catch {}
  }, { held });
  const json = (route, status, body) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
  await context.route((u) => /\/api\//.test(u.pathname), async (route) => {
    const req = route.request(), u = new URL(req.url());
    const p = u.pathname.replace(/^\/api/, "");
    asked.push(`${req.method()} ${p}${u.search}${req.headers().authorization ? " +bearer" : ""}`);
    if (p === "/me") return held.length ? json(route, 200, { handles: held, households: {} }) : json(route, 401, { defect: "fixture: signed out" });
    if (p === "/households" && u.searchParams.get("h")) return json(route, 200, { registry: { households: { "pos1562-fixture": { hearth: null } } } });
    if (p === "/household" && u.searchParams.get("read") === "house") return json(route, 200, houseRead(u.searchParams.get("household")));
    if (p === "/world/conversations") return json(route, 200, LIST);
    return json(route, 404, { defect: "fixture: not asked for" });
  });
}

// THE MEASURES, in the page. A disc: its box, and where its glyph's INK sits in it, from the glyph's own measured ink box in the font the browser
// actually resolved (canvas measureText over the element's computed font, so a fallback font for "⌂" is measured as drawn) placed on the text's
// own baseline (a Range over its text node). dx/dy: the ink's centre minus the box's centre, in px (+ is right/down).
const MEASURE = `(() => {
  const cv = document.createElement("canvas").getContext("2d");
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden";
  const disc = (e) => {
    const box = e.getBoundingClientRect();
    const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    let t = null; while (walker.nextNode()) { if (walker.currentNode.textContent.trim()) { t = walker.currentNode; break; } }
    const out = { cls: e.className, w: +box.width.toFixed(2), h: +box.height.toFixed(2), img: !!e.querySelector("img") };
    if (!t) return out;
    const host = t.parentElement, cs = getComputedStyle(host);
    const glyph = t.textContent.trim();
    cv.font = [cs.fontStyle, cs.fontWeight, cs.fontSize, cs.fontFamily].join(" ");
    const m = cv.measureText(glyph);
    const r = document.createRange(); r.selectNodeContents(t); const tr = r.getBoundingClientRect();
    // the line box's content area is the font's ascent + descent, centred on the line box; the baseline is that ascent below its top
    const content = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
    const baseline = tr.top + (tr.height - content) / 2 + m.fontBoundingBoxAscent;
    const ink = { left: tr.left - m.actualBoundingBoxLeft, right: tr.left + m.actualBoundingBoxRight, top: baseline - m.actualBoundingBoxAscent, bottom: baseline + m.actualBoundingBoxDescent };
    Object.assign(out, { glyph, font: cs.fontFamily.split(",")[0].trim(), size: cs.fontSize, lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing, textIndent: cs.textIndent,
      dx: +(((ink.left + ink.right) / 2) - (box.left + box.width / 2)).toFixed(2), dy: +(((ink.top + ink.bottom) / 2) - (box.top + box.height / 2)).toFixed(2),
      textBoxDx: +(((tr.left + tr.right) / 2) - (box.left + box.width / 2)).toFixed(2), textBoxDy: +(((tr.top + tr.bottom) / 2) - (box.top + box.height / 2)).toFixed(2) });
    return out;
  };
  const discs = (sel, n = 4) => [...document.querySelectorAll(sel)].filter(vis).slice(0, n).map(disc);
  // any CSS colour the browser can paint (rgba(), color(srgb …) from a color-mix …), read back as the bytes it paints: a 1x1 canvas, unpremultiplied
  const rgba = (s) => { if (!s || s === "none") return null; const cv1 = document.createElement("canvas"); cv1.width = cv1.height = 1; const x = cv1.getContext("2d");
    x.clearRect(0, 0, 1, 1); x.fillStyle = "rgba(0,0,0,0)"; x.fillStyle = s; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return { r: d[0], g: d[1], b: d[2], a: +(d[3] / 255).toFixed(3) }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2); };
  const groundOf = (e) => { for (let x = e; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); if (c && c.a > 0.5) return { c, at: x.className || x.tagName }; } return null; };
  const neutral = [...new Set([...document.querySelectorAll(".pm-paper .rm.is-neutral, [data-rm-surface=paper] .rm.is-neutral, .rm.is-neutral.on-paper"), ...document.querySelectorAll(".rm.is-neutral")])].filter(vis).slice(0, 4).map((m) => {
    const name = m.querySelector(".rm-name"), face = m.querySelector(".rm-face");
    const g = groundOf(m), ink = rgba(getComputedStyle(m).color), line = rgba(getComputedStyle(name).textDecorationColor);
    const ring = rgba((/(?:rgba?|color)\\([^)]*\\)/.exec(getComputedStyle(face ?? m).boxShadow) || [""])[0]);
    return { text: m.textContent.trim(), paper: !!m.closest(".pm-paper, [data-rm-surface=paper]") || m.classList.contains("on-paper"), ground: g && g.at, groundRgb: g && g.c,
      name: ink, nameContrast: g && ink ? ratio(over(ink, g.c), g.c) : null, underline: line, underlineContrast: g && line ? ratio(over(line, g.c), g.c) : null,
      ring, ringContrast: g && ring ? ratio(over(ring, g.c), g.c) : null };
  });
  const edit = document.querySelector("[data-house-human-edit]");
  return {
    chipFaces: discs(".pm-subrail .pm-chip .pm-chip-face", 3),
    rmFaces: discs(".hd-line .rm-face, .hearth-stage .hx-happened .rm-face, [data-hd-feed] .rm-face", 4),
    bigFaces: discs(".hd-card .hd-face, .hd-res-face, .res-face, .pm-chip-face", 2),
    // every mention face on the page, one per size: the small ones beside a line, and the larger ones a surface sizes up (--rm-face)
    rmSizes: (() => { const seen = new Set(); return [...document.querySelectorAll(".rm-face")].filter(vis).filter((e) => !e.querySelector("img")).map(disc).filter((d) => { const k = d.w; if (seen.has(k)) return false; seen.add(k); return true; }); })(),
    humanFaces: discs(".c-face.is-human", 3),
    neutral,
    edit: edit ? { shown: vis(edit), text: edit.textContent.replace(/\\s+/g, " ").trim(), label: edit.getAttribute("aria-label"), title: edit.getAttribute("title"),
      w: Math.round(edit.getBoundingClientRect().width), right: Math.round(edit.getBoundingClientRect().right), hoverNone: matchMedia("(hover: none)").matches } : null,
    happened: [...document.querySelectorAll(".hd-line")].filter(vis).slice(0, 3).map((l) => l.textContent.replace(/\\s+/g, " ").trim().slice(0, 120)),
    humanLines: [...document.querySelectorAll(".c-who.is-human")].filter(vis).slice(0, 2).map((e) => e.textContent.trim()),
    sideways: document.documentElement.scrollWidth > innerWidth + 1,
  };
})()`;

export async function after({ page, context, path, size }) {
  const scene = sceneOf(path);
  if (!scene) return;
  const w = size === "390" ? 390 : 1440;
  const until = (sel) => page.waitForSelector(sel, { timeout: 20000 }).catch(() => null);
  if (scene === "house") { await until("[data-house-human-edit]:not([hidden])"); await until(".hd-line"); }
  if (scene === "convo") await until(".c-face.is-human");
  if (scene === "event" || scene === "wren") await until(".rm.is-neutral");
  if (scene === "landing") await until(".rsvps .rm-face");
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.waitForTimeout(1200);
  const facts = { scene, width: w, path, held: scene === "house" ? HOUSE : [], measured: await page.evaluate(MEASURE) };
  // 4x crops of what was measured, for the eye (the measures above are the numbers): the device scale is raised for the crops only, then restored
  if (OUT) {
    mkdirSync(join(OUT, "crops"), { recursive: true });
    // CDP's own capture renders the clip at 4x (`clip.scale`), in page coordinates; nothing about the page's layout or viewport changes
    const cdp = await context.newCDPSession(page);
    const crop = async (sel, name, pad = 6) => {
      const el = page.locator(sel).first();
      if (!(await el.count()) || !(await el.isVisible())) return;
      await el.scrollIntoViewIfNeeded();
      const r = await el.evaluate((e) => { const b = e.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, width: b.width, height: b.height }; });
      const { data } = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true,
        clip: { x: r.x - pad, y: r.y - pad, width: r.width + 2 * pad, height: r.height + 2 * pad, scale: 4 } });
      writeFileSync(join(OUT, "crops", `${scene}-${w}-${name}.png`), Buffer.from(data, "base64"));
    };
    if (scene === "house") {
      await crop(".pm-subrail .pm-chip.is-first", "house-chip");
      await crop(".pm-subrail .pm-chip:not(.is-first)", "resident-chip");
      await crop(".hd-line .hd-l, [data-hd-feed] .hd-l", "happened-line", 4);
      await crop("[data-house-human-edit]", "edit-link");
    }
    if (scene === "convo") await crop(".c-person:has(.c-face.is-human), .c-face.is-human", "human-face");
    if (scene === "event") await crop(".cal-card .rm.is-neutral", "neutral-mention", 8);
    if (scene === "wren") await crop("[data-win-invite] .rm.is-neutral", "neutral-mention", 8);
    // THE INK, FROM PIXELS (item 7): each round face's glyph read from an 8x capture of the face's own box, in the font the page resolved
    const SCALE = 8;
    const inkOf = async (handleJs) => {
      const r = await page.evaluate(`(() => { const e = ${handleJs}; if (!e || !e.getClientRects().length) return null; e.scrollIntoView({ block: "center" });
        const b = e.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, width: b.width, height: b.height, color: getComputedStyle(e).color,
          glyph: e.textContent.trim(), font: getComputedStyle(e).fontFamily, size: getComputedStyle(e).fontSize, lh: getComputedStyle(e).lineHeight }; })()`);
      if (!r) return null;
      const { data } = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: r.x, y: r.y, width: r.width, height: r.height, scale: SCALE } });
      const ink = [...r.color.matchAll(/\d+(?:\.\d+)?/g)].slice(0, 3).map(Number);     // the glyph's own computed colour (rgb)
      return { glyph: r.glyph, size: r.size, lh: r.lh, w: +r.width.toFixed(2), ...inkOffset(decodePng(Buffer.from(data, "base64")), SCALE, ink) };
    };
    facts.ink = {
      rmFaces: await inkOf(`[...document.querySelectorAll(".hd-line .rm-face, .rm-face")].find((e) => !e.querySelector("img") && e.getClientRects().length)`),
      houseChip: scene === "house" || scene === "wren" ? await inkOf(`document.querySelector(".pm-subrail .pm-chip.is-first .pm-chip-face")`) : null,
      residentChip: scene === "house" || scene === "wren" ? await inkOf(`[...document.querySelectorAll(".pm-subrail .pm-chip:not(.is-first) .pm-chip-face")].find((e) => !e.querySelector("img"))`) : null,
      humanFace: scene === "convo" ? await inkOf(`document.querySelector(".c-face.is-human")`) : null,
    };
    // THE CANDIDATES (house only): clones of the first small mention face, in the same line (so the same inherited font and line), each with one way
    // of centring its initial, at the face's own size and at a larger one; measured from pixels, then removed before the frames are taken
    if (scene === "house") {
      const VARIANTS = {
        asIs: "",
        lh1: "line-height:1",
        lh1Trim: "line-height:1;text-box:trim-both cap alphabetic",
        flexTrim: "display:inline-flex;align-items:center;justify-content:center;line-height:1;text-box:trim-both cap alphabetic",
        blockLh: "display:inline-block;text-align:center;line-height:var(--rm-face,1.25em)",
        blockCap: "display:inline-block;text-align:center;box-sizing:border-box;line-height:1;text-box:trim-both cap alphabetic;padding-top:calc((var(--rm-face,1.25em) - 1cap) / 2)",
      };
      facts.supports = await page.evaluate(() => ({ textBox: CSS.supports("text-box", "trim-both cap alphabetic"), cap: CSS.supports("height", "1cap") }));
      // each variant as ONE page-wide rule on the real faces (no clones: a clone measured the page behind it), measured on the happened list's first
      // small face at its own size and with a larger --rm-face set on that face; the rule and the size are taken off again before the frames
      facts.candidates = {};
      for (const [name, css] of Object.entries(VARIANTS)) {
        await page.evaluate((css) => { const s = document.createElement("style"); s.id = "p1562-variant"; s.textContent = css ? `.rm-face{${css} !important}`.replace(/;/g, " !important;") : ""; document.head.append(s); }, css);
        await page.waitForTimeout(150);
        facts.candidates[`small:${name}`] = await inkOf(`document.querySelector(".hd-line .rm-face")`);
        await page.evaluate(() => { const f = document.querySelector(".hd-line .rm-face"); f.dataset.p1562Style = f.getAttribute("style") ?? ""; f.style.setProperty("--rm-face", "2.2em"); });
        await page.waitForTimeout(150);
        facts.candidates[`large:${name}`] = await inkOf(`document.querySelector(".hd-line .rm-face")`);
        await page.evaluate(() => { const f = document.querySelector(".hd-line .rm-face"); f.setAttribute("style", f.dataset.p1562Style); if (!f.getAttribute("style")) f.removeAttribute("style"); delete f.dataset.p1562Style; document.getElementById("p1562-variant")?.remove(); });
      }
    }
    // THE DISC'S PLACE ON ITS LINE (item 7's side effect): a letter face is placed by its letter's baseline, so centring the letter moves the disc.
    // For up to five letter faces per page (one per container and size): the face's box against the baseline of its own line (a zero-size probe
    // set beside it in the mention), and a PICTURE face's box in the same place (a clone holding an invented 1x1 image: its baseline is its
    // bottom edge, untouched by line-height), each variant as one page-wide rule; probes and rules are taken off again. Then the letter's ink.
    if (["house", "event", "wren", "landing"].includes(scene)) {
      const NOT_LANDING = ":not(.pm-landing .rsvps .rm-face)";
      // as built at b586116d (line-height: 1, and a letter's face on the baseline); `before` undoes both in the page (week 53's CSS), and
      // `at21d2e6e1` undoes only the baseline (the earlier head, whose disc dropped)
      const GEO = {
        before: `.rm-face{line-height:inherit !important} .rm-face:not(:has(img))${NOT_LANDING}{vertical-align:-0.2em !important}`,
        at21d2e6e1: `.rm-face:not(:has(img))${NOT_LANDING}{vertical-align:-0.2em !important}`,
        asBuilt: "",
      };
      const GEO_JS = `(() => {
        const vis = (e) => e.getClientRects().length > 0;
        const seen = new Set(), out = [];
        for (const face of document.querySelectorAll(".rm-face")) {
          if (!vis(face) || face.querySelector("img")) continue;
          const m = face.closest(".rm"), host = m && m.parentElement && m.parentElement.closest("[class]");
          const ctx = (host ? host.className.split(" ")[0] : "?") + "@" + Math.round(face.getBoundingClientRect().width);
          if (seen.has(ctx) || out.length >= 5) continue; seen.add(ctx);
          const probe = document.createElement("span"); probe.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline;margin:0;padding:0;border:0";
          const pic = face.cloneNode(false); const img = document.createElement("img"); img.alt = "";
          img.src = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><rect width="1" height="1" fill="#777"/></svg>');
          pic.append(img); face.after(probe); probe.after(pic);
          const base = probe.getBoundingClientRect().bottom, f = face.getBoundingClientRect(), p = pic.getBoundingClientRect();
          probe.remove(); pic.remove();
          const cs = getComputedStyle(face), r2 = (v) => +v.toFixed(2);
          out.push({ ctx, glyph: face.textContent.trim(), H: r2(f.height), faceFont: cs.fontSize, faceLh: cs.lineHeight, va: cs.verticalAlign, nameFont: m ? getComputedStyle(m).fontSize : null,
            letterTop: r2(f.top - base), letterBottom: r2(f.bottom - base), picTop: r2(p.top - base), picBottom: r2(p.bottom - base),
            letterBelowPic: r2(((f.top + f.bottom) - (p.top + p.bottom)) / 2) });
        }
        return out;
      })()`;
      facts.geo = {};
      for (const [name, css] of Object.entries(GEO)) {
        await page.evaluate((css) => { const s = document.createElement("style"); s.id = "p1562-geo"; s.textContent = css; document.head.append(s); }, css);
        await page.waitForTimeout(200);
        const faces = await page.evaluate(GEO_JS);
        const ink = [];
        for (let i = 0; i < faces.length; i++) {
          ink.push(await inkOf(`[...document.querySelectorAll(".rm-face")].filter((e) => e.getClientRects().length && !e.querySelector("img")).find((e) => { const m = e.closest(".rm"), h = m && m.parentElement && m.parentElement.closest("[class]"); return ((h ? h.className.split(" ")[0] : "?") + "@" + Math.round(e.getBoundingClientRect().width)) === ${JSON.stringify(faces[i].ctx)}; })`));
        }
        faces.forEach((f, i) => { f.inkDy = ink[i]?.dy ?? null; f.inkBox = ink[i]?.inkBox ?? null; });
        facts.geo[name] = faces;
        await page.evaluate(() => document.getElementById("p1562-geo")?.remove());
      }
    }
    await cdp.detach();
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  facts.asked = asked;
  if (OUT) writeFileSync(join(OUT, `${scene}-${w}-facts.json`), JSON.stringify(facts, null, 2));
}
