// PhyCode Arena: the same seed gives the same conditions, the best answers are judged rightly, links survive the trip, damaged ones are refused.
// Run with: node --no-warnings --experimental-strip-types tests/arena.mjs
import assert from "node:assert/strict";
import { DUELS, SATELLITES, compare, duelOf, flyBall, hold, judge, launches, lettersOf, mostCargo, roads, roverMaps, sky, targets } from "../src/arena/duels.ts";
import { cleanName, readLink, writeLink } from "../src/arena/link.ts";
import { PLANETS, escapes } from "../src/mission/escape.ts";
import { leastEnergy, search } from "../src/mission/rover.ts";

const SEEDS = Array.from({ length: 25 }, (_, i) => 1 + i * 997);
const good = {
  rover: (seed) => roverMaps(seed).map((m) => {
    const s = search("astar", m.grid, m.start, m.goal);
    return { result: s.path, calls: s.order.map((v) => ({ v })) };
  }),
  escape: (seed) => launches(seed).map(({ planet, low, high, epsilon }) => {
    assert.ok(!escapes(PLANETS[planet], low) && escapes(PLANETS[planet], high), "the answer lies between low and high");
    const calls = [];
    while (high - low > epsilon) {
      const v = (low + high) / 2;
      calls.push({ v });
      if (escapes(PLANETS[planet], v)) high = v;
      else low = v;
    }
    return { result: high, calls };
  }),
  brake: (seed) => roads(seed).map(({ best }) => ({ result: best })),
  throw: (seed) => targets(seed).map(({ distance, speed, drag }) => {
    let [low, high] = [0, 20];
    while (flyBall(speed, high, drag).land < distance) high += 1;
    for (let i = 0; i < 40; i++) {
      const m = (low + high) / 2;
      if (flyBall(speed, m, drag).land < distance) low = m;
      else high = m;
    }
    return { result: high };
  }),
  relay: (seed) => {
    const { cost } = sky(seed);
    const d = cost.map((_, i) => (i ? Infinity : 0));
    const from = cost.map(() => 0);
    for (let k = 0; k < cost.length; k++) cost.forEach((row, i) => row.forEach((c, j) => c && d[i] + c < d[j] && ((d[j] = d[i] + c), (from[j] = i))));
    const path = [SATELLITES - 1];
    while (path[0]) path.unshift(from[path[0]]);
    return [{ result: path }];
  },
  cargo: (seed) => {
    const { boxes, maxVolume } = hold(seed);
    for (let s = 0; ; s++) {
      const got = boxes.map((_, i) => i).filter((i) => s & (1 << i));
      const sum = (k) => got.reduce((x, i) => x + boxes[i][k], 0);
      if (sum("mass") === mostCargo(seed) && sum("volume") <= maxVolume) return [{ result: got }];
    }
  },
};
const RUBBISH = [null, 5, "a", [], [[]], [[], 1, {}], { a: 1 }, ["U"], [["U"], "zz", 3], [[null, 1, []]], [["constructor"], "", 1]];

for (const duel of DUELS) {
  let longest = 0;
  for (const seed of SEEDS) {
    const count = duel.cases(seed).length;
    const packed = duel.pack(seed, good[duel.id](seed));
    const o = judge(duel, seed, packed);
    assert.ok(o.ok, `${duel.id} ${seed}: ${o.why}`);
    if (duel.best(seed)) assert.equal(o.rows[0].text, duel.best(seed), `${duel.id} ${seed}: the best answer gets the best score`);
    const link = writeLink({ duel, seed, name: "Ana", packed });
    longest = Math.max(longest, link.length);
    const back = readLink("#" + link);
    assert.ok(back && back.duel === duel && back.seed === seed && back.name === "Ana");
    assert.deepEqual(judge(duel, seed, back.packed), o, "the friend sees the same score");
    // No code, an error, or rubbish never counts, and never throws.
    for (const bad of [duel.pack(seed, Array.from({ length: count }, () => ({ error: "x" }))), duel.pack(seed, []), ...RUBBISH]) assert.equal(judge(duel, seed, bad).ok, false, `${duel.id} ${JSON.stringify(bad)}`);
  }
  assert.equal(new Set(SEEDS.map((s) => JSON.stringify(duel.cases(s)))).size, SEEDS.length, `${duel.id}: another seed, other conditions`);
  assert.ok(longest < 3500, `${duel.id}: ${longest}`);
  console.log(`${duel.id}: best answers judged on ${SEEDS.length} seeds, longest link ${longest} characters`);
}

const rover = duelOf("rover");
const map = roverMaps(7)[0];
assert.equal(lettersOf(map.start, [map.start, map.goal]), "x", "no jumping to the base");
assert.equal(judge(rover, 7, rover.pack(7, good.rover(7))).rows[0].value, leastEnergy(map.grid, map.start, map.goal));
assert.equal(judge(duelOf("brake"), 7, roads(7).map((r) => r.best + 0.01)).ok, false, "a crash does not count");
assert.equal(judge(duelOf("escape"), 7, launches(7).map(({ high }) => [high, 0, []])).ok, false, "an answer without launches proves nothing");
assert.equal(compare({ better: "low", value: 1 }, { better: "low", value: 2 }), -1);
assert.equal(compare({ better: "high", value: 1 }, { better: "high", value: 2 }), 1);
assert.equal(compare({ better: "low", value: 2 }, { better: "low", value: 2 }), 0);

const whole = writeLink({ duel: rover, seed: 7, name: "<img src=x onerror=alert(1)>", packed: rover.pack(7, good.rover(7)) });
assert.ok(!/[<>=()]/.test(readLink(whole).name));
for (const bad of ["", "#", "#abc", "#" + whole.slice(0, -9), "#" + "A".repeat(20000), "#%3Cscript%3E", "#" + btoa(JSON.stringify([1, "rover", 0, "", null])).replace(/=+$/, ""), "#" + btoa(JSON.stringify([1, "nope", 3, "", null])).replace(/=+$/, "")]) assert.equal(readLink(bad), null, bad.slice(0, 40));
assert.equal(cleanName("  বুশরা  খন্দকার "), "বুশরা খন্দকার");
// Without air the ball flies as the school formula says.
assert.ok(Math.abs(flyBall(30, 40, 0).land - (900 * Math.sin((80 * Math.PI) / 180)) / 9.81) < 0.01);
console.log("arena checks passed");
