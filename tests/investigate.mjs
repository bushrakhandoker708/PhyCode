// The investigations: their physics, their rules and every program they judge.  node --experimental-strip-types tests/investigate.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import * as E from "../src/investigate/escape.ts";
import { PLANETS, escapes } from "../src/mission/escape.ts";

const listeners = {};
const self = { postMessage: ({ id, result }) => listeners[id]?.(result), setImmediate, clearImmediate };
vm.runInContext(readFileSync(new URL("../public/mission-worker.js", import.meta.url), "utf8"), vm.createContext({ self, setTimeout, clearTimeout, setImmediate, console, Date }));
let serial = 0;
const run = (source, fn, cases, maxCalls) =>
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

/* Escape Earth in 10 launches */
/** Someone who launches by `aim` and always decides rightly. */
const play = (aim, budget = E.BUDGET) => {
  let hunt = E.START;
  for (let i = 0; i < budget && !E.endOf(hunt); i++) {
    hunt = E.launch(hunt, aim(E.openOf(hunt), i));
    hunt = E.decide(hunt, hunt.tries.at(-1).ok ? "faster" : "slower");
  }
  return hunt;
};
const middle = ([low, high]) => Math.floor((low + high) / 2);

await test("the slowest speed that escapes is the energy limit, to one step", () => {
  const limit = Math.sqrt((2 * PLANETS.earth.mu) / PLANETS.earth.radius);
  assert.equal(E.speedOf(E.ANSWER), 11.2);
  assert.ok(E.speedOf(E.ANSWER) >= limit && E.speedOf(E.ANSWER - 1) < limit);
  assert.ok(E.flies(E.COUNT - 1), "one of the speeds must escape, or ten launches would not be enough");
  E.SPEED_LIST.forEach((_, i) => assert.equal(E.flies(i), i >= E.ANSWER));
});
await test("the middle finds it with exactly ten launches, 1024 to 1", () => {
  const hunt = play(middle);
  assert.equal(E.endOf(hunt), "found");
  assert.deepEqual(E.sizes(hunt), [1024, 512, 256, 128, 64, 32, 16, 8, 4, 2, 1]);
  assert.deepEqual(E.IDEAL, E.sizes(hunt));
  assert.ok(E.sawIt(hunt));
});
await test("ten launches are enough wherever the answer is", () => {
  for (let answer = 0; answer < 1024; answer++) {
    let [low, high, n] = [0, 1023, 0];
    while (low < high) {
      const mid = middle([low, high]);
      if (mid >= answer) high = mid;
      else low = mid + 1;
      n++;
    }
    assert.equal(low, answer);
    assert.equal(n, 10);
  }
  assert.equal(E.needs(1e6), 20);
  assert.equal(E.needs(1024), 10);
});
await test("one after another runs out of launches, and the idea is not said to be found", () => {
  const hunt = play(([low]) => low);
  assert.equal(E.endOf(hunt), "spent");
  assert.equal(E.sawIt(hunt), false);
});
await test("whoever crosses out the speed that escaped can lose the answer, and can go back to that launch", () => {
  let hunt = E.decide(E.launch(E.START, E.ANSWER), "this-too");
  assert.equal(E.lostAt(hunt), 0);
  while (!E.endOf(hunt)) hunt = E.decide(E.launch(hunt, middle(E.openOf(hunt))), "slower");
  assert.equal(E.endOf(hunt), "lost");
  const back = E.rewind(hunt, 0, true);
  assert.equal(E.waits(back), true);
  assert.deepEqual(E.openOf(back), [0, 1023]);
  assert.equal(E.lostAt(E.decide(back, "faster")), null);
  assert.deepEqual(E.rewind(hunt, 3).tries.length, 3);
});
await test("a launch needs a decision, and only the decisions that fit it", () => {
  const one = E.launch(E.START, 100);
  assert.equal(E.launch(one, 200), one);
  assert.equal(E.decide(one, "faster"), one);
  assert.deepEqual(E.openOf(E.decide(one, "keep-all")), [0, 1023]);
  assert.deepEqual(E.openOf(E.decide(one, "slower")), [101, 1023]);
});
await test("a saved hunt is played again and gives the same one, damaged ones do not break it", () => {
  const hunt = play(middle);
  assert.deepEqual(E.restore(JSON.parse(JSON.stringify(E.pack(hunt)))), hunt);
  for (const bad of [null, 1, {}, { tries: "x" }, { tries: [{ at: "9" }] }, { tries: [null] }]) assert.deepEqual(E.restore(bad), E.START);
});

