import assert from "node:assert/strict";
import * as P from "../src/investigate/propose.ts";
let n = 0;
const test = (name, f) => { f(); n++; console.log("PASS", name); };
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const FILM = { at: 43, length: 118.98 };
const go = (set, at = 43) => { const c = P.check({ do: "compare", set }, { ...FILM, at }); assert.ok(c.ok, JSON.stringify(c)); return P.compare(c.action); };

test("twice the speed: 14 becomes 28 m, 25 becomes 100 m, and the car hits the wall", () => {
  const r = go({ speed: { times: 2 } });
  near(r.film.react, 14); near(r.other.react, 28); near(r.film.brake, 25); near(r.other.brake, 100); near(r.film.total, 39); near(r.other.total, 128);
  assert.equal(r.film.run.touch, null); near(r.other.run.touch.v, Math.sqrt(1600 - 16 * 32)); assert.equal(r.film.setup.wait, 0); assert.equal(r.title.en, "Twice the speed");
});
test("a driver without a reaction time stops right at the wall where the film crashes", () => {
  const r = go({ reaction: { value: 0 } });
  assert.match(P.ends(r.film).en, /53\.9 km\/h/); assert.match(P.ends(r.other).en, /right at the wall/);
});
test("after the repair the film's driver decides at 1.05 s", () => { near(go({ deceleration: { times: 0.5 } }, 90).film.setup.wait, 1.05); near(go({ deceleration: { times: 0.5 } }, 20).film.setup.wait, 1.75); });
test("what is not on the list is refused", () => {
  const bad = [null, 7, "compare", [], {}, { do: "eval", code: "1" }, { do: "compare" }, { do: "compare", set: {} }, { do: "compare", set: { mass: { times: 2 } } }, { do: "compare", set: { speed: { times: 2 } }, then: "x" }, { do: "compare", set: { speed: 40 } }, { do: "compare", set: { speed: { times: 2, add: 1 } } }, { do: "compare", set: { speed: { times: NaN } } }, { do: "compare", set: { speed: { value: Infinity } } }, { do: "compare", set: { speed: { value: "40" } } }, { do: "compare", set: { speed: { constructor: 1 } } }, { do: "divide_triangle", parts: 2.5 }, { do: "divide_triangle", parts: 0 }, { do: "divide_triangle", parts: 1e9 }, { do: "replay_scene", from: 50, to: 40 }, { do: "replay_scene", from: -1, to: 4 }, { do: "replay_scene", from: 1, to: 400 }, { do: "try_it", now: true }];
  for (const x of bad) { const c = P.check(x, FILM); assert.equal(c.ok, false, JSON.stringify(x)); assert.ok(c.why.en && c.why.bn); }
});
test("values outside the limits are refused with the limits, and no change is said", () => {
  for (const set of [{ speed: { value: 0 } }, { speed: { times: 10 } }, { speed: { times: -1 } }, { deceleration: { value: 0 } }, { deceleration: { times: 2 } }, { reaction: { add: -1 } }, { distance: { value: 1e5 } }]) { const c = P.check({ do: "compare", set }, FILM); assert.equal(c.ok, false); assert.match(c.why.en, /goes from/); }
  assert.match(P.check({ do: "compare", set: { speed: { times: 1 } } }, FILM).why.en, /already shows/);
});
test("every question back has exactly one right choice, in both languages", () => {
  const sets = [2, 0.5, 1.5, 3].map((k) => ({ speed: { times: k } })).concat([{ deceleration: { times: 0.5 } }, { deceleration: { value: 10 } }, { reaction: { value: 1.4 } }, { distance: { value: 100 } }, { decision: { value: 1 } }, { decision: { add: 0.5 } }, { speed: { value: 30 }, distance: { value: 100 } }, { reaction: { value: 1 }, deceleration: { value: 6 } }]);
  for (const set of sets) for (const at of [20, 90]) for (const q of go(set, at).quests) { assert.equal(q.choices.filter((c) => c.right).length, 1, JSON.stringify([set, q.ask.en])); assert.equal(new Set(q.choices.map((c) => c.text.en)).size, q.choices.length); for (const x of [q.ask, ...q.choices.flatMap((c) => [c.text, c.says])]) assert.ok(x.en && /[\u0964\u0980-\u09ff]|^\d+ ?m$|^[\d.]+ m$/.test(x.bn), x.bn); }
  assert.equal(go({ reaction: { value: 1.4 } }).quests[0].choices.find((c) => c.right).id, "react"); assert.equal(go({ distance: { value: 100 } }).quests[0].choices.find((c) => c.right).id, "none");
});
test("a follow-up keeps the experiment: twice the speed, then twice the road, still hits the wall", () => {
  const one = P.check({ do: "compare", set: { speed: { times: 2 } } }, FILM).action;
  const two = P.check({ do: "compare", set: { distance: { times: 2 } } }, { ...FILM, now: one }).action;
  assert.deepEqual(two.changed, ["speed", "distance"]); assert.deepEqual(two.other.road, { v: 40, D: 120, a: 8 }); assert.deepEqual(two.film.road, { v: 20, D: 120, a: 8 });
  const r = P.compare(two); near(r.other.total, 128); near(r.other.run.touch.v, Math.sqrt(16 * 8)); assert.equal(r.film.run.touch, null); assert.equal(r.quests[0].choices.find((c) => c.right).id, "brake"); assert.match(r.title.en, /Twice the speed, 120 m of road/);
  const three = P.check({ do: "compare", set: { speed: { times: 3 } } }, { ...FILM, now: one }).action; near(three.other.road.v, 60);
  const back = P.check({ do: "compare", set: { speed: { times: 1 } } }, { ...FILM, now: two }).action; assert.deepEqual(back.changed, ["distance"]); assert.equal(back.film.road.D, 60);
  assert.match(P.check({ do: "compare", set: { speed: { times: 2 } } }, { ...FILM, now: one }).why.en, /see now/);
  assert.deepEqual(P.check({ do: "show_maths" }, { ...FILM, now: one }), { ok: true, action: { do: "show_maths" } });
});
test("the rectangles come closer to the 25 metres of the triangle, always from above", () => {
  let last = Infinity;
  for (const k of [1, 2, 5, 10, 25, 50]) { const s = P.slices(k); near(s.exact, 25); near(s.sum, 25 * (1 + 1 / k)); assert.ok(s.sum < last); last = s.sum; }
});
test("a tapped number is the number of the experiment, and only that one changes", () => {
  assert.deepEqual(P.numbersOf(null, 43).map((x) => x.value), [20, 8, 0.7, 60, 1.75]); assert.deepEqual(P.numbersOf(null, 90).map((x) => x.value), [20, 8, 0.7, 60, 1.05]);
  for (const [q, value] of [["speed", 40], ["deceleration", 4], ["reaction", 1.4], ["distance", 100], ["decision", 1]]) {
    const e = P.check({ do: "compare", set: { [q]: { value } } }, FILM).action; const list = P.numbersOf(e, 43);
    assert.deepEqual(list.filter((x) => x.changed).map((x) => [x.id, x.value]), [[q, value]]);
    const others = list.filter((x) => x.id !== q && !(q === "speed" && x.id === "decision")); for (const x of others) assert.equal(x.value, P.numbersOf(null, 43).find((o) => o.id === x.id).value, `${q} moved ${x.id}`);
    // What the page had to set itself is said.
    assert.equal(P.changesOf(e).some((c) => c.note), q === "speed"); const says = P.staysOf(e, q); assert.ok(says.en && /[\u0980-\u09ff]/.test(says.bn)); assert.ok(!/NaN|undefined/.test(says.en + says.bn));
  }
});
test("the prediction that comes true is the one that the drive shows", () => {
  const e = (set) => P.check({ do: "compare", set }, FILM).action; const right = (set) => { const q = P.predictionOf(e(set)); assert.equal(q.choices.filter((c) => c.right).length, 1); assert.equal(new Set(q.choices.map((c) => c.says.en)).size, 3); return q.choices.find((c) => c.right).id; };
  assert.equal(right({ speed: { value: 40 } }), "hits"); assert.equal(right({ speed: { value: 22 } }), "stops"); assert.equal(right({ reaction: { value: 0 } }), "exact"); assert.equal(right({ distance: { value: 74 } }), "exact"); assert.equal(right({ distance: { value: 100 } }), "stops");
});
test("against the original the film keeps its own road, and one step back needs an experiment", () => {
  const one = P.check({ do: "compare", set: { speed: { times: 2 } } }, FILM).action; const two = P.check({ do: "compare", set: { distance: { value: 120 } } }, { ...FILM, now: one }).action;
  assert.equal(two.film.road.D, 120); assert.equal(P.withOriginal(two).film.road.D, 60); assert.equal(P.withOriginal(two).other, two.other); assert.deepEqual(P.changesOf(two).filter((c) => c.was).map((c) => [c.was.en, c.now.en]), [["20 m/s", "40 m/s"], ["60 m", "120 m"]]);
  for (const what of ["undo", "compare_original"]) { assert.equal(P.check({ do: what }, FILM).ok, false); assert.equal(P.check({ do: what }, { ...FILM, now: one }).ok, true); assert.equal(P.check({ do: what, set: {} }, { ...FILM, now: one }).ok, false); }
});
console.log(`${n} action checks passed`);
