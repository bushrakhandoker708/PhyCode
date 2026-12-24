// The investigation on the home page. node --no-warnings --experimental-strip-types tests/hunt.mjs
import assert from "node:assert/strict";
import { escapes, flight, PLANETS } from "../src/mission/escape.ts";
import { climbOf, TILT, EMPTY, fire, found, halvedInARow, leftOf, lesson, moments, over, pullAt, rangeOf, restore, speedAt, START, story, useful, widthOf } from "../src/mission/hunt.ts";
const EARTH = PLANETS.earth;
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
const middle = (hunt) => { const [a, b] = rangeOf(hunt); return Math.floor(((a + b) / 2) * 10 + 1e-9) / 10; };

test("Halving finds the speed within eight launches, and small steps from below do not", () => {
  let hunt = EMPTY;
  while (!over(hunt)) hunt = fire(hunt, middle(hunt));
  assert.ok(found(hunt) && hunt.shots.length <= START.launches, JSON.stringify(rangeOf(hunt)));
  const [low, high] = rangeOf(hunt);
  assert.ok(!escapes(EARTH, low) && escapes(EARTH, high) && widthOf([low, high]) === 0.1);
  assert.ok(halvedInARow(hunt) >= 5);
  let steps = EMPTY;
  for (let v = 1; !over(steps); v++) steps = fire(steps, v);
  assert.ok(!found(steps) && leftOf(steps) === 0 && halvedInARow(steps) === 0);
});
test("Halving is enough for any answer in the range, not only for the Earth", () => {
  for (let answer = 1; answer <= 200; answer++) {
    let [low, high, n] = [0, 200, 0];
    while (high - low > 1) (n++, Math.floor((low + high) / 2) >= answer ? (high = Math.floor((low + high) / 2)) : (low = Math.floor((low + high) / 2)));
    assert.ok(n <= START.launches, String(answer));
  }
});
test("The open range always holds the answer and never grows, and a useless launch says so", () => {
  let hunt = EMPTY;
  for (const v of [8, 6, 14, 15, 11.1, 11.2]) {
    const old = rangeOf(hunt);
    const tells = useful(hunt, v);
    hunt = fire(hunt, v);
    const now = rangeOf(hunt);
    assert.ok(now[0] >= old[0] && now[1] <= old[1] && !escapes(EARTH, now[0]) && escapes(EARTH, now[1]));
    assert.equal(tells, widthOf(now) < widthOf(old), String(v));
    assert.equal(/nothing new/.test(lesson(hunt)), !tells, String(v));
  }
  assert.ok(found(hunt));
  assert.equal(fire(hunt, 5), hunt);
});
test("The exact path agrees with the small-step flight of the mission, tilted and straight up", () => {
  for (const degrees of [TILT, 90, 20]) for (const v of [1, 4, 8, 10, 10.9, 11.1, 11.2, 12, 16, 20]) {
    const c = climbOf(v, degrees);
    const f = flight(EARTH, v, degrees, 9);
    assert.equal(c.bound, f.bound, String(v));
    f.points.forEach(([x, y], i) => {
      const h = (Math.hypot(x, y) - 1) * EARTH.radius;
      const { h: got, u, turn } = c.at(f.times[i]);
      const walked = (Math.atan2(x, y) + 2 * Math.PI) % (2 * Math.PI);
      assert.ok(degrees === 90 || Math.abs(walked - turn) < 3e-3, `${v} km/s, ${degrees} degrees, turned ${turn} and ${walked}`);
      // The steps lose up to a second on a flight of hours.
      assert.ok(Math.abs(got - h) < 2 + h * 2e-3 + Math.abs(u) * f.times[i] * 5e-5, `${v} km/s at ${f.times[i]} s: ${got} and ${h}`);
    });
    if (f.outcome === "falls") {
      const top = (Math.max(...f.points.map(([x, y]) => Math.hypot(x, y))) - 1) * EARTH.radius;
      assert.ok(Math.abs(top - c.top) < 2 + c.top * 2e-3 && Math.abs(f.times.at(-1) - c.backTime) < 3 + c.backTime * 2e-3, String(v));
    }
  }
});
test("Energy is kept on the whole way, and the words are the numbers", () => {
  for (const v of [3, 8, 11.1, 11.2, 15]) {
    const c = climbOf(v);
    const e = v * v / 2 - EARTH.mu / EARTH.radius;
    for (const t of [1, 60, 900, 5000, 40000]) {
      if (t > c.backTime) continue;
      const { h, u } = c.at(t);
      assert.ok(Math.abs(u * u / 2 - EARTH.mu / (EARTH.radius + h) - e) < 1e-6 * Math.abs(EARTH.mu / EARTH.radius), `${v} ${t}`);
    }
  }
  assert.match(story(8), /falls back\. Its highest point is 4,760 km after .* It lands 10,\d00 km from/);
  assert.match(story(11.1), /further than the Moon/);
  assert.match(story(12), /escapes.*never stops/);
});
test("The path is a real orbit: energy and angular momentum stay the same, too slow lands somewhere else, fast enough never returns", () => {
  for (const v of [0.5, 3, 7, 8, 10, 11, 11.1, 11.2, 12, 20]) {
    const c = climbOf(v);
    const energy = v * v / 2 - EARTH.mu / EARTH.radius;
    const spin = EARTH.radius * v * Math.cos(TILT * Math.PI / 180);
    const last = c.bound ? c.backTime : 3e6;
    let far = -1;
    for (let i = 0; i <= 200; i++) {
      const m = c.at((i / 200) * last);
      const r = EARTH.radius + m.h;
      assert.ok(Math.abs((m.rise ** 2 + m.side ** 2) / 2 - EARTH.mu / r - energy) < 1e-7 * 62.6, `energy at ${v}`);
      assert.ok(Math.abs(r * m.side - spin) < 1e-7 * spin, `angular momentum at ${v}`);
      assert.ok(Math.abs(c.over(m.turn) - m.h) < 1e-3 + m.h * 1e-3, `shape at ${v}: ${c.over(m.turn)} and ${m.h}`);
      assert.ok(m.turn >= far, "it always goes on round the Earth");
      far = m.turn;
      if (!c.bound) assert.ok(m.rise > 0, "an escape always climbs");
    }
    if (c.bound) {
      const end = c.at(c.backTime);
      assert.ok(end.h < 1e-6 && Math.abs(end.u + v) < 1e-6 && end.turn > 0.001, `lands at ${v}`);
    }
  }
  // The angle changes the height, and not whether it escapes.
  for (const degrees of [20, 45, 70, 90]) assert.ok(climbOf(11.1, degrees).bound && !climbOf(11.2, degrees).bound);
  assert.ok(climbOf(8, 90).top > climbOf(8, 45).top);
});
test("A saved investigation is played again, and a broken one is not taken", () => {
  assert.deepEqual(rangeOf(restore({ speeds: [8, 14] })), [8, 14]);
  for (const bad of [null, {}, { speeds: ["8"] }, { speeds: [99] }, { speeds: 3 }]) assert.equal(restore(bad), EMPTY);
  assert.ok(restore({ speeds: Array(30).fill(5) }).shots.length <= START.launches);
});
test("The explanation of a launch agrees with its flight, and does not give the answer away", () => {
  assert.ok(Math.abs(pullAt(0) - 9.82) < 0.01);
  for (const v of [0.5, 3, 8, 11, 11.1, 11.2, 14, 20]) {
    const c = climbOf(v);
    for (const part of [0.1, 0.4, 0.9]) {
      const m = c.at((c.bound ? c.topTime : 40000) * part);
      assert.ok(Math.abs(speedAt(v, m.h) - m.u) < 1e-3, `${v} at ${m.h}`);
    }
    const list = moments(v);
    assert.ok(list.every((m, i) => i === 0 || (m.u < list[i - 1].u && m.g < list[i - 1].g)));
    if (c.bound) assert.ok(Math.abs(list[3].u - c.at(c.topTime).side) < 1e-6 && Math.abs(c.at(c.topTime).rise) < 1e-3);
  }
});
console.log(`${count} investigation checks passed`);
