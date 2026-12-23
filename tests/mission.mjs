// Mission tests: the physics, the student's search running in the real mission worker, and the diagnosis.
// Run with: node --no-warnings --experimental-strip-types tests/mission.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { lexical, parseReply } from "../src/mission/mentor.ts";
import { CASES, FN, judge, PLANETS, SAMPLE, scanCount, STARTER, threshold, TRANSFER, TRANSFER_FN, escapes, escapeSpeed, climb, flight } from "../src/mission/escape.ts";

const listeners = {};
// Skulpt looks for setImmediate on self before it makes its own.
const self = { postMessage: ({ id, result }) => listeners[id]?.(result), setImmediate, clearImmediate };
vm.runInContext(fs.readFileSync(new URL("../public/mission-worker.js", import.meta.url), "utf8"), vm.createContext({ self, setTimeout, clearTimeout, setImmediate, console, Date }));
let serial = 0;
const run = (source, cases = CASES, fn = FN, maxCalls) =>
  new Promise((done) => {
    const id = ++serial;
    listeners[id] = (result) => done(JSON.parse(JSON.stringify(result)));
    self.onmessage({ data: { id, source, fn, cases, maxCalls } });
  });

let count = 0;
const test = async (name, body) => {
  await body();
  count++;
  console.log("ok", name);
};

await test("escape speeds match the formula and an independent simulation", () => {
  assert.ok(Math.abs(escapeSpeed(PLANETS.earth) - 11.186) < 0.001);
  // The step-by-step climb without air must agree with the energy rule.
  for (const id of ["earth", "mars", "moon"]) {
    const v = escapeSpeed(PLANETS[id]);
    assert.equal(climb(PLANETS[id], v * 0.999).escapes, false, id);
    assert.equal(climb(PLANETS[id], v * 1.001).escapes, true, id);
  }
});

await test("the air planet has one threshold: escaping never stops as the speed grows", () => {
  const vela = PLANETS.vela;
  let flips = 0;
  let before = false;
  for (let v = 5; v <= 40; v += 0.01) {
    const now = escapes(vela, v);
    if (now !== before) flips++;
    before = now;
  }
  assert.equal(flips, 1);
  assert.ok(threshold(vela) > escapeSpeed(vela) + 1, "air must make escape harder than the formula without air");
});

const fixtures = {
  sample: [SAMPLE, true, null],
  starter: [STARTER, false, "no-search"],
  early: [
    `def ${FN}(low, high, epsilon):
    while high - low > epsilon:
        mid = (low + high) / 2
        if escapes(mid):
            return mid
        low = mid
    return high`,
    false,
    "first-success",
  ],
  returnsLow: [SAMPLE.replace("return high", "return low"), false, "returns-failing-speed"],
  wrongWay: [SAMPLE.replace("high = mid", "TMP").replace("low = mid", "high = mid").replace("TMP", "low = mid"), false, "wrong-way"],
  scan: [
    `def ${FN}(low, high, epsilon):
    v = low
    while not escapes(v):
        v = v + epsilon
    return v`,
    false,
    "slow-search",
  ],
  forever: [
    `def ${FN}(low, high, epsilon):
    while high - low > epsilon:
        mid = (low + high) / 2
    return high`,
    false,
    "never-stops",
  ],
  typo: [SAMPLE.replace("if escapes(mid):", "if escapes(midd):"), false, "name"],
};

for (const [name, [source, passes, finding]] of Object.entries(fixtures)) {
  await test(`fixture ${name}`, async () => {
    const result = await run(source);
    const verdict = judge(result, CASES);
    assert.equal(verdict.passed, passes, JSON.stringify(verdict.findings));
    if (finding) assert.equal(verdict.findings[0]?.id, finding, JSON.stringify(verdict.findings.map((f) => f.id)));
  });
}

