// The question after a repair: every answer must follow from the checked physics. The highlighted place must be in the student's own line.
import assert from "node:assert/strict";
import { problem } from "../src/problems/catalog.ts";
import { META } from "../src/problems/detective.ts";
import { placeOf } from "../src/problems/pointer.ts";
import { newQuestion, powerOf } from "../src/problems/transfer.ts";
import { remembered } from "../src/problems/mistakes.ts";
let asked = 0;
for (const id of Object.keys(META)) META[id].inputs.forEach((_, arg) => {
  const p = problem(id), q = newQuestion(p, arg);
  if (!q) return;
  asked++;
  assert.equal(q.options.length, 4); assert.equal(new Set(q.options).size, 4, q.options.join());
  const by = /nine times/.test(q.text) ? 9 : 3, at = (k) => p.expected({ args: META[id].inputs.map(({ from }, i) => (i === arg ? from * k : from)) });
  const said = q.options[q.right], real = at(by) / at(1), told = said.startsWith("1/") ? 1 / Number(said.slice(2).split(" ")[0]) : Number(said.split(" ")[0]);
  assert.ok(Math.abs(told / real - 1) < 0.01, `${id} ${arg}: ${said}, physics ${real}`);
});
assert.equal(powerOf(problem("kinetic-energy"), 1), 2); assert.equal(powerOf(problem("latest-brake"), 0), null, "braking in time is no power law");
const src = "import math\n\ndef kinetic_energy(m, v):\n    # the speed\n    return 0.5 * m * v\n", place = placeOf("kinetic-energy", src, { series: { arg: 1, rows: [] } });
assert.equal(place.line, 5); assert.equal(place.text.slice(place.from, place.to), "0.5 * m * v"); assert.deepEqual(place.parts.map(({ from, to }) => place.text.slice(from, to)), ["v"]);
assert.equal(placeOf("kinetic-energy", "def kinetic_energy(m, v):\n    while v:\n        v = 0\n    return m\n", { series: null }), null);
const base = { id: "kinetic-energy", at: 1, what: "", cause: null, reviews: [], seen: { says: "Your code predicts that doubling the speed doubles the energy.", arg: 1 } };
assert.equal(remembered(base), null, "nothing to remember before the repair");
assert.match(remembered({ ...base, repairedAt: 2, tries: 2, check: { at: 3, first: true, text: "Q", said: "9 times as large" } }), /doubling the speed doubles the energy.*attempt 2.*first try/s);
assert.doesNotMatch(remembered({ ...base, repairedAt: 2, tries: 2, helped: true }), /without|question/);
console.log(`transfer ok: ${asked} questions in ${Object.keys(META).length} problems agree with the physics`);
