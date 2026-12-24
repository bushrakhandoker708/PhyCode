// Runs the programs of a file and writes what each way may read: the code, and the short list of numbers from the run.
// Run: node --no-warnings --experimental-strip-types tests/detective-eval/features.mjs train.txt <out.json>
import { writeFileSync } from "node:fs";
import { problem } from "../../src/problems/catalog.ts";
import { plan } from "../../src/problems/detective.ts";
import { FEATURES, features } from "./evidence.ts";
import { read, runAll } from "./lib.mjs";
const rows = read(process.argv[2]);
const results = runAll(rows);
writeFileSync(process.argv[3], JSON.stringify({ names: FEATURES, rows: rows.map((row, i) => ({ ...row, x: features(problem(row.id), plan(problem(row.id)), results[i]) })) }));
console.log(rows.length, "programs");
