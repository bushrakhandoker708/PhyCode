// The daily mystery: the same case for everyone on a day, one cause that is enough alone, and words to share that give nothing away.
// Run with: node --no-warnings --experimental-strip-types tests/daily.mjs
import assert from "node:assert/strict";
import { FIRST_CASE, alone, carAt, caseOf, cleanProgress, measure, period, shareDaily, solved, squares, stopping } from "../src/learn/daily-cases.ts";

const seen = {};
for (let day = FIRST_CASE; day < FIRST_CASE + 400; day++) {
  const c = caseOf(day);
  assert.deepEqual(JSON.stringify(caseOf(day)), JSON.stringify(c), "the same day gives the same case");
  const { family, a, b, right, trap } = c;
  assert.ok(family.surprising(a, b), `${day}: the surprising thing really happens`);
  assert.deepEqual([0, 1, 2].filter((i) => alone(c, i).enough), [right], `${day}: exactly one difference is enough alone`);
  const third = 3 - right - trap;
  assert.ok(!measure(c, right).same && !measure(c, trap).same && measure(c, third).same, `${day}: ${JSON.stringify([0, 1, 2].map((i) => measure(c, i)))}`);
  assert.ok(![a, b].some((x) => [x.known, ...x.hidden].some((v) => !Number.isFinite(v) || v < 0)));
  (seen[family.id] ??= new Set()).add(right);
}
for (const [id, causes] of Object.entries(seen)) assert.equal(causes.size, 3, `${id}: every cause comes up`);
assert.equal(Object.keys(seen).length, 5);
assert.equal(caseOf(FIRST_CASE).family.id, "cars", "the first case is the one from the brief");
assert.equal(caseOf(FIRST_CASE).number, 1);

// Physics against numbers known from elsewhere.
const car = { known: 72, hidden: [1, 8, 40] };
assert.equal(stopping(car).need, 20 + 25);
assert.ok(Math.abs(stopping(car).hit / 3.6 - Math.sqrt(400 - 2 * 8 * 20)) < 1e-9);
assert.equal(carAt({ ...car, hidden: [1, 8, 60] }, 99), 45);
assert.ok(Math.abs(period({ known: 1, hidden: [1, 9.81, 1] }) - 2.0061) < 1e-3);
assert.ok(Math.abs(period({ known: 1, hidden: [1, 9.81, 90] }) / period({ known: 1, hidden: [1, 9.81, 0] }) - 1.18034) < 1e-4);

// Sharing.
const two = { steps: ["2", "0", "right"], hint: false };
assert.equal(shareDaily(4, two), "PhyCode Daily #004\nSolved in 2 experiments\n🟨 🟩\nNo hints used\nCan you solve it in one?");
assert.equal(shareDaily(12, { steps: ["1", "right"], hint: true }), "PhyCode Daily #012\nSolved in 1 experiment\n🟩\nUsed the hint\nCan you solve it in one too?");
assert.equal(squares({ steps: ["0", "w1", "2", "right"], hint: false }), "🟨 🟥 🟩");
assert.equal(shareDaily(4, two), shareDaily(4, { steps: ["1", "2", "right"], hint: false }), "which experiments were done is not told");
assert.equal(squares({ steps: ["0", "w1", "w2", "right"], hint: false }), "🟥 🟥 🟩");
for (const bad of [null, 5, { steps: "x" }, { steps: ["9"] }, { steps: Array(9).fill("0") }]) assert.equal(solved(cleanProgress(bad)), false);
console.log("daily mystery checks passed");
for (let d = FIRST_CASE; d < FIRST_CASE + 5; d++) {
  const c = caseOf(d);
  console.log(c.family.id, c.family.given(c.a, c.b), [0, 1, 2].map((i) => `${measure(c, i).a}/${measure(c, i).b}`).join("  "), "| A", c.family.tell(c.a), "| B", c.family.tell(c.b));
}
