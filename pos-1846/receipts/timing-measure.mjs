// measure.mjs — POS-1846: the same read, base and head, on the same live-sized input (the site's committed households.json and
// residents.json: 90 households, 134 residents), forced live:true as a fetched registry is. Times `inviteNames` and `inviteRoll`, the build-time
// work the /join/ page does once per build, and the client's `invitePage` lookup over the shown set. Not a page timing.
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";

const here = new URL(".", import.meta.url);
const households = JSON.parse(readFileSync(new URL("households.json", here), "utf8"));
const residents = JSON.parse(readFileSync(new URL("residents.json", here), "utf8"));
const MEEPS = ["architect", "bugcatcher", "illuminator", "postmaster", "registrar", "worldkeeper"];
const RUNS = 2000;

for (const which of ["base", "head"]) {
  const m = await import(new URL(`join-invite.${which}.mjs`, here));
  const input = { households, residents, live: true, ...(which === "head" ? { meeps: MEEPS } : {}) };
  for (let i = 0; i < 200; i++) m.inviteNames(input);   // warm
  const t0 = performance.now();
  let shown;
  for (let i = 0; i < RUNS; i++) shown = m.inviteNames(input);
  const tNames = (performance.now() - t0) / RUNS;
  const roll = m.inviteRoll(input);
  const t1 = performance.now();
  for (let i = 0; i < RUNS; i++) m.invitePage("?invite=hh:starforge", null, { roll, shown });
  const tPage = (performance.now() - t1) / RUNS;
  console.log(JSON.stringify({ which, roll: roll.size, shown: shown.size, inviteNames_ms: +tNames.toFixed(4), invitePage_ms: +tPage.toFixed(5),
    starforge: shown.has("hh:starforge"), wright: shown.has("wright"), illuminator: shown.has("illuminator"), the_town: shown.has("hh:the-town") }));
}