const program = async (source) => {
  const out = await run(source, E.FN, E.args(), E.MOST);
  return { out, verdict: E.judge(out.results ?? [], out.error, out.line) };
};
await test("the right program: ten launches, and right on every list", async () => {
  const { out, verdict } = await program(E.SOLUTION);
  assert.equal(verdict.kind, "right", JSON.stringify(verdict));
  assert.equal(out.results[0].calls.length, 10);
  assert.equal(E.lostIn(out.results[0]), null);
});
await test("the starter never stops, and the page says why", async () => assert.equal((await program(E.STARTER)).verdict.kind, "endless"));
await test("low = mid never stops either", async () => assert.equal((await program(E.SOLUTION.replace("mid + 1", "mid"))).verdict.kind, "endless"));
await test("the wrong line loses the answer, and the moment is found", async () => {
  const { out, verdict } = await program(E.BROKEN);
  assert.ok(["falls", "other"].includes(verdict.kind), JSON.stringify(verdict));
  console.log("   ", JSON.stringify(verdict), E.lostIn(out.results[0]));
});
await test("swapped branches, one after another, and other wrong programs are told apart", async () => {
  const swapped = E.SOLUTION.replace("high = mid\n", "low = mid + 1 \n").replace("            low = mid + 1\n    ", "            high = mid\n    ").replace("low = mid + 1 \n", "low = mid + 1\n");
  const slow = "def first_escape(speeds):\n    for v in speeds:\n        if escapes(v):\n            return v\n";
  const last = "def first_escape(speeds):\n    return speeds[len(speeds) - 1]\n";
  const nothing = "def first_escape(speeds):\n    low = 0\n";
  const kinds = {};
  for (const [name, code] of Object.entries({ swapped, slow, last, nothing, broken: "def first_escape(speeds):\n    return speedz\n" })) kinds[name] = (await program(code)).verdict;
  console.log("   ", JSON.stringify(kinds));
  assert.equal(kinds.slow.kind, "slow");
  assert.equal(kinds.last.kind, "wasteful");
  assert.equal(kinds.nothing.kind, "none");
  assert.equal(kinds.broken.kind, "error");
  assert.ok(["falls", "wasteful"].includes(kinds.swapped.kind));
});
await test("the wrong program fails for some of the eight speeds and is right by luck for others", async () => {
  const wrong = [];
  for (let first = 0; first < E.ROW; first++) {
    const row = E.rowFor(first);
    assert.equal(row.findIndex((v) => escapes(PLANETS.earth, v)), first);
    const [bad, good] = await Promise.all([E.BROKEN, E.SOLUTION].map((code) => run(code, E.FN, [{ planet: "earth", args: [row] }], 50)));
    assert.equal(good.results[0].result, row[first]);
    if (bad.results[0].result !== row[first]) wrong.push(first);
  }
  console.log("    fails for the places", wrong);
  assert.ok(wrong.length >= 2 && wrong.length <= 7);
});
await test("the wall: search and formula are both right, and too slow a throw hits it", async () => {
  const cases = E.WALLS.map((args) => ({ args }));
  const formula = "def wall_speed(d, h):\n    return sqrt(9.81 * d ** 2 / (d - h))\n";
  for (const code of [E.WALL_SOLUTION, formula]) {
    const { results } = await run(code, E.WALL_FN, cases);
    results.forEach((r, i) => assert.ok(E.judgeWall(r.result, E.WALLS[i]), `${code} ${E.WALLS[i]} ${JSON.stringify(r)}`));
  }
  const start = await run(E.WALL_STARTER, E.WALL_FN, cases);
  assert.ok(!E.judgeWall(start.results[0].result, E.WALLS[0]));
  for (const [d, h] of E.WALLS) assert.ok(Math.abs(E.heightAt(E.wallSpeed(d, h), d) - h) < 1e-9 && E.heightAt(E.wallSpeed(d, h) - 0.5, d) < h);
});

console.log(`${count} investigation checks passed`);
