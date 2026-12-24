// The search race: every number is counted while the search runs, counting never changes a result, and the question is only asked when it is true.
// Run with: node --no-warnings --experimental-strip-types tests/race.mjs
import assert from "node:assert/strict";
import { RACERS, SIZES, groundOf, puzzleOf, run, timeOf } from "../src/mission/race.ts";
import { leastEnergy, search } from "../src/mission/rover.ts";

for (const size of SIZES) {
  const { grid, start, goal } = groundOf(size);
  assert.equal(grid.length, size);
  assert.equal(grid[0].length, size);
  const all = RACERS.map((name) => run(name, size));
  for (const { found, measured: m } of all) {
    const plain = search(m.name, grid, start, goal);
    assert.deepEqual([plain.order, plain.path, plain.energy], [found.order, found.path, found.energy], "counting changes nothing");
    assert.deepEqual(run(m.name, size).measured, m, "the counts are the same every time");
    assert.ok(m.visited <= size * size && m.queue > 1 && m.bytes > 0);
    assert.equal(m.comparisons > 0, m.name === "dijkstra" || m.name === "astar", "only searches that look at costs compare them");
    if (size === 10) assert.ok(timeOf(m.name, size) > 0);
  }
  const by = Object.fromEntries(all.map((x) => [x.measured.name, x.measured]));
  assert.equal(by.dijkstra.energy, leastEnergy(grid, start, goal));
  assert.equal(by.astar.energy, by.dijkstra.energy);
  const { fooled, best } = puzzleOf(all.map((x) => x.measured));
  assert.ok(fooled.visited < best.visited && fooled.energy > best.energy, `${size}: the question is true`);
  // The answer to "fewer cells always means dearer" points at A*.
  assert.ok(by.astar.visited < by.dijkstra.visited);
}
// The longest queue, counted again by hand on a small ground: breadth-first keeps each cell once.
const { found, measured } = run("bfs", 10);
let most = 1;
found.order.forEach((_, i) => { most = Math.max(most, [...found.joined.values()].filter((at) => at <= i + 1).length - (i + 1)); });
assert.equal(measured.queue, most);
assert.equal(puzzleOf([{ name: "dijkstra", energy: 5, visited: 9 }, { name: "bfs", energy: 5, visited: 3 }]), null);
console.log("search race checks passed");
