// sign-out-leaves-no-copy.test.mjs — after a Sign out no storage of this browser holds the sign-in, under any name. Searched by its VALUE, never by a
// list of names, so a copy somebody adds tomorrow is found too.
//
// Both halves are looked for: the access token, and the one that renews it.
//
//   node --test test/sign-out-leaves-no-copy.test.mjs        (the site's own scripts, lifted from its pages and run over pretend storages)
//
// The real pages in a real browser are sign-out-leaves-no-copy-browser.test.mjs's. Flips: take endSignIn out of either Sign out; let it ask
// one storage, one half or whole values only; take forgetLeftCopies out of it, the layout or the World's <head>; let it take any key for a copy. SIGN_OUT_TREE=<a checkout of this repo> asks another tree.

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import vm from "node:vm";

const TREE = process.env.SIGN_OUT_TREE ? pathToFileURL(process.env.SIGN_OUT_TREE + "/") : new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, TREE), "utf8").replace(/\r\n/g, "\n");
const lift = (path, re) => { const m = re.exec(read(path)); assert.ok(m, `${path} no longer has ${re}`); return m[1]; };
const LIB = new URL("src/lib/sign-in-copies.mjs", TREE), copies = existsSync(LIB) ? await import(LIB) : {};

// an invented sign-in, of the office's own shape (43 characters), and keys a person could have put there
const TOKEN = "INVENTED-sign-in_0123456789-abcdefghijklmno", OTHER = "ANOTHER--sign-in_0123456789-abcdefghijklmno";
const RENEWS = "INVENTED-renewing_0123456789-abcdefghijklmn";
const OWN = ["pmk_" + OTHER, "pmc_" + OTHER, "pmb_" + OTHER, "a-key-made-by-hand"];
const signIn = JSON.stringify({ access_token: TOKEN, refresh_token: RENEWS, obtained: Date.now(), expires_in: 3600 });

function storage(kept = {}) {
  const m = new Map(Object.entries(kept));
  return { m, get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k) };
}
const browser = (kept) => ({ L: storage(kept), T: storage() });
const holding = ({ L, T }) => [L, T].flatMap((s) => [...s.m].filter(([k, v]) => [TOKEN, RENEWS].some((x) => (k + v).includes(x))).map(([k]) => k)).sort();

