/** "Can you prove Phi wrong?": the experiments agree with the mission's physics, and the rules do not reward a wrong or empty answer. */
import assert from "node:assert/strict";
import { escapeSpeed, PLANETS } from "../src/mission/escape.ts";
import { advice, CHALLENGES, challengeById, check, fairPair, runOf, slowestEscape, stopIn } from "../src/phi/prove.ts";

for (const id of ["earth", "moon", "mars", "jupiter"])
  for (const mass of [500, 1000, 20000]) {
    const got = slowestEscape(PLANETS[id], mass);
    assert.ok(Math.abs(got / escapeSpeed(PLANETS[id]) - 1) < 1e-5, `${id} ${mass} ${got}`);
  }
for (const [v, a] of [[10, 8], [40, 3], [27, 5.5]]) assert.ok(Math.abs(stopIn(1000, v, 1000 * a) - (v * v) / (2 * a)) < 1e-6);

const runs = (id, ...list) => list.map((values) => runOf(challengeById(id), values));
const escape = challengeById("escape-mass");
const good = runs("escape-mass", { mass: 1000, planet: 0 }, { mass: 2000, planet: 0 });
assert.equal(fairPair(escape, good).input, 2);
assert.ok(fairPair(escape, good).against);
assert.match(advice(escape, []), /first/);
assert.match(advice(escape, runs("escape-mass", { mass: 1000, planet: 0 }, { mass: 2000, planet: 1 })), /two things/);
assert.match(advice(escape, runs("escape-mass", { mass: 1000, planet: 0 }, { mass: 1000, planet: 1 })), /claim is about/);

const FIX = "The escape velocity does not depend on the spacecraft's mass.";
const say = (why, corrected = FIX, list = good) => check(escape, list, why, corrected);
const right = [
  "Both launches needed 11.19 km/s, so the escape speed is the same. The mass is in the pull and in the energy, so it cancels.",
  "You said it doubles its escape velocity, but the speed stays the same. ½mv² = GMm/r, so m cancels and v = √(2GM/r).",
  "Mass does not matter because a heavier craft is pulled harder but also has more inertia.",
  "মুক্তিবেগ একই থাকে, কারণ যানের ভর দুই পাশ থেকে কেটে যায়।",
  "The escape velocity didn't change. The energy needed doubles but the kinetic energy doubles too.",
];
for (const text of right) assert.ok(say(text).proved, `should pass: ${text} → ${say(text).next?.en}`);
const wrong = [
  ["", /could not read/], ["yes", /could not read/], ["I like pizza and football a lot", /could not read/],
  ["The escape velocity doubles because gravity is stronger.", /What happened/],
  ["The escape speed is not the same, the mass cancels.", /What happened/],
  ["The speed stays the same.", /So why/],
  ["The speed is the same, 22.40 km/s, because the mass cancels.", /22\.40 km\/s/],
  ["A heavier craft needs more speed because it has more inertia.", /What happened/],
];
for (const [text, next] of wrong) {
  const got = say(text);
  assert.ok(!got.proved, `should not pass: ${text}`);
  assert.match(got.next.en, next, text);
}
// No proof without a fair test, and none without a correct claim.
assert.ok(!say(right[0], FIX, []).proved);
assert.ok(!say(right[0], FIX, runs("escape-mass", { mass: 1000, planet: 0 }, { mass: 2000, planet: 3 })).proved);
assert.match(say(right[0], "Doubling the mass doubles its escape velocity").next.en, /claim again/);
assert.match(say(right[0], "").next.en, /claim again/);

const brake = challengeById("braking-double");
const b = runs("braking-double", { speed: 10, brake: 8 }, { speed: 20, brake: 8 });
assert.ok(Math.abs(fairPair(brake, b).result - 4) < 1e-6);
assert.ok(check(brake, b, "It went from 6.3 m to 25 m, four times as far. It takes twice as long to stop.", "Doubling the speed makes the braking distance four times as long.").proved);
assert.ok(!check(brake, b, "Phi is right, twice as far, because of friction.", "It doubles.").proved);
const energy = challengeById("energy-double");
const e = runs("energy-double", { speed: 10, mass: 1000 }, { speed: 20, mass: 1000 });
assert.ok(Math.abs(e[0].result - 50) < 1e-6 && Math.abs(e[1].result - 200) < 1e-6);
assert.ok(check(energy, e, "50 kJ became 200 kJ, so four times, because E = 0.5 * m * v**2", "Twice the speed gives four times the kinetic energy").proved);
// The worked answers pass their own rules, in both languages.
for (const c of CHALLENGES) {
  const list = [1, 2].map((k) => runOf(c, { ...Object.fromEntries(c.inputs.map((i) => [i.id, i.start])), [c.vary]: c.inputs.find((i) => i.id === c.vary).start * k }));
  assert.ok(fairPair(c, list).against, c.id);
  assert.notEqual(check(c, list, c.worked.en, "").marks.find((m) => m.id === "formula").mark, "no", c.id);
  assert.ok(!check(c, list, c.claim.en, c.claim.en).proved && !check(c, list, c.claim.bn, c.claim.bn).proved, c.id);
}
console.log(`prove ok: ${CHALLENGES.length} claims`);
