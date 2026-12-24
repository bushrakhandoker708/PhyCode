/**
 * The algorithmic problems: arrays, a sweep over sorted positions, Dijkstra, breadth-first search and dynamic programming.
 * Each reference here is plain and slow on purpose, so it is easy to trust; tests/problems.mjs also runs a Python solution
 * against every test.
 */
import type { Problem, TestCase } from "./catalog.ts";

/** A small deterministic random generator, so hidden tests are the same for everyone and every run. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const round = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

// Fastest athlete: the best average speed over any k consecutive seconds.
export function bestWindow(pos: number[], k: number): number {
  let best = -Infinity;
  for (let i = 0; i + k < pos.length; i++) best = Math.max(best, (pos[i + k] - pos[i]) / k);
  return best;
}

// First collision on a line: only neighbours in position order can meet first.
export function firstMeeting(x: number[], v: number[]): number {
  let best = Infinity;
  for (let i = 0; i < x.length; i++)
    for (let j = 0; j < x.length; j++) {
      if (x[i] >= x[j] || v[i] <= v[j]) continue;
      best = Math.min(best, (x[j] - x[i]) / (v[i] - v[j]));
    }
  return best === Infinity ? -1 : best;
}

// Satellite rescue: the shortest signal delay through relay links, by distance at the speed of light.
const C_KM_PER_MS = 299.792458;
export function signalDelay(n: number, links: number[][]): number {
  const dist = Array(n).fill(Infinity);
  dist[0] = 0;
  // Bellman-Ford: slow, and plainly right for positive distances.
  for (let round = 0; round < n; round++)
    for (const [a, b, km] of links)
      for (const [u, w] of [[a, b], [b, a]]) if (dist[u] + km < dist[w]) dist[w] = dist[u] + km;
  return dist[n - 1] === Infinity ? -1 : dist[n - 1] / C_KM_PER_MS;
}

// Flooded station: minutes until water reaches a room, spreading one room a minute to open neighbours.
export function floodTime(grid: number[][], r: number, c: number): number {
  const h = grid.length, w = grid[0].length;
  const time = grid.map((row) => row.map(() => Infinity));
  let changed = true;
  grid.forEach((row, i) => row.forEach((cell, j) => cell === 2 && (time[i][j] = 0)));
  while (changed) {
    changed = false;
    for (let i = 0; i < h; i++)
      for (let j = 0; j < w; j++) {
        if (grid[i][j] === 1) continue;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + di, b = j + dj;
          if (a < 0 || b < 0 || a >= h || b >= w || grid[a][b] === 1) continue;
          if (time[a][b] + 1 < time[i][j]) (time[i][j] = time[a][b] + 1), (changed = true);
        }
      }
  }
  return time[r][c] === Infinity ? -1 : time[r][c];
}

// Fuel planning: the fewest refuelling stops to reach the target, with 1 kg of fuel per km. Plain DP over stations.
export function fewestStops(target: number, fuel: number, stations: number[][]): number {
  // far[k] = farthest distance reachable with exactly k stops.
  const far = Array(stations.length + 1).fill(-Infinity);
  far[0] = fuel;
  stations.forEach(([at, kg], i) => {
    for (let k = i; k >= 0; k--) if (far[k] >= at) far[k + 1] = Math.max(far[k + 1], far[k] + kg);
  });
  const k = far.findIndex((d) => d >= target);
  return k;
}

const athleteTests: TestCase[] = (() => {
  const r = rng(7);
  return [5, 20, 60].map((n, t) => {
    let x = 0;
    const pos = [0];
    for (let i = 0; i < n; i++) pos.push(round((x += 3 + r() * 7)));
    return { args: [pos, [2, 5, 12][t]] };
  });
})();

/** A race of 100,000 seconds and a window of half of it: adding up every second inside each window is far too slow. */
const longRace: TestCase = (() => {
  const r = rng(13);
  let x = 0;
  const pos = [0];
  for (let i = 1; i < 100000; i++) pos.push(round((x += r() < 0.1 ? 0 : 2 + r() * 8)));
  return { args: [pos, 50000] };
})();

