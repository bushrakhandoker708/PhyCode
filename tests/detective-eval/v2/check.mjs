// Only runs the programs: right ones must pass every case, wrong ones must fail one. It asks no system for a diagnosis.
import { execFileSync } from "node:child_process";
import { correct } from "../../../src/problems/catalog.ts";
import { plans, setup } from "./ways.mjs";
import { read, runOn } from "../lib.mjs";
export function run(rows) { const pl = plans(rows); return { pl, res: runOn(rows.map((r, i) => ({ code: r.code, fn: setup(r.id).p.fn, cases: pl[i].tests.map(({ args }) => args) }))) }; }
export const fails = (row, plan, results) => { const p = setup(row.id).p; return plan.tests.filter((t, k) => results[k].error || !correct(p, results[k].result, t)).length; };
if (process.argv[1].endsWith("check.mjs")) {
  const rows = read(process.argv[2]), { pl, res } = run(rows); let bad = 0; const count = {};
  rows.forEach((r, i) => { const f = fails(r, pl[i], res[i]); (count[r.group] ??= {})[r.label] = (count[r.group][r.label] ?? 0) + 1; if ((f === 0) !== (r.label === "ok")) (bad++, console.log(r.n, r.id, r.label, f, "of", pl[i].tests.length, "fail", res[i].find((x) => x.error)?.error ?? "")); });
  console.log(JSON.stringify(count)); console.log(rows.length, "programs,", bad, "contradicted by the runs");
}
