// Checks the physics state behind the laboratory worlds. node --no-warnings --experimental-strip-types tests/labs.mjs
import assert from "node:assert/strict";
import { marksOf, place } from "../src/labs/marks.ts";
import { crushOf, dive, lean, wreck } from "../src/labs/crash.ts";
import { DEPTHS, weights } from "../src/labs/three/worlds/panels.ts";
import { CRUSH_FORCE, hasRun, EARTH, orbit, REACH, RISE, SINK, runOf } from "../src/labs/physics.ts";
import { dialsOf, JOINED, labEquation, TASKS } from "../src/labs/tasks.ts";
import { offer, SHELF, surprise, unfinished } from "../src/labs/shelf.ts";
import { existsSync } from "node:fs";
import { answer, carts, change, momentumRow, pairOf, rowsOf, sameMomentum, together, twin } from "../src/labs/compare.ts";
import { EQUATIONS, valueOf } from "../src/learn/equations.ts";
import { codeOf, feedback, LESSONS, reach, SOLVE } from "../src/labs/feedback.ts";
import { brakeRun } from "../src/labs/brake.ts";
import { canStage, stageCase } from "../src/labs/cases.ts";
import { LISTED, problem } from "../src/problems/catalog.ts";

let count = 0;
const test = (name, body) => {
  try {
    body();
    count++;
  } catch (error) {
    console.log("FAIL", name, "\n ", error.message);
    process.exitCode = 1;
  }
};
const near = (a, b, by = 1e-9) => assert.ok(Math.abs(a - b) <= by * Math.max(1, Math.abs(b)), `${a} is not ${b}`);
/** Every corner of the sliders, and their middle. */
const corners = ({ vars }) => vars.reduce((all, { id, min, max }) => all.flatMap((v) => [min, (min + max) / 2, max].map((x) => ({ ...v, [id]: x }))), [{}]);

