// join-keeps-no-copy.test.mjs — what a person sends from the move-in page is never written to the browser's storage, and neither is their sign-in: after
// a Sign out no storage holds it, under any name.
//
//   node --test test/join-keeps-no-copy.test.mjs
//
// The page sends through its copy of the office's script (PROVENANCE.md beside it), so that copy is what is run here. The real page is
// join-move-in-browser.test.mjs's. Flips: take the office's older file again, which wrote every call and the sign-in down; take the clean-up out of either
// Sign out. SIGN_OUT_TREE=<a checkout of this repo> asks another tree the same questions.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import vm from "node:vm";

const TREE = process.env.SIGN_OUT_TREE ? pathToFileURL(process.env.SIGN_OUT_TREE + "/") : new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, TREE), "utf8").replace(/\r\n/g, "\n");
const PROTO = read("public/atelier/postmark/join/move-in/mcp-proto.js");
const OLD = "pm.mcpproto.history";

/** As much of a page as init() builds into, and two storages that remember every write; `shared` is a localStorage another page here used. */
function page(kept = {}, shared = null) {
  const node = (tag) => ({
    tagName: String(tag).toUpperCase(), children: [], style: {}, value: "", textContent: "", className: "", attrs: {},
    appendChild(c) { this.children.push(c); return c; }, removeChild(c) { this.children.splice(this.children.indexOf(c), 1); return c; },
    insertBefore(c) { this.children.push(c); return c; }, replaceChild(a, b) { this.children[this.children.indexOf(b)] = a; return b; },
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === "value") this.value = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, removeAttribute(k) { delete this.attrs[k]; },
    addEventListener() {}, focus() {}, scrollIntoView() {}, querySelector() { return null; }, querySelectorAll() { return []; },
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, get firstChild() { return this.children[0] ?? null; },
  });
  const writes = [], storage = (had) => { const m = new Map(Object.entries(had)); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { writes.push(`${k} = ${v}`); m.set(k, String(v)); }, removeItem: (k) => void m.delete(k) }; };
  const localStorage = shared ?? storage(kept), sessionStorage = storage({}), root = node("div"), sent = [];
  const window = { MCP_PROTO_MANUAL: true, __MCP_FETCH__: async (url, o) => {
    sent.push(o.body); const id = JSON.parse(o.body).id, body = JSON.stringify({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: "{}" }] } });
    return { ok: true, status: 200, headers: { get: () => "application/json" }, text: async () => body, json: async () => JSON.parse(body) };
  } };
  const location = { origin: "https://example.invalid", href: "https://example.invalid/", pathname: "/", search: "", protocol: "https:", host: "example.invalid" };
  vm.runInContext(PROTO, vm.createContext({ window, document: { createElement: node, createTextNode: (t) => ({ textContent: t, children: [] }), getElementById: () => root, readyState: "complete", addEventListener() {} }, localStorage, sessionStorage, location, history: { replaceState() {} }, URL, URLSearchParams, performance, setTimeout, clearTimeout, console }));
  return { P: window.MCPProto, localStorage, sessionStorage, writes, sent };
}

test("what a call carries never reaches the browser's storage, and is still on the page's own list", async () => {
  const { P, writes, sent } = page();
  assert.ok(P.init("root"));
  const entry = await P.callTool("household", { do: "declare", args: { card: "WORDS-A-PERSON-TYPED" } });
  assert.equal(entry.ok, true);
  assert.ok(sent.some((b) => b.includes("WORDS-A-PERSON-TYPED")), "the call was really sent");
  assert.deepEqual(writes.filter((w) => w.includes("WORDS-A-PERSON-TYPED") || w.startsWith(OLD)), []);
  assert.equal(P._internals.state.history[0].args.args.card, "WORDS-A-PERSON-TYPED", "the open page can still show and repeat it");
});

test("what an older version left is removed when the page starts, and not read back", () => {
  const { P, localStorage } = page({ [OLD]: JSON.stringify([{ ts: 1, tool: "household", args: { card: "LEFT-FROM-BEFORE" }, ok: true, ms: 1, status: 200 }]), "pm.other": "stays" });
  P.init("root");
  assert.equal(localStorage.getItem(OLD), null);
  assert.equal(localStorage.getItem("pm.other"), "stays");
  assert.equal(P._internals.state.history.length, 0);
});

// ── the sign-in ──────────────────────────────────────────────────────────────
// The site's own code, lifted from its pages and run: how the move-in page lends its sign-in to the script, and what each Sign out does.