await test("the slow scan gives right answers but spends far more simulations", async () => {
  const verdict = judge(await run(fixtures.scan[0]), CASES);
  assert.equal(verdict.correct, true);
  assert.equal(verdict.efficient, false);
  const scan = scanCount(PLANETS.earth, 1, 20, 0.01);
  assert.ok(scan.calls > 1000 && verdict.rows[0].calls === scan.calls, `${scan.calls} vs ${verdict.rows[0].calls}`);
});

await test("the trace records lines, variables and every simulation", async () => {
  const { results } = await run(SAMPLE);
  const earth = results[0];
  assert.equal(earth.calls.length, 11);
  assert.ok(earth.states.length > 30);
  const withMid = earth.states.find((s) => typeof s.vars.mid === "number");
  assert.ok(withMid && "low" in withMid.vars && "high" in withMid.vars);
  // Every recorded call points at the line where escapes() is called.
  for (const call of earth.calls) assert.equal(earth.states[call.state].line, 5);
  // Each call's result is the real physics.
  for (const call of earth.calls) assert.equal(call.ok, escapes(PLANETS.earth, call.v));
  assert.equal(results[1].states.length, 0, "only the first case is traced");
});

await test("the transfer problem uses the planet with air", async () => {
  const source = SAMPLE.replace(FN, TRANSFER_FN);
  const verdict = judge(await run(source, TRANSFER, TRANSFER_FN), TRANSFER);
  assert.equal(verdict.passed, true, JSON.stringify(verdict.findings));
  assert.ok(Math.abs(verdict.rows[0].result - threshold(PLANETS.vela)) <= 0.01);
});

await test("the worker refuses what a search does not need", async () => {
  for (const bad of [
    `import os\ndef ${FN}(low, high, epsilon):\n    return high`,
    `def ${FN}(low, high, epsilon):\n    return eval("1")`,
    `def ${FN}(low, high, epsilon):\n    return high.__class__`,
    `def ${FN}(low, high, epsilon):\n    print(low)\n    return high`,
    `def ${FN}(low, high, epsilon):\n    return (lambda: high)()`,
    `def ${FN}(low, high, epsilon):\n    return open`,
    "x".repeat(2600),
  ]) {
    const result = await run(bad);
    assert.ok("error" in result, bad.slice(0, 50));
  }
});

await test("a search that calls escapes() too often is stopped", async () => {
  const verdict = judge(await run(fixtures.scan[0], CASES, FN, 50), CASES);
  assert.equal(verdict.findings[0].id, "never-stops");
});

await test("the mentor keeps the model inside its rules", () => {
  const ok = (action, reply) => JSON.stringify({ action, reply });
  assert.equal(parseReply(ok("stopping", "Which end do you return when the loop ends, low or high?"), "returns-failing-speed")?.action, "stopping");
  assert.equal(parseReply(ok("cost", "Try it?"), "first-success"), null, "an action that is not allowed for the finding");
  assert.equal(parseReply(ok("interval", "Write high = mid after a True."), "wrong-way"), null, "code is never sent");
  assert.equal(parseReply(ok("interval", "Use def search(): ..."), "wrong-way"), null);
  assert.equal(parseReply(ok("objective", "The answer is 11.186 km/s, right?"), "first-success", "tested 10.5 and 15.25"), null, "no number that the run did not give");
  assert.equal(parseReply(ok("objective", "You tested 15.25 km/s. Could a slower one escape?"), "first-success", "tested 10.5 and 15.25")?.action, "objective");
  assert.equal(parseReply("not json", "first-success"), null);
  assert.equal(lexical("idk", "first-success"), "clarify");
  assert.equal(lexical("a heavier rocket needs more", "first-success"), "energy");
});


