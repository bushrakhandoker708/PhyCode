// Checks the physics state behind the laboratory worlds. node --no-warnings --experimental-strip-types tests/labs.mjs
import assert from "node:assert/strict";
import { CRUSH_FORCE, hasRun, REACH, runOf } from "../src/labs/physics.ts";
import { dialsOf, labEquation, TASKS } from "../src/labs/tasks.ts";
import { EQUATIONS, valueOf } from "../src/learn/equations.ts";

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
      if (equation.id === "second-law") near(end.vx, run.result * run.length), near(end.x, (run.result * run.length ** 2) / 2);
      if (equation.id === "velocity") near(end.vx, run.result);
      if (equation.id === "displacement") near(end.x, run.result);
      if (equation.id === "kinetic-energy") near(end.given, run.result), near(end.crushed * CRUSH_FORCE, run.result), near(end.vx, 0, 1e-6);
    }
});
test("Speed is the slope of the path, and a moment is always the same", () => {
  for (const [id, values] of [["projectile", { v: 23, angle: 62, g: 9.8 }], ["velocity", { u: 12, a: -3, t: 8 }], ["kinetic-energy", { m: 20, v: 11 }], ["second-law", { F: 60, m: 20 }], ["momentum", { m: 0.3, v: 1.5, m2: 0.2, u2: -0.5, e: 0.8 }]]) {
    const run = runOf(id, values);
    for (let i = 1; i < 40; i++) {
      const t = (run.length * i) / 40;
      if (run.marks.some((m) => Math.abs(m.t - t) < 1e-3)) continue;
      const h = 1e-6;
      near((run.at(t + h).x - run.at(t - h).x) / (2 * h), run.at(t).vx, 1e-4);
      assert.deepEqual(run.at(t), runOf(id, values).at(t));
    }
    assert.deepEqual(run.at(-5), run.at(0));
    assert.deepEqual(run.at(1e9), run.at(run.length));
  }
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
test("Every goal can be reached with the sliders, and no start already solves the first one", () => {
  for (const [id, task] of Object.entries(TASKS)) {
    const equation = labEquation(id);
    const free = equation.vars.filter((v) => !(v.id in task.fixed));
    for (const goal of task.goals) {
      let ways = 0;
      const walk = (i, values) => {
        if (i === free.length) return void (ways += Math.abs(valueOf(equation, values) - goal) <= task.within);
        const { id: key, min, max, step } = free[i];
        for (let k = 0; min + k * step <= max + 1e-9; k++) walk(i + 1, { ...values, [key]: min + k * step });
      };
      walk(0, { ...task.fixed });
      assert.ok(ways > 0, `${id} ${goal}`);
      assert.ok(goal >= task.range[0] && goal <= task.range[1]);
    }
    assert.ok(Math.abs(valueOf(equation, task.start) - task.goals[0]) > task.within, `${id} starts solved`);
  }
});
console.log(`${count} laboratory checks passed`);
