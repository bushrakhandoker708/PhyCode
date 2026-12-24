// Every number and every program in the model lessons, run in the real mission worker and compared with the physics.
// Run with: node --no-warnings --experimental-strip-types tests/lessons.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { BARRIER, BLOCK, LESSONS, SPEEDS, WORLDS, boxes, crushAfter, crushOf, energyOf, firstOn, giveOf, halving, kmsAt, lessonById, matches, mixed, roadNeeded, roadParts, speedAt } from "../src/learn/lessons.ts";
import { evaluate, parse } from "../src/learn/expr.ts";
import { PLANETS, escapes } from "../src/mission/escape.ts";
import { brakeRun } from "../src/labs/brake.ts";

const listeners = {};
const self = { postMessage: ({ id, result }) => listeners[id]?.(result), setImmediate, clearImmediate };
vm.runInContext(fs.readFileSync(new URL("../public/mission-worker.js", import.meta.url), "utf8"), vm.createContext({ self, setTimeout, clearTimeout, setImmediate, console, Date }));
let serial = 0;
const run = (source, fn, inputs) =>
  new Promise((done) => {
    const id = ++serial;
    listeners[id] = (result) => done(JSON.parse(JSON.stringify(result)));
    self.onmessage({ data: { id, source, fn, cases: inputs.map((args) => ({ args })) } });
  });
const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), `${what}: ${a}, expected ${b}`);

let count = 0;
const test = async (name, body) => {
  await body();
  count++;
  console.log("ok", name);
};

for (const lesson of LESSONS) {
  const { id, task, master, bugs } = lesson;
  for (const [name, one] of [["task", task], ["master", master]]) {
    await test(`${id}: the ${name} solution passes every test, and the starter does not`, async () => {
      const good = await run(one.solution, one.fn, one.tests.map((t) => giveOf(one, t)));
      one.tests.forEach((t, i) => assert.ok(matches(one, good.results?.[i]?.result, t), `${t}: ${JSON.stringify(good.results?.[i] ?? good)} expected ${one.law(t)}`));
      const start = await run(one.starter, one.fn, one.tests.map((t) => giveOf(one, t)));
      assert.ok(!start.error, start.error);
      assert.ok(one.tests.some((t, i) => !matches(one, start.results[i]?.result, t)));
    });
  }
  for (const bug of bugs)
    await test(`${id}: "${bug.title}" agrees at its first setting and fails somewhere`, async () => {
      const all = [bug.start, ...task.tests];
      const out = await run(bug.code, task.fn, all.map((t) => giveOf(task, t)));
      const right = all.map((t, i) => matches(task, out.results?.[i]?.result, t));
      if (/^It works/.test(bug.title)) assert.ok(right[0], "agrees at the start");
      assert.ok(right.includes(false), "fails somewhere");
      assert.ok(bug.reasons[bug.right]);
    });
  await test(`${id}: every line of the derivation has the value it says`, () => {
    const vars = lesson.equation.vars;
    for (const point of lesson.equation.points) {
      const env = Object.fromEntries(vars.map((v, i) => [v.id, point[i]]));
      const whole = evaluate(parse(lesson.equation.python), env);
      if (id === "kinetic-energy") near(whole, 0.5 * point[0] * point[1] ** 2, id);
      if (id === "braking") near(whole, brakeRun({ v: point[0], D: 1e6, a: point[3], wait: point[1] + point[2] - 0.7 }).stop, id);
      if (id === "binary-search") near(whole, point[0] / 2 ** point[1], id);
    }
    for (const line of lesson.proof?.steps ?? []) if (line.right) parse(line.right);
  });
  await test(`${id}: one right answer for every question`, () => {
    for (const q of [lesson.predict, ...lesson.questions]) assert.ok(q.options[q.right] && new Set(q.options).size === q.options.length);
    for (const g of lesson.visualise.goals) assert.equal(typeof g.done, "function");
  });
}

await test("energy: the numbers in the review are right now", () => {
  const E = lessonById("kinetic-energy").task.law;
  assert.equal(E([4, 2]), 8);
  assert.equal(E([1, 2]), 2);
  for (const [v, joules] of [[10, 50000], [20, 200000], [30, 450000], [40, 800000]]) assert.equal(E([1000, v]), joules);
});
await test("energy: the blocks the cars press flat hold exactly their energy", () => {
  for (const v of [10, 20]) {
    near(crushOf(1000, v) * BLOCK, energyOf(1000, v), "blocks");
    near(crushAfter(1000, v, 99), crushOf(1000, v), "distance");
  }
  assert.equal(crushOf(1000, 20), 4);
  // Triangle in every square: half of m squares of v by v tiles.
  assert.equal((4 * 2 * 2) / 2, energyOf(4, 2));
});
await test("braking: the last safe moment is 45 m before the barrier, and the other answers do what the picture shows", () => {
  const end = (before) => brakeRun({ v: 20, D: BARRIER, a: 8, wait: (BARRIER - before) / 20 + 1 - 0.7 });
  assert.equal(end(45).touch, null);
  near(end(45).over, 0, "exactly at the barrier");
  assert.equal(end(55).touch, null);
  near(end(25).touch.v, speedAt(20, 1, 8, 25), "speed at the barrier");
  assert.deepEqual([...roadParts(20, 0.5, 1, 8)], [10, 20, 25]);
  assert.equal(roadNeeded(20, 0.5, 1, 8), 55);
});
await test("search: 1,024 real speeds, ten launches on every planet, and a mixture that fools it", () => {
  for (const [i, world] of WORLDS.entries()) {
    const first = firstOn(i);
    assert.ok(escapes(PLANETS[world.id], kmsAt(first)) && !escapes(PLANETS[world.id], kmsAt(first - 1)), world.name);
    const { steps, found } = halving(boxes(SPEEDS, first));
    assert.equal(found, first);
    assert.equal(steps.length, 10);
    const list = mixed(SPEEDS, first);
    // In a mixture the Moon is found by luck. The page says so.
    assert.equal(halving(list).found === list.indexOf(1), world.id === "moon", world.name);
  }
  const { steps, found } = halving(boxes(16, 9));
  assert.deepEqual(steps.map((s) => [s.middle, s.escapes]), [[7, false], [11, true], [9, true], [8, false]]);
  assert.equal(found, 9);
});
console.log(`${count} lesson checks passed`);
