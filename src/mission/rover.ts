/**
 * The Last Signal: a lunar rover crosses a grid of terrain to reach its base.
 * Each cell costs the energy needed to drive into it (1 to 9 units, steeper ground costs more); 0 is a crater it cannot enter.
 * The rover moves up, down, left or right. The energy of a route is the sum of the costs of the cells it enters,
 * not counting the cell it starts on.
 *
 * Five searches are written here plainly, so their exploration can be drawn step by step. Dijkstra is the reference:
 * the coding task's hidden tests are checked against it.
 */
export type Cell = [number, number];
export type Grid = number[][];
export type SearchName = "dfs" | "bfs" | "greedy" | "dijkstra" | "astar";

export interface Search {
  name: SearchName;
  /** Cells in the order they were taken off the frontier and examined. */
  order: Cell[];
  /** For each cell, the step at which it joined the frontier (key: r * cols + c). */
  joined: Map<number, number>;
  path: Cell[] | null;
  energy: number | null;
}

/** What a search needed, counted while it runs. */
export interface Count {
  /** How often two route costs were compared. */
  comparisons: number;
  /** The most cells that waited at one time. */
  queue: number;
  /** Entries in the tables of the search (cell and value), and the cells marked as finished. */
  tables: number;
  finished: number;
}

export const SEARCHES: { name: SearchName; title: string; idea: string }[] = [
  { name: "dfs", title: "Depth-first search", idea: "Goes as deep as it can down one route before trying another. Finds a route, rarely a cheap one." },
  { name: "bfs", title: "Breadth-first search", idea: "Explores ring by ring: the fewest moves, but it ignores how steep each cell is." },
  { name: "greedy", title: "Greedy best-first", idea: "Always heads for the cell that looks closest to the base. Fast, and easily fooled by craters and hills." },
  { name: "dijkstra", title: "Dijkstra", idea: "Always extends the cheapest route found so far. Guaranteed to find the least energy, but explores widely." },
  { name: "astar", title: "A*", idea: "Dijkstra plus an estimate of the energy still needed. Same cheapest answer, usually far fewer cells examined." },
];

const STEPS: Cell[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function open(grid: Grid, r: number, c: number) {
  return r >= 0 && r < grid.length && c >= 0 && c < grid[0].length && grid[r][c] > 0;
}

/** A small binary heap of [priority, tie, cell], so the order is the same in every browser. */
class Heap {
  private a: [number, number, Cell][] = [];
  comparisons = 0;
  private less(x: [number, number, Cell], y: [number, number, Cell]) {
    this.comparisons++;
    return x[0] < y[0] || (x[0] === y[0] && x[1] < y[1]);
  }
  get size() {
    return this.a.length;
  }
  push(x: [number, number, Cell]) {
    const a = this.a;
    a.push(x);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.less(a[p], a[i])) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop(): [number, number, Cell] {
    const a = this.a;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && this.less(a[l], a[m])) m = l;
        if (r < a.length && this.less(a[r], a[m])) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

export function routeEnergy(grid: Grid, path: Cell[]) {
  return path.slice(1).reduce((s, [r, c]) => s + grid[r][c], 0);
}

export function search(name: SearchName, grid: Grid, start: Cell, goal: Cell, count?: Count): Search {
  const cols = grid[0].length;
  const key = ([r, c]: Cell) => r * cols + c;
  const joined = new Map<number, number>();
  const order: Cell[] = [];
  const from = new Map<number, number>();
  const cost = new Map<number, number>();
  const done = new Set<number>();
  const minCost = Math.min(...grid.flat().filter((x) => x > 0));
  const h = ([r, c]: Cell) => Math.abs(r - goal[0]) + Math.abs(c - goal[1]);
  let tie = 0;
  let queue = 1;
  let comparisons = 0;
  let found = false;

  if (name === "dfs" || name === "bfs") {
    const list: Cell[] = [start];
    joined.set(key(start), 0);
    while (list.length) {
      const cell = name === "dfs" ? list.pop()! : list.shift()!;
      const k = key(cell);
      if (done.has(k)) continue;
      done.add(k);
      order.push(cell);
      if (cell[0] === goal[0] && cell[1] === goal[1]) {
        found = true;
        break;
      }
      const next = name === "dfs" ? [...STEPS].reverse() : STEPS;
      for (const [dr, dc] of next) {
        const n: Cell = [cell[0] + dr, cell[1] + dc];
        if (!open(grid, n[0], n[1]) || done.has(key(n))) continue;
        if (name === "bfs" && joined.has(key(n))) continue;
        if (name === "dfs" || !from.has(key(n))) from.set(key(n), k);
        if (!joined.has(key(n))) joined.set(key(n), order.length);
        list.push(n);
        if (list.length > queue) queue = list.length;
      }
    }
  } else {
    const heap = new Heap();
    cost.set(key(start), 0);
    joined.set(key(start), 0);
    heap.push([name === "greedy" ? h(start) : name === "astar" ? h(start) * minCost : 0, tie++, start]);
    while (heap.size) {
      const [, , cell] = heap.pop();
      const k = key(cell);
      if (done.has(k)) continue;
      done.add(k);
      order.push(cell);
      if (cell[0] === goal[0] && cell[1] === goal[1]) {
        found = true;
        break;
      }
      for (const [dr, dc] of STEPS) {
        const n: Cell = [cell[0] + dr, cell[1] + dc];
        const nk = key(n);
        if (!open(grid, n[0], n[1]) || done.has(nk)) continue;
        const g = cost.get(k)! + grid[n[0]][n[1]];
        if (name === "greedy") {
          if (joined.has(nk)) continue;
          cost.set(nk, g);
          from.set(nk, k);
          joined.set(nk, order.length);
          heap.push([h(n), tie++, n]);
        } else if (!cost.has(nk) || (comparisons++, g < cost.get(nk)!)) {
          cost.set(nk, g);
          from.set(nk, k);
          if (!joined.has(nk)) joined.set(nk, order.length);
          heap.push([name === "astar" ? g + h(n) * minCost : g, tie++, n]);
        }
      }
      if (heap.size > queue) queue = heap.size;
    }
    comparisons += heap.comparisons;
  }
  if (count) Object.assign(count, { comparisons, queue, tables: from.size + cost.size, finished: done.size });
  let path: Cell[] | null = null;
  if (found) {
    path = [goal];
    let k = key(goal);
    while (k !== key(start)) {
      k = from.get(k)!;
      path.push([Math.floor(k / cols), k % cols]);
    }
    path.reverse();
  }
  return { name, order, joined, path, energy: path ? routeEnergy(grid, path) : null };
}

/** The least energy from start to goal, or -1: the answer the hidden tests expect. */
export function leastEnergy(grid: Grid, start: Cell, goal: Cell): number {
  if (!open(grid, start[0], start[1]) || !open(grid, goal[0], goal[1])) return -1;
  const s = search("dijkstra", grid, start, goal);
  return s.energy ?? -1;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** Terrain from smooth hills: steeper ground costs more. Craters are cells the rover cannot enter. Same seed, same map. */
export function terrain(rows: number, cols: number, seed: number, craters = 0.14): { grid: Grid; height: number[][] } {
  const r = rng(seed);
  const waves = Array.from({ length: 5 }, () => ({ a: r() * 2 * Math.PI, f: 0.15 + r() * 0.35, ph: r() * 6.3, w: 0.5 + r() }));
  const height = Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) => waves.reduce((s, w) => s + w.w * Math.sin(w.f * (i * Math.cos(w.a) + j * Math.sin(w.a)) + w.ph), 0)),
  );
  const grid = height.map((row, i) =>
    row.map((z, j) => {
      const dz = Math.max(Math.abs(z - (height[i + 1]?.[j] ?? z)), Math.abs(z - (row[j + 1] ?? z)));
      return r() < craters ? 0 : Math.min(9, 1 + Math.round(dz * 9));
    }),
  );
  return { grid, height };
}