test("The numbers of the brief", () => {
  near(runOf("projectile", { v: 20, angle: 45, g: 9.8 }).result, 40.816, 1e-5);
  assert.equal(runOf("kinetic-energy", { m: 4, v: 6 }).result, 72);
  assert.equal(runOf("kinetic-energy", { m: 4, v: 12 }).result, 288);
  assert.equal(runOf("second-law", { F: 60, m: 20 }).result, 3);
  const car = runOf("velocity", { u: 5, a: 2, t: 3 });
  assert.equal(car.result, 11);
  assert.equal(car.at(3).vx, 11);
  assert.equal(car.at(3).x, 24);
});
test("The motion ends where the equation says, at every corner of the sliders", () => {
  for (const equation of EQUATIONS.filter(({ id }) => hasRun(id)))
    for (const values of corners({ vars: dialsOf(equation.id) })) {
      const run = runOf(equation.id, values);
      const end = run.at(run.length);
      assert.ok(Object.values(end).every(Number.isFinite), `${equation.id} ${JSON.stringify(values)}`);
      assert.equal(run.result, valueOf(equation, values));
      if (equation.id === "projectile") near(end.x, run.result, 1e-9), near(end.y, 0, 1e-9);
      if (equation.id === "momentum") {
        const { m, v, m2, u2, e } = values;
        const energy = (a, b) => (m * a * a + m2 * b * b) / 2;
        near(m * end.vx + m2 * end.v2, run.result + m2 * u2, 1e-9);
        if (v !== u2) near(end.v2 - end.vx, e * (v - u2));
        assert.ok(energy(end.vx, end.v2) <= energy(v, u2) + 1e-9, "a hit makes no energy");
        if (e === 1) near(energy(end.vx, end.v2), energy(v, u2));
        for (let i = 0; i <= 60; i++) {
          const f = run.at((run.length * i) / 60);
          assert.ok(Math.abs(f.x) <= REACH + 1e-9 && Math.abs(f.x2) <= REACH + 1e-9, `on the table ${JSON.stringify(values)}`);
          assert.ok(Math.abs(f.x - f.x2) >= 0.0615 - 1e-9, "the balls never overlap");
        }
      }
      if (equation.id === "gravity") near(end.x, values.r), near(end.pull, run.result);
      if (equation.id === "attraction") near(Math.hypot(end.x - end.ax, end.y - end.ay), values.r), near(values.m1 * end.ax + values.m2 * end.x, 0, values.m1);
      if (equation.id === "pressure") near(end.p, run.result), near(end.y, -values.h);
      if (equation.id === "buoyancy") {
        assert.ok(end.y <= RISE + 1e-6 && end.y >= -SINK - 1e-6, "between the surface and the bed");
        assert.equal(Math.sign(end.y), Math.abs(run.result - values.W) < 1e-6 * values.W ? 0 : Math.sign(run.result - values.W));
      }
      if (equation.id === "second-law") near(end.vx, run.result * run.length), near(end.x, (run.result * run.length ** 2) / 2);
      if (equation.id === "velocity") near(end.vx, run.result);
      if (equation.id === "displacement") near(end.x, run.result);
      if (equation.id === "kinetic-energy") near(end.given, run.result), near(end.crushed * CRUSH_FORCE, run.result), near(end.vx, 0, 1e-6);
    }
});
test("Speed is the slope of the path, and a moment is always the same", () => {
  for (const [id, values] of [["projectile", { v: 23, angle: 62, g: 9.8 }], ["velocity", { u: 12, a: -3, t: 8 }], ["kinetic-energy", { m: 20, v: 11 }], ["second-law", { F: 60, m: 20 }], ["orbital-speed", { M: 5.97e24, r: 1e7, u: 7000 }], ["gravity", { r: 3 }], ["pressure", { rho: 1000, g: 9.8, h: 5 }], ["buoyancy", { rho: 1000, g: 9.8, V: 0.7, W: 4900 }], ["attraction", { m1: 5.97e24, m2: 7e22, r: 3.84e8 }], ["momentum", { m: 0.3, v: 1.5, m2: 0.2, u2: -0.5, e: 0.8 }]]) {
    const run = runOf(id, values);
    for (let i = 1; i < 40; i++) {
      const t = (run.length * i) / 40;
      if (run.marks.some((m) => Math.abs(m.t - t) < 1e-3)) continue;
      const h = 1e-6 * Math.max(1, run.length / 10);
      near((run.at(t + h).x - run.at(t - h).x) / (2 * h), run.at(t).vx, 1e-4);
      assert.deepEqual(run.at(t), runOf(id, values).at(t));
    }
    assert.deepEqual(run.at(-5), run.at(0));
    assert.deepEqual(run.at(1e9), run.at(run.length));
  }
});
test("A load under a bag of air follows push, pull and the drag of the water", () => {
  const values = { rho: 1000, g: 9.8, V: 0.7, W: 4900 };
  const run = runOf("buoyancy", values);
  for (const t of [0.1, 0.5, 1, 1.5]) {
    const [h, { vy }] = [1e-5, run.at(t)];
    near((run.at(t + h).y - run.at(t - h).y) / (2 * h), vy, 1e-4);
    near(((run.at(t + h).vy - run.at(t - h).vy) / (2 * h)) * (values.W / 9.8), run.result - values.W - (values.rho * vy * vy) / 2, 1);
  }
  assert.equal(runOf("buoyancy", { ...values, V: 0.5 }).at(3).y, 0);
});
test("Energy is kept: what the cart lost is what the absorber took", () => {
  const run = runOf("kinetic-energy", { m: 7, v: 9 });
  for (let i = 0; i <= 50; i++) {
    const f = run.at((run.length * i) / 50);
    near(f.energy, 0.5 * 7 * f.vx ** 2, 1e-9);
    near(f.energy + f.given, run.result, 1e-9);
  }
});
test("Distance travelled is not displacement when the car turns round", () => {
  const f = runOf("displacement", { u: 6, a: -2, t: 6 }).at(6);
  near(f.x, 0);
  near(f.travelled, 18);
});
test("Equal balls that lose no energy swap their speeds, and soft ones go on together", () => {
  const swap = runOf("momentum", { m: 0.2, v: 1.5, m2: 0.2, u2: 0, e: 1 });
  near(swap.at(swap.length).vx, 0), near(swap.at(swap.length).v2, 1.5);
  const stick = runOf("momentum", { m: 0.3, v: 2, m2: 0.2, u2: 0, e: 0 });
  near(stick.at(stick.length).vx, 1.2), near(stick.at(stick.length).v2, 1.2);
});
test("Orbits keep their energy and their turning, and end where the kind of path says", () => {
  const mu = 6.674e-11 * 5.97e24;
  const kinds = {};
  for (const r of [6.4e6, 1e7, 1.6e7, 4.3e7])
    for (const k of [0, 0.3, 0.8, 0.95, 1, 1.05, 1.3, 1.4142135, 1.42, 2]) {
      const u = k * Math.sqrt(mu / r);
      const path = orbit(mu, r, u);
      kinds[path.fate] = (kinds[path.fate] ?? 0) + 1;
      assert.ok(Number.isFinite(path.length) && path.length > 0, `${r} ${k}`);
      for (let i = 0; i <= 24; i++) {
        const f = path.at((path.length * i) / 24);
        near((f.vx ** 2 + f.vy ** 2) / 2 - mu / f.d, u * u / 2 - mu / r, 1e-6 + (1e-6 * mu) / r / Math.max(1, Math.abs(u * u / 2 - mu / r)));
        near(f.x * f.vy - f.y * f.vx, r * u, 1e-6);
        assert.ok(f.d >= EARTH - 1);
      }
      const end = path.at(path.length);
      if (path.fate === "crash") near(end.d, EARTH, 1e-6);
      if (path.fate === "circle" || path.fate === "ellipse") near(end.x, r, 1e-6), near(path.at(path.period / 2).d, path.other, 1e-6);
      if (k === 1) for (let i = 0; i < 9; i++) near(path.at((path.period * i) / 9).d, r, 1e-9);
      if (k === 1.42 || k === 2) assert.equal(path.fate, "escape");
    }
  assert.ok(["circle", "ellipse", "crash", "escape", "far"].every((kind) => kinds[kind]), JSON.stringify(kinds));
  // The space station of the equation page: once round in about an hour and a half.
  near(orbit(mu, 6.8e6, Math.sqrt(mu / 6.8e6)).period / 60, 93.1, 0.002);
});
test("Every goal can be reached with the sliders, and no start already solves the first one", () => {
  for (const [id, task] of Object.entries(TASKS)) {
    const equation = labEquation(id);
    const free = equation.vars.filter((v) => !(v.id in task.fixed));
    for (const goal of task.goals) {
      let ways = 0;
      // One change at a time, where that is the rule.
      if (task.rule) for (const { id: key, min, max, step } of free) for (let x = min; x <= max * (1 + 1e-9); x += step) ways += Math.abs(valueOf(equation, { ...task.start, [key]: x }) - goal) <= task.within;
      const walk = (i, values) => {
        if (i === free.length) return void (ways += Math.abs(valueOf(equation, values) - goal) <= task.within);
        const { id: key, min, max, step } = free[i];
        for (let k = 0; min + k * step <= max + 1e-9; k++) walk(i + 1, { ...values, [key]: min + k * step });
      };
      if (!task.rule) walk(0, { ...task.fixed });
      assert.ok(ways > 0, `${id} ${goal}`);
      assert.ok(goal >= task.range[0] && goal <= task.range[1]);
    }
    assert.ok(Math.abs(valueOf(equation, task.start) - task.goals[0]) > task.within, `${id} starts solved`);
  }
});
test("A test of a coding problem is played as an exact model that fits the crash rig", () => {
  const p = problem("kinetic-energy");
  for (const t of [...p.examples, ...p.tests]) {
    const [m, v] = t.args;
    const right = p.expected(t);
    const staged = stageCase("kinetic-energy", { m, v }, right / 2, right);
    near(staged.run.result, staged.goal, 1e-9);
    assert.ok(staged.run.values.m <= 50 && staged.goal <= 9000 && staged.goal >= 0, JSON.stringify(t.args));
    assert.ok(staged.run.at(staged.from).x >= -31);
    if (right) near(staged.guess * 2, staged.goal, 1e-9);
  }
  assert.equal(stageCase("kinetic-energy", { m: 1, v: 1 }, null, 0.5).guess, null);
  assert.ok(!canStage("escape") && !canStage(undefined));
});
test("The braking replay agrees with the checker of the problem and with a small-step drive", () => {
  const p = problem("latest-brake");
  for (const t of [...p.examples, ...p.tests]) {
    const [v, D, a] = t.args;
    const want = p.expected(t);
    for (const wait of want < 0 ? [0, 0.5, 9] : [want, want + 0.002, want + 0.8, want + 60, Math.max(0, want - 0.8), 0]) {
      const run = brakeRun({ v, D, a, wait });
      // The car hits exactly when the wait is longer than the right answer.
      assert.equal(run.touch !== null, want < 0 || wait > want + 1e-9, JSON.stringify([t.args, wait, want, run.over]));
      let [x, u, s] = [0, v, 0];
      const h = 1e-4;
      while (u > 0 && x < D && s < 1000) (s += h), (u -= s > wait + 0.7 ? a * h : 0), (x += u * h);
      if (run.touch) assert.ok(Math.abs(run.touch.t - s) < 0.03 && Math.abs(run.touch.v - Math.max(0, u)) < 0.25, JSON.stringify([t.args, wait, run.touch, s, u]));
      else assert.ok(Math.abs(run.at(run.length).x - x) < 0.02 && run.at(run.length).vx < 1e-9);
      if (run.touch) near(run.at(run.touch.t).x, D, 1e-9);
      const staged = stageCase("latest-brake", { v, D, a }, wait, want);
      assert.equal(staged.run.wait, wait);
    }
  }
  const [inputs, want] = [{ v: 20, D: 60, a: 8 }, 1.05];
  for (const bad of [null, "1.05", NaN, Infinity, -1, -3, [1]]) assert.ok(stageCase("latest-brake", inputs, bad, want).cannot.length > 20, String(bad));
  assert.match(stageCase("latest-brake", inputs, 1.17, want).tell, /hits the barrier at 6\.2 m\/s \(22\.3 km\/h\)/);
  assert.match(stageCase("latest-brake", inputs, 0.05, want).tell, /stops 20 m before/);
});
test("Every miss in every world gets true numbers, a question and hints that end with a setting that works", () => {
  for (const id of Object.keys(TASKS)) {
    const task = TASKS[id];
    for (const goal of task.goals) {
      const values = { ...task.start, ...task.fix?.(goal) };
      const run = runOf(id, values);
      if (Math.abs(run.result - goal) <= task.within) continue;
      const f = feedback(id, run, goal);
      assert.ok(f.ask.endsWith("?") && f.rows.length === 3 && f.hints.length === 3, JSON.stringify([id, goal, f]));
      assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(f)), JSON.stringify([id, goal, f]));
      // The setting that solves it is only in the last hint.
      const knob = LESSONS[id].knobs.find((k) => reach(id, k, values, goal) !== null);
      if (knob) {
        const x = reach(id, knob, values, goal);
        assert.ok(Math.abs(runOf(id, { ...values, [knob]: x }).result - goal) <= task.within + 1e-9, `${id} ${goal}`);
      }
    }
    assert.ok(LESSONS[id].next in TASKS && LESSONS[id].then(runOf(id, task.start)).includes("?"), id);
  }
  const f = feedback("kinetic-energy", runOf("kinetic-energy", { m: 4, v: 6 }), 288);
  assert.equal(f.title, "You reached 25% of the target.");
  assert.deepEqual(f.rows, [["Target", "288 J"], ["You got", "72 J"], ["Missing", "216 J"]]);
  assert.equal(f.ask, "Can you get 4 times the energy by changing only the speed?");
  assert.match(f.hints[1], /Twice the speed gives 4 times the energy/);
  assert.match(f.hints[2], /12 m\/s/);
  // The momentum question compares two carts of equal energy.
  assert.match(LESSONS["kinetic-energy"].then(runOf("kinetic-energy", { m: 4, v: 12 })), /16 kg at 6 m\/s/);
  // The problem of the floating sample is off the main list, but its page opens and it is about the same push of the water.
  for (const id in SOLVE) assert.ok(LISTED.some((p) => p.id === SOLVE[id].problem) || SOLVE[id].problem === "floating-fluid", SOLVE[id].problem);
});
test("The braking example is the one of the brief: 20 m/s, 60 m, 8 m/s², answer 2.0 s against 1.05 s", () => {
  const close = (a, b, by = 1e-9) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
  const [mine, best] = [2, 1.05].map((wait) => brakeRun({ v: 20, D: 60, a: 8, wait }));
  close((60 - 25) / 20 - 0.7, 1.05);
  close(20 * mine.bite, 54);
  close(20 * best.bite, 35);
  close(mine.stop, 79);
  close(best.stop, 60);
  close(mine.touch.v, Math.sqrt(304));
  close(mine.touch.v * 3.6, 62.8, 0.05);
  close(mine.touch.t, 2.7 + (20 - Math.sqrt(304)) / 8);
  assert.equal(best.touch, null);
  close(best.at(best.length).x, 60, 1e-6);
  // The picture reaches the barrier at the calculated moment, not before and not after, and never drives through it.
  close(mine.at(mine.touch.t - 1e-6).x, 60, 1e-4);
  for (let t = 0; t <= mine.length; t += 0.01) assert.ok(mine.at(t).x <= 60 + 1e-9);
  const { table, other, run } = stageCase("latest-brake", { v: 20, D: 60, a: 8 }, 2, 1.05);
  assert.deepEqual(table.rows.map(({ yours, right }) => [yours, right]), [["2 s", "1.05 s"], ["54 m", "35 m"], ["79 m", "60 m"], ["62.8 km/h", "no hit"]]);
  assert.match(table.why, /0\.95 s too late.*empty road.*19 m past/);
  assert.ok(run.length >= other.length, "the right answer is seen to stop");
});
test("Every kind of braking answer has a true picture or a reason why not", () => {
  const show = (answer, expected = 1.05, input = { v: 20, D: 60, a: 8 }) => stageCase("latest-brake", input, answer, expected);
  assert.ok(show(0.5).run.touch === null && !show(0.5).table);
  assert.ok(show(1.05).run.touch === null && show(1.05).other === null);
  assert.ok(show(1.06).run.touch && show(1.06).table);
  const never = show(5);
  assert.equal(never.table.rows[1].yours, "never");
  assert.equal(never.run.touch.v, 20);
  const doomed = show(0, -1, { v: 20, D: 30, a: 8 });
  assert.ok(doomed.run.touch && doomed.other.touch && /No decision was early enough/.test(doomed.table.why));
  for (const bad of [null, "2", NaN, Infinity, -3, -1, [2], true]) assert.ok(show(bad).cannot && show(bad).right, String(bad));
});
test("The drawn wreck follows the wall tests it is taken from, and slower hits are milder", () => {
  // 56 km/h: 0.44 to 0.62 m shorter at rest, and away from the wall after 65 to 115 ms, as measured. The way back is drawn on purpose calmer
  // than in the tests (up to 14 km/h there): the car comes to rest within 5 cm of the wall.
  const v = 56 / 3.6;
  const rest = wreck(v, 5);
  assert.ok(rest.fold > 0.44 && rest.fold < 0.62, String(rest.fold));
  let leaves = 0;
  while (wreck(v, leaves + 0.001).on >= wreck(v, leaves + 0.001).fold - 1e-9) leaves += 0.001;
  assert.ok(leaves > 0.06 && leaves < 0.115, String(leaves));
  const back = (wreck(v, 0.12).on - wreck(v, 0.121).on) / 0.001 * 3.6;
  assert.ok(back > 1 && back < 14, String(back));
  assert.ok(rest.fold - rest.on > 0 && rest.fold - rest.on < 0.05, String(rest.fold - rest.on));
  let last = null;
  for (const speed of [1, 3, 8, 14, 17.4, 30, 60]) {
    const w = Array.from({ length: 1000 }, (_, i) => wreck(speed, i / 1000));
    const top = (key) => Math.max(...w.map((x) => x[key]));
    const dips = Array.from({ length: 200 }, (_, i) => dive(speed, i / 100));
    const now = { fold: top("fold"), dip: Math.max(...dips) };
    if (last) for (const key of ["fold", "dip"]) assert.ok(now[key] >= last[key] - 1e-3, `${key} at ${speed}`);
    last = now;
    // The body swings out on its springs, without a jump, and is level again after two seconds.
    for (let i = 1; i < dips.length; i++) assert.ok(Math.abs(dips[i] - dips[i - 1]) < 0.0009 * speed + 1e-6, `swing at ${speed}`);
    assert.ok(Math.abs(dips[199]) < 0.02 * last.dip + 1e-6, `settles at ${speed}`);
    // The front of the car is never beyond the wall, and nothing jumps.
    for (const x of w) assert.ok(x.on <= x.fold + 1e-9);
    for (let i = 1; i < w.length; i++) assert.ok(Math.abs(w[i].on - w[i - 1].on) <= speed / 1000 + 1e-6);
  }
  assert.equal(wreck(1, 1).bags, 0);
  // The rear is highest about 150 ms after the touch, as in the filmed tests.
  let high = 0;
  while (dive(v, high + 0.01) > dive(v, high)) high += 0.01;
  assert.ok(high > 0.1 && high < 0.2, String(high));
  // Three hits of the braking problem are told apart: 24.9, 43.2 and 62.8 km/h.
  const [a, b, c] = [24.9, 43.2, 62.8].map((kmh) => crushOf(kmh / 3.6).deep);
  assert.ok(a < 0.3 && b - a > 0.15 && c - b > 0.15, String([a, b, c]));
  // Braking: the lean grows from nothing and stays.
  assert.ok(lean(0) === 0 && Math.abs(lean(3) - 1) < 1e-3);
});
test("The folded shapes always add up, and no part is drawn deeper than the front is pushed in", () => {
  const at = (fold) => weights(fold);
  assert.deepEqual(at(0), [0, 0, 0, 0, 0, 0]);
  for (let fold = 0; fold <= 1; fold += 0.01) {
    const w = at(fold);
    assert.ok(w.every((x) => x >= 0 && x <= 1));
    const deep = w.reduce((sum, x, i) => sum + x * DEPTHS[i], 0);
    assert.ok(Math.abs(deep - Math.min(fold, DEPTHS[DEPTHS.length - 1])) < 1e-9, String(fold));
  }
});
test("The marks of the emergency brake come from the runs, and their words never cover each other", () => {
  const { run, other } = stageCase("latest-brake", { v: 20, D: 60, a: 8 }, 2, 1.05);
  const times = (r) => marksOf(r, "mine").map((m) => `${m.what} ${m.t.toFixed(2)}`);
  assert.deepEqual(times(run), ["decides 2.00", "brakes 2.70", "hits 3.02"]);
  assert.deepEqual(times(other), ["decides 1.05", "brakes 1.75", "stops 4.25"]);
  for (const room of [200, 320, 600, 1200]) {
    const row = place(marksOf(run, "mine"), 0, run.length, room);
    row.forEach((m, i) => assert.ok(m.left >= 0 && m.left + m.wide <= room + 1e-6 && (i === 0 || !m.wide || m.left >= row[i - 1].left + row[i - 1].wide - 1e-6), `${room} ${m.id}`));
  }
});
test("Trying other decision times follows the same sums and is never an answer", () => {
  const staged = stageCase("latest-brake", { v: 20, D: 60, a: 8 }, 2, 1.05);
  const { outcome, make, max } = staged.explore;
  assert.equal(max, 2);
  assert.match(outcome(2), /62\.8 km\/h/);
  assert.match(outcome(1.5), /43\.2 km\/h/);
  assert.match(outcome(1.2), /24\.9 km\/h/);
  assert.match(outcome(1.05), /right at the barrier/);
  assert.match(outcome(0.9), /3 m before/);
  assert.equal(make(1.5).table, undefined);
  assert.match(make(1.5).names.guess, /Trying/);
  // The answer of the code is untouched.
  assert.equal(staged.run.wait, 2);
  assert.equal(stageCase("latest-brake", { v: 20, D: 60, a: 8 }, "2", 1.05).right.explore, undefined);
});
test("Every experiment on the shelf has its picture, its lesson and a coding problem with its true title", () => {
  assert.equal(JOINED.length, EQUATIONS.length);
  for (const id of JOINED) {
    assert.ok(SHELF[id].learn && SHELF[id].subjects.length && SHELF[id].minutes, id);
    assert.ok(existsSync(new URL(`../public/labs/cards/${id}.webp`, import.meta.url)), id);
    assert.ok(codeOf(id).href && codeOf(id).idea, id);
  }
  for (const [id, { problem: p, title, idea }] of Object.entries(SOLVE)) {
    assert.equal(title, problem(p).title);
    assert.equal(idea, problem(p).idea);
    assert.equal(problem(p).lab, id);
  }
});
test("The laboratory offers the experiment that was left open, and remembers a wrong prediction until a right one", () => {
  const blank = (id) => ({ v: 1, id, mode: "play", goal: null, tries: [], won: [], code: null });
  const play = (values, bet, goal, id = "kinetic-energy") => ({ values, guess: null, bet, result: runOf(id, values).result, goal, hit: false, mode: "play", day: "2026-12-23" });
  assert.deepEqual(offer(JOINED.map(blank)), { id: "kinetic-energy", kind: "start" });
  const tried = { ...blank("kinetic-energy"), last: 2, tries: [play({ m: 4, v: 6 }, 1, 288)] };
  const car = { ...blank("velocity"), last: 1, tries: [{ ...play({ u: 5, a: 2, t: 6 }, 0, 20, "velocity") }] };
  assert.deepEqual(offer([car, tried]), { id: "kinetic-energy", kind: "resume" });
  assert.deepEqual(unfinished(tried), { last: "Your last try: 72 J.", target: "Make the cart hit with exactly 288 J." });
  assert.deepEqual(surprise(tried), { expected: "More than 288 J", got: "72 J" });
  assert.equal(surprise({ ...tried, tries: [...tried.tries, play({ m: 4, v: 5 }, -1, 288)] }), null);
  assert.deepEqual(offer([{ ...tried, won: [288] }]), { id: "velocity", kind: "next" });
  // Free play has no target, so it leaves nothing open.
  assert.equal(unfinished({ ...tried, tries: [{ ...tried.tries[0], mode: "lab", goal: null }] }), null);
});
test("Two carts of equal energy crush equally deep, and the one with twice the momentum needs twice as long", () => {
  const [a, b] = pairOf({ m: 4, v: 12 }, { m: 16, v: 6 });
  assert.deepEqual(rowsOf(a, b), [
    { name: "Mass", a: "4 kg", b: "16 kg" },
    { name: "Speed", a: "12 m/s", b: "6 m/s" },
    { name: "Energy", a: "288 J", b: "288 J" },
    { name: "Crushed", a: "5.76 cm", b: "5.76 cm" },
    { name: "Time to stop", a: "9.6 ms", b: "19.2 ms" },
  ]);
  assert.deepEqual(momentumRow(a, b), { name: "Momentum", a: "48 kg m/s", b: "96 kg m/s" });
  assert.equal(sameMomentum(a, b), false);
  assert.match(answer(a, b), /second cart needs twice as long/);
  near(a.at(a.length).crushed, b.at(b.length).crushed);
  // The first pair of the brief: twice the speed, four times the energy.
  assert.match(change(...pairOf({ m: 4, v: 6 }, { m: 4, v: 12 })), /twice the speed: 2 × 2 = 4, so 4 times the energy/);
  // One clock: both touch at the same moment, and it lasts until the slower stop.
  const { length, short } = together(a, b);
  assert.equal(length, b.length);
  assert.ok(short.from < 1.6 && a.at(1.6).crushed === 0 && b.at(1.6).crushed === 0 && a.at(1.601).crushed > 0 && b.at(1.601).crushed > 0);
  const { min, max } = dialsOf("kinetic-energy").find((d) => d.id === "m");
  for (let m = min; m <= max; m++) for (let v = 0.5; v <= 20; v += 0.5) {
    const other = twin({ m, v });
    if (other) near(runOf("kinetic-energy", other).result, runOf("kinetic-energy", { m, v }).result);
  }
  const tries = [{ m: 4, v: 6 }, { m: 4, v: 12 }, { m: 4, v: 12 }].map((values) => ({ values }));
  assert.deepEqual(carts({ tries }), [{ m: 4, v: 12 }, { m: 4, v: 6 }, { m: 16, v: 6 }]);
});
console.log(`${count} laboratory checks passed`);
