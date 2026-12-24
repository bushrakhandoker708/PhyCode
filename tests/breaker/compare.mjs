// How many wrong programs that pass every ordinary test does "Break My Algorithm" catch?
// Run: node --no-warnings --experimental-strip-types tests/breaker/compare.mjs   (needs python, or PYTHON set)
import { execFileSync } from "node:child_process";
import { correct, problem } from "../../src/problems/catalog.ts";
import * as B from "../../src/problems/breaker.ts";
import { SURVIVORS } from "./survivors.mjs";

const HARNESS = `
import json, sys, math
job = json.load(sys.stdin)
out = []
for t in job["tests"]:
    calls = [0]
    def floats(rho, obj=t.get("object")):
        calls[0] += 1
        if calls[0] > 60: raise Exception("too many experiments")
        return rho * 9.81 >= obj * 9.81
    scope = {"math": math, "floats": floats}
    try:
        exec(job["code"], scope)
        out.append({"result": scope[job["fn"]](*t["args"])})
    except Exception as e:
        out.append({"error": str(e)})
print(json.dumps(out))
`;
export const run = (p, code, tests) => JSON.parse(execFileSync(process.env.PYTHON ?? "python", ["-I", "-c", HARNESS], { input: JSON.stringify({ code, fn: p.fn, tests }), maxBuffer: 1 << 28 }));
let real = 0, caught = 0;
for (const [i, s] of SURVIVORS.entries()) {
  const p = problem(s.id);
  const tests = [...p.examples, ...p.tests].map(({ args, object }) => ({ args, object }));
  const res = run(p, s.code, tests);
  const fails = tests.filter((t, k) => res[k].error || !correct(p, res[k].result, t));
  if (fails.length) { console.log(`${i} ${s.id} ${s.kind}: NOT a survivor, the ordinary tests catch it`, res.find((r) => r.error)?.error ?? ""); continue; }
  real++;
  const list = B.probes(p, 24, s.code);
  const found = B.judge(p, list, run(p, s.code, list.map((q) => q.test)));
  if (found) caught++;
  if (found && B.shrink) {
    const again = async (tests) => run(p, s.code, tests);
    const small = await B.shrink(p, B.wrongOf(p, found), again);
    const edges = await B.borders(p, small, again);
    console.log(`   smallest: ${JSON.stringify(small.test.args)} gave ${JSON.stringify(small.got ?? small.error)}, right is ${JSON.stringify(small.want)}${edges.map((e) => `; wrong from ${e.from} to ${e.to} for input ${e.arg + 1}`).join("")}`);
  }
  console.log(`${i} ${s.id} ${s.kind}: ${found ? `caught by ${found.probe.kind} ${JSON.stringify(found.probe.test.args).slice(0, 90)}` : "MISSED"}`);
}
console.log(`${caught} of ${real} wrong programs that pass every ordinary test are caught`);
