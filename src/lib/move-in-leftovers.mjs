// move-in-leftovers.mjs — what the move-in page used to leave in a browser, and how it goes.
//
// Until 1 January 2027 the script that page sends through (public/atelier/postmark/join/move-in/mcp-proto.js) wrote down every call it sent, and the
// sign-in it sent them with. It does neither now. What is left from before goes at the next visit to any page with the town's layout, signed in or not,
// and at every Sign out.
//
// NOT EVERYTHING UNDER THAT NAME IS THE MOVE-IN PAGE'S. On dev the office's own page at /ops/mcp-prototype/ runs the same script on the same origin and
// keeps its keeper's credential there: a GitHub sign-in, which the script records beside it with the very string it was issued for, or a pasted key, which
// the office begins with pm and a letter. Those stay.

/** @param {Storage} storage  the browser's localStorage; one that keeps nothing throws nothing here */
export function forgetMoveInLeftovers(storage) {
  try {
    storage.removeItem("pm.mcpproto.history");
    const held = storage.getItem("pm.mcpproto.key");
    if (held && !/^pm[a-z]_/.test(held) && !String(storage.getItem("pm.mcpproto.cred") ?? "").includes(held)) storage.removeItem("pm.mcpproto.key");
  } catch { /* nothing kept, nothing to forget */ }
}
