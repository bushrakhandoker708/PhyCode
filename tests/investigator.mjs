// The investigator: the equations are right, every suspect of a single change is found again, and nothing is named without proof.
// Run: node --no-warnings --experimental-strip-types tests/investigator.mjs
import assert from "node:assert/strict";
import { near, problem } from "../src/problems/catalog.ts";
import { META, plan } from "../src/problems/detective.ts";
import { investigate, told } from "../src/problems/investigator.ts";
import { LAWS, reference, suspects } from "../src/problems/suspects.ts";
let made = 0, bits = 0, asked = 0;
const t0 = performance.now();
for (const [id, law] of Object.entries(LAWS)) {
  const p = problem(id), meta = META[id], todo = plan(p);
  const run = (f) => todo.tests.map(({ args }) => { const y = f(args); return Number.isFinite(y) ? { result: y } : { error: "x" }; });
  // The equation itself is the checked reference.
  for (const t of todo.tests) assert.ok(near(reference(law)(t.args), p.expected(t), 1e-9), `${id}(${t.args}): the equation gives ${reference(law)(t.args)}, right is ${p.expected(t)}`);
  assert.equal(investigate(p, law, meta, todo, run((args) => p.expected({ args })), ""), null, id);
  const all = suspects(law, meta, null);
  for (const s of all) {
    const results = run(s.give);
    const found = investigate(p, law, meta, todo, results, "");
    if (!found) continue; // The change makes no difference in this problem.
    assert.ok(found.left.some((x) => x.id === s.id), `${id}: ${s.id} is lost`);
    assert.ok(found.kinds.includes(s.kind) || found.left.find((x) => x.id === s.id).share < 0.05 || found.level === "one", `${id}: ${s.id} ${s.kind} not in ${found.kinds}`);
    for (const x of found.left) todo.tests.forEach(({ args }, i) => { const y = x.give(args); assert.ok("result" in results[i] ? near(y, results[i].result, 1e-6) || (!Number.isFinite(y) && [0, -1].includes(results[i].result)) : !Number.isFinite(y), `${id}: ${x.id} does not give every number`); });
    made++; bits += found.steps.length; asked += found.level === "ask";
  }
}
assert.equal(told([{ s: { give: () => 1 }, w: 1 }, { s: { give: () => 2 }, w: 1 }], []), 1);
assert.equal(told([{ s: { give: () => 1 }, w: 1 }, { s: { give: () => 1 }, w: 1 }], []), 0);
console.log(`investigator ok: ${made} suspects in ${Object.keys(LAWS).length} problems found again, ${(bits / made).toFixed(1)} tests each, ${asked} end in a question, ${((performance.now() - t0) / made).toFixed(1)} ms each`);
