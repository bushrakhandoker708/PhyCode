import assert from "node:assert/strict";
import * as S from "../src/investigate/stop.ts";
import { brakeRun } from "../src/labs/brake.ts";
let n = 0;
const test = (name, f) => { f(); n++; console.log("PASS", name); };
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const run = (f) => S.ROADS.map((r) => ({ result: f(r) }));
const good = (r) => S.answer(r);

test("two seconds of waiting: 40 + 14 + 25 = 79 m, 62.8 km/h at the wall, and 0.95 s too late", () => {
  const { wait, react, brake } = S.stretches(S.ROAD, 2);
  near(wait, 40); near(react, 14); near(brake, 25);
  const t = S.drive(S.ROAD, 2);
  near(t.over, 19); near(S.kmh(t.hit), 62.77, 0.01); near(2 - S.lastWait(S.ROAD), 0.95);
});
test("the last moment stops exactly at the wall, a little later hits it", () => {
  const w = S.lastWait(S.ROAD);
  near(w, 1.05); assert.equal(S.drive(S.ROAD, w).hit, null); assert.ok(S.drive(S.ROAD, w + 0.01).hit > 0);
  assert.ok(S.found(S.drive(S.ROAD, 1.02))); assert.ok(!S.found(S.drive(S.ROAD, 0.9))); assert.ok(!S.found(S.drive(S.ROAD, 1.1)));
});
test("the area under the speed graph is the road, for every try", () => {
  for (const wait of [0, 0.6, 1.05]) {
    const r = brakeRun({ ...S.ROAD, wait });
    let area = 0;
    for (let t = 0; t < r.length; t += 0.001) area += r.at(t + 0.0005).vx * 0.001;
    near(area, r.stop, 0.05);
  }
});
test("twice the speed: four times the braking road, but not four times the whole road", () => {
  near(S.braking({ v: 40, a: 8 }) / S.braking({ v: 20, a: 8 }), 4);
  const all = (v) => S.stretches({ ...S.ROAD, v }, 0);
  near((all(40).react + all(40).brake) / (all(20).react + all(20).brake), 128 / 39);
});
test("the steps lead to the answer, and the first wrong one is named by the learner's own numbers", () => {
  const right = S.solve(S.NEXT);
  near(right.brake, 62.5); near(right.left, 37.5); near(right.drive, 1.5); near(right.wait, 0.8);
  assert.equal(S.firstWrong(S.NEXT, right), null);
  assert.equal(S.firstWrong(S.NEXT, { brake: 125, left: -25, drive: -1, wait: -1.7 }), "brake");
  assert.equal(S.firstWrong(S.NEXT, { ...right, wait: 1.5 }), "wait");
  assert.equal(S.firstWrong(S.NEXT, {}), "brake");
});
test("a right program passes, and impossible roads want -1", () => {
  assert.equal(S.judge(run(good)).kind, "right");
  assert.equal(S.ROADS.filter((r) => S.answer(r) === -1).length, 2);
});
test("each typical slip gets its own consequence and clue", () => {
  const slip = (f) => S.judge(run((r) => { const w = f(r); return w < 0 ? -1 : w; }));
  const forgot = slip(({ v, D, a }) => (D - v * v / (2 * a)) / v);
  assert.equal(forgot.kind, "crash"); assert.match(forgot.clue, /react/);
  const half = slip(({ v, D, a }) => (D - v * v / a) / v - 0.7);
  assert.match(`${half.kind}`, /early|gave-up/);
  const plain = slip(({ v, D, a }) => (D - v / (2 * a)) / v - 0.7);
  assert.equal(plain.kind, "crash"); assert.match(plain.clue, /wider and higher/);
  assert.equal(S.judge(run(S.lastWait)).kind, "past");
  assert.equal(S.judge(run(() => undefined)).kind, "none");
  assert.equal(S.judge([], "NameError: x", 3).line, 3);
});
test("every broken program is right on its first road and wrong on another", () => {
  const f = { "too-late": S.lastWait, brackets: ({ v, D, a }) => { const w = (D - (v * v / 2) * a) / v - 0.7; return w < 0 ? -1 : w; }, reaction: ({ v, D, a }) => { const w = (D - v * v / (2 * a)) / v; return w < 0 ? -1 : w; } };
  for (const bug of S.BUGS) {
    const roads = [bug.start, S.ROAD, { v: 30, D: 60, a: 8 }];
    assert.ok(roads.some((r) => !S.holds(r, f[bug.id](r))), bug.id);
    if (bug.id !== "reaction") assert.ok(S.holds(bug.start, f[bug.id](bug.start)), bug.id);
    assert.ok(bug.code.split("\n")[bug.bad - 1].trim());
  }
});
test("on the wet road the same speed cannot stop, and the top speed is the edge", () => {
  assert.equal(S.answer(S.WET), -1);
  for (const [D, a] of S.TOPS) {
    const v = S.topSpeed(D, a);
    near(v * 0.7 + v * v / (2 * a), D, 1e-6);
    assert.ok(S.judgeTop(v, [D, a]) && !S.judgeTop(v + 0.02, [D, a]) && !S.judgeTop(v - 0.02, [D, a]));
  }
  near(S.kmh(S.topSpeed(60, 4)), 69.4, 0.05);
});
test("a saved list of tries comes back, and nonsense does not", () => {
  assert.equal(S.restore([{ wait: 2, hit: 0 }, { wait: "x" }, null, { wait: 99 }]).length, 1);
  assert.ok(S.restore([{ wait: 2, hit: null }])[0].hit > 17);
});
test("the fixtures of the script", () => {
  const at = (v, D, a, w) => S.drive({ v, D, a }, w);
  near(S.kmh(at(20, 60, 8, 1.75).hit), 53.88, 0.01); near(S.kmh(at(20, 60, 8, 2).hit), 62.8, 0.05);
  assert.equal(at(20, 60, 8, 1.05).hit, null); near(at(20, 60, 8, 0).over, -21);
  near(S.answer({ v: 20, D: 39, a: 8 }), 0); assert.equal(S.answer({ v: 20, D: 38, a: 8 }), -1);
  near(S.kmh(at(20, 10, 8, 0).hit), 72); near(S.lastWait(S.LONGER), 0.758333, 1e-6);
  assert.equal(at(30, 100, 8, S.lastWait(S.LONGER)).hit, null);
});
test("a time taken from metres, and one fixed number, are named only when every road agrees", () => {
  const f = ({ v, D, a }) => { const w = (D - v * v / (2 * a) - 0.7) / v; return w < 0 ? -1 : w; };
  assert.match(S.judge(run(f)).clue, /metres does the car drive/);
  assert.match(S.judge(run(() => 1.05)).clue, /same time for every road/);
  const once = S.judge(S.ROADS.map((r, i) => ({ result: i ? 5 : 1.75 })));
  assert.equal(once.kind, "crash"); assert.equal(once.clue, undefined);
});
console.log(`${n} checks passed`);
