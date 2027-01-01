// sign-in-copies.mjs — the site keeps a sign-in in ONE place (auth.mjs § KEYS.token). This is how copies of it under other names go.
//
// WHO COPIES IT. The World's page does, and has to: the viewer reads its bearer from `pm_key`, so the page mirrors the sign-in there before the viewer
// starts (town/pages/world.astro). The move-in page did until 1 January 2027, in `pm.mcpproto.key`, with a list of every call it sent beside it.
//
// SOMEBODY'S OWN KEY IS NEVER TAKEN FOR A COPY. A household key could be pasted into the viewer until August 2026, and on dev the office's own page at
// /ops/mcp-prototype/ keeps its keeper's credential under the move-in page's name.

import { KEYS } from "./auth.mjs";

/**
 * THE ONE WAY A SIGN-IN ENDS IN THIS BROWSER: either Sign out button, and the office's own word (a 401). The sign-in goes, and with it every entry of
 * either storage that holds its value, whatever the name and whatever stands around it, for the access token and for the one that renews it. 43 random
 * characters are in nothing else. Then what is left of an earlier sign-in (below).
 *
 * @param {Storage} local  the browser's localStorage
 * @param {Storage} session  this tab's sessionStorage; either may keep nothing, and then throws nothing here
 */
export function endSignIn(local, session) {
  let values = [];
  try { const t = JSON.parse(local.getItem(KEYS.token) || "null"); values = [t?.access_token, t?.refresh_token].filter((v) => typeof v === "string" && v); } catch { /* unreadable: it only goes */ }
  try { local.removeItem(KEYS.token); } catch { /* nothing kept */ }
  for (const storage of [local, session]) try {
    for (const k of Array.from({ length: storage.length }, (_, i) => storage.key(i))) if (values.some((v) => String(storage.getItem(k)).includes(v))) storage.removeItem(k);
  } catch { /* nothing kept, nothing to forget */ }
  forgetLeftCopies(local);
}

/**
 * What was left from before Sign out did that, at a visit. There's no sign-in to compare with any more, so a copy is known by its look: the office's
 * sign-ins are 43 letters, digits, - and _, where every key it hands out begins with four more (pmk_, pmb_, pmc_). Only a key an operator made by hand
 * could look the same. So the viewer's goes only while no sign-in is held, and only in a browser that has had one of the site's (the header's list of its
 * residents is still there); the ops page's stays when its own record names it.
 *
 * SELF-CONTAINED: the World's page writes this function into its <head> as text, to run before the viewer. It may name nothing outside itself.
 *
 * @param {Storage} storage
 */
export function forgetLeftCopies(storage) {
  try {
    const looksIssued = (v) => /^[A-Za-z0-9_-]{43}$/.test(v || "");
    storage.removeItem("pm.mcpproto.history");
    const moveIn = storage.getItem("pm.mcpproto.key");
    if (looksIssued(moveIn) && !String(storage.getItem("pm.mcpproto.cred") || "").includes(moveIn)) storage.removeItem("pm.mcpproto.key");
    const world = storage.getItem("pm_key");
    if (looksIssued(world) && !storage.getItem("pm.oauth.token") && storage.getItem("pm.oauth.handles.cache") !== null) storage.removeItem("pm_key");
  } catch { /* nothing kept, nothing to forget */ }
}