const TOKEN = "INVENTED-SIGN-IN-VALUE";
const lift = (path, re) => { const m = re.exec(read(path)); assert.ok(m, `${path} no longer has ${re}`); return m[1]; };
const leftovers = existsSync(new URL("src/lib/move-in-leftovers.mjs", TREE)) ? await import(new URL("src/lib/move-in-leftovers.mjs", TREE)) : {};
/** Every entry of these storages that holds `value`, whatever its name. */
const holding = (value, ...storages) => storages.flatMap((s) => [...s.m].filter(([k, v]) => k.includes(value) || v.includes(value)).map(([k]) => k));

/** The move-in page as its boot drives the script: mounted, armed, connected, armed, asked. */
async function openMoveIn(shared) {
  const o = page({}, shared), tok = JSON.parse(shared.getItem("pm.oauth.token"));
  assert.match(read("town/pages/join/move-in.astro"), /P\.init\("pm-mcp-machinery"\)[\s\S]{0,200}?arm\(tok\);\n\s*try \{ await bounded\(\(\) => P\.connect\(\)[\s\S]{0,120}?arm\(tok\);/, "the boot this walk repeats");
  const arm = new Function("window", "officeBase", `${lift("town/pages/join/move-in.astro", /(    function arm\(tok\) \{[\s\S]*?\n    \})/)}\nreturn arm;`)({ MCPProto: o.P }, () => "/api");
  o.P.init("pm-mcp-machinery"); arm(tok); await o.P.connect(); arm(tok); await o.P.callTool("household", { read_shape: "v1" });
  assert.ok(o.sent.length >= 2, "the page really asked");
  return o;
}
const SIGN_OUTS = {
  "the header's": (L, T) => new Function("localStorage", "sessionStorage", "clearTok", "paint", "document", "CustomEvent", "forgetMoveInLeftovers", lift("src/layouts/PostmarkLayout.astro", /signoutBtn\.addEventListener\("click", \(\) => \{([\s\S]*?)\n      \}\);/))(L, T, () => L.removeItem("pm.oauth.token"), () => {}, { dispatchEvent() {} }, class {}, leftovers.forgetMoveInLeftovers),
  "the World's": (L, T) => new Function("localStorage", "sessionStorage", "KEYS", "location", "forgetMoveInLeftovers", lift("src/components/WorldSignIn.astro", /signoutBtn\.addEventListener\("click", \(\) => \{([\s\S]*?)\n    \}\);/))(L, T, { token: "pm.oauth.token" }, { reload() {} }, leftovers.forgetMoveInLeftovers),
};

for (const [which, signOut] of Object.entries(SIGN_OUTS)) test(`signed in, the move-in page opened, signed out (${which} button): no storage holds the sign-in, under any name`, async () => {
  const { localStorage: L } = page({ "pm.oauth.token": JSON.stringify({ access_token: TOKEN, obtained: Date.now(), expires_in: 3600 }), "pm.other": "stays" });
  const { sessionStorage: T } = await openMoveIn(L);
  assert.deepEqual(holding(TOKEN, L, T), ["pm.oauth.token"], "while signed in, the site's own is the only one");
  signOut(L, T);
  assert.deepEqual(holding(TOKEN, L, T), []);
  assert.equal(L.getItem("pm.other"), "stays");
});

test("a copy left from before goes at a visit and at each Sign out; what the ops page's keeper gave it stays", () => {
  const run = (had, how) => { const { localStorage: L, sessionStorage: T } = page(had); how(L, T); return L.getItem("pm.mcpproto.key"); };
  assert.match(read("src/layouts/PostmarkLayout.astro"), /\n    try \{ forgetMoveInLeftovers\(window\.localStorage\); \}/, "the layout does it at every visit");
  for (const how of [leftovers.forgetMoveInLeftovers, ...Object.values(SIGN_OUTS)]) {
    assert.equal(run({ "pm.mcpproto.key": TOKEN }, how), null);
    assert.equal(run({ "pm.mcpproto.key": TOKEN, "pm.mcpproto.cred": JSON.stringify({ shape: "github", for: "ANOTHER" }) }, how), null, "written over the ops page's");
    assert.equal(run({ "pm.mcpproto.key": TOKEN, "pm.mcpproto.cred": JSON.stringify({ shape: "github", for: TOKEN }) }, how), TOKEN, "the ops page's own GitHub sign-in");
    for (const key of ["pmk_x", "pmc_x", "pmb_x"]) assert.equal(run({ "pm.mcpproto.key": key }, how), key, "a key pasted there");
  }
  for (const none of [null, undefined, { removeItem() { throw new Error("storage is off"); } }]) assert.doesNotThrow(() => leftovers.forgetMoveInLeftovers(none));
});
