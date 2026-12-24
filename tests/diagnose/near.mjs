/** Phi Diagnose v3 on its frozen test without the sentences that are close to a training sentence (see audit.py). Run: node --no-warnings --experimental-strip-types tests/diagnose/near.mjs */
import fs from "node:fs";
import { diagnose } from "../../src/mission/diagnoseModel.ts";
const read = (name) => JSON.parse(fs.readFileSync(new URL(name, import.meta.url), "utf8"));
const model = read("../../public/models/phi-diagnose-v3.json"), { rows } = read("./benchmark3.json");
const { review, thresholds } = read("../../docs/evidence-2026-12-24/diagnose/leakage.json");
const near = new Set(review.filter((r) => r.set === "benchmark3").map((r) => r.text));
const say = (name, list) => {
  const got = list.map((r) => ({ want: r.expect, step: diagnose(model, r.text, r.finding).step })), taught = got.filter((r) => r.step !== "clarify"), right = taught.filter((r) => r.step === r.want).length;
  console.log(`${name}: ${list.length} sentences, taught ${taught.length} (${((100 * taught.length) / list.length).toFixed(1)}%), right ${right} (${((100 * right) / taught.length).toFixed(1)}%)`);
};
console.log("close means", JSON.stringify(thresholds));
say("all", rows); say("without close ones", rows.filter((r) => !near.has(r.text))); say("only close ones", rows.filter((r) => near.has(r.text)));
