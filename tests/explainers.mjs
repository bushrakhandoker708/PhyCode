// The numbers in the beginner explainers. Run with: node --no-warnings --experimental-strip-types tests/explainers.mjs
import assert from "node:assert/strict";
import { BRAKING, beforeBrakes, carAfter, metresPerSecond, middle, mostOpened, stillPossible, stopTime, whileBraking } from "../src/components/Explainers/ideas.ts";
import { brakeRun } from "../src/labs/brake.ts";

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`);
near(whileBraking(60), 4 * whileBraking(30));
near(beforeBrakes(60), 2 * beforeBrakes(30));
near(carAfter(60, 99), beforeBrakes(60) + whileBraking(60));
near(carAfter(60, stopTime(60)), carAfter(60, 99));
// The same stop as the braking problem's own model, which reacts in 0.7 s.
near(beforeBrakes(72, 0.7) + whileBraking(72), brakeRun({ v: metresPerSecond(72), D: 500, a: BRAKING, wait: 0 }).stop);
// Opening the middle box each time always finds the first one that escapes, within the promised number.
for (const count of [2, 16, 64, 1024])
  for (let first = 0; first < count; first++) {
    const opened = [];
    for (;;) {
      const [low, high] = stillPossible(count, first, opened);
      if (low === high) { assert.equal(low, first); break; }
      opened.push(middle(low, high));
    }
    assert.ok(opened.length <= mostOpened(count));
  }
console.log("explainer checks passed");
