// home-face.test.mjs — the house card wears the image HOME.md declares first.
//
// POS-190. The house card took the first image in HOME/ by filename, so a file
// parked in HOME/ for any other reason became the house's face: on 2026-09-20
// an uncropped painting held in Wright's HOME/ sorted `l` before `t` and the
// Trueing-House wore it until 09-22. HOME.md already declares its pictures
// under `assets:`; the first one it names is now the face.
//
// WHY THIS SUITE RUNS THE COMPONENT'S OWN LINES. `Household.astro` is an Astro
// component whose frontmatter cannot be imported, and no suite here renders
// one (the same reason as profile-avatar-url.test.mjs). So the lines that
// derive the gallery and the face are READ OUT of the component and evaluated
// with the real helper. The rule is not copied here: if the component or
// home-face.mjs changes, this suite evaluates the change. Every lifted line is
// asserted present first, so a rename reds the suite instead of passing it.
//
//   node --test test/home-face.test.mjs

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { homeFaceOf, homeGalleryOf, homePicturesOf, cardImageOf } from "../src/lib/home-face.mjs";

// POS-219: every reader asks the household record's picture first. The fixtures
// below set it per test through this one switch; null is "the record holds none".
let RECORD_PICTURE = null;
const homePictureOf = () => RECORD_PICTURE;

// until 1 January 2027 these lines stood in Household.astro's frontmatter; they moved to the page's supplier, unchanged (POS-1445)
const SOURCE = readFileSync(new URL("../src/lib/resident-page.mjs", import.meta.url), "utf8");

