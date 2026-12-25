// The tree half of tools/sync-hearths.mjs's CLI, alone: syncTrees over a town checkout, written to the site's household-trees.json exactly as the
// CLI writes it (JSON, 2-space, newline). The hearths and the setup prompt are NOT rewritten (no unrelated snapshot refresh).
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const [site, town] = process.argv.slice(2);
const { syncTrees } = await import(join(site, "tools", "sync-hearths.mjs"));
const trees = syncTrees(town);
writeFileSync(join(site, "src", "data", "postmark", "household-trees.json"), JSON.stringify(trees.rows, null, 2) + "\n");
console.log(`trees: synced ${trees.rows.length}: ${trees.rows.map((r) => r.id).join(", ") || "(none)"}` + (trees.skipped.length ? `  ·  SKIPPED ${trees.skipped.length}: ${trees.skipped.join(", ")}` : "") + (trees.refused.length ? `  ·  REFUSED ${JSON.stringify(trees.refused)}` : ""));
for (const r of trees.rows) console.log(JSON.stringify({ id: r.id, title: r.title, author: r.author, line: r.line, stages: r.stages.map((s) => ({ words: s.words, ext: s.ext, type: s.type, bytes: Buffer.from(s.data, "base64").length })) }));