// ── the pages, as far as they touch a sign-in ────────────────────────────────
const townPage = ({ L }) => { if (/\n    try \{ forgetLeftCopies\(window\.localStorage\); \}/.test(read("src/layouts/PostmarkLayout.astro"))) copies.forgetLeftCopies(L); };
const worldPage = ({ L }) => {
  const html = new Function("forgetLeftCopies", lift("town/pages/world.astro", /(const BRIDGE = `[\s\S]*?<\/script>`;)\n/) + "\nreturn BRIDGE;")(copies.forgetLeftCopies);
  vm.runInNewContext(html.replace(/^<script>|<\/script>$/g, ""), { localStorage: L, Date, JSON, String });
};
async function moveInPage({ L, T }) {
  townPage({ L });
  const node = () => ({ children: [], style: {}, value: "", textContent: "", attrs: {}, appendChild(c) { this.children.push(c); return c; }, removeChild(c) { this.children.splice(this.children.indexOf(c), 1); return c; }, insertBefore(c) { return this.appendChild(c); },
    setAttribute(k, v) { this.attrs[k] = v; if (k === "value") this.value = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, addEventListener() {}, focus() {}, scrollIntoView() {}, querySelector() { return null; }, querySelectorAll() { return []; },
    classList: { add() {}, remove() {}, toggle() {} }, get firstChild() { return this.children[0] ?? null; } });
  const root = node(), asked = [], body = (id) => JSON.stringify({ jsonrpc: "2.0", id, result: {} });
  const window = { MCP_PROTO_MANUAL: true, __MCP_FETCH__: async (u, o) => { asked.push(o.headers); const b = body(JSON.parse(o.body).id); return { ok: true, status: 200, headers: { get: () => "application/json" }, text: async () => b }; } };
  const location = { origin: "https://example.invalid", href: "https://example.invalid/", pathname: "/", search: "", protocol: "https:", host: "example.invalid" };
  vm.runInNewContext(read("public/atelier/postmark/join/move-in/mcp-proto.js"), { window, document: { createElement: node, createTextNode: (t) => ({ textContent: t, children: [] }), getElementById: () => root, readyState: "complete", addEventListener() {} }, localStorage: L, sessionStorage: T, location, history: { replaceState() {} }, URL, URLSearchParams, performance, setTimeout, clearTimeout, console });
  assert.match(read("town/pages/join/move-in.astro"), /P\.init\("pm-mcp-machinery"\)[\s\S]{0,200}?arm\(tok\);\n\s*try \{ await bounded\(\(\) => P\.connect\(\)[\s\S]{0,120}?arm\(tok\);/, "the boot this walk repeats");
  const arm = new Function("window", "officeBase", lift("town/pages/join/move-in.astro", /(    function arm\(tok\) \{[\s\S]*?\n    \})/) + "\nreturn arm;")(window, () => "/api"), P = window.MCPProto, tok = JSON.parse(L.getItem("pm.oauth.token"));
  P.init("pm-mcp-machinery"); arm(tok); await P.connect(); arm(tok); await P.callTool("household", { read_shape: "v1" });
  assert.ok(asked.length >= 2 && asked.every((h) => JSON.stringify(h).includes(TOKEN)), "the page really asked, as the reader");
}
const LAYOUT = "src/layouts/PostmarkLayout.astro", KEYS = { token: "pm.oauth.token" };
const clearTokOf = ({ L, T }) => new Function("localStorage", "sessionStorage", "KEYS", "endSignIn", lift(LAYOUT, /\n(      const clearTok = [^\n]*)/) + "\nreturn clearTok;")(L, T, KEYS, copies.endSignIn);
const SIGN_OUTS = {
  "the header's": (b) => new Function("localStorage", "sessionStorage", "clearTok", "paint", "document", "CustomEvent", "forgetDrafts", lift(LAYOUT, /signoutBtn\.addEventListener\("click", \(\) => \{([\s\S]*?)\n      \}\);/))(b.L, b.T, clearTokOf(b), () => {}, { dispatchEvent() {} }, class {}, () => {}),   // an unsent message's going is conversations-draft.test.mjs's
  "the World's": (b) => new Function("localStorage", "sessionStorage", "KEYS", "location", "endSignIn", "forgetDrafts", lift("src/components/WorldSignIn.astro", /signoutBtn\.addEventListener\("click", \(\) => \{([\s\S]*?)\n    \}\);/))(b.L, b.T, KEYS, { reload() {} }, copies.endSignIn, () => {}),
};

for (const [which, signOut] of Object.entries(SIGN_OUTS)) test(`signed in; a town page, the World and the move-in page opened; signed out (${which} button): nothing holds the sign-in`, async () => {
  const b = browser({ "pm.oauth.token": signIn, "pm.other": "stays" });
  townPage(b); worldPage(b); await moveInPage(b);
  assert.deepEqual(holding(b), ["pm.oauth.token", "pm_key"], "while signed in: the site's own, and the one the World's viewer reads");
  signOut(b);
  assert.deepEqual(holding(b), []);
  worldPage(b);
  assert.deepEqual(holding(b), [], "nor after the World is opened again");
  assert.equal(b.L.getItem("pm.other"), "stays");
});

test("a copy under any other name goes with it, at either button: inside other text, in this tab's storage, and the renewing half", () => {
  for (const signOut of Object.values(SIGN_OUTS)) {
    const b = browser({ "pm.oauth.token": signIn, "pm.mcpproto.key": TOKEN, "a name nobody knows": TOKEN, "in json": signIn, "as a header": "Bearer " + TOKEN, "renews": RENEWS, "pm.other": "stays" });
    b.T.setItem("in the tab", TOKEN); b.T.setItem("renews", JSON.stringify({ r: RENEWS })); b.T.setItem("pm.other", "stays");
    signOut(b);
    assert.deepEqual([holding(b), [...b.L.m.keys()], [...b.T.m.keys()]], [[], ["pm.other"], ["pm.other"]]);
  }
});

test("a copy of an EARLIER sign-in goes at the press too: signed in again since the World was opened", () => {
  for (const signOut of Object.values(SIGN_OUTS)) {
    const b = browser({ "pm.oauth.token": signIn, pm_key: OTHER, "pm.mcpproto.key": OTHER, "pm.oauth.handles.cache": "[]" });
    signOut(b);
    assert.deepEqual([...b.L.m.keys()], ["pm.oauth.handles.cache"]);
  }
});

test("the move-in page brought back after a sign-out lets go of the sign-in in its box", () => {
  const src = lift("town/pages/join/move-in.astro", /window\.addEventListener\("pageshow", (\(\) => \{[^\n]*\})\);/), key = { value: TOKEN };
  const shown = (tok) => new Function("window", "getTok", `(${src})();`)({ MCPProto: { _internals: { ui: { key } } } }, () => tok);
  shown({ access_token: TOKEN }); assert.equal(key.value, TOKEN, "still signed in");
  shown(null); assert.equal(key.value, "");
  assert.doesNotThrow(() => new Function("window", "getTok", `(${src})();`)({}, () => null));
});

test("a sign-in the office ended (the header's 401) takes its copies with it as well", () => {
  const b = browser({ "pm.oauth.token": signIn });
  worldPage(b); clearTokOf(b)();
  assert.deepEqual(holding(b), []);
});

test("a key somebody put there is never taken for a copy, at a sign-out or at a visit", () => {
  for (const name of ["pm_key", "pm.mcpproto.key"]) for (const key of OWN) {
    for (const how of [...Object.values(SIGN_OUTS).filter((_, i) => i === 0 || name !== "pm_key"), townPage, worldPage]) { // the World's own button has always cleared its slot, whatever it held
      const b = browser({ [name]: key, "pm.oauth.handles.cache": "[]", ...(how === townPage || how === worldPage ? {} : { "pm.oauth.token": signIn }) });
      how(b);
      assert.equal(b.L.getItem(name), key, `${name} = ${key.slice(0, 6)}…`);
    }
  }
});

test("a copy left from before goes at a visit to any page with the layout and at the World, before its viewer starts", () => {
  for (const visit of [townPage, worldPage]) {
    const left = browser({ pm_key: TOKEN, "pm.mcpproto.key": TOKEN, "pm.mcpproto.history": "[]", "pm.oauth.handles.cache": "[]" });
    visit(left);
    assert.deepEqual([...left.L.m.keys()], ["pm.oauth.handles.cache"]);
    const never = browser({ pm_key: TOKEN });
    visit(never);
    assert.equal(never.L.getItem("pm_key"), TOKEN, "a browser that never held the site's sign-in: not the site's to take");
    const ops = browser({ "pm.mcpproto.key": TOKEN, "pm.mcpproto.cred": JSON.stringify({ shape: "github", for: TOKEN }) });
    visit(ops);
    assert.equal(ops.L.getItem("pm.mcpproto.key"), TOKEN, "the ops page's own sign-in");
    const over = browser({ "pm.mcpproto.key": TOKEN, "pm.mcpproto.cred": JSON.stringify({ shape: "github", for: OTHER }) });
    visit(over);
    assert.equal(over.L.getItem("pm.mcpproto.key"), null, "one the move-in page wrote over it");
  }
});

test("signed in, a visit takes nothing the World's viewer needs; a browser that keeps nothing breaks nothing", () => {
  const b = browser({ "pm.oauth.token": signIn, "pm.oauth.handles.cache": "[]" });
  worldPage(b); townPage(b);
  assert.equal(b.L.getItem("pm_key"), TOKEN);
  const off = { get length() { throw new Error("off"); }, getItem() { throw new Error("off"); }, removeItem() { throw new Error("off"); } };
  for (const s of [null, undefined, off]) { assert.doesNotThrow(() => copies.endSignIn(s, s)); assert.doesNotThrow(() => copies.forgetLeftCopies(s)); }
  for (const none of ["null", "{", JSON.stringify({ access_token: "", refresh_token: null })]) {
    const b2 = browser({ "pm.oauth.token": none, "pm.a": "", "pm.b": "null" }); copies.endSignIn(b2.L, b2.T);
    assert.deepEqual([...b2.L.m.keys()], ["pm.a", "pm.b"], "no readable sign-in: nothing is its copy");
  }
});

test("an open World page reads its bearer at every call, so one in another tab stops acting at the sign-out", () => {
  assert.match(read("src/components/WorldCockpit.astro"), /const bearer = \(\) => \{\n      try \{\n        const t = JSON\.parse\(localStorage\.getItem\(KEYS\.token\)/);
  const viewer = new URL("node_modules/postmark-world/spectator/viewer.mjs", TREE);
  if (existsSync(viewer)) assert.match(readFileSync(viewer, "utf8"), /const pmKey = \(\) => \{ try \{ return localStorage\.getItem\("pm_key"\) \|\| null; \}[^\n]*\n\s*const authHeaders = \(\) => \{ const k = pmKey\(\);/);
});
