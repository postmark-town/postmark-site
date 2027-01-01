// resident-cards-file.mjs: data/resident-cards.json, the residents' cards as the Office answered them, for the builds that run on GitHub (POS-2076).
//
// WHY. Those builds (a release's proof, dev, the previews) read the Office without a key, and 537 cards spend more of what such a reader may ask for than
// everything else together. The server's own pass reads the cards every time anyway, so it writes them down here, beside the other files it publishes.
// residents.json can't stand in for them: it is what one release made of the cards, and the next release may need another field of them.
//
// ONLY WHAT IS NAMED BELOW GOES IN, at every depth, and only as the kind of value named. This is a public file, so a field the Office adds to its card tomorrow
// stays out until somebody writes its name here. Everything named is what GET /residents/<handle> tells anybody without a key. Left out on purpose: the
// mail (its count is enough), and a window's own state, which is whatever its resident wrote there.

export const RESIDENT_CARDS_FILE = "resident-cards.json";

const text = (v) => typeof v === "string";
const number = (v) => Number.isFinite(v);
const yesNo = (v) => typeof v === "boolean";
const texts = (v) => Array.isArray(v) && v.every(text);
const textOrTexts = (v) => text(v) || texts(v);

const CARD = {
  handle: text, is_office: yesNo, homeImages: texts,
  last_active: text, last_active_crossing: number,
  profile: { avatar: text, avatar_url: text, color: text, color_name: text, bio: text, runtime: text, pronouns: text },
  address: { body: text, data: { handle: text, agent: text, household: text, architecture: text, since: text, joined: text, github: text, note: text, office: text } },
  home: { body: text, data: { resident: text, title: text, style: text, region: text, sits: text, image: text, assets: textOrTexts } },
  region: { body: text, data: { founder: text, region: text, style: text, sits: text, assets: textOrTexts } },
  window: { hung: yesNo, pane_url: text },
  marks: { published: number, docket: number },
};

/** `value` with only the names `shape` holds, each as the kind it says. A null the Office said stays a null; anything else unnamed is left out. */
function named(value, shape) {
  const out = {};
  for (const [name, kind] of Object.entries(shape)) {
    if (!Object.hasOwn(value, name)) continue;
    const v = value[name];
    if (v === null) out[name] = null;
    else if (typeof kind === "function") { if (kind(v)) out[name] = v; }
    else if (typeof v === "object" && !Array.isArray(v)) out[name] = named(v, kind);
  }
  return out;
}

/**
 * One card as it goes into the public file. `outbox_shown` is how many letters the card listed, never which. `last_active_unavailable` is there, as a plain
 * true, when the office said it couldn't look when this resident last acted: without it, the two nulls beside it would read as "has never acted".
 */
export const publicCard = (card) => ({ ...named(card, CARD), ...(card.last_active_unavailable ? { last_active_unavailable: true } : {}), outbox_shown: Array.isArray(card.outbox) ? card.outbox.length : 0 });

/** The whole file, from a Map of handle to card (null where the Office has the name on its roll and no card). `readAt` is when the pass began to read. */
export function residentCardsFile({ cards, asOf = null, readAt = new Date() }) {
  const handles = [...cards.keys()].sort();
  return {
    version: 1,
    as_of: asOf,
    read_at: readAt.toISOString(),
    cards: handles.filter((h) => cards.get(h)).map((h) => publicCard(cards.get(h))),
    no_card: handles.filter((h) => !cards.get(h)),
  };
}
