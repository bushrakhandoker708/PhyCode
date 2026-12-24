import assert from "node:assert/strict";
import * as U from "../src/labs/universe.ts";
import { energy, pushRun, ROLL, PUSH } from "../src/labs/push.ts";
import { brakeRun } from "../src/labs/brake.ts";
import { ROAD, WET, answer, LONGER } from "../src/investigate/stop.ts";
import { codeOf, lineOf } from "../src/investigate/askCode.ts";
let n = 0;
const test = (name, f) => { f(); n++; console.log("PASS", name); };
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const law = (f, m = 1000, v = 10) => U.energyPair({ m, v }, U.speedsOf(v).map((u) => ({ v: u, joules: f(m, u) })));

test("the forgotten reaction: the decisions part at 1.05 s, the speeds at 1.75 s, and then comes the wall", () => {
  const p = U.brakePair(ROAD, 1.75, answer(ROAD));
  assert.deepEqual(p.moments.map((m) => m.what), ["decision", "speed", "end"]);
  near(p.moments[0].t, 1.05); assert.ok(p.moments[1].t > 1.75 && p.moments[1].t < 1.75 + (2 * U.SEEN) / 8);
  near(p.moments[2].t, brakeRun({ ...ROAD, wait: 1.75 }).touch.t); assert.match(p.moments[2].mine, /53\.9 km\/h/); assert.match(p.moments[2].right, /right at the wall/);
  assert.equal(p.moments[0].mine, "drives on"); assert.match(p.moments[0].right, /decided/);
});
test("before the first divergence both runs are the same, for many roads and decisions", () => {
  for (const got of [0, 0.4, 1, 1.3, 2.6]) for (const road of [ROAD, LONGER]) {
    const p = U.brakePair(road, got, answer(road));
    const first = p.moments[0].t;
    for (let t = 0; t < first - 1e-6; t += first / 50 + 1e-9) { near(p.mine.run.at(t).x, p.right.run.at(t).x, 1e-9); assert.equal(p.mine.phase(t), p.right.phase(t)); }
    assert.notEqual(p.mine.phase(first + 1e-6), p.right.phase(first + 1e-6));
  }
});
test("a right program has no divergence at all", () => {
  assert.deepEqual(U.brakePair(ROAD, answer(ROAD), answer(ROAD)).moments, []);
  assert.deepEqual(law(energy).moments, []);
});
test("too late from the start: the reference decides at once, and both hit the wall", () => {
  const p = U.brakePair(WET, 0.8, -1);
  near(p.moments[0].t, 0); assert.ok(p.right.run.touch && p.mine.run.touch); assert.match(p.moments.at(-1).text, /-1/);
});
test("the world of the right law is the real one", () => {
  for (const [m, v] of [[1000, 10], [2000, 8], [750, 20]]) {
    const a = U.lawRun(m, U.speedsOf(v).map((u) => ({ v: u, joules: energy(m, u) }))), b = pushRun({ m, v });
    near(a.far, b.far, 1e-9); near(a.takes, b.takes, 1e-9);
    for (let t = 0; t < b.length; t += 0.03) near(a.at(t).x, b.at(t).x, 1e-9);
  }
});
test("without the half the car pushes twice as far and slows half as strongly", () => {
  const p = law((m, v) => m * v * v);
  near(p.mine.run.far, 2); near(p.mine.run.takes, 2 * p.right.run.takes, 1e-9); near(p.mine.run.at(ROLL + 0.1).a, -25, 1e-6); near(p.right.run.at(ROLL + 0.1).a, -50, 1e-6);
  assert.ok(p.moments[0].t > ROLL && p.moments[0].t < ROLL + 0.01); near(p.moments[1].t, ROLL + 0.2, 1e-9); assert.match(p.moments[1].mine, /1\.50 m, still 5 m\/s/); assert.match(p.moments[1].right, /stands at 1\.00 m/);
});
test("without the square: every metre follows the learner's own formula", () => {
  const f = (m, v) => 0.5 * m * v;
  const p = law(f);
  near(p.mine.run.far, 0.1);
  for (let t = ROLL; t < ROLL + p.mine.run.takes; t += p.mine.run.takes / 40) { const s = p.mine.run.at(t); near(f(1000, 10) - PUSH * s.x, f(1000, s.vx), 12); }
});
test("a formula that is no law gives a reason and no invented world", () => {
  assert.match(law(() => 7), /same energy/); assert.match(law((m, v) => -m * v), /faster/); assert.match(law(() => NaN), /no number/); assert.match(law((m, v) => m * v * 1e6), /too long/);
});
test("after a repair the words speak of the old and the new program", () => {
  const p = U.brakePair(ROAD, 1.75, 1.05, "repaired");
  assert.match(p.moments[0].text, /Your repaired code decides here. The old code waits/); assert.equal(p.moments[2].name, "The old car hits the wall");
  assert.ok(!/[Rr]eference/.test(JSON.stringify(p.moments)));
});
test("the marked place is where the trace ended, and nothing is marked when the trace does not fit", () => {
  const text = "def kinetic_energy(m, v):\n    return m * v**2\n", run = { result: 100000, states: [{ line: 2 }] };
  const c = codeOf("kinetic-energy", text, run, 100000, "100 kJ");
  assert.equal(c.line, 2); assert.equal(text.split("\n")[1].slice(c.from, c.to), "m * v**2");
  assert.equal(lineOf(run, 5), undefined); assert.equal(lineOf({ ...run, cut: true }, 100000), undefined); assert.equal(codeOf("kinetic-energy", text, undefined, 1, "").line, undefined);
});
test("a name that is only returned leads back to the line that computed it", () => {
  const text = "def latest_brake(v, D, a):\n    braking = v**2 / (2 * a)\n    brake_time = (D - braking) / v  # seconds\n    return brake_time\n";
  const c = codeOf("latest-brake", text, { result: 1.75, states: [{ line: 4 }] }, 1.75, "");
  assert.equal(c.line, 3); assert.equal(text.split("\n")[2].slice(c.from, c.to), "(D - braking) / v");
});
test("a push too long for the ruler is said and not drawn", () => assert.match(law((m, v) => (0.5 * m * v) ** 2), /too far|too long/));
console.log(`${n} universe checks passed`);
