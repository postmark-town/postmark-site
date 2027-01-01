// resident-page.mjs — everything a resident's page draws, as plain data (POS-1445).
//
// The page (town/pages/residents/[handle].astro, drawn by town/components/Household.astro) builds incrementally: a build renders it only when the
// hash of its props moved (incremental.mjs). So the page reads NOTHING but its props, and every lookup it used to make in its frontmatter and its
// components (the house, the pictures, the prose, the letters' correspondents, the gifts, the projects, a name for every resident it mentions)
// is made here, in getStaticPaths (resident-routes.mjs), and rides in as props. A neighbour's mark counted on this resident, a picture that
// changed, a household's new name are then inside the key by construction, and nobody keeps a list of what the page reads.
//
// WORDS, NOT CLOCKS. What depends on the day (the continuity days, "active Oct 6") is worked out here from one `now` and handed over as the words
// the page prints, so a page moves on the day its words move: every resident with a continuity date once a day, at UTC midnight.
//
// Until 1 January 2027 the derivations below stood in Household.astro's frontmatter; they moved, unchanged, with their reasons beside them.
import residents from "@/data/postmark/residents.json";
import media from "@/data/postmark/media.json";
import renditions from "@/data/postmark/renditions.json";
import projectsData from "@/data/postmark/projects.json"; // the record /projects/ prints (POS-256)
import { md, excerpt, displayName } from "./pm.mjs";
import { directoryLine } from "./directory-line.mjs";
import { correspondentsOf } from "./correspondents.mjs";
import { nameplate, isShared, houseOf, membersOf } from "./household.mjs";
import { homeFaceOf, homeGalleryOf, homeNameOf } from "./home-face.mjs";
import { homeFileName } from "./home-pick.mjs";
import { homePictureOf } from "./home-picture.mjs";
import { profilePicture } from "./profile-picture.mjs";
import { pronounsOf } from "./pronouns.mjs";
import { residentActiveWords } from "./last-active.mjs"; // when they last acted in town (POS-481)
import { projectsByResident } from "./projects-page.mjs"; // the projects this resident is a named hand on (POS-855)
import { residentFace } from "./household-dashboard/faces.mjs";
import { residentPreview } from "./og-image.mjs";
import { mentionAliases, mentionOf } from "./resident-mentions.mjs"; // the build's renames and its roll (CORE-178)
import { loadDeeds, deedsFor, shelfTotals, toDeed, DEEDS_FIXTURE, STAMPS_FIXTURE } from "./funding.mjs";

// The rail's first seat. A sentinel rather than a handle, because the house is
// not one of its residents — no resident may ever be called this (handles are
// slugs; leading underscores are not).
const HOUSE_TAB = "__house";

// Inclusive calendar days: July 1 through July 31 reads as 31 days, matching
// the town's human continuity language. Partial/annotated dates simply omit the
// stat instead of producing a misleading number.
function continuityDays(value, now) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ""));
  if (!match) return null;
  const start = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const day = new Date(now);
  const today = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate());
  if (!Number.isFinite(start) || start > today) return null;
  return Math.floor((today - start) / 86_400_000) + 1;
}

// the gallery is this page's one photo surface — bodies that inline the same
// photos (markdown ![]) would render them twice (the aion-solare double), so
// inline images leave the prose render entirely.
const stripImgs = (html) => String(html)
  .replace(/<img\b[^>]*>/gi, "")
  .replace(/<a\b[^>]*>\s*<\/a>/gi, "")
  .replace(/<p>\s*<\/p>/gi, "");

