// The Misconception Detective: wrong functions are really run in Python, and a cause may only be named when it gives every number.
// Run: node --no-warnings --experimental-strip-types tests/detective.mjs  (needs python, or PYTHON set)
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { problem } from "../src/problems/catalog.ts";
import { FAMILIES, sets } from "../src/problems/misconceptions.ts";
import { detect, META, plan } from "../src/problems/detective.ts";

const HARNESS = `
import json, sys, math
job = json.load(sys.stdin)
out = []
for source in job["sources"]:
    scope = {}
    try:
        exec(source, scope)
    except Exception as e:
        out.append([{"error": str(e)}] * len(job["cases"])); continue
    rows = []
    for args in job["cases"]:
        try:
            r = scope[job["fn"]](*args)
            rows.append({"result": r} if isinstance(r, (int, float)) and math.isfinite(r) else {"error": "no number"})
        except Exception as e:
            rows.append({"error": str(e)})
    out.append(rows)
print(json.dumps(out))
`;
export const run = (p, sources, tests) => JSON.parse(execFileSync(process.env.PYTHON ?? "python", ["-I", "-c", HARNESS], { input: JSON.stringify({ fn: p.fn, sources, cases: tests.map((t) => t.args) }), maxBuffer: 1 << 28 }));
const look = (id, source) => { const p = problem(id), todo = plan(p); return detect(p, todo, run(p, [source], todo.tests)[0]); };

// ---------- The right solution is never accused, and no two known ideas give the same numbers ----------
for (const id of Object.keys(META)) assert.equal(look(id, problem(id).solution), null, id);
let singles = 0;
const twins = [];
const alike = [];
for (const [id, family] of Object.entries(FAMILIES)) {
  const p = problem(id), todo = plan(p);
  assert.ok(todo.tests.every(({ args }) => Math.abs(family.give(args, new Set()) - p.expected({ args })) < 1e-9 * Math.max(1, Math.abs(p.expected({ args })))), `${id}: without a wrong idea the family is the reference`);
  for (const off of sets(id)) {
    const found = detect(p, todo, todo.tests.map(({ args }) => { const x = family.give(args, new Set(off)); return Number.isFinite(x) ? { result: x } : { error: "math domain error" }; }));
    if (off.length === 1) {
      singles++;
      assert.ok(found, `${id} ${off}: not seen as wrong`);
      if (found.slips.length !== 1 || found.slips[0].id !== off[0]) twins.push(`${id} ${off}`);
    } else if (found?.slips.length === 1 && !off.includes(found.slips[0].id)) alike.push(`${id}: ${off.join(" + ")} = ${found.slips[0].id}`);
  }
}
// v²·… collapses: v/a and h/g really are the same function as the other idea, so the numbers cannot tell them apart.
assert.deepEqual(alike, ["braking-distance: no-square + no-half = time", "fall-time: no-root + no-two = steady"]);
assert.deepEqual(twins, [], "single wrong ideas that cannot be told apart");

// ---------- The example of the plan: 0.5 * m * v ----------
{
  const found = look("kinetic-energy", "def kinetic_energy(m, v):\n    return 0.5 * m * v\n");
  assert.equal(found.belief, "Your code predicts that doubling the speed doubles the energy.");
  assert.deepEqual(found.series.rows, [[10, 5000, 50000], [20, 10000, 200000], [30, 15000, 450000]].map(([v, got, want]) => ({ args: [1000, v], got, want })));
  assert.equal(found.ask, "What relationship between speed and energy would explain the physics column?");
  assert.deepEqual([found.sure, found.category, found.slips[0].id], ["proved", "power", "no-square"]);
}
// The way it is written does not matter, only what it does.
const WAYS = {
  "a loop": "def kinetic_energy(m, v):\n    total = 0.0\n    for part in [m, m]:\n        total += part * v / 4\n    return total\n",
  "a helper": "def half(x):\n    return x / 2\ndef kinetic_energy(m, v):\n    momentum = m * v\n    return half(momentum)\n",
  "a lambda": "kinetic_energy = lambda m, v: m * v * 2 ** -1\n",
};
for (const [name, source] of Object.entries(WAYS)) assert.equal(look("kinetic-energy", source).slips[0]?.id, "no-square", name);
// Right in an unusual way is right.
for (const [id, source] of [
  ["kinetic-energy", "def kinetic_energy(m, v):\n    p = m * v\n    return p * p / (2 * m)\n"],
  ["fall-time", "def fall_time(h):\n    return (h / 4.905) ** 0.5\n"],
  ["latest-brake", "def latest_brake(v, D, a):\n    if v * 0.7 + v * v / (2 * a) > D:\n        return -1\n    return (2 * a * D - v * v) / (2 * a * v) - 0.7\n"],
]) assert.equal(look(id, source), null, id);

// ---------- Mistakes nobody wrote down are not given a name ----------
for (const [id, source] of [
  ["kinetic-energy", "def kinetic_energy(m, v):\n    return 0.5 * m * v ** 2 + 7\n"],
  ["fall-time", "import math\ndef fall_time(h):\n    return math.sqrt(2 * h / 9.81) * (1 + h / 100000)\n"],
  ["latest-brake", "def latest_brake(v, D, a):\n    return max(-1, D / v - v / a)\n"],
]) {
  const found = look(id, source);
  assert.ok(found, id);
  assert.notEqual(found.sure, "proved", id);
  assert.equal(found.slips.length, 0, id);
}
assert.match(look("kinetic-energy", "def kinetic_energy(m, v):\n    return 0\n").belief, /gives 0 whatever/);
assert.match(look("fall-time", "import math\ndef fall_time(h):\n    return math.sqrt(2 * 9.81 / h)\n").belief, /larger height gives a smaller fall time/);
assert.match(look("latest-brake", "def latest_brake(v, D, a):\n    t = (D - v * v / (2 * a)) / v\n    return t if t >= 0 else -1\n").belief, /always 0.7 s more/);
assert.match(look("latest-brake", "def latest_brake(v, D, a):\n    return (D - v * v / (2 * a)) / v - 0.7\n").belief, /When there is none, it still gives -/);
console.log(`detective ok: ${singles} wrong ideas told apart in ${Object.keys(FAMILIES).length} problems, none named without proof`);
