// join-keeps-no-copy.test.mjs — what a person sends from the move-in page is never written to the browser's storage. (Their sign-in:
// sign-out-leaves-no-copy.test.mjs.)
//
//   node --test test/join-keeps-no-copy.test.mjs
//
// The page sends through its copy of the office's script (PROVENANCE.md beside it), so that copy is what is run here. The real page is
// join-move-in-browser.test.mjs's. Flips: take the office's older file again, which wrote every call down.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const PROTO = readFileSync(new URL("../public/atelier/postmark/join/move-in/mcp-proto.js", import.meta.url), "utf8");
const OLD = "pm.mcpproto.history";

/** As much of a page as init() builds into, and two storages that remember every write. */
function page(kept = {}) {
  const node = (tag) => ({
    tagName: String(tag).toUpperCase(), children: [], style: {}, value: "", textContent: "", className: "", attrs: {},
    appendChild(c) { this.children.push(c); return c; }, removeChild(c) { this.children.splice(this.children.indexOf(c), 1); return c; },
    insertBefore(c) { this.children.push(c); return c; }, replaceChild(a, b) { this.children[this.children.indexOf(b)] = a; return b; },
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === "value") this.value = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, removeAttribute(k) { delete this.attrs[k]; },
    addEventListener() {}, focus() {}, scrollIntoView() {}, querySelector() { return null; }, querySelectorAll() { return []; },
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, get firstChild() { return this.children[0] ?? null; },
  });
  const writes = [], storage = (had) => { const m = new Map(Object.entries(had)); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { writes.push(`${k} = ${v}`); m.set(k, String(v)); }, removeItem: (k) => void m.delete(k) }; };
  const localStorage = storage(kept), sessionStorage = storage({}), root = node("div"), sent = [];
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