/** The mission's own map: the first seed from `seed` on whose map the base can be reached, with both ends on open ground. */
export function missionMap(rows = 16, cols = 26, seed = 2026) {
  for (let s = seed; ; s++) {
    const { grid, height } = terrain(rows, cols, s);
    const start: Cell = [rows - 2, 1];
    const goal: Cell = [1, cols - 2];
    grid[start[0]][start[1]] = 1;
    grid[goal[0]][goal[1]] = 1;
    if (leastEnergy(grid, start, goal) > 0) return { grid, height, start, goal, seed: s };
  }
}

export interface RoverCase {
  args: [Grid, Cell, Cell];
  /** Shown with the examples. */
  why?: string;
}

/** Breadth-first search finds the fewest moves; here the fewest moves cross a steep ridge and a longer way is cheaper. */
const ridge: Grid = [
  [1, 9, 1],
  [1, 9, 1],
  [1, 1, 1],
];

export const ROVER_EXAMPLES: RoverCase[] = [
  { args: [ridge, [0, 0], [0, 2]], why: "Straight across costs 9 + 1 = 10. Around the ridge costs 1 + 1 + 1 + 1 + 1 + 1 = 6: more moves, less energy." },
  { args: [[[1, 0, 1], [1, 0, 1]], [0, 0], [1, 2]], why: "A line of craters cuts the base off: -1." },
];

export const ROVER_TESTS: RoverCase[] = (() => {
  const list: RoverCase[] = [
    { args: [[[1]], [0, 0], [0, 0]] },
    { args: [[[3, 2, 9, 1, 1], [1, 0, 9, 0, 1], [1, 1, 1, 1, 1]], [0, 0], [0, 4]] },
    // Greedy heads straight for the base into steep ground.
    { args: [[[1, 1, 1, 1, 1, 1], [1, 9, 9, 9, 9, 1], [1, 9, 9, 9, 9, 1], [1, 1, 1, 1, 1, 1]], [1, 0], [2, 5]] },
  ];
  for (const [rows, cols, seed] of [
    [12, 12, 5],
    [18, 24, 11],
    [30, 30, 29],
  ]) {
    const { grid } = terrain(rows, cols, seed);
    const start: Cell = [0, 0];
    const goal: Cell = [rows - 1, cols - 1];
    grid[0][0] = 1;
    grid[rows - 1][cols - 1] = 1;
    list.push({ args: [grid, start, goal] });
  }
  return list;
})();

export const ROVER_STARTER = `def rover_energy(grid, start, goal):
    # grid[r][c]: the energy to drive into that cell, 1 to 9. 0 is a crater.
    # start and goal are [row, column]. Return the least energy, or -1.
    # Call visit(r, c) each time your search examines a cell, to watch it explore.

    return -1
`;