const meetTests: TestCase[] = (() => {
  const r = rng(11);
  return [6, 12, 40].map((n) => {
    const x = Array.from({ length: n }, (_, i) => i * 40 + Math.floor(r() * 30));
    const order = x.map((_, i) => i).sort(() => r() - 0.5);
    return { args: [order.map((i) => x[i]), order.map(() => round(5 + r() * 25, 1))] };
  });
})();

const linkTests: TestCase[] = (() => {
  const r = rng(23);
  return [6, 10, 25].map((n) => {
    const links: number[][] = [];
    for (let i = 1; i < n; i++) links.push([Math.floor(r() * i), i, 2000 + Math.floor(r() * 30000)]);
    for (let e = 0; e < n; e++) {
      const a = Math.floor(r() * n), b = Math.floor(r() * n);
      if (a !== b) links.push([a, b, 2000 + Math.floor(r() * 30000)]);
    }
    return { args: [n, links] };
  });
})();

const gridTests: TestCase[] = (() => {
  const r = rng(31);
  return [
    [6, 8],
    [12, 15],
    [20, 20],
  ].map(([h, w]) => {
    const grid: number[][] = Array.from({ length: h }, () => Array.from({ length: w }, () => (r() < 0.25 ? 1 : 0)));
    grid[0][0] = 2;
    grid[h - 1][w - 1] = 0;
    return { args: [grid, h - 1, w - 1] };
  });
})();

const fuelTests: TestCase[] = (() => {
  const r = rng(43);
  return [8, 20, 60].map((n) => {
    let at = 0;
    const stations = Array.from({ length: n }, () => [(at += 5 + Math.floor(r() * 40)), 10 + Math.floor(r() * 60)]);
    return { args: [at + 30, 40, stations] };
  });
})();