// Mission 00: the sunflower.
const seedsMod = await import("../src/mission/sunflower.ts");
{
  const { SAMPLE: SEED_SAMPLE, CASES: SEED_CASES, FN: SEED_FN, judgeSeeds, closestGap, seeds, TRANSFER_FN: GAP_FN, TRANSFER_CASES, TRANSFER_EXTRA } = seedsMod;
  const variants = {
    sample: [SEED_SAMPLE, null],
    rounded: [SEED_SAMPLE.replace("angle = math.pi * (3 - math.sqrt(5))", "angle = math.radians(137.5)"), "rounded-angle"],
    degrees: [SEED_SAMPLE.replace("angle = math.pi * (3 - math.sqrt(5))", "angle = 137.50776405003785"), "degrees-as-radians"],
    linear: [SEED_SAMPLE.replace("radius = c * math.sqrt(i)", "radius = c * i"), "linear-radius"],
    swapped: [SEED_SAMPLE.replace("points.append((x, y))", "points.append((y, x))"), "swapped"],
    fromOne: [SEED_SAMPLE.replace("for i in range(n):", "for i in range(1, n + 1):"), "from-one"],
    short: [SEED_SAMPLE.replace("for i in range(n):", "for i in range(n - 1):"), "count"],
  };
  for (const [name, [source, finding]] of Object.entries(variants)) {
    await test(`sunflower ${name}`, async () => {
      const verdict = judgeSeeds(await run(source, SEED_CASES, SEED_FN));
      assert.equal(verdict.passed, finding === null, JSON.stringify(verdict.findings));
      if (finding) assert.equal(verdict.findings[0].id, finding);
    });
  }
  await test("closest gap in Python matches the reference on every pattern", async () => {
    const source = `import math\ndef ${GAP_FN}(points):\n    best = 1e18\n    for i in range(len(points)):\n        for j in range(i + 1, len(points)):\n            d = math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1])\n            if d < best:\n                best = d\n    return best\n`;
    const result = await run(source, [...TRANSFER_CASES, ...TRANSFER_EXTRA], GAP_FN);
    assert.ok(!result.error, result.error);
    result.results.forEach((item, i) => assert.ok(Math.abs(item.result - closestGap(item.args[0])) < 1e-9, `case ${i}`));
    assert.equal(result.results[4].result, 0.5);
    // The golden angle packs the seeds more evenly than 90°.
    assert.ok(closestGap(seeds(120, 4)) > closestGap(seeds(120, 4, Math.PI / 2)));
  });
}
{
  // The pilot's transfer problem: the lightest fluid that holds an object up, where ρ_fluid ≥ ρ_object.
  const { CASES: FLUID, FN: FLUID_FN, STARTER: FLUID_STARTER, answerOf, judgeFluid } = await import("../src/pilot/fluid.ts");
  const { PRE, POST, scoreOf } = await import("../src/pilot/questions.ts");
  const fluidRun = (source) => run(source, FLUID.map(({ args, object }) => ({ args, object })), FLUID_FN);
  const halving = `def ${FLUID_FN}(densities):\n    lo = 0\n    hi = len(densities)\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if floats(densities[mid]):\n            hi = mid\n        else:\n            lo = mid + 1\n    if lo == len(densities):\n        return None\n    return densities[lo]\n`;
  const scan = `def ${FLUID_FN}(densities):\n    for rho in densities:\n        if floats(rho):\n            return rho\n    return None\n`;
  await test("fluid answers: equality holds it up, none gives None, first and last, duplicates", () => {
    assert.deepEqual(FLUID.map(answerOf), [1000, 1000, 1100, null, 1300, 873.3]);
  });
  await test("fluid halving is right and efficient on every case, 10,000 fluids included", async () => {
    const verdict = judgeFluid(await fluidRun(halving));
    assert.ok(verdict.correct && verdict.efficient, verdict.message);
    assert.ok(verdict.rows[5].calls <= 15);
  });
  await test("a fluid scan is right but not efficient", async () => {
    const verdict = judgeFluid(await fluidRun(scan));
    assert.ok(verdict.correct && !verdict.efficient, verdict.message);
  });
  await test("fluid mistakes: a wrong value, the starter, 0 for none, and Python errors are caught", async () => {
    assert.equal(judgeFluid(await fluidRun(scan.replace("return rho", "return rho + 1"))).correct, false);
    assert.equal(judgeFluid(await fluidRun(FLUID_STARTER)).correct, false);
    assert.equal(judgeFluid(await fluidRun(scan.replace("return None", "return 0"))).correct, false);
    const broken = judgeFluid(await fluidRun(`def ${FLUID_FN}(densities):\n    return densities[99999]\n`));
    assert.ok(!broken.correct && /stopped/.test(broken.message), broken.message);
  });
  await test("every mission finding has other explanations and, except speed, a practice card", async () => {
    const { WAYS, PRACTICE, nextChallenge } = await import("../src/mission/practice.ts");
    const ids = [...fs.readFileSync(new URL("../src/mission/escape.ts", import.meta.url), "utf8").matchAll(/id: "([a-z-]+)",\s*\n\s*kind:/g)].map((m) => m[1]);
    assert.ok(ids.length >= 8, ids.join());
    for (const id of ids) {
      assert.ok(WAYS[id] && Object.values(WAYS[id]).every((t) => t.length > 20), id);
      assert.ok(PRACTICE[id]?.length, id);
    }
    assert.equal(nextChallenge(["stops-early"], true, true).href, "/pilot#fluid");
    assert.equal(nextChallenge([], false, false).title, "Vela, the planet with air");
  });
  await test("csv cells never start a formula and keep quotes", async () => {
    const { csvCell } = await import("../src/pilot/csv.ts");
    assert.equal(csvCell("=HYPERLINK(\"x\")"), `"'=HYPERLINK(""x"")"`);
    for (const start of ["+", "-", "@", "\t"]) assert.ok(csvCell(`${start}1`).startsWith(`"'`));
    assert.equal(csvCell("plain"), `"plain"`);
    assert.equal(csvCell(undefined), `""`);
  });
  await test("pre and post tests: four ideas each, scored from keys", () => {
    assert.deepEqual(PRE.map((q) => q.idea), POST.map((q) => q.idea));
    assert.equal(scoreOf(PRE, Object.fromEntries(PRE.map((q) => [q.id, q.right]))), 4);
    assert.equal(scoreOf(POST, {}), 0);
    // The right option is not always in the same place, so a pattern of clicks cannot pass.
    assert.ok(new Set([...PRE, ...POST].map((q) => q.right)).size > 1);
  });
}
{
  const { readProblem, fly, practiceFrom, challengeAnswer } = await import("../src/learn/projectile.ts");
  await test("your own problem: the textbook throw is read and solved", () => {
    const p = readProblem("A ball is projected at 30 m/s at an angle of 45°. Find its maximum height and horizontal range.");
    assert.equal(p.speed, 30);
    assert.equal(p.angle, 45);
    assert.deepEqual(p.asks, ["height", "range"]);
    assert.equal(p.missing.length, 0);
    const f = fly(30, 45, 9.81);
    assert.ok(Math.abs(f.top - 22.94) < 0.01 && Math.abs(f.range - 91.74) < 0.01, `${f.top} ${f.range}`);
  });
  await test("your own problem: a horizontal throw from a cliff with g = 10, km/h, the Moon, and missing numbers", () => {
    const cliff = readProblem("A stone is thrown horizontally at 12 m/s from a cliff 45 m high. How long is it in the air and how far does it land? Take g = 10.");
    assert.deepEqual([cliff.speed, cliff.angle, cliff.height, cliff.g], [12, 0, 45, 10]);
    const f = fly(12, 0, 10, 45);
    assert.ok(Math.abs(f.time - 3) < 1e-9 && Math.abs(f.range - 36) < 1e-9);
    assert.ok(Math.abs(readProblem("kicked at 72 km/h at 30 degrees").speed - 20) < 1e-9);
    assert.equal(readProblem("thrown at 10 m/s at 60° on the Moon").g, 1.62);
    const none = readProblem("A ball is thrown. How far does it go?");
    assert.equal(none.missing.length, 2);
    assert.ok(readProblem("A pendulum swings with a period of 2 s").outside);
    assert.ok(readProblem("thrown at 20 m/s at 30° with air resistance").outside);
  });
  await test("exactly the escape speed escapes, one step below does not, on every planet without air", () => {
    for (const p of Object.values(PLANETS).filter((p) => !p.air)) {
      const f = new Float64Array([escapeSpeed(p)]);
      const u = new BigUint64Array(f.buffer);
      const b = u[0];
      for (const d of [-1n, 0n, 1n]) {
        u[0] = b + d;
        assert.equal(escapes(p, f[0]), d >= 0n, `${p.name} ${d}`);
        assert.equal(flight(p, f[0]).bound, d < 0n, `${p.name} ${d}`);
      }
    }
  });
  await test("your own problem: practice uses new numbers and the challenge answers are the formula", () => {
    const q = practiceFrom({ speed: 30, angle: 45 }, 1);
    assert.notEqual(q.angle, 45);
    assert.ok(Math.abs(q.answer - fly(q.speed, q.angle, 9.81).range) < 1e-9);
    assert.ok(Math.abs(challengeAnswer([15, 90]) - 15 ** 2 / (2 * 9.81)) < 1e-9);
    assert.equal(challengeAnswer([30, 0]), 0);
  });
}
await test("a speed just below escape never passes, and a precise search returning low is named", async () => {
  const precise = (end) => `def minimum_escape_velocity(low, high, epsilon):
    for _ in range(80):
        mid = (low + high) / 2
        if escapes(mid):
            high = mid
        else:
            low = mid
    return ${end}`;
  const low = judge(await run(precise("low")), CASES);
  assert.equal(low.correct, false);
  assert.ok(low.findings.some(({ id }) => id === "returns-failing-speed"));
  for (const row of low.rows.filter(({ planet }) => planet !== "Vela")) assert.equal(row.ok, false, row.planet);
  const high = judge(await run(precise("high")), CASES);
  assert.equal(high.correct, true);
  // At the threshold, and one representable step either side, judged only by escapes().
  const f = new Float64Array(1), b = new BigUint64Array(f.buffer);
  for (const key of ["earth", "mars", "moon", "jupiter"]) {
    const planet = PLANETS[key], edge = threshold(planet);
    for (const d of [-1n, 0n, 1n]) {
      f[0] = edge; b[0] += d;
      const v = judge({ results: [{ planet: key, args: [1, 100, 0.01], result: f[0], calls: [] }] }, [{ planet: key, args: [1, 100, 0.01] }]);
      assert.equal(v.rows[0].ok, escapes(planet, f[0]), `${key} ${d}`);
      assert.equal(v.rows[0].ok, d >= 0n, `${key} ${d}`);
    }
  }
});
await test("no flight path goes below the ground and its times always increase (2,397 launches)", () => {
  let n = 0;
  for (let tenth = 20; tenth <= 160; tenth++) for (let degrees = 10; degrees <= 90; degrees += 5) {
    const f = flight(PLANETS.earth, tenth / 10, degrees);
    n++;
    for (const [x, y] of f.points) assert.ok(Math.hypot(x, y) >= 1 - 1e-12, `${tenth / 10} km/s at ${degrees}°`);
    f.times.forEach((t, i) => i && assert.ok(t > f.times[i - 1], `${tenth / 10} km/s at ${degrees}°: time ${i}`));
    if (f.outcome === "falls") assert.ok(Math.abs(Math.hypot(...f.points.at(-1)) - 1) < 1e-12);
  }
  assert.equal(n, 2397);
});
await test("only the student's own Python errors are judged; a runtime that fails is not their mistake", async () => {
  for (const status of ["unavailable", "internal", "cancelled", "timeout"]) {
    const v = judge({ error: "anything", status }, CASES);
    assert.equal(v.stopped, status);
    assert.equal(v.findings.length, 0);
  }
  const syntax = await run("def minimum_escape_velocity(low, high, epsilon)\n    return high");
  assert.equal(syntax.status, undefined);
  assert.equal(judge(syntax, CASES).stopped, undefined);
  const missing = await run("x = 1");
  assert.equal(missing.status, undefined);
  assert.ok(judge(missing, CASES).findings.length > 0);
});
console.log(`${count} mission checks in all`);
