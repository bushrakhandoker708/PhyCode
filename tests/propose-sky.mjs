import assert from "node:assert/strict";
import * as P from "../src/investigate/proposeSky.ts";
import { escapes, PLANETS } from "../src/mission/escape.ts";
import { skyTwin } from "../src/investigate/whatif.ts";
let n = 0;
const test = (name, f) => { f(); n++; console.log("PASS", name); };
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const HUNT = { v: 8, over: false }, DONE = { v: 8, over: true };
const go = (x, at = DONE) => { const c = P.checkSky({ do: "compare", ...x }, at); assert.ok(c.ok, JSON.stringify([x, c])); return c.action; };

test("the same flights as in What if?", () => {
  for (const [id, x] of [["half", { set: { pull: { times: 0.5 } } }], ["mars", { from: "mars" }], ["steep", { set: { angle: { value: 85 } } }], ["double", { set: { speed: { times: 2 } } }]]) {
    const [a, b] = [P.compareSky(go(x)), skyTwin(8, id)];
    assert.equal(a.other.climb.bound, b.other.climb.bound); if (a.other.climb.bound) near(a.other.climb.top, b.other.climb.top, 1e-3); near(a.mine.climb.top, b.mine.climb.top, 1e-3);
  }
});
test("whether it escapes agrees with the energies and with the mission", () => {
  for (const world of P.WORLDS) for (const v of [1, 3, 5.2, 9, 12, 24]) { const f = P.flightOf({ v, lean: 40, world, pull: 1 }); assert.equal(!f.climb.bound, escapes(PLANETS[world], v), `${world} ${v}`); assert.equal(f.gives >= f.costs, !f.climb.bound); }
});
test("what is not on the list is refused", () => {
  for (const x of [null, 3, {}, { do: "compare" }, { do: "compare", set: {} }, { do: "compare", set: { mass: { times: 2 } } }, { do: "compare", from: "vela" }, { do: "compare", from: "__proto__" }, { do: "compare", set: { angle: 80 } }, { do: "compare", set: { angle: { times: 2, add: 1 } } }, { do: "compare", set: { pull: { value: NaN } } }, { do: "compare", from: "mars", run: "x" }, { do: "eval" }, { do: "reset", now: 1 }]) { const c = P.checkSky(x, DONE); assert.equal(c.ok, false, JSON.stringify(x)); assert.ok(c.why.en && c.why.bn); }
  for (const set of [{ speed: { times: 10 } }, { angle: { value: 120 } }, { pull: { value: 0 } }]) assert.match(P.checkSky({ do: "compare", set }, DONE).why.en, /goes from/);
  assert.match(P.checkSky({ do: "compare", from: "mars" }, { v: null, over: false }).why.en, /Launch once/);
});
test("nobody gets a free launch during the search", () => {
  for (const x of [{ set: { speed: { times: 2 } } }, { set: { speed: { add: 0.02 } } }, { set: { pull: { value: 0.6 } } }, { set: { pull: { times: 2 } } }, { set: { pull: { times: 0.5 } }, from: "mars" }]) assert.equal(P.checkSky({ do: "compare", ...x }, HUNT).ok, false, JSON.stringify(x));
  const one = go({ from: "mars" }, HUNT); assert.equal(P.checkSky({ do: "compare", set: { pull: { times: 0.5 } } }, { ...HUNT, now: one }).ok, false);
  go({ set: { angle: { value: 80 } } }, HUNT); go({ set: { pull: { times: 0.5 } } }, HUNT);
});
test("a follow-up keeps the experiment, and a new launch starts a new one", () => {
  const one = go({ set: { speed: { times: 2 } } });
  const two = go({ from: "jupiter" }, { ...DONE, now: one }); assert.deepEqual(two.changed, ["speed", "world"]); near(two.other.v, 16);
  assert.match(P.compareSky(two).title.en, /Twice the speed, From Jupiter/); assert.equal(P.compareSky(two).other.climb.bound, true);
  const three = go({ set: { angle: { value: 80 } } }, { v: 9, over: true, now: two }); assert.deepEqual(three.changed, ["angle"]);
  assert.match(P.checkSky({ do: "compare", from: "jupiter" }, { ...DONE, now: two }).why.en, /see now/);
});
test("one right choice each time, and no word names the answer of the search", () => {
  const right = (x) => { const q = P.compareSky(go(x)).quests[0]; assert.equal(q.choices.filter((c) => c.right).length, 1); assert.doesNotMatch(JSON.stringify(P.compareSky(go(x)).quests) + P.compareSky(go(x)).title.en, /11\.[12]/); return q.choices.find((c) => c.right).id; };
  assert.equal(right({ set: { speed: { times: 2 } } }), "gives"); assert.equal(right({ from: "mars" }), "costs"); assert.equal(right({ set: { angle: { value: 85 } } }), "none"); assert.equal(right({ set: { speed: { times: 2 } }, from: "moon" }), "both");
});
console.log(`${n} launch action checks passed`);
