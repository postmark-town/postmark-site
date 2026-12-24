// what data-invite-mentions carries on the build's data with a live roll (households-read forced live), and whether the page's model is the build's
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
const root = process.argv[2];
const j = (p) => JSON.parse(readFileSync(`${root}/src/data/postmark/${p}`, "utf8"));
const { inviteNames, inviteMentions, inviteMention } = await import(`${root}/src/lib/join-invite.mjs`);
const { mentionRoll } = await import(`${root}/src/lib/resident-mention-roll.mjs`);
const { mentionModel } = await import(`${root}/src/lib/resident-mention.mjs`);
const roll = mentionRoll(j("residents.json"), j("renames.json"), j("media.json"));
const shown = inviteNames({ households: j("households.json"), residents: j("residents.json"), live: true, meeps: j("meep-law.json").meeps });
const t0 = performance.now(); let m; for (let i = 0; i < 20; i++) m = inviteMentions(shown, roll.mentionOf); const ms = (performance.now() - t0) / 20;
const back = JSON.parse(JSON.stringify(m));
const drift = Object.keys(m).filter((n) => !isDeepStrictEqual(inviteMention(n, back, mentionModel), roll.mentionOf(n)));
const whole = Object.fromEntries(Object.keys(m).map((n) => [n, roll.mentionOf(n)]));
console.log(JSON.stringify({ shown: shown.size, mentions: Object.keys(m).length, bytes: JSON.stringify(m).length, whole_model_bytes: JSON.stringify(whole).length,
  ms_per_build_call: +ms.toFixed(3), drift, wright: m.wright }, null, 1));
