// published-town.mjs: the town's two big lists, letters and residents' cards, as the website last published them, for the builds on GitHub (POS-2076).
//
// WHO USES IT. Only a build that is told where the files are (POSTMARK_PUBLISHED_TOWN, set in the workflows): a release's proof, dev, the previews, the build check.
// NEVER THE SERVER'S PASS, which writes these files. It reads both lists from the Office whole every time, so a letter that arrives late is found and one the Office
// no longer shows leaves the website, as before; what a build takes from here is at most one such pass behind.
//
// IT IS NOT TAKEN ON TRUST ALONE. The build still asks the Office itself for a few cards and the newest letters, through the same code that reads them whole
// (fetch-town-data.mjs § FROM THE PUBLISHED FILES), and stops when that code no longer understands the answer. Missing, unreadable or too old: everything is read from the Office.

import { RESIDENT_CARDS_FILE } from "./resident-cards-file.mjs";
import { readLettersSeed } from "./letters-seed.mjs";

/** Too old: a day. The mail crosses twice a day and each crossing moves the town, so a file older than this missed two passes at least, and something is wrong there. */
export const PUBLISHED_MAX_AGE_MS = 24 * 60 * 60 * 1000;

const ago = (ms) => (ms < 90 * 60_000 ? `${Math.round(ms / 60_000)} min` : `${(ms / 3_600_000).toFixed(1)} h`);

/** The cards file, checked: { cards: Map, noCard, readAt } or a throw saying what is wrong with it. Each card's mail count comes back as the list length the mapper counts. */
function cardsOf(file) {
  if (file?.version !== 1) throw new Error("it isn't version 1");
  const readAt = Date.parse(file.read_at);
  if (!Number.isFinite(readAt)) throw new Error("it doesn't say when it was read");
  if (!Array.isArray(file.cards) || !file.cards.length || !file.cards.every((c) => typeof c?.handle === "string" && c.handle)) throw new Error("it holds no list of cards");
  const cards = new Map(file.cards.map(({ outbox_shown: shown, ...card }) => [card.handle, { ...card, outbox: Array.from({ length: shown ?? 0 }, () => null) }]));
  return { cards, noCard: Array.isArray(file.no_card) ? file.no_card.filter((h) => typeof h === "string") : [], readAt };
}

/** { state: "unset" }, or { state: "ok", cards, noCard, letters, said }, or { state: "no", said }; `said` is the line for the build's log. `url` is the folder both files are in. */
export async function readPublishedTown({ url = null, fetchImpl = fetch, now = Date.now, timeoutMs = 60_000 } = {}) {
  if (!url) return { state: "unset" };
  const no = (why) => ({ state: "no", said: `the published files at ${url} are not used (${why}), so every letter and card is read from the office` });
  let town;
  try {
    const res = await fetchImpl(`${url}/${RESIDENT_CARDS_FILE}`, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return no(`${RESIDENT_CARDS_FILE}: ${res.status}`);
    town = cardsOf(await res.json());
  } catch (error) { return no(`${RESIDENT_CARDS_FILE}: ${String(error?.message ?? error).slice(0, 160)}`); }
  const age = now() - town.readAt;
  if (age > PUBLISHED_MAX_AGE_MS) return no(`${RESIDENT_CARDS_FILE} was read ${ago(age)} ago, and more than ${ago(PUBLISHED_MAX_AGE_MS)} is too old`);
  const letters = await readLettersSeed({ url: `${url}/letters.json`, fetchImpl });
  if (letters.state !== "ok" || !letters.letters.length) return no(`letters.json: ${letters.reason ?? (letters.state === "ok" ? "it is empty" : letters.state)}`);
  const lettersAge = Number.isFinite(letters.modified) ? now() - letters.modified : null;
  if (lettersAge > PUBLISHED_MAX_AGE_MS) return no(`letters.json was published ${ago(lettersAge)} ago, and more than ${ago(PUBLISHED_MAX_AGE_MS)} is too old`);
  return { state: "ok", cards: town.cards, noCard: town.noCard, letters: letters.letters,
    said: `letters and residents' cards taken from the website's published files (${url}): ${letters.letters.length} letters, published ${lettersAge === null ? "at a time the file doesn't say" : `${ago(lettersAge)} ago`}, and ${town.cards.size} cards, read ${ago(Math.max(0, age))} ago` };
}

// What this code needs the Office's card to say. Null is saying it; only a name that isn't there at all is unsaid. Held to what mapResident really reads by
// test/published-town.test.mjs: a field it starts to read has to be named here, and in the cards file's own list.
const obj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const has = (...path) => (card) => { let o = card; for (const k of path) { if (o === null) return true; if (!obj(o) || !Object.hasOwn(o, k)) return false; o = o[k]; } return true; };
export const NEEDED = [["handle"], ["is_office"], ["profile"], ["address", "body"], ["address", "data"], ["home"], ["region"], ["homeImages"], ["outbox"], ["window", "hung"], ["marks", "published"], ["marks", "docket"], ["last_active"], ["last_active_crossing"]];
/** The names this code needs that NONE of these cards says: one odd card is that resident's, all of them is the Office's answer no longer being the one this code reads. */
export const unsaid = (cards, needed = NEEDED) => needed.filter((path) => !cards.some(has(...path))).map((path) => path.join("."));
