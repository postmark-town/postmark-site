// the labelled below-ceiling example for CORE-375's numbers pictures: the committed economy.json with ρ set to 0.25 (its ceiling stays 0.5), for
// one picture build only; restored byte for byte from economy.committed.bak afterwards
import { readFileSync, writeFileSync } from "node:fs";
const f = process.argv[2];
const e = JSON.parse(readFileSync(f, "utf8"));
e.rho = 0.25;
writeFileSync(f, JSON.stringify(e, null, 2) + "\n");
console.log(`economy.json: rho ${e.rho}, ceiling ${e.rho_constitutional_ceiling} (INVENTED for the picture build)`);
