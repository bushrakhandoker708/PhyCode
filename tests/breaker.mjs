// "Try to break my solution": every case it tries must be inside the problem's limits (the reference Python passes all of them),
// and code with a real mistake that still passes the ordinary tests must be caught.
// Run with: node --no-warnings --experimental-strip-types tests/breaker.mjs  (needs python on the PATH, or PYTHON set)
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { PROBLEMS, correct, problem } from "../src/problems/catalog.ts";
import { canBreak, judge, probes } from "../src/problems/breaker.ts";

const HARNESS = `
import json, sys, math
jobs = json.load(sys.stdin)
out = []
for job in jobs:
    scope = {"math": math}
    obj = job.get("object")
    calls = [0]
    def floats(rho, obj=obj):
        calls[0] += 1
        if calls[0] > 60: raise Exception("too many experiments")
        return rho * 9.81 >= obj * 9.81
    scope["floats"] = floats
    try:
        exec(job["solution"], scope)
        calls[0] = 0
        out.append({"result": scope[job["fn"]](*job["args"])})
    except Exception as e:
        out.append({"error": str(e)})
print(json.dumps(out))
`;
const python = process.env.PYTHON ?? "python";
const run = (p, code, tests) => JSON.parse(execFileSync(python, ["-I", "-c", HARNESS], { input: JSON.stringify(tests.map((t) => ({ solution: code, fn: p.fn, args: t.args, object: t.object }))), maxBuffer: 1 << 26 }).toString());

const covered = PROBLEMS.filter(canBreak);
assert.ok(covered.length >= 12, "most problems can be tested this way");
let tried = 0;
for (const p of covered) {
  const list = probes(p);
  assert.ok(list.length >= 20, `${p.id} tries enough cases`);
  assert.deepEqual(probes(p).map((q) => q.test), list.map((q) => q.test), `${p.id}: the same cases every time`);
  const res = run(p, p.solution, list.map((q) => q.test));
  const broken = judge(p, list, res);
  assert.equal(broken, null, `${p.id}: the reference failed ${JSON.stringify(broken?.probe.test.args)} (${broken?.probe.why}), so a case is outside the limits or a rule is wrong`);
  tried += list.length;
}

// Mistakes that pass every example and hidden test, but not the breaker.
const SLIPS = {
  "fastest-athlete": "def fastest_stretch(positions, k):\n    best = 0\n    for i in range(1, len(positions) - k):\n        best = max(best, (positions[i + k] - positions[i]) / k)\n    if len(positions) == k + 1:\n        best = (positions[k] - positions[0]) / k\n    return best\n",
  "satellite-rescue": "def signal_delay(n, links):\n    adj = {}\n    for a, b, km in links:\n        adj.setdefault(a, {})[b] = km\n        adj.setdefault(b, {})[a] = km\n    best = [1e18] * n\n    best[0] = 0\n    done = [False] * n\n    for s in range(n):\n        u = -1\n        for i in range(n):\n            if not done[i] and (u < 0 or best[i] < best[u]):\n                u = i\n        done[u] = True\n        for w, km in adj.get(u, {}).items():\n            best[w] = min(best[w], best[u] + km)\n    return -1 if best[n - 1] >= 1e18 else best[n - 1] / 299.792458\n",
  "flooded-station": "def flood_time(grid, r, c):\n    h = len(grid)\n    w = len(grid[0])\n    seen = [[-1] * w for i in range(h)]\n    queue = []\n    for i in range(h):\n        for j in range(w):\n            if grid[i][j] == 2 and not queue:\n                seen[i][j] = 0\n                queue.append([i, j])\n    front = 0\n    while front < len(queue):\n        i, j = queue[front]\n        front += 1\n        for di, dj in [[1, 0], [-1, 0], [0, 1], [0, -1]]:\n            a = i + di\n            b = j + dj\n            if 0 <= a < h and 0 <= b < w and grid[a][b] != 1 and seen[a][b] < 0:\n                seen[a][b] = seen[i][j] + 1\n                queue.append([a, b])\n    return seen[r][c]\n",
};
const report = [];
for (const [id, code] of Object.entries(SLIPS)) {
  const p = problem(id);
  const normal = [...p.examples, ...p.tests];
  const res = run(p, code, normal);
  const passes = normal.every((t, i) => !res[i].error && correct(p, res[i].result, t));
  const list = probes(p);
  const broken = judge(p, list, run(p, code, list.map((q) => q.test)));
  assert.ok(passes, `${id}: this mistake should pass the ordinary tests, or it shows nothing new`);
  report.push(`${id}: passes the ordinary tests, the breaker ${broken ? `caught it (${broken.probe.kind})` : "missed it"}`);
  assert.ok(broken, `${id}: the breaker missed a real mistake`);
}
console.log(`${covered.length} problems, ${tried} cases inside the limits; the reference passes every one`);
console.log(report.join("\n"));