// From `const regionAssets` through `const homeFace = …;` — the region routing,
// the gallery list and the face, in the component's own order.
const BLOCK = /^(\s*const regionAssets = [\s\S]*?^\s*const homeFace = [^\n]+;)\s*$/m.exec(SOURCE);
const THUMB = /^\s*homeThumb:\s*(.+),\s*$/m.exec(SOURCE);
assert.ok(BLOCK, "the resident page's supplier still derives regionAssets … homeFace as one block");
assert.ok(THUMB, "the resident page's supplier still derives homeThumb on one line");
assert.match(BLOCK[1], /const images = /, "the lifted block still builds the gallery list");
assert.match(BLOCK[1], /const images = homeGalleryOf\(/, "the gallery list still asks homeGalleryOf (POS-321)");

// eslint-disable-next-line no-new-func -- the point is to run the component's lines, not a copy of them
const deriveRaw = new Function("r", "media", "homeFaceOf", "homePictureOf", "homeGalleryOf",
  `${BLOCK[1]}\nreturn { images, homeThumb: (${THUMB[1]}) };`);
const derive = (r, media, faceOf, pictureOf) => deriveRaw(r, media, faceOf, pictureOf, homeGalleryOf);

const HANDLE = "fixture-house";
const key = (f) => `WHITE_PAGES/${HANDLE}/HOME/${f}`;
// Both files are real images under HOME/ and claimed in media. listDir sorts
// by filename, so the extractor hands them over as a.png, then b.png.
const MEDIA = {
  [key("a.png")]: { card: "/media/a-card.png", full: "/media/a-full.png" },
  [key("b.png")]: { card: "/media/b-card.png", full: "/media/b-full.png" },
};
const HOME_IMAGES = [key("a.png"), key("b.png")];

const house = (home) => derive({ handle: HANDLE, home, region: null, homeImages: HOME_IMAGES }, MEDIA, homeFaceOf, homePictureOf);

test("1. assets: [b.png] with a.png and b.png in HOME/ → the face is b.png", () => {
  const t = house({ assets: ["b.png"], body: "# the house" });
  assert.equal(t.homeThumb, "/media/b-card.png", "the declared image is the face, not the first filename");
  // POS-190 kept every image in the gallery; POS-321 (Kev, 2026-10-02) shows only what `assets:` chose.
  assert.deepEqual(t.images, [key("b.png")], "the gallery shows what HOME.md chose (POS-321)");
});

test("2. no assets → the face is a.png, the first by filename (today's rule)", () => {
  const t = house({ body: "# the house" });
  assert.equal(t.homeThumb, "/media/a-card.png");
  assert.deepEqual(t.images, HOME_IMAGES, "the gallery order is unchanged");
});

test("3. assets: [missing.png] → falls back to a.png and the card still has a face", () => {
  const t = house({ assets: ["missing.png"], body: "# the house" });
  assert.equal(t.homeThumb, "/media/a-card.png", "an asset naming no file falls back, never blanks the card");
  assert.deepEqual(t.images, HOME_IMAGES, "the gallery order is unchanged");
});

// Edges of the same rule, run against the helper directly.
test("4. only the FIRST declared asset is honoured; a bad first entry falls back to filename order", () => {
  const r = (assets) => ({ handle: HANDLE, home: { assets } });
  assert.equal(homeFaceOf(r(["missing.png", "b.png"]), HOME_IMAGES), key("a.png"));
  assert.equal(homeFaceOf(r("b.png"), HOME_IMAGES), key("b.png"), "a scalar is read as a one-item list, as region.assets is");
  assert.equal(homeFaceOf(r(["b.png"]), [key("a.png")]), key("a.png"), "a declared file media never claimed falls back");
  assert.equal(homeFaceOf(r(["b.png"]), []), null, "no showable images → no face");
  assert.equal(homeFaceOf({ handle: HANDLE, home: null }, HOME_IMAGES), key("a.png"), "no HOME.md → today's rule");
});

test("5. a declared asset the Region card claimed is not the house's face", () => {
  // region.assets routes an image to the Region card and out of `images`, so
  // naming it under home.assets too cannot pull it back onto the house.
  const t = derive({
    handle: HANDLE,
    home: { assets: ["b.png"] },
    region: { assets: ["b.png"] },
    homeImages: HOME_IMAGES,
  }, MEDIA, homeFaceOf, homePictureOf);
  assert.equal(t.homeThumb, "/media/a-card.png");
  assert.deepEqual(t.images, [key("a.png")]);
});

// ── the three other readers wear the same face (POS-190, Wright's review) ──
//
// The residents directory, the correspondent cards and the rendition view each
// picked "the first HOME image in media" on their own. Each now asks the same
// helper, over the same list it read before. Their own lines are lifted and
// run here, like the house card's above, on the same three fixtures.

const lift = (url, re, what) => {
  const src = readFileSync(new URL(url, import.meta.url), "utf8");
  const m = re.exec(src);
  assert.ok(m, `${what} is still where this suite reads it`);
  return m;
};

// residents directory: the card's picture is home-face.mjs's `cardImageOf`, one
// rule shared with the front page's "Meet the Residents". The helper runs here
// directly; the component is checked to still call it the way this suite does.
lift("../src/components/ResidentCard.astro", /^const img = cardImageOf\(r, media, homePictureOf\);/m, "the directory card's call to cardImageOf");
const cardImage = (r) => cardImageOf(r, MEDIA, homePictureOf);

// correspondent cards: `function corrImage(h) { … }` in src/lib/correspondents.mjs
const CORR = lift("../src/lib/correspondents.mjs", /^function corrImage\(h\) \{[\s\S]*?^\}/m, "the correspondents' corrImage");
const corrImageFor = (resident) =>
  // eslint-disable-next-line no-new-func -- runs the module's own function
  new Function("media", "homeFaceOf", "homePictureOf", "residByHandle", `${CORR[0]}\nreturn corrImage;`)(MEDIA, homeFaceOf, homePictureOf, { [HANDLE]: resident })(HANDLE);

// rendition view: the `const homeFace` line, the `homeImgs` gallery line, and
// the payload's `image:` expression.
const REND_URL = "../src/lib/resident-routes.mjs";   // the page's supplier, since 1 January 2027 (POS-1445)
const REND_FACE = lift(REND_URL, /^\s*(const homeFace = [^\n]+;)\s*$/m, "the rendition view's homeFace line");
const REND_GALLERY = lift(REND_URL, /^\s*(const regionAssets = [\s\S]*?^\s*const homeImgs = [^\n]+;)\s*$/m, "the rendition view's gallery block");
const REND_IMAGE = lift(REND_URL, /^\s*image:\s*(.+),\s*$/m, "the rendition view's image line");
// eslint-disable-next-line no-new-func -- runs the page's own lines
const rendition = new Function("r", "handle", "media", "homeFaceOf", "homePictureOf",
  `${REND_FACE[1]}\n${REND_GALLERY[1]}\nreturn { image: (${REND_IMAGE[1]}), homeImgs };`);

const CASES = [
  ["declared b.png", { assets: ["b.png"], body: "# the house" }, "/media/b-card.png"],
  ["no assets", { body: "# the house" }, "/media/a-card.png"],
  ["declared missing.png", { assets: ["missing.png"], body: "# the house" }, "/media/a-card.png"],
];
const resident = (home) => ({ handle: HANDLE, home, region: null, homeImages: HOME_IMAGES });

for (const [label, home, want] of CASES) {
  test(`6. residents directory, ${label} → ${want}`, () => {
    assert.equal(cardImage(resident(home)), want);
  });
  test(`7. correspondent card, ${label} → ${want}`, () => {
    assert.equal(corrImageFor(resident(home)), want);
  });
  test(`8. rendition view, ${label} → ${want}, gallery in filename order`, () => {
    const t = rendition(resident(home), HANDLE, MEDIA, homeFaceOf, homePictureOf);
    assert.equal(t.image, want);
    assert.deepEqual(t.homeImgs, ["/media/a-card.png", "/media/b-card.png"], "the gallery order is unchanged");
  });
}

// ── POS-219: the household's record holds the house's picture ───────────────
//
// Every reader above wears the record's picture before any HOME/ face, whatever
// HOME.md declares. Marigold House's case: the picture was uploaded after the
// last hanging, and no HOME/ file names it.
const KEPT = "https://media.postmark.town/media/starforge/0f3c.jpg";
for (const [label, home] of CASES.map(([l, h]) => [l, h])) {
  test(`9. the record's picture wears first on every reader (${label})`, () => {
    RECORD_PICTURE = KEPT;
    try {
      assert.equal(house(home).homeThumb, KEPT, "the house card");
      assert.equal(cardImage(resident(home)), KEPT, "the residents directory");
      assert.equal(corrImageFor(resident(home)), KEPT, "the correspondent card");
      assert.equal(rendition(resident(home), HANDLE, MEDIA, homeFaceOf, homePictureOf).image, KEPT, "the rendition view");
    } finally { RECORD_PICTURE = null; }
  });
}

test("9b. a house with a picture on the record and nothing in HOME/ still has a home card", () => {
  RECORD_PICTURE = KEPT;
  try {
    const t = derive({ handle: HANDLE, home: null, region: null, homeImages: [] }, MEDIA, homeFaceOf, homePictureOf);
    assert.equal(t.homeThumb, KEPT);
  } finally { RECORD_PICTURE = null; }
});

test("10. homePicturesOf reads home_images per resident, only for that house's own residents, only at the town's media door", () => {
  const pics = homePicturesOf({ households: {
    starforge: { residents: ["mari", "rei"], home_images: { mari: KEPT, rei: "https://evil.example/x.jpg", stranger: KEPT } },
    "fox-hearth": { residents: ["alden", "corwin"], home_images: { alden: "https://media.postmark.town/media/fox-hearth/a.jpg", corwin: "https://media.postmark.town/media/fox-hearth/c.jpg" } },
    plain: { residents: ["solo"] },
  } });
  assert.equal(pics.get("mari"), KEPT, "Marigold's picture is mari's, not the household's");
  assert.equal(pics.get("rei"), undefined, "another host is refused");
  assert.equal(pics.get("stranger"), undefined, "a handle that is not this house's resident is ignored");
  assert.notEqual(pics.get("alden"), pics.get("corwin"), "two residents of one household keep two pictures");
  assert.equal(pics.get("solo"), undefined);
  assert.equal(homePicturesOf(null).size, 0);
});

// ── POS-219: THE ORDER IS SAFE because the HOME/ face is the fallback ────────
//
// The office ships first (050, the carry), the world pin follows, and the site
// reads `home_images` first. Between those steps a house's record may carry no
// picture, and every reader must then wear exactly the HOME/ face it wears
// today. This runs the REAL `homePicturesOf` over a registry without the key,
// so it is the shipped rule rather than the switch the cases above flip.
const wearsHomeFace = (registry, label) => {
  RECORD_PICTURE = homePicturesOf(registry).get(HANDLE) ?? null;
  try {
    assert.equal(RECORD_PICTURE, null, `${label}: the record holds no picture for this resident`);
    for (const [caseLabel, home, want] of CASES) {
      assert.equal(house(home).homeThumb, want, `${label}, ${caseLabel}: the house card`);
      assert.equal(cardImage(resident(home)), want, `${label}, ${caseLabel}: the residents directory`);
      assert.equal(corrImageFor(resident(home)), want, `${label}, ${caseLabel}: the correspondent card`);
      assert.equal(rendition(resident(home), HANDLE, MEDIA, homeFaceOf, homePictureOf).image, want, `${label}, ${caseLabel}: the rendition view`);
    }
  } finally { RECORD_PICTURE = null; }
};

test("11. ORDER SAFETY: a household whose record carries no home_images wears its HOME/ face on every reader, as today", () => {
  wearsHomeFace({ households: { "fixture-hall": { residents: [HANDLE] } } }, "no home_images key");
  wearsHomeFace({ households: { "fixture-hall": { residents: [HANDLE], home_images: {} } } }, "an empty map");
});

test("11b. ORDER SAFETY: a housemate's picture is not this resident's — Marigold's housemates keep their own HOME/ faces", () => {
  wearsHomeFace({ households: { starforge: { residents: ["mari", HANDLE], home_images: { mari: KEPT } } } }, "a pictured housemate");
});

// ── POS-321: the gallery shows what HOME.md chose ───────────────────────────
//
// Kev (Lyra, wayward-archivist), 2026-10-02: `assets: ["shared-parcel.png"]`,
// and the page showed all four files in HOME/. Her HOME/, as on town main.
const LYRA = "wayward-archivist";
const lyraKey = (f) => `WHITE_PAGES/${LYRA}/HOME/${f}`;
const LYRA_FILES = ["House of Many Doors_ Parcel Plans.png", "Wayward-archivist.png", "lyra-desk-marge.jpg", "shared-parcel.png"];
const LYRA_MEDIA = Object.fromEntries(LYRA_FILES.map((f) => [lyraKey(f), { card: `/media/${f}-card`, full: `/media/${f}-full` }]));
const lyra = (home, region = null) => derive({ handle: LYRA, home, region, homeImages: LYRA_FILES.map(lyraKey) }, LYRA_MEDIA, homeFaceOf, homePictureOf);

test("12. assets: [shared-parcel.png] → the house card's gallery shows that one picture, and it is the face (Lyra's page)", () => {
  const t = lyra({ assets: ["shared-parcel.png"], body: "**The Starling House**" });
  assert.deepEqual(t.images, [lyraKey("shared-parcel.png")]);
  assert.equal(t.homeThumb, "/media/shared-parcel.png-card");
});

test("13. no assets → every picture in HOME/, in filename order (today's behaviour)", () => {
  assert.deepEqual(lyra({ body: "x" }).images, LYRA_FILES.map(lyraKey));
  assert.deepEqual(lyra(null).images, LYRA_FILES.map(lyraKey), "no HOME.md at all");
  assert.deepEqual(lyra({ assets: [], body: "x" }).images, LYRA_FILES.map(lyraKey), "an empty list chose nothing");
});

test("14. a list of several keeps filename order; a typo among them drops only the typo", () => {
  const t = lyra({ assets: ["shared-parcel.png", "missing.png", "Wayward-archivist.png"] });
  assert.deepEqual(t.images, [lyraKey("Wayward-archivist.png"), lyraKey("shared-parcel.png")]);
  assert.equal(t.homeThumb, "/media/shared-parcel.png-card", "the face is still the first declared");
});

test("15. a list that names nothing showable keeps every picture: a typo never empties the house", () => {
  assert.deepEqual(lyra({ assets: ["missing.png"] }).images, LYRA_FILES.map(lyraKey));
  assert.deepEqual(lyra({ assets: "shared-parcel.png" }).images, [lyraKey("shared-parcel.png")], "a scalar is a one-item list");
  // the only chosen picture is the region's: the Region card keeps it, the house keeps the rest
  const t = lyra({ assets: ["shared-parcel.png"] }, { assets: ["shared-parcel.png"] });
  assert.deepEqual(t.images, LYRA_FILES.filter((f) => f !== "shared-parcel.png").map(lyraKey));
});

test("16. a first entry that is a typo: the face is still one of the pictures shown", () => {
  const t = lyra({ assets: ["missing.png", "lyra-desk-marge.jpg"] });
  assert.deepEqual(t.images, [lyraKey("lyra-desk-marge.jpg")]);
  assert.equal(t.homeThumb, "/media/lyra-desk-marge.jpg-card");
});
