import assert from "node:assert/strict";
import * as E from "../src/investigate/energy.ts";
import { ROLL } from "../src/labs/push.ts";
let n = 0;
const test = (name, f) => { f(); n++; console.log("PASS", name); };
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const outs = (f) => E.TESTS.map(({ m, v }) => ({ result: f(m, v) }));
test("2,000 kg at 30 km/h: 69.4 kJ and 1.39 m. 1,000 kg at 60 km/h: 138.9 kJ and 2.78 m", () => {
  near(E.energy(E.HEAVY.m, E.HEAVY.v), 69444.44, 0.01); near(E.energy(E.FAST.m, E.FAST.v), 138888.89, 0.01);
  near(E.farOf(E.HEAVY), 1.3889, 1e-4); near(E.farOf(E.FAST), 2.7778, 1e-4);
});
test("the work of the steady force is the energy, summed along the way", () => {
  for (const c of [E.HEAVY, E.FAST, { m: 800, v: 23 }]) {
    const r = E.pushRun(c);
    let x = 0;
    for (let t = ROLL; t < r.length; t += 1e-5) x += r.at(t + 5e-6).vx * 1e-5;
    near(x * E.PUSH, r.result, r.result * 1e-3); near(r.at(r.length).x, r.far, 1e-9); near(r.at(r.length).vx, 0, 1e-9);
  }
});
test("both touch at the same moment and stop at the same moment, because their momentum is equal", () => {
  const [a, b] = [E.pushRun(E.HEAVY), E.pushRun(E.FAST)];
  near(a.at(ROLL).x, 0); near(b.at(ROLL).x, 0); near(a.takes, b.takes); near(E.HEAVY.m * E.HEAVY.v, E.FAST.m * E.FAST.v);
});
test("twice the mass: twice as far. Twice the speed: four times. Three times: nine", () => {
  const f = (m, v) => E.farOf({ m, v });
  near(f(2000, 10) / f(1000, 10), 2); near(f(1000, 20) / f(1000, 10), 4); near(f(1000, 30) / f(1000, 10), 9);
});
test("the light car ties at 42.4 km/h", () => { near(E.farOf({ m: 1000, v: E.ms(E.TIE) }), E.farOf(E.HEAVY)); assert.ok(E.ties(42) && !E.ties(45) && !E.ties(60)); });
test("backwards the energy is the same", () => near(E.energy(1200, -15), E.energy(1200, 15)));
test("4 kg at 2 m/s has 8 J, and m v² would say 16", () => { near(E.energy(4, 2), 8); });
test("the program is judged by numbers, and a clue needs every test", () => {
  assert.equal(E.judge(outs((m, v) => 0.5 * m * v * v)).kind, "right");
  assert.match(E.judge(outs((m, v) => m * v * v)).clue, /twice too large/);
  assert.match(E.judge(outs((m, v) => 0.5 * m * v)).clue, /twice the speed/);
  const back = E.judge(outs((m, v) => 0.5 * m * v * Math.abs(v)));
  assert.equal(back.kind, "wrong"); assert.match(back.text, /backwards/); assert.equal(back.clue, undefined);
  assert.equal(E.judge(outs(() => undefined)).kind, "none"); assert.equal(E.judge([], "bad", 2).line, 2);
});
test("a spacecraft at twice the speed: four times the energy, so three times has to be added", () => {
  near(E.added(500, 3000, 6000) / E.energy(500, 3000), 3);
  assert.ok(E.MORES.every((a) => E.judgeMore(E.added(...a), a)));
  assert.match(E.moreClue(E.energy(500, 3000), E.MORES[0]), /difference/);
});
console.log(`${n} checks passed`);
