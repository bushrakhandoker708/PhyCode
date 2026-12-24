// node --no-warnings --experimental-strip-types tests/detective-eval/v2/make-features.mjs train.txt <out.json>
import { writeFileSync } from "node:fs";
import { read } from "../lib.mjs";
import { run } from "./check.mjs";
import { CODE, codeFeatures, RUN, runFeatures } from "./features.ts";
import { setup } from "./ways.mjs";
const rows = process.argv[2].split(",").flatMap((f) => read(f)), { pl, res } = run(rows);
const made = rows.map((r, i) => { const { p, meta } = setup(r.id); return { ...r, run: runFeatures(p, meta, pl[i], res[i]), text: codeFeatures(r.code, meta) }; });
if (made[0].run.length !== RUN.length || made[0].text.length !== CODE.length) throw new Error(`names ${RUN.length} ${CODE.length}, numbers ${made[0].run.length} ${made[0].text.length}`);
writeFileSync(process.argv[3], JSON.stringify({ RUN, CODE, rows: made }));
console.log(made.length, "programs,", RUN.length, "numbers of the run,", CODE.length, "of the code");
