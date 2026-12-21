// POS-1676 probe generator (scratch, never in a tree): turns the branch's test/mail-card-zoom-browser.test.mjs into a /var/tmp probe that builds
// /mail/ with a CHOSEN component file (main's, or the branch's) and a CHOSEN subset of the fixture's cards, so the reported card can be measured alone.
//   node /var/tmp/ui55/pos1676/make-probe.mjs <tree> <component-file> <card indexes, e.g. 0,5> <out.mjs>
import { readFileSync, writeFileSync } from "node:fs";
const [tree, component, picks, out] = process.argv.slice(2);
let s = readFileSync(`${tree}/test/mail-card-zoom-browser.test.mjs`, "utf8");
const swap = (from, to) => { if (!s.includes(from)) throw new Error("probe: not found: " + from.slice(0, 60)); s = s.replace(from, to); };
swap('const ROOT = fileURLToPath(new URL("..", import.meta.url));', `const ROOT = ${JSON.stringify(tree + "/")};`);
swap('from "./helpers/chrome.mjs"', `from ${JSON.stringify(tree + "/test/helpers/chrome.mjs")}`);
swap('from "../src/lib/resident-name.mjs"', `from ${JSON.stringify(tree + "/src/lib/resident-name.mjs")}`);
swap('await import("astro")', `await import(${JSON.stringify(tree + "/node_modules/astro/dist/index.js")})`);
// picks "real": the build's own committed data, unanswered (measure only: the per-view diagnostic; its fixture assertions will not hold)
if (picks === "real") { swap("const SERVED = new Map([", "const SERVED_FIXTURE = new Map(["); swap("let OUT = null,", "const SERVED = new Map();\nlet OUT = null,"); }
// only the chosen cards
swap("const CONTROL = CARDS.length - 1;", `const CARDS = [${picks === "real" ? "0,1,2,3,4,5" : picks}].map((i) => CARDS_ALL[i]);\nconst CONTROL = CARDS.length - 1;`);
swap("const CARDS = [", "const CARDS_ALL = [");
swap("CARDS.at(-2).body", "CARDS_ALL.at(-2).body");
// the page's MailConversations import pointed at the chosen component file
swap('writeFileSync(join(pages, "index.astro"), readFileSync(join(ROOT, "town", "pages", "mail", "index.astro"), "utf8"));',
  `mkdirSync(join(OUT, "parts"), { recursive: true }); writeFileSync(join(OUT, "parts", "MailConversations.astro"), readFileSync(${JSON.stringify(component)}, "utf8"));
  writeFileSync(join(pages, "index.astro"), readFileSync(join(ROOT, "town", "pages", "mail", "index.astro"), "utf8").replace('"@/components/MailConversations.astro"', JSON.stringify(join(OUT, "parts", "MailConversations.astro"))));`);
// SHOTS (optional 5th and 6th arguments: <pictures dir> <set name>): after measuring each view, two whole-viewport frames at the page's own scale 1
// (the meta viewport's initial-scale=1, as a phone opens it; headless emulation would otherwise zoom an over-wide page out to fit): the list's top
// (the reported card) and the card with the unbroken name scrolled to the top. Nothing is clicked or focused.
const [, , , , , , shotsDir, setName] = process.argv;
if (shotsDir) {
  swap("      const m = await p.ev(MEASURE);", `      const m = await p.ev(MEASURE);
      { const dir = ${JSON.stringify(shotsDir)} + "/" + ${JSON.stringify(setName)}; mkdirSync(dir, { recursive: true });
        await p.S("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
        const frame = async (name, js) => { await p.ev(js); await new Promise((ok) => setTimeout(ok, 400));
          const shot = await p.S("Page.captureScreenshot", { format: "png" }); writeFileSync(dir + "/" + view.tag + "-" + name + ".png", Buffer.from(shot.data, "base64")); };
        await frame("reported", "(() => { const l = document.querySelector('[data-thread-list]'); scrollTo({ left: 0, top: l.getBoundingClientRect().top + scrollY - 12, behavior: 'instant' }); })()");
        await frame("unbroken", "(() => { const c = [...document.querySelectorAll('[data-thread-list] > article')].find((a) => a.querySelector('[data-rm=\\"invented-unbroken\\"]')); scrollTo({ left: 0, top: c.getBoundingClientRect().top + scrollY - 12, behavior: 'instant' }); })()"); }`);
}
// the layout checks name fixed card positions; a probe of a subset keeps only the containment checks
s = s.replace(/\/\/ the normal layout is kept[\s\S]*?\n    \} finally/, "\n    } finally");
writeFileSync(out, s);
console.log("probe written", out);
