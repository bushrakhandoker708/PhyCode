// Phi Diagnose: the browser code must give the same scores and the same step as scikit-learn, on the sealed set and hard inputs.
// Run with: node --no-warnings --experimental-strip-types tests/diagnose-parity.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { diagnose, scores, validModel, wordTokens, charGrams } from "../src/mission/diagnoseModel.ts";
import { ALLOWED } from "../src/mission/mentor.ts";

const parity = JSON.parse(fs.readFileSync(new URL("./diagnose/parity3.json", import.meta.url), "utf8"));
const model = JSON.parse(fs.readFileSync(new URL(`../public/models/${parity.model}`, import.meta.url), "utf8"));
assert.ok(validModel(model), "the model file has the expected shape");
assert.deepEqual(model.allowed, ALLOWED, "the model's allowed steps are the product's");
assert.equal(validModel({ ...model, coef: model.coef.slice(1) }), false, "a broken file is refused");
assert.equal(validModel(null), false);

let worst = 0, sameStep = 0, sealedRight = 0, sealed = 0;
for (const c of parity.cases) {
  const s = scores(model, c.text, c.finding);
  s.forEach((v, k) => (worst = Math.max(worst, Math.abs(v - c.scores[k]))));
  const d = diagnose(model, c.text, c.finding);
  // The model's own pick must match Python's; the extra "no known word" question is checked below.
  if (d.best === c.pick) sameStep++;
  else console.log("different step:", JSON.stringify(c.text).slice(0, 60), d.best, c.pick);
  if (c.expect) {
    sealed++;
    sealedRight += d.step === c.expect;
  }
}
console.log(`${parity.cases.length} cases: same step ${sameStep}, largest score difference ${worst.toExponential(2)}; sealed ${sealedRight}/${sealed}`);
assert.equal(sameStep, parity.cases.length);
assert.ok(worst < 1e-9, `scores differ by ${worst}`);

// Bengali vowel signs split words in Python's \w, so they must here too.
assert.deepEqual(wordTokens("ভর বেশি"), ["ভর"]);
assert.deepEqual(charGrams("ab"), [" a", "ab", "b ", " ab", "ab ", " ab "]);
// Malformed input never throws, and the step is always allowed.
for (const text of ["", "\u0000", "🚀".repeat(500), "<script>alert(1)</script>"]) {
  const d = diagnose(model, text, "returns-failing-speed");
  assert.ok(ALLOWED["returns-failing-speed"].includes(d.step));
}
assert.equal(diagnose(model, "anything", "not-a-finding").step, "clarify");
assert.equal(diagnose(model, "!!!", "returns-failing-speed").step, "clarify", "nothing known: ask");
assert.equal(diagnose(model, "!!!", "returns-failing-speed").unsure, true);
const t0 = performance.now();
for (let i = 0; i < 200; i++) diagnose(model, "I returned low because the loop had finished and low was close enough", "returns-failing-speed");
console.log(`about ${((performance.now() - t0) / 200).toFixed(2)} ms per diagnosis; model file ${(fs.statSync(new URL(`../public/models/${parity.model}`, import.meta.url)).size / 1e6).toFixed(2)} MB`);
console.log("parity ok");