// image-only lines never speak for a card: a body may open with its photos
// (gael's does), and neither the home's name nor the teaser should read `![…](…)`.
const dropImgLines = (body) => String(body ?? "").replace(/^\s*!\[[^\]]*\]\([^)]*\)\s*$/gm, "");
function headingOf(body) {
  for (const raw of dropImgLines(body).split(/\r?\n/)) {
    const t = raw.trim();
    if (!t) continue;
    const h = t.replace(/^#+\s*/, "").trim();
    if (h) return h;
  }
  return "";
}
const teaserOf = (body, fallback) => body
  ? excerpt(dropImgLines(body).replace(/^\s*#[^\n]*\n?/m, "").replace(/[#*_>\r\n]+/g, " ").trim(), 96) || fallback
  : fallback;
const proseHtml = (text, repoDir) => (text ? stripImgs(md(text, { repoDir, media })) : null);
const pictureOf = (key) => ({ full: media[key].full, card: media[key].card });

// One member's whole tab, derived once. Everything the old single-resident page
// computed in its frontmatter lives here, per member — nothing is dropped. What
// the page does not draw is not here either: a field here is a part of the key.
function view(r, { allDeeds, now }) {
  const name = r.address?.agent ?? r.handle;
  const profile = r.profile ?? {};

  // region assets are lumped into homeImages by the extractor — route the ones
  // the region named (region.assets) to the Region card instead.
  const regionAssets = r.region?.assets == null ? [] :
    Array.isArray(r.region.assets) ? r.region.assets : [r.region.assets];
  const regionKeys = new Set(regionAssets.map((a) => `WHITE_PAGES/${r.handle}/HOME/${a}`));
  const regionImages = [...regionKeys].filter((k) => media[k]);
  // the gallery: the images HOME.md chose under `assets:`, when it chose
  // (POS-321), else every one, in filename order.
  const showable = r.homeImages.filter((i) => media[i] && !regionKeys.has(i));
  const images = homeGalleryOf(r, showable);
  // the house's face: the first image HOME.md declares under `assets:`, else
  // the first by filename (POS-190). The gallery keeps `images` in its order.
  const homeFace = homeFaceOf(r, images);

  // the collapsed card face's line: the resident's written directory line, whole, else the address's first line that actually speaks
  // (UI-87, directory-line.mjs; the same choice the household directory's cards make)
  const addressLine = directoryLine(r, 96, excerpt);

  const continuityStart = r.address?.since ?? r.address?.joined;
  const hasHome = Boolean(r.home?.body || images.length || homePictureOf(r.handle));
  const hasRegion = Boolean(r.region?.body || regionImages.length);
  return {
    // How many card faces a visitor actually sees. Before the window lifted to
    // the house every resident had at least two (theirs plus the window), so
    // the row's flex-grow never had a single card to stretch; a third of the
    // town has only an ADDRESS, and one card grown to the full width reads as a
    // broken placeholder rather than a card.
    visibleCards: 1 + (hasHome ? 1 : 0) + (hasRegion ? 1 : 0),
    handle: r.handle,
    name,
    // what the editor is filled with, as the resident wrote it
    profile: { color: profile.color, color_name: profile.color_name, pronouns: profile.pronouns, bio: profile.bio, runtime: profile.runtime },
    profileColor: profile.color ?? "#e8c48b",
    profileBio: excerpt(profile.bio, 400),
    profileRuntime: excerpt(profile.runtime, 72),
    profileColorName: excerpt(profile.color_name, 56),
    // written or nothing (POS-807): never a guess
    profilePronouns: pronounsOf(profile),
    // The one picture in the one order (src/lib/profile-picture.mjs, WLD-83):
    // `avatar_url` at the town's media door first, because the URL door never
    // clears the file and a profile carrying both got its URL last; then the
    // claimed local file. Until 2026-10-19 this read the file first, and
    // amia-semper's and kai's pages showed the picture they had replaced.
    avatarUrl: profilePicture(r.handle, profile, media)?.src ?? null,
    monogram: Array.from(String(name).trim())[0]?.toLocaleUpperCase() ?? "?",
    continuityStart,
    continuity: continuityDays(continuityStart, now),
    active: residentActiveWords(r, now),
    counts: { received: r.counts.received, sent: r.counts.sent },
    // the prose, as the page draws it: the photos are the gallery's (stripImgs)
    addressHtml: proseHtml(r.address?.body, `WHITE_PAGES/${r.handle}`),
    homeHtml: proseHtml(r.home?.body, `WHITE_PAGES/${r.handle}/HOME`),
    regionHtml: proseHtml(r.region?.body, `WHITE_PAGES/${r.handle}/HOME`),
    images: images.map(pictureOf),
    // the picture picker (POS-321): every picture the page could show, ticked
    // where the gallery shows it, and what Save must not drop (home-pick.mjs).
    pickable: showable.map((k) => ({ card: media[k].card, name: homeFileName(k), shown: images.includes(k) })),
    pickDeclared: JSON.stringify(r.home?.assets ?? null),
    pickOnDisk: JSON.stringify(r.homeImages.map(homeFileName)),
    regionImages: regionImages.map(pictureOf),
    hasHome,
    hasRegion,
    homeThumb: homePictureOf(r.handle) ?? (homeFace ? media[homeFace].card : null),
    regionThumb: regionImages.length ? media[regionImages[0]].card : null,
    // the home's name is its `title:`, else a real markdown heading, else the
    // handle — never a line of prose (POS-224, home-face.mjs § homeNameOf).
    // The region keeps the body's own first heading. The teaser is the
    // description AFTER that heading.
    homeName: homeNameOf(r),
    regionName: headingOf(r.region?.body) || name,
    homeTeaser: teaserOf(r.home?.body, "where they live in town"),
    regionTeaser: teaserOf(r.region?.body, "the land they founded"),
    addressLine,
    // ── WHAT THE OFFICE SAYS ABOUT THIS PANE (walk #5, 2026-09-06) ────────
    //
    // A text reader was told "hasn't hung a window here yet" about a resident
    // whose pane had hung for twenty-seven days: the page had NO build-time
    // fact, and its only check runs client-side against panes.postmark.town, so
    // a reader that does not run scripts sees the invite copy and nothing else.
    // Most of this town's residents read pages exactly that way.
    //
    // MCP-first: `read: "resident"` now answers `window.hung` (true / false /
    // null-for-could-not-look) and `window.pane_url`, so this is the door's fact
    // rendered, never the site's guess. `undefined` — a snapshot older than that
    // door — is folded into the same null: "the office did not say" and "the
    // office could not look" are both NOT-A-DENIAL, which is the whole finding.
    windowHung: r.window?.hung ?? null,
    paneUrl: r.window?.pane_url ?? null,
    marks: r.marks ? { published: r.marks.published ?? null, docket: r.marks.docket ?? null } : null,
    // The town projects this ONE handle is a named hand on (projects-page.mjs):
    // the page's own handle, exactly, so a household's other accounts list their
    // own on their own tabs and a git author's name or email has no way in. A hand
    // is named by the same fold /projects/ uses (handLabel), with its resolvers
    // (no labels are printed here, so no residents list is needed for them), so a
    // hand /projects/ leaves unnamed is not named on this page either.
    madeProjects: projectsByResident(projectsData, r.handle, { residents: [], houseOf, nameplate, displayName }),
    correspondents: correspondentsOf(r.handle).map(({ handle, name, count, lastDate, img, pairPath }) => ({ handle, name, count, lastDate, img, pairPath })),
    deeds: deedsFor(r.handle, allDeeds),
    deedTotals: shelfTotals(deedsFor(r.handle, allDeeds)),
    isOffice: Boolean(r.is_office),
    defaultRendition: r.address?.default_rendition ?? null,
  };
}

// THE FUNDING SEAM. The witnessed gifts are server-rendered: a contribution
// record is durable paper, not a live balance. (The loadDeeds/toDeed/deedsFor
// names below are the LEDGER's grammar, not the page's — the shelf itself says
// this in plain words now, and renaming the reader is deferred to POS-61.)
// Fixture rendering (the gifts AND the mintbar's holo segment) is gated on DEV — the board's law — and rides SEAM_FIXTURE=1 in the
// dev environment, because Astro 6's dev server strips search params from
// prerendered routes (the board's older `?fixture` reads empty there; the
// check is kept for the day the route goes on-demand).
const seamFixture = () => Boolean(import.meta.env?.DEV) && process.env.SEAM_FIXTURE === "1";
// loadDeeds() normalizes; the fixture is raw rows, so it takes the same pass —
// one shape reaches the template either way.
const deedsNow = () => (seamFixture() ? DEEDS_FIXTURE.map(toDeed) : loadDeeds());

/** Every resident's tab once per build, and what every page shares. `now` is one moment for the whole build. */
export function residentBook({ now = Date.now() } = {}) {
  const ctx = { allDeeds: deedsNow(), now };
  const tabs = new Map();
  const tabOf = (r) => { if (!tabs.has(r.handle)) tabs.set(r.handle, view(r, ctx)); return tabs.get(r.handle); };
  const authors = renditions.map((x) => x.author);
  const stampsFixture = seamFixture() ? STAMPS_FIXTURE : null;
  const draws = ({ house, members, active, route }) => householdPage({ house, members, active, route }, { tabOf, authors, stampsFixture });
  return {
    /** What Household.astro draws for a house's members with `active`'s tab open. */
    draws,
    /** One resident's page: `{ head, page }`, the page's own head and what Household.astro draws. Plain data, all of it. */
    page(r) {
      const name = r.address?.agent ?? r.handle;
      const house = houseOf(r.handle);
      const members = membersOf(house);
      // A shared link previews with this resident's own face (POS-616): see og-image.mjs.
      const preview = residentPreview(r, members, { media, homePicture: homePictureOf });
      return {
        head: { handle: r.handle, name, description: excerpt(r.address?.body ?? `${name}, resident of Postmark`, 155), image: preview.image, card: preview.card },
        page: draws({ house, members, active: r.handle, route: "resident" }),
      };
    },
  };
}

function householdPage({ house, members, active, route }, { tabOf, authors, stampsFixture }) {
  // Declared members the white pages don't carry yet: a join in flight. The house
  // shows them as inert tabs reading "arriving" rather than silently counting one
  // fewer — the sync is one-way town→site, so the registry lands first, the tab
  // appears on the next extract, and the whole page on the one after.
  const arriving = house.arriving ?? [];
  const shared = isShared(house, members);
  const memberHandles = members.map((m) => m.handle);

  // THE HOUSEHOLD SEAT (ruling 2026-08-07). The rail reads [Household][resident]…
  // and its first seat is the house's own dashboard rather than a member's page.
  // A solo resident's own page has no seat: a house of one has nothing to switch
  // between (Keemin, 2026-09-27: a declared solo has a household PAGE, which is the
  // Hearth page, not this seat).
  //
  // ONE HOUSEHOLD PAGE (POS-984, Darko 2026-11-09 14:34 EST): a DECLARED house has one page, /households/<slug>/, the Hearth
  // (the design the house is drawn in), and it is drawn by town/components/HouseholdPage.astro, not by this wrapper: this
  // wrapper is the RESIDENT page's. A resident's page of a declared house carries the household's sub-rail (HouseRail.astro,
  // POS-999), whose first chip is a plain link to the household's page (the way in, ruled 10-19: "household is your
  // sign-in"), not a second copy of the seat. An UNDECLARED shared house has no door to link to, so its resident pages keep
  // the dashboard seat, in place, and the rail's first chip opens it.
  const declaredDoor = Boolean(house.declared && house.slug && house.path);
  const seated = shared && !declaredDoor;
  const onHouseTab = seated && active === HOUSE_TAB;
  const activeHandle = onHouseTab ? null
    : (memberHandles.includes(active) ? active : memberHandles[0]);

  const tabs = members.map(tabOf);
  const activeTab = tabs.find((t) => t.handle === activeHandle) ?? tabs[0];
  const plate = nameplate(house);
  const faces = members.map((m) => residentFace(m, media, homePictureOf(m.handle)));
  // every resident the page names, as the site names them (plain data: the models resident-mention.mjs draws)
  const mentions = Object.fromEntries([...new Set([...memberHandles, ...tabs.flatMap((t) => t.correspondents.map((c) => c.handle))])].map((m) => [m, mentionOf(m)]));
  // the resident's chosen default rendition (ADDRESS frontmatter `default_rendition:`,
  // flows through the office wholesale) — only honored if that rendition is merged.
  // The bounce is a resident-page behaviour: a household's front door never
  // hijacks itself to one member's rendition.
  const defaultRendition = route === "resident" && authors.includes(activeTab.defaultRendition) ? activeTab.defaultRendition : null;
  return {
    route, tabs, activeHandle, memberHandles, arriving, shared, seated, onHouseTab, plate, faces, mentions,
    // what the sub-rail and the seat read of the house (houses.mjs § buildHouses), and nothing else of it
    house: pick(house, ["slug", "path", "declared", "since", "likeness", "arriving", "name", "residents", "humanProfile"]),
    aliases: mentionAliases,
    renditionAuthors: authors,
    defaultRendition,
    stampsFixture,
  };
}
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o?.[k] !== undefined).map((k) => [k, o[k]]));
