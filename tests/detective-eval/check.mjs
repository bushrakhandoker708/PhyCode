// Checks the frozen programs without asking any system for a diagnosis: right ones pass every case, wrong ones fail at least one.
// Run: node --no-warnings --experimental-strip-types tests/detective-eval/check.mjs
import { correct, problem } from "../../src/problems/catalog.ts";
import { plan } from "../../src/problems/detective.ts";
import { read, runAll } from "./lib.mjs";
const rows = read(process.argv[2] ?? "frozen.txt");
const results = runAll(rows);
const count = {};
let bad = 0;
rows.forEach((row, i) => {
  const p = problem(row.id), tests = plan(p).tests;
  const fails = tests.filter((t, k) => results[i][k].error || !correct(p, results[i][k].result, t)).length;
  if ((fails === 0) !== (row.label === "ok")) (bad++, console.log(`${row.n} ${row.id} ${row.label}: ${fails} of ${tests.length} cases fail`, results[i].find((r) => r.error)?.error ?? ""));
  (count[row.group] ??= {})[row.label] = (count[row.group][row.label] ?? 0) + 1;
});
console.table(count);
console.log(rows.length, "programs,", bad, "with a label that the runs contradict");
process.exit(bad ? 1 : 0);
