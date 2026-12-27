import type { Cell, Grid, SearchName } from "../mission/rover.ts";

/**
 * The five searches of the rover experiment, with everything a student wants to see at every step: what the search takes, why it takes it,
 * and what waits. The order and the routes are the same as those of src/mission/rover.ts, which checks the coding mission; tests/search.mjs compares them.
 */
export interface Step {
  cell: Cell;
  /** Energy used from the start to here, on the way this search found. */
  g: number;
  /** Moves from the start to here on that way. */
  moves: number;
  /** The guess for the rest: squares to the base, times the least cost of a square, times the trust. */
  h: number;
  /** Squares that wait after this step. */
  waiting: number;
}
export interface Trace {
  name: SearchName;
  steps: Step[];
  /** For each square (row * columns + column): the step that examined it and the step that first saw it, from 1. 0 is never. */
  examined: Int32Array;
  seen: Int32Array;
  path: Cell[] | null;
  /** Energy of the route, and its moves. Null without a route. */
  energy: number | null;
  moves: number | null;
}

const STEPS: Cell[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const squares = (a: Cell, b: Cell) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

/** Runs one search. `trust` multiplies the guess of A*: 0 leaves Dijkstra, 1 is A*, and with more the guess can be too high. */
export function trace(name: SearchName, grid: Grid, start: Cell, goal: Cell, trust = 1): Trace {
  const cols = grid[0].length;
  const key = ([r, c]: Cell) => r * cols + c;
  const size = grid.length * cols;
  const least = Math.min(...grid.flat().filter((x) => x > 0));
  const guess = (cell: Cell) => squares(cell, goal) * least * (name === "astar" ? trust : 1);
  const examined = new Int32Array(size);
  const seen = new Int32Array(size);
  const from = new Int32Array(size).fill(-1);
  const cost = new Float64Array(size).fill(Infinity);
  const depth = new Int32Array(size);
  const steps: Step[] = [];
  // What waits: [rank, turn, square, the square it was seen from]. The lowest rank goes first, and the earlier turn on a tie.
  let list: [number, number, Cell, number][] = [[0, 0, start, -1]];
  let turn = 1;
  let found = false;
  cost[key(start)] = 0;
  seen[key(start)] = 1;
  while (list.length) {
    let best = 0;
    for (let i = 1; i < list.length; i++) if (list[i][0] < list[best][0] || (list[i][0] === list[best][0] && list[i][1] < list[best][1])) best = i;
    const [, , cell, parent] = list.splice(best, 1)[0];
    const k = key(cell);
    if (examined[k]) continue;
    if (name === "dfs" && parent >= 0) {
      // Depth first keeps the way it really walked: a square belongs to the last square that pointed at it.
      from[k] = parent;
      cost[k] = cost[parent] + grid[cell[0]][cell[1]];
      depth[k] = depth[parent] + 1;
    }
    examined[k] = steps.length + 1;
    const step: Step = { cell, g: cost[k], moves: depth[k], h: guess(cell), waiting: 0 };
    steps.push(step);
    if (cell[0] === goal[0] && cell[1] === goal[1]) found = true;
    else
      for (const [dr, dc] of name === "dfs" ? [...STEPS].reverse() : STEPS) {
        const next: Cell = [cell[0] + dr, cell[1] + dc];
        const n = key(next);
        const price = grid[next[0]]?.[next[1]];
        if (!price || examined[n]) continue;
        const g = cost[k] + price;
        if (name === "dfs") list.push([-turn, turn++, next, k]);
        else {
          if (name === "bfs" || name === "greedy" ? seen[n] : g >= cost[n]) continue;
          cost[n] = g;
          depth[n] = depth[k] + 1;
          from[n] = k;
          list.push([name === "bfs" ? 0 : name === "greedy" ? guess(next) : name === "astar" ? g + guess(next) : g, turn++, next, k]);
        }
        seen[n] ||= steps.length;
      }
    list = list.filter((w) => !examined[key(w[2])]);
    step.waiting = new Set(list.map((w) => key(w[2]))).size;
    if (found) break;
  }
  let path: Cell[] | null = null;
  if (found) {
    path = [];
    for (let k = key(goal); k >= 0; k = from[k]) path.unshift([Math.floor(k / cols), k % cols]);
  }
  return { name, steps, examined, seen, path, energy: path && path.slice(1).reduce((s, [r, c]) => s + grid[r][c], 0), moves: path && path.length - 1 };
}
