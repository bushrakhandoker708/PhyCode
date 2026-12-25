// The questions that Phi asks back beside the film and beside a launch: every option of every question, in many experiments.
// The verdict is drawn from `right` alone. A sentence never says yes or no by itself, so a wrong option can never sound accepted.
import assert from "node:assert/strict";
import * as film from "../src/investigate/propose.ts";
import * as sky from "../src/investigate/proposeSky.ts";
const EN = /^\W*(?:yes|no|right|wrong|exactly|correct|true|not quite|not this)\b/i, BN = /^\s*(?:হ্যাঁ|না(?=[\s,।:.]|$)|ঠিক|সঠিক|ভুল)/;
let [experiments, questions, options] = [0, 0, 0];
function look(quests, where) {
  for (const { ask, choices } of quests) {
    questions++;
    const at = `${where}: ${ask.en}`;
    assert.ok(ask.en && ask.bn, at);
    assert.equal(choices.filter((c) => c.right === true).length, 1, `not exactly one right option. ${at} ${JSON.stringify(choices.map((c) => [c.id, c.right]))}`);
    for (const part of ["en", "bn"]) {
      assert.equal(new Set(choices.map((c) => c.text[part])).size, choices.length, `two options look the same. ${at}`);
      assert.equal(new Set(choices.map((c) => c.says[part])).size, choices.length, `two options get the same answer. ${at}`);
    }
    for (const c of choices) {
      options++;
      assert.ok(c.says.en && c.says.bn && !/NaN|Infinity|undefined/.test(c.says.en + c.says.bn), `${at} ${c.id}: ${c.says.en}`);
      assert.ok(!EN.test(c.says.en) && !BN.test(c.says.bn), `the sentence judges by itself. ${at} ${c.id}: ${c.says.en} | ${c.says.bn}`);
    }
  }
}
/** One change alone, and every pair of two. */
function* sets(values) {
  const names = Object.keys(values);
  for (const [i, a] of names.entries()) for (const x of values[a]) {
    yield { [a]: { value: x } };
    for (const b of names.slice(i + 1)) for (const y of values[b]) yield { [a]: { value: x }, [b]: { value: y } };
  }
}
for (const at of [10, 43, 75]) for (const set of sets({ speed: [5, 10, 15, 25, 30, 40, 60], deceleration: [1, 4, 6, 7, 10, 12], reaction: [0, 0.35, 1, 1.4, 2], distance: [30, 60, 100, 120, 200, 300], decision: [0, 1, 2, 3] })) {
  const c = film.check({ do: "compare", set }, { at, length: 111, now: null });
  if (!c.ok) continue;
  experiments++;
  look(film.compare(c.action).quests, `film ${at} s ${JSON.stringify(set)}`);
}
assert.ok(experiments > 500, "too few experiments passed the check");
const before = experiments;
for (const v of [4, 8, 11, 12]) for (const from of [undefined, "earth", "mars", "moon", "jupiter"]) for (const set of [{}, ...sets({ speed: [2, 5, 9, 12, 14], angle: [30, 45, 60, 90], pull: [0.5, 0.8, 1.2, 2] })]) {
  const c = sky.checkSky({ do: "compare", ...(Object.keys(set).length ? { set } : {}), ...(from ? { from } : {}) }, { v, over: true, now: null });
  if (!c.ok || c.action.do !== "compare") continue;
  experiments++;
  look(sky.compareSky(c.action).quests, `launch ${v} km/s from ${from ?? "here"} ${JSON.stringify(set)}`);
}
assert.ok(experiments > before + 50, "too few launches passed the check");
console.log(`ask choices ok: ${experiments} experiments, ${questions} questions, ${options} options, one right option each`);
