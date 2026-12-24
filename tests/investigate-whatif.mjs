import assert from "node:assert/strict";
import { roadTwin, skyChanges, skyTwin } from "../src/investigate/whatif.ts";
import { climbOf } from "../src/mission/hunt.ts";
let n = 0;
const test = (name, f) => { f(); n++; console.log("PASS", name); };
const near = (a, b, e = 0.05) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const ROAD = { v: 20, D: 60, a: 8 };
test("the run that hit at 54 km/h stays the same run", () => { for (const id of ["sooner", "slower", "rain", "double"]) near(roadTwin(ROAD, 1.75, id).mine.touch.v * 3.6, 53.88, 0.01); });
test("0.2 s sooner is 4 m more for the brakes", () => {
  const t = roadTwin(ROAD, 1.75, "sooner");
  near(t.mine.over - t.other.over, 4, 1e-9); near(t.other.touch.v, Math.sqrt(400 - 16 * 15), 1e-9); assert.match(t.why, /4 m earlier/);
});
test("half the brakes: twice the road. Twice the speed: four times", () => {
  assert.match(roadTwin(ROAD, 1, "rain").why, /50 m in place of 25/); assert.match(roadTwin(ROAD, 1, "double").why, /100 m in place of 25/);
});
test("a late but soft change can turn a hit into a stop", () => assert.match(roadTwin(ROAD, 1.1, "sooner").says.join(), /hits.*stops 3 m/));
test("weaker gravity and Mars carry the same launch higher", () => {
  for (const id of ["half", "mars"]) { const t = skyTwin(4, id); assert.ok(t.other.climb.top > t.mine.climb.top); }
  assert.equal(skyTwin(5.2, "mars").other.climb.bound, false);
});
test("the angle changes the height and never the escape", () => {
  for (const v of [4, 9, 11.18]) { const t = skyTwin(v, "steep"); assert.ok(t.mine.climb.bound && t.other.climb.bound); assert.ok(t.other.climb.top > t.mine.climb.top); }
  assert.equal(skyTwin(11.3, "steep").other.climb.bound, false);
});
test("half of the gravity: energy is kept along the calculated way", () => {
  const { other } = skyTwin(6, "half");
  const e = (t) => { const p = other.climb.at(t); return (p.u * p.u) / 2 - other.planet.mu / (other.planet.radius + p.h); };
  for (const k of [0.1, 0.5, 0.9]) near(e(other.climb.backTime * k), e(0), 1e-6);
});
test("nobody gets a launch for free during the hunt", () => { assert.ok(!skyChanges(false).some((c) => c.id === "double")); assert.ok(skyChanges(true).some((c) => c.id === "double")); });
test("the Earth is still the planet when none is named", () => near(climbOf(5).top, skyTwin(5, "mars").mine.climb.top, 1e-9));
console.log(`${n} checks passed`);