export const ALGORITHMS: Problem[] = [
  {
    id: "fastest-athlete",
    lab: "velocity",
    title: "The fastest stretch of a race",
    situation: "A runner's watch records their distance every second. Where were they fastest?",
    difficulty: "Easy",
    idea: "Arrays",
    physics: "Average velocity is displacement over time: (x₂ − x₁) / (t₂ − t₁).",
    algorithm: "One pass over the array, comparing each window of k seconds.",
    complexity: "O(n) time and O(1) extra space: each window needs only its two ends, not every second inside it.",
    statement: [
      "positions[i] is the runner's distance from the start, in metres, at second i.",
      "Return the highest average speed, in m/s, over any k consecutive seconds: the largest (positions[i + k] − positions[i]) / k.",
      "One hidden test is a race of 100,000 seconds with k = 50,000, so adding up every second inside each window is too slow.",
    ],
    fn: "fastest_stretch",
    signature: "fastest_stretch(positions, k)",
    starter: "def fastest_stretch(positions, k):\n    # positions[i]: metres at second i. Return the best average speed over k seconds.\n    return 0\n",
    examples: [
      { args: [[0, 4, 9, 15, 20], 2], out: "5.5", why: "From second 1 to 3: (15 − 4) / 2 = 5.5 m/s. No other two-second stretch is faster." },
      { args: [[0, 7, 10], 2], out: "5.0", why: "Only one window fits: (10 − 0) / 2. The window can be the whole race." },
    ],
    limits: ["2 ≤ len(positions) ≤ 100,000", "1 ≤ k < len(positions)", "positions never decrease.", "Answers within 0.0001% are accepted."],
    edges: ["k = len(positions) − 1: one window.", "A runner who stands still for a while: speed 0 in that window."],
    tests: [{ args: [[0, 0, 0, 5], 1] }, { args: [[0, 10], 1] }, ...athleteTests, longRace],
    expected: ({ args: [pos, k] }) => bestWindow(pos as number[], k as number),
    hint: "A window from second i to second i + k covers positions[i + k] − positions[i] metres. Loop i from 0 while i + k is still inside the list.",
    more: ["Start best at a very small number, not 0, or keep the first window as the starting best.", "range(len(positions) − k) gives exactly the windows that fit."],
    solution:
      "def fastest_stretch(positions, k):\n    best = -1\n    for i in range(len(positions) - k):\n        best = max(best, (positions[i + k] - positions[i]) / k)\n    return best\n",
  },
  {
    id: "detect-collision",
    lab: "displacement",
    title: "Detect the first collision",
    situation: "Cars on a one-lane road drive at different speeds. When does the first one catch the car ahead?",
    difficulty: "Medium",
    idea: "Sorting and sweep",
    physics: "Relative motion: a car closes the gap to the one ahead at v₁ − v₂, so they meet after gap / (v₁ − v₂).",
    algorithm: "Sort by position. The first meeting is always between neighbours in that order, so one sweep over neighbours is enough.",
    complexity: "O(n log n) for the sort and O(n) for the sweep. Checking every pair is O(n²), which is too slow for long roads.",
    statement: [
      "x[i] is car i's position (metres) and v[i] its speed (m/s), all driving the same way. The cars are given in no particular order, and no two start at the same place.",
      "Return the time, in seconds, when the first car catches the one directly ahead of it, or -1 if no car ever catches another.",
    ],
    fn: "first_collision",
    signature: "first_collision(x, v)",
    starter: "def first_collision(x, v):\n    # Return the time of the first catch-up, in seconds, or -1.\n    return -1\n",
    examples: [
      { args: [[100, 0, 50], [10, 30, 20]], out: "5.0", why: "Sorted by position: 0 (30 m/s), 50 (20 m/s), 100 (10 m/s). Each car gains 10 m/s on the one ahead across a 50 m gap, so both catches happen at 5 s." },
      { args: [[0, 30, 100], [25, 20, 5]], out: "4.666…", why: "The car at 30 gains 15 m/s on the car at 100: 70 / 15 s. The car at 0 needs 30 / 5 = 6 s to catch the car at 30, which is later." },
    ],
    limits: ["1 ≤ len(x) ≤ 2,000", "0 ≤ x[i] ≤ 100,000, all different", "1 ≤ v[i] ≤ 60", "Answers within 0.0001% are accepted."],
    edges: ["One car: -1.", "Every car slower than the one ahead: -1."],
    tests: [{ args: [[5], [10]] }, { args: [[0, 10], [5, 9]] }, { args: [[0, 10, 20], [30, 20, 10]] }, ...meetTests],
    expected: ({ args: [x, v] }) => firstMeeting(x as number[], v as number[]),
    check: (got, t) => {
      const want = firstMeeting(t.args[0] as number[], t.args[1] as number[]);
      return typeof got === "number" && (want < 0 ? got === -1 : Math.abs(got - want) <= 1e-6 * Math.max(1, want));
    },
    hint: "Pair each position with its speed, then sort the pairs by position: sorted(zip(x, v)).",
    more: ["For each neighbour pair (behind, ahead): if the car behind is faster, they meet after gap / (speed difference).", "Keep the smallest such time. If none was found, return -1."],
    solution:
      "def first_collision(x, v):\n    cars = sorted(zip(x, v))\n    best = -1\n    for i in range(len(cars) - 1):\n        gap = cars[i + 1][0] - cars[i][0]\n        closing = cars[i][1] - cars[i + 1][1]\n        if closing > 0:\n            t = gap / closing\n            if best < 0 or t < best:\n                best = t\n    return best\n",
  },
  {
    id: "satellite-rescue",
    title: "Satellite rescue",
    situation: "A message must reach a stranded probe through a network of relay satellites, as fast as light allows.",
    difficulty: "Medium",
    idea: "Dijkstra (graph)",
    physics: "A radio signal travels at the speed of light, 299,792.458 km/s, so each link of d km takes d / 299.792458 milliseconds.",
    algorithm: "Dijkstra's shortest path: always extend the closest station not yet settled.",
    complexity: "O(E log V) with a priority queue (heapq is not available here; a simple scan for the closest gives O(V²), which is fine for these sizes).",
    statement: [
      "Stations are numbered 0 to n − 1. Station 0 is Earth's dish and station n − 1 is the probe. Each link [a, b, km] works both ways and is km long.",
      "Return the shortest delay, in milliseconds, for a message from station 0 to reach station n − 1, or -1 if no chain of links connects them.",
    ],
    fn: "signal_delay",
    signature: "signal_delay(n, links)",
    starter: "def signal_delay(n, links):\n    c = 299.792458  # km per millisecond\n    # links: [a, b, km]. Return the shortest delay from 0 to n - 1 in ms, or -1.\n    return -1\n",
    examples: [
      { args: [3, [[0, 1, 30000], [1, 2, 30000], [0, 2, 90000]]], out: "200.138…", why: "Through station 1: 60,000 km at light speed. The direct link is longer: 90,000 km." },
      { args: [4, [[0, 1, 5000], [2, 3, 5000]]], out: "-1", why: "Nothing links 0 and 1 to 2 and 3." },
    ],
    limits: ["2 ≤ n ≤ 200", "0 ≤ len(links) ≤ 2,000", "1 ≤ km ≤ 400,000", "Answers within 0.0001% are accepted."],
    edges: ["Two links between the same stations: use the shorter.", "The probe unreachable: -1."],
    tests: [{ args: [2, [[0, 1, 384400]]] }, { args: [2, []] }, { args: [3, [[0, 1, 10], [0, 1, 5], [1, 2, 5]]] }, ...linkTests],
    expected: ({ args: [n, links] }) => signalDelay(n as number, links as unknown as number[][]),
    check: (got, t) => {
      const want = signalDelay(t.args[0] as number, t.args[1] as unknown as number[][]);
      return typeof got === "number" && (want < 0 ? got === -1 : Math.abs(got - want) <= 1e-6 * Math.max(1, want));
    },
    hint: "Keep best[station], the shortest known distance in km, starting with 0 for station 0 and a huge number for the rest.",
    more: ["Repeat: pick the unsettled station with the smallest best, settle it, and try every link from it: best[other] = min(best[other], best[here] + km).", "Convert at the end: delay = best[n − 1] / c. If best[n − 1] is still huge, return -1."],
    solution:
      "def signal_delay(n, links):\n    big = 1e18\n    best = [big] * n\n    best[0] = 0\n    done = [False] * n\n    for step in range(n):\n        u = -1\n        for i in range(n):\n            if not done[i] and (u < 0 or best[i] < best[u]):\n                u = i\n        if best[u] >= big:\n            break\n        done[u] = True\n        for a, b, km in links:\n            if a == u and best[u] + km < best[b]:\n                best[b] = best[u] + km\n            if b == u and best[u] + km < best[a]:\n                best[a] = best[u] + km\n    if best[n - 1] >= big:\n        return -1\n    return best[n - 1] / 299.792458\n",
  },
  {
    id: "flooded-station",
    title: "The flooded research station",
    situation: "A pipe bursts in an undersea station. How long until the water reaches the control room?",
    difficulty: "Medium",
    idea: "Breadth-first search",
    physics: "Water spreads through connected open space; here it fills one room a minute into each open neighbour, so time is distance in rooms.",
    algorithm: "Breadth-first search from every flooded room at once, with a queue.",
    complexity: "O(rows × columns): each room enters the queue once.",
    statement: [
      "grid[r][c] is 0 for an open room, 1 for a sealed wall and 2 for a room already flooded. Every minute, water flows from each flooded room into the open rooms directly up, down, left and right.",
      "Return the minute when room (r, c) floods, or -1 if water can never reach it.",
    ],
    fn: "flood_time",
    signature: "flood_time(grid, r, c)",
    starter: "def flood_time(grid, r, c):\n    # 0 open, 1 wall, 2 flooded. Return the minute room (r, c) floods, or -1.\n    return -1\n",
    examples: [
      { args: [[[2, 0, 0], [1, 1, 0], [0, 0, 0]], 2, 0], out: "6", why: "The water must go around the wall: right twice, down twice, left twice." },
      { args: [[[2, 1, 0], [1, 1, 0]], 0, 2], out: "-1", why: "Walls seal the room off." },
    ],
    limits: ["1 ≤ rows, columns ≤ 40", "At least one room is flooded at the start.", "grid[r][c] is not a wall."],
    edges: ["The control room is already flooded: 0.", "Two leaks: the nearer one decides."],
    tests: [{ args: [[[2]], 0, 0] }, { args: [[[2, 0, 0, 0, 2]], 0, 2] }, { args: [[[0, 1], [1, 2]], 0, 0] }, ...gridTests],
    expected: ({ args: [grid, r, c] }) => floodTime(grid as unknown as number[][], r as number, c as number),
    hint: "Put every flooded room in a list with time 0. Take rooms from the front of the list, and add each open neighbour not yet seen, with time + 1.",
    more: ["Mark a room as seen when you add it, not when you take it out, or it can be added twice.", "A list with an index that moves forward works as a queue: queue.append(...) and front += 1."],
    solution:
      "def flood_time(grid, r, c):\n    h = len(grid)\n    w = len(grid[0])\n    seen = [[-1] * w for i in range(h)]\n    queue = []\n    for i in range(h):\n        for j in range(w):\n            if grid[i][j] == 2:\n                seen[i][j] = 0\n                queue.append([i, j])\n    front = 0\n    while front < len(queue):\n        i, j = queue[front]\n        front += 1\n        for di, dj in [[1, 0], [-1, 0], [0, 1], [0, -1]]:\n            a = i + di\n            b = j + dj\n            if 0 <= a < h and 0 <= b < w and grid[a][b] != 1 and seen[a][b] < 0:\n                seen[a][b] = seen[i][j] + 1\n                queue.append([a, b])\n    return seen[r][c]\n",
  },
  {
    id: "fuel-planning",
    title: "Spacecraft fuel planning",
    situation: "A cargo craft must cross a route with fuel depots. What is the fewest stops that gets it there?",
    difficulty: "Hard",
    idea: "Dynamic programming",
    physics: "Energy is the constraint: the craft burns 1 kg of fuel per km and can carry any amount, so fuel is range.",
    algorithm: "Dynamic programming: far[k] is the farthest the craft can reach with k stops, updated depot by depot.",
    complexity: "O(n²) for the dynamic programme. A greedy method with a priority queue reaches O(n log n).",
    statement: [
      "The craft starts at km 0 with fuel kg of fuel and must reach km target. stations[i] = [km, kg]: a depot at that distance, in increasing order, that gives kg of fuel. Stopping at a depot takes all its fuel.",
      "Return the fewest depot stops needed to reach the target, or -1 if it cannot be done.",
    ],
    fn: "fewest_stops",
    signature: "fewest_stops(target, fuel, stations)",
    starter: "def fewest_stops(target, fuel, stations):\n    # 1 kg of fuel per km. Return the fewest stops, or -1.\n    return -1\n",
    examples: [
      { args: [100, 10, [[10, 60], [20, 30], [30, 30], [60, 40]]], out: "2", why: "Stop at km 10 (now 60 kg, reach km 70), then at km 60 (reach km 110)." },
      { args: [100, 1, [[10, 100]]], out: "-1", why: "1 kg reaches only km 1, before the first depot." },
    ],
    limits: ["1 ≤ target ≤ 1,000,000", "0 ≤ len(stations) ≤ 300", "Depots are in increasing order and before the target."],
    edges: ["Enough fuel at the start: 0 stops.", "Reaching a depot with exactly 0 kg left still counts."],
    tests: [{ args: [1, 1, []] }, { args: [100, 50, [[25, 25], [50, 50]]] }, { args: [100, 50, [[50, 49]]] }, ...fuelTests],
    expected: ({ args: [target, fuel, stations] }) => fewestStops(target as number, fuel as number, stations as unknown as number[][]),
    hint: "Let far[k] be the farthest km reachable using exactly k stops. Before any depot, far[0] = fuel and the others are -1.",
    more: ["For each depot in order, and for k from high to low: if far[k] ≥ the depot's km, then far[k + 1] = max(far[k + 1], far[k] + its kg).", "The answer is the smallest k with far[k] ≥ target, or -1."],
    solution:
      "def fewest_stops(target, fuel, stations):\n    n = len(stations)\n    far = [-1] * (n + 1)\n    far[0] = fuel\n    for i in range(n):\n        km, kg = stations[i]\n        for k in range(i, -1, -1):\n            if far[k] >= km:\n                far[k + 1] = max(far[k + 1], far[k] + kg)\n    for k in range(n + 1):\n        if far[k] >= target:\n            return k\n    return -1\n",
  },
];
