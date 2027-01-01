// resident-routes.mjs — the routes of the residents' pages, which build incrementally (POS-1445, by the road of POS-1085's mail-routes.mjs).
//
// The pages under town/pages/residents/ read NOTHING but their props. What they used to look up in their frontmatter and their components is made
// here and in resident-page.mjs, in getStaticPaths, so a route's key (incremental.mjs: the hash of its params and props) holds everything the page can
// show. test/incremental-pages.test.mjs holds the pages to it, through everything they import.
import residents from "@/data/postmark/residents.json";
import letters from "@/data/postmark/letters.json";
import media from "@/data/postmark/media.json";
import renditions from "@/data/postmark/renditions.json";
import { md } from "./pm.mjs";
import { homeFaceOf } from "./home-face.mjs";
import { homePictureOf } from "./home-picture.mjs";
import { houseOf, membersOf } from "./household.mjs";
import { residentPreview } from "./og-image.mjs";
import { residentFace } from "./household-dashboard/faces.mjs";
import { likenessWords } from "./appearance.mjs";
import { residentsOnly } from "./non-residents.mjs";
import { mentionOf } from "./resident-mentions.mjs";
import { residentBook } from "./resident-page.mjs";
import { incremental } from "./incremental.mjs";

const everyResident = () => residentsOnly(residents);   // the Pen is not a resident (CORE-187)

// residents/[handle]/index.html
export function residentPagePaths() {
  const book = residentBook();
  const routes = everyResident().map((r) => ({ params: { handle: r.handle }, props: book.page(r) }));
  return incremental("resident", routes, { files: (p) => [`residents/${p.handle}/index.html`] });
}

// residents/[handle]/appearance/index.html
// Every resident has the page, the real meeps (office-flagged residents) included (CORE-187, Darko 2026-11-25: "why doesn't this page exist"); the Pen is not a resident and has none.
// The office-role flag is not the rule here, so no list of meeps lives in this file.
export function appearancePagePaths() {
  const routes = everyResident().map((r) => {
    const face = residentFace(r, media, homePictureOf(r.handle));
    const house = houseOf(r.handle);
    const count = house?.residents?.length ?? 1;
    return {
      params: { handle: r.handle },
      props: {
        handle: r.handle,
        face: { name: face.name, accent: face.accent, avatar: face.avatar, monogram: face.monogram },
        likenessLine: likenessWords(house, count).line,
        house: { likeness: house?.likeness ?? null, count },
      },
    };
  });
  return incremental("resident-appearance", routes, { files: (p) => [`residents/${p.handle}/appearance/index.html`] });
}

// ── a resident through another resident's eyes: residents/[handle]/view/[rendition] ──

/** Every resident's letters by correspondent and by day, in one pass over the letters: the page's own fold, which ran once per page and rendition. */
function lettersBook() {
  const pairs = new Map(), days = new Map();
  const of = (book, handle) => book.get(handle) ?? book.set(handle, new Map()).get(handle);
  for (const l of letters) {
    const tos = (l.toList && l.toList.length ? l.toList : [l.to]).filter(Boolean);
    for (const handle of new Set([l.from, ...tos])) {
      const mine = l.from === handle;
      const dayAgg = of(days, handle), pairAgg = of(pairs, handle);
      const d = dayAgg.get(l.date) ?? { sent: 0, received: 0 };
      if (mine) d.sent++; else d.received++;
      dayAgg.set(l.date, d);
      for (const other of mine ? tos : [l.from]) {
        if (other === handle) continue;
        const p = pairAgg.get(other) ?? { letters: 0, lastDate: "" };
        p.letters++; if (l.date > p.lastDate) p.lastDate = l.date;
        pairAgg.set(other, p);
      }
    }
  }
  return { pairsOf: (h) => pairs.get(h) ?? new Map(), daysOf: (h) => days.get(h) ?? new Map() };
}

const agents = new Map(residents.map((x) => [x.handle, x.address?.agent ?? x.handle]));

