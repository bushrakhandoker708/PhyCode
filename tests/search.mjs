// The rover experiment against the searches of the coding mission: the same order, the same route, the same energy. node tests/search.mjs
import assert from "node:assert/strict";
import { missionMap, search, SEARCHES, terrain } from "../src/mission/rover.ts";
import { trace } from "../src/labs/search.ts";
const maps = [missionMap()];
for (let seed = 1; seed <= 60; seed++) { const { grid } = terrain(9 + (seed % 9), 8 + (seed % 13), seed, 0.1 + (seed % 5) * 0.06); const start = [0, 0], goal = [grid.length - 1, grid[0].length - 1]; grid[0][0] = 1; grid[goal[0]][goal[1]] = 1; maps.push({ grid, start, goal }); }
let none = 0;
for (const { grid, start, goal } of maps) {
  const all = {};
  for (const { name } of SEARCHES) {
    const a = search(name, grid, start, goal), b = trace(name, grid, start, goal);
    assert.deepEqual(b.steps.map((s) => s.cell), a.order, name); assert.deepEqual(b.path, a.path, name); assert.equal(b.energy, a.energy, name);
    if (b.path) assert.equal(b.steps.at(-1).g, b.energy); else none++;
    all[name] = b;
  }
  assert.deepEqual(trace("astar", grid, start, goal, 0).energy, all.dijkstra.energy);
  if (all.dijkstra.path) { assert.equal(all.astar.energy, all.dijkstra.energy); assert.ok(all.astar.steps.length <= all.dijkstra.steps.length); assert.ok(all.bfs.moves <= Math.min(...Object.values(all).map((t) => t.moves))); }
}
assert.ok(none > 0, "some maps have no way");
const m = missionMap(), run = (n, t) => trace(n, m.grid, m.start, m.goal, t);
for (const { name } of SEARCHES) { const t = run(name); console.log(name.padEnd(9), "examined", t.steps.length, "moves", t.moves, "energy", t.energy, "most waiting", Math.max(...t.steps.map((s) => s.waiting))); }
assert.deepEqual([run("bfs").moves, run("bfs").energy, run("dijkstra").moves, run("dijkstra").energy], [36, 126, 38, 93]); // As in the film.
for (const w of [0, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8]) { const t = run("astar", w); console.log("trust", w, "examined", t.steps.length, "energy", t.energy); }
console.log(`${maps.length} maps, all equal`);
