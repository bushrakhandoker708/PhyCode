// PhyCode problems: every Python solution must pass its own examples and hidden tests, checked by the page's own rule.
// Run with: node --no-warnings --experimental-strip-types tests/problems.mjs  (needs python on the PATH, or PYTHON set)
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { PROBLEMS, correct } from "../src/problems/catalog.ts";

const HARNESS = `
import json, sys
jobs = json.load(sys.stdin)
out = []
for job in jobs:
    scope = {}
    obj = job.get("object")
    calls = [0]
    def floats(rho, obj=obj):
        calls[0] += 1
        if calls[0] > 60: raise Exception("too many experiments")
        return rho * 9.81 >= obj * 9.81
    scope["floats"] = floats
    exec(job["solution"], scope)
    calls[0] = 0
    out.append(scope[job["fn"]](*job["args"]))
print(json.dumps(out))
`;
let checked = 0;
const jobs = [];
for (const p of PROBLEMS.filter((p) => !p.mission)) {
  assert.ok(p.examples.length >= 2, `${p.id} has two worked examples`);
  assert.ok(p.tests.length >= 4, `${p.id} has hidden tests`);
  assert.ok(p.starter.includes(`def ${p.fn}(`), `${p.id} starter defines ${p.fn}`);
  for (const t of [...p.examples, ...p.tests]) jobs.push({ p, t, solution: p.solution, fn: p.fn, args: t.args, object: t.object });
}
const python = process.env.PYTHON ?? "python";
const got = JSON.parse(execFileSync(python, ["-I", "-c", HARNESS], { input: JSON.stringify(jobs.map(({ p, t, ...rest }) => rest)) }).toString());
jobs.forEach(({ p, t }, i) => {
  assert.ok(correct(p, got[i], t), `${p.id} ${JSON.stringify(t.args)}: the solution gave ${JSON.stringify(got[i])}, expected ${JSON.stringify(p.expected(t))}`);
  checked++;
});
// A starter must not already pass: it would make a problem solved by pressing Submit.
for (const p of PROBLEMS.filter((p) => !p.mission)) {
  const starter = JSON.parse(execFileSync(python, ["-I", "-c", HARNESS], { input: JSON.stringify(p.tests.map((t) => ({ solution: p.starter, fn: p.fn, args: t.args, object: t.object }))) }).toString());
  assert.ok(p.tests.some((t, i) => !correct(p, starter[i], t)), `${p.id}: the starter code already passes`);
}
console.log(`${PROBLEMS.length} problems, ${checked} example and hidden cases solved by the reference Python; no starter passes`);