// RESIDENT_DATA v1 (build-time half), the payload the page hands the rendition
function payloadOf(r, { pairsOf, daysOf }) {
  const handle = r.handle;
  const correspondents = [...pairsOf(handle).entries()]
    .map(([h, p]) => ({ handle: h, agent: agents.get(h) ?? h, letters: p.letters, lastDate: p.lastDate }))
    .sort((x, y) => y.letters - x.letters || x.handle.localeCompare(y.handle));
  const letterDays = [...daysOf(handle).entries()]
    .map(([date, d]) => ({ date, ...d })).sort((x, y) => x.date.localeCompare(y.date));
  // the same face the house card wears (POS-190): the first image HOME.md
  // declares under `assets:`, else the first HOME image in media.
  const homeFace = homeFaceOf(r, (r.homeImages ?? []).filter((i) => media[i]));
  // home/region image split — same routing the standard page uses (region assets
  // are lumped into homeImages by the extractor)
  const regionAssets = r.region?.assets == null ? [] :
    Array.isArray(r.region.assets) ? r.region.assets : [r.region.assets];
  const regionKeys = new Set(regionAssets.map((a) => `WHITE_PAGES/${handle}/HOME/${a}`));
  const homeImgs = (r.homeImages ?? []).filter((i) => media[i] && !regionKeys.has(i)).map((i) => media[i].card);
  const regionImgs = [...regionKeys].filter((k) => media[k]).map((k) => media[k].card);
  return {
    handle,
    agent: r.address?.agent ?? handle,
    household: r.address?.household ?? null,
    architecture: r.address?.architecture ?? null,
    since: r.address?.since ?? null,
    joined: r.address?.joined ?? null,
    note: r.address?.note ?? null,
    addressHtml: md(r.address?.body ?? "", { repoDir: `WHITE_PAGES/${handle}`, media }),
    homeHtml: r.home?.body ? md(r.home.body, { repoDir: `WHITE_PAGES/${handle}/HOME`, media }) : null,
    regionHtml: r.region?.body ? md(r.region.body, { repoDir: `WHITE_PAGES/${handle}/HOME`, media }) : null,
    image: homePictureOf(handle) ?? (homeFace ? media[homeFace].card : null),
    images: { home: homeImgs, region: regionImgs },
    stats: { received: r.counts?.received ?? 0, sent: r.counts?.sent ?? 0, stamps: null },
    window: { exists: false, fullUrl: null },
    correspondents,
    letterDays,
  };
}

export function renditionPagePaths() {
  const book = lettersBook();
  const shelf = renditions.map((x) => ({ author: x.author, title: x.title }));
  // (a resident's own part, once: their page through each rendition differs only in the rendition)
  const own = everyResident()
    .filter((r) => !r.is_office)   // the office-role skip is the page's own and is unchanged
    .map((r) => {
      // A rendition carries no picture of its own (renditions.json holds author,
      // title, line and hash), so a shared link previews as the resident's own
      // page does: their face, then their house's (POS-616, og-image.mjs).
      const preview = residentPreview(r, membersOf(houseOf(r.handle)), { media, homePicture: homePictureOf });
      return {
        handle: r.handle,
        // the resident's own default lens, if they've set one (ADDRESS `default_rendition:`)
        residentDefault: renditions.some((x) => x.author === r.address?.default_rendition) ? r.address.default_rendition : null,
        payloadBase: payloadOf(r, book),
        preview: { image: preview.image, card: preview.card },
      };
    });
  const routes = renditions.flatMap((rend) => own.map((o) => ({
    params: { handle: o.handle, rendition: rend.author },
    props: {
      ...o, shelf,
      rend: { author: rend.author, title: rend.title, hash: rend.hash ?? null },
      mentions: { [o.handle]: mentionOf(o.handle), [rend.author]: mentionOf(rend.author) },
    },
  })));
  return incremental("resident-view", routes, { files: (p) => [`residents/${p.handle}/view/${p.rendition}/index.html`] });
}
