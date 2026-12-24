// The Last Signal: Dijkstra and A* find the least energy on many maps (checked against a slow, plain relaxation),
// the other searches find valid routes but not always the cheapest, and the mission map is the same every time.
// Run with: node --no-warnings --experimental-strip-types tests/rover.mjs
import assert from "node:assert/strict";
import { SEARCHES, leastEnergy, missionMap, routeEnergy, search, terrain } from "../src/mission/rover.ts";

function slow(grid, start, goal) {
  const R = grid.length, C = grid[0].length;
  if (!grid[start[0]][start[1]] || !grid[goal[0]][goal[1]]) return -1;
  const d = grid.map((row) => row.map(() => Infinity));
  d[start[0]][start[1]] = 0;
  for (let changed = true; changed; ) {
    changed = false;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      if (!grid[r][c] || d[r][c] === Infinity) continue;
      for (const [a, b] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]])
        if (a >= 0 && a < R && b >= 0 && b < C && grid[a][b] && d[r][c] + grid[a][b] < d[a][b]) (d[a][b] = d[r][c] + grid[a][b]), (changed = true);
    }
  }
  return d[goal[0]][goal[1]] === Infinity ? -1 : d[goal[0]][goal[1]];
}
const valid = (grid, path, start, goal) =>
  path[0][0] === start[0] && path[0][1] === start[1] && path.at(-1)[0] === goal[0] && path.at(-1)[1] === goal[1] &&
  path.every(([r, c], i) => grid[r][c] > 0 && (i === 0 || Math.abs(r - path[i - 1][0]) + Math.abs(c - path[i - 1][1]) === 1));

let maps = 0, worse = { dfs: 0, bfs: 0, greedy: 0 }, fewer = 0;
for (let seed = 1; seed <= 120; seed++) {
  const rows = 3 + (seed % 14), cols = 3 + ((seed * 7) % 20);
  const { grid } = terrain(rows, cols, seed);
  const start = [seed % rows, 0], goal = [(seed * 3) % rows, cols - 1];
  const want = slow(grid, start, goal);
  assert.equal(leastEnergy(grid, start, goal), want, `seed ${seed}: least energy`);
  if (want < 0) continue;
  maps++;
  const runs = Object.fromEntries(SEARCHES.map(({ name }) => [name, search(name, grid, start, goal)]));
  for (const [name, s] of Object.entries(runs)) {
    assert.ok(s.path && valid(grid, s.path, start, goal), `seed ${seed}: ${name} gives a valid route`);
    assert.equal(s.energy, routeEnergy(grid, s.path));
    assert.ok(s.energy >= want, `seed ${seed}: ${name} cannot beat the least energy`);
    if (name in worse && s.energy > want) worse[name]++;
  }
  assert.equal(runs.dijkstra.energy, want);
  assert.equal(runs.astar.energy, want, `seed ${seed}: A* with an admissible estimate is still cheapest`);
  if (runs.astar.order.length <= runs.dijkstra.order.length) fewer++;
}
const a = missionMap(), b = missionMap();
assert.deepEqual(a.grid, b.grid, "the mission map is the same every time");
assert.ok(leastEnergy(a.grid, a.start, a.goal) > 0);
console.log(`${maps} reachable maps: Dijkstra and A* always cheapest; dearer routes from DFS ${worse.dfs}, BFS ${worse.bfs}, greedy ${worse.greedy}; A* examined no more cells than Dijkstra on ${fewer}`);
