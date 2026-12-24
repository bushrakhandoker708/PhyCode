// Compares two versions of the shipped model, as students get it, on every frozen synthetic set. The rules for replacing v1 are in V2-PLAN.md.
import fs from "node:fs";
import { diagnose } from "../../src/mission/diagnoseModel.ts";
const read = (name) => JSON.parse(fs.readFileSync(new URL(name, import.meta.url), "utf8"));
const rowsOf = { benchmark2: read("./benchmark2.json").rows, benchmark: read("./benchmark.json").rows, "uncertainty-test": read("./uncertainty-test.json").rows, sealed: read("./sealed.json").pairs.flatMap((p) => [p.a, p.b].map((s) => ({ ...s, finding: p.finding }))) };
for (const [set, rows] of Object.entries(rowsOf))
  for (const v of [1, 2, 3]) {
    const model = read(`../../public/models/phi-diagnose-v${v}.json`);
    const picks = rows.map((r) => diagnose(model, r.text, r.finding).step);
    const count = (test) => rows.filter((r, i) => test(r, picks[i])).length;
    const by = (key) => Object.entries(rows.reduce((all, r, i) => { const k = r[key]; if (k) { all[k] ??= [0, 0]; all[k][1]++; all[k][0] += picks[i] === r.expect; } return all; }, {})).map(([k, [a, b]]) => `${k} ${a}/${b}`).join(", ");
    console.log(`${set} v${v}: right ${count((r, p) => p === r.expect)}/${rows.length}, wrong step ${count((r, p) => p !== "clarify" && p !== r.expect)}, asked needlessly ${count((r, p) => p === "clarify" && r.expect !== "clarify")} | ${by("expect")} | ${by("lang")}`);
  }
