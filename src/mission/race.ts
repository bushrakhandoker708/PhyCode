import { missionMap, search, type Count, type SearchName } from "./rover.ts";

/**
 * The same four searches on ground of growing size. Everything here is counted or timed while the search really runs;
 * only the memory is an estimate, and the rule for it stands in `bytesOf`.
 */
export const RACERS: SearchName[] = ["bfs", "dfs", "dijkstra", "astar"];
export const SIZES = [10, 50, 100] as const;
export type Size = (typeof SIZES)[number];

/** One piece of ground for each size, the same for everyone. */
const SEEDS: Record<Size, number> = { 10: 2026, 50: 2026, 100: 2026 };
const maps = new Map<Size, ReturnType<typeof missionMap>>();
export function groundOf(size: Size) {
  if (!maps.has(size)) maps.set(size, missionMap(size, size, SEEDS[size]));
  return maps.get(size)!;
}

export interface Measured {
  name: SearchName;
  visited: number;
  queue: number;
  energy: number;
  moves: number;
  comparisons: number;
  bytes: number;
}

/** The stored numbers at 8 bytes each: a waiting cell is a row and a column, and in a heap also a priority and a turn; a table entry is a cell and a value; a finished cell is one number. */
export function bytesOf(name: SearchName, count: Count) {
  const waiting = name === "bfs" || name === "dfs" ? 2 : 4;
  return 8 * (count.queue * waiting + count.tables * 2 + count.finished);
}

export function run(name: SearchName, size: Size) {
  const { grid, start, goal } = groundOf(size);
  const count: Count = { comparisons: 0, queue: 0, tables: 0, finished: 0 };
  const found = search(name, grid, start, goal, count);
  const measured: Measured = { name, visited: found.order.length, queue: count.queue, energy: found.energy!, moves: found.path!.length - 1, comparisons: count.comparisons, bytes: bytesOf(name, count) };
  return { found, measured };
}

/** Milliseconds for one search on this device: the middle of several rounds, because a browser's clock is coarse and other work gets in between. */
export function timeOf(name: SearchName, size: Size, now: () => number = () => performance.now()) {
  const { grid, start, goal } = groundOf(size);
  // A first go that is not counted: the browser makes code faster once it has run a while.
  for (const begin = now(); now() - begin < 6; ) search(name, grid, start, goal);
  const rounds: number[] = [];
  for (let i = 0; i < 5; i++) {
    let n = 0;
    const begin = now();
    do {
      search(name, grid, start, goal);
      n++;
    } while (now() - begin < 6);
    rounds.push((now() - begin) / n);
  }
  return rounds.sort((a, b) => a - b)[2];
}

/** The question of the lesson, asked only about what was measured: the search that examined the fewest cells among those with a dearer route, beside Dijkstra. */
export function puzzleOf(all: Measured[]) {
  const best = all.find((m) => m.name === "dijkstra")!;
  const fooled = all.filter((m) => m.energy > best.energy && m.visited < best.visited).sort((a, b) => a.visited - b.visited)[0];
  return fooled ? { fooled, best } : null;
}
