// household-routes.mjs — the routes under a declared household's address, which build incrementally (POS-1445, by the road of mail-routes.mjs).
//
// The pages under town/pages/households/[slug] read NOTHING but their props. What the Hearth and its slots used to look up (the faces, the letters'
// correspondents, the town's roll, the events and notices the build has a page for, the registered designs, the setup prompt) is made here, in
// getStaticPaths, so a route's key (incremental.mjs) holds everything the page can show. test/incremental-pages.test.mjs holds the pages to it.
//
// WHAT IS THE TOWN'S IS ON EVERY HOUSEHOLD'S PAGE: the roll, the newest notices, the designs. When one of those moves, every household's page is built anew,
// and that is right, because every one of them shows it.
//
// Only DECLARED houses have an address, so only they have these three routes, by one expression.
import residents from "@/data/postmark/residents.json";
import media from "@/data/postmark/media.json";
import bulletin from "@/data/postmark/bulletin.json";
import calendar from "@/data/postmark/calendar.json";
import events from "@/data/postmark/events.json";
import setup from "@/data/postmark/hearth-setup.json";
import { declaredHouses, membersOf, nameplate } from "./household.mjs";
import { correspondentsOf } from "./correspondents.mjs";
import { residentFace } from "./household-dashboard/faces.mjs";
import { homePictureOf } from "./home-picture.mjs";
import { householdPreview } from "./og-image.mjs";
import { mentionAliases, mentionOf } from "./resident-mentions.mjs";
import { entries } from "./hearth/registry.mjs";
import { allEventViews, eventParams } from "./calendar.mjs";
import { noticePages } from "./bulletin-notice.mjs";
import { latestPostings, postingWhen } from "./bulletin-cards.mjs";
import { fmtDate, postingTitle } from "./pm.mjs";
import { incremental } from "./incremental.mjs";

const facesOf = (members) => members.map((r) => residentFace(r, media, homePictureOf(r.handle)));
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o?.[k] !== undefined).map((k) => [k, o[k]]));

// what the page shows of the house (houses.mjs § buildHouses), and nothing else of it
const SHOWN = ["slug", "path", "declared", "since", "likeness", "arriving", "name", "residents", "humanProfile", "hearth"];

/** What every household's page shows of the town, once per build. */
function townPart() {
  return {
    // THE BUILD'S PUBLIC ROLL, for the people the doorstep names near a resident (UI-59): every resident the build made a page for, with the face the site
    // draws them in and that page, and the build's renames. A handle not here is drawn as plain words (hearth/doorstep.mjs § nearPerson). ~10 KB.
    people: Object.fromEntries(residents.map((r) => mentionOf(r?.handle)).filter((m) => m?.kind === "resident" && m.href)
      .map((m) => [m.handle, [m.title, m.accent, m.avatar, m.href]])),
    aliases: mentionAliases,
    // THE BUILD'S OWN EVENT AND NOTICE PAGES (UI-59), exactly the sets their routes generate (events/[host]/[slug].astro: allEventViews + eventParams;
    // bulletin/[slug].astro: noticePages), so the doorstep links a live event or headline only to a page this build made, and says a newer one in words
    pages: {
      events: allEventViews(calendar, events).filter((e) => eventParams(e.id)).map((e) => e.id),
      notices: noticePages(bulletin).map((p) => p.slug),
    },
    // the bulletin's newest notices: public, baked, and the front page's own three in its own order and words (bulletin-cards.mjs § latestPostings, pm.mjs § postingTitle)
    bulletin: latestPostings(bulletin).map((b) => ({ slug: String(b.slug), title: postingTitle(b), when: postingWhen(b, fmtDate) })),
    entries,
    setup,
  };
}

/** `draws({ house, members })`: what HouseholdPage.astro draws of a house. Plain data, all of it. */
export function householdBook() {
  const town = townPart();
  return { draws({ house, members }) {
    const faces = facesOf(members);
    // who each resident has written with most, by letters that crossed (the Hearth's `closer` slot)
    const closer = faces.map((f) => ({ handle: f.handle, rows: correspondentsOf(f.handle).slice(0, 3).map(({ handle, count }) => ({ handle, count })) })).filter((x) => x.rows.length);
    return {
      house: pick(house, SHOWN),
      plate: nameplate(house), faces, closer, town,
      // every resident the page names, as the site names them (ResidentMentionOnPage.astro)
      mentions: Object.fromEntries([...new Set([...faces.map((f) => f.handle), ...closer.flatMap((c) => c.rows.map((r) => r.handle))])].map((h) => [h, mentionOf(h)])),
    };
  } };
}

// households/[slug]/index.html
export function householdPagePaths() {
  const book = householdBook();
  const routes = declaredHouses().map((house) => {
    const members = membersOf(house);
    // A shared link previews with the house's own faces (POS-616): see og-image.mjs.
    const preview = householdPreview(members, { media, homePicture: homePictureOf });
    return {
      params: { slug: house.path },
      props: {
        head: { plate: nameplate(house), count: members.length, who: members.map((m) => m.address?.agent ?? m.handle).join(", "), image: preview.image, card: preview.card },
        page: book.draws({ house, members }),
      },
    };
  });
  return incremental("household", routes, { files: (p) => [`households/${p.slug}/index.html`] });
}

// households/[slug]/hearth/index.html: forwards to the page
export function householdForwardPaths() {
  const routes = declaredHouses().map((house) => ({ params: { slug: house.path }, props: { path: house.path } }));
  return incremental("household-hearth", routes, { files: (p) => [`households/${p.slug}/hearth/index.html`] });
}

// households/[slug]/faces.json: what the rail's corner draws for the house's own signed-in human
export function householdFacesPaths() {
  const routes = declaredHouses().map((house) => ({
    params: { slug: house.path },
    props: { plate: nameplate(house), residents: facesOf(membersOf(house)).map((f) => ({ handle: f.handle, name: f.name, avatar: f.avatar, monogram: f.monogram })) },
  }));
  return incremental("household-faces", routes, { files: (p) => [`households/${p.slug}/faces.json`] });
}
