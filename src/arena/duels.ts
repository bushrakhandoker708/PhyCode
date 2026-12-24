import { brakeRun } from "../labs/brake.ts";
import { PLANETS, escapes, type PlanetId } from "../mission/escape.ts";
import { missionMap, routeEnergy, search, type Cell, type Grid } from "../mission/rover.ts";
import type { AnyCase } from "../mission/run.ts";

/**
 * PhyCode Arena. A challenge is one kind of problem and one number, the seed, from which every condition follows, so two people
 * always get the same ones. A solution is kept as what the code gave back. The score is never kept: it is worked out again
 * from the solution on the same conditions, here and on the friend's side.
 */
export type DuelId = "rover" | "escape" | "brake" | "throw" | "relay" | "cargo";
export interface Row {
  name: string;
  value: number;
  text: string;
  /** Which way is better, or null for a number that is only told. */
  better: "low" | "high" | null;
}
export interface Outcome {
  ok: boolean;
  /** Why it does not count. */
  why?: string;
  /** The first row decides, the others tell more. */
  rows: Row[];
}
export interface Played {
  result?: unknown;
  error?: string;
  calls?: { v: unknown }[];
}
export interface Duel {
  id: DuelId;
  title: string;
  /** What wins. */
  aim: string;
  /** For "Bushra's rover reached the base with ...". */
  boast: (o: Outcome) => string;
  fn: string;
  task: string[];
  starter: string;
  cases: (seed: number) => AnyCase[];
  /** What the code gave back, in a form that fits in a link. */
  pack: (seed: number, played: Played[]) => unknown;
  /** Checks a packed solution. It may come from a link, so nothing about it is taken for granted. */
  judge: (seed: number, packed: unknown) => Outcome;
  /** The best score that is possible, if it is known. */
  best: (seed: number) => string | null;
}

export function random(seed: number) {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
const between = (r: () => number, low: number, high: number, step = 1) => Number((Math.round((low + r() * (high - low)) / step) * step).toFixed(6));
const tidy = (x: number, digits = 6) => Number(x.toFixed(digits));
const n = (x: number, digits = 2) => x.toLocaleString("en-US", { maximumFractionDigits: digits });
const fail = (why: string): Outcome => ({ ok: false, why, rows: [] });
const memo = <T>(make: (seed: number) => T) => {
  const kept = new Map<number, T>();
  return (seed: number): T => {
    if (!kept.has(seed)) {
      if (kept.size > 20) kept.clear();
      kept.set(seed, make(seed));
    }
    return kept.get(seed)!;
  };
};
const list = (x: unknown, most: number): unknown[] => {
  if (!Array.isArray(x) || x.length > most) throw Error("not a list");
  return x;
};
const real = (x: unknown): number => {
  if (typeof x !== "number" || !Number.isFinite(x)) throw Error("not a number");
  return x;
};
const text = (x: unknown, most: number): string => {
  if (typeof x !== "string" || x.length > most) throw Error("not a text");
  return x;
};

// ---------------------------------------------------------------- rover
export const ROVER_ROWS = 14;
export const ROVER_COLS = 22;
/** The mission map, and four smaller ones that only ask whether the code reaches the base at all. */
export const roverMaps = memo((seed) => [
  // Seeds are far apart, because a map without a route takes the next free one.
  missionMap(ROVER_ROWS, ROVER_COLS, seed * 1000 + 1),
  ...[8, 9, 10, 12].map((size, i) => missionMap(size, size, seed * 1000 + 200 * (i + 1))),
]);
const WAYS: Record<string, Cell> = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };
/** A route as letters. An impossible step gives "x", which never counts as a route. */
export function lettersOf(start: Cell, route: unknown): string {
  if (!Array.isArray(route) || !route.length || !Array.isArray(route[0])) return "x";
  const same = route[0][0] === start[0] && route[0][1] === start[1];
  let at = start;
  let out = "";
  for (const cell of (same ? route.slice(1) : route) as Cell[]) {
    const way = Object.keys(WAYS).find((k) => at[0] + WAYS[k][0] === cell[0] && at[1] + WAYS[k][1] === cell[1]);
    if (!way) return "x";
    out += way;
    at = cell;
  }
  return out;
}
export function cellsOf(start: Cell, letters: string): Cell[] {
  const cells: Cell[] = [start];
  for (const k of letters) {
    if (!Object.hasOwn(WAYS, k)) return [];
    const [r, c] = cells[cells.length - 1];
    cells.push([r + WAYS[k][0], c + WAYS[k][1]]);
  }
  return cells;
}
const arrives = (grid: Grid, cells: Cell[], goal: Cell) => cells.length > 0 && cells.every(([r, c]) => (grid[r]?.[c] ?? 0) > 0) && cells[cells.length - 1][0] === goal[0] && cells[cells.length - 1][1] === goal[1];
/** The examined cells of the main map, two letters each, for the drawing of the search. */
export const visitsOf = (packed: string): Cell[] =>
  (packed.match(/../g) ?? [])
    .map((two) => parseInt(two, 36))
    .filter((k) => k >= 0 && k < ROVER_ROWS * ROVER_COLS)
    .map((k) => [Math.floor(k / ROVER_COLS), k % ROVER_COLS]);

const rover: Duel = {
  id: "rover",
  title: "Lunar rescue",
  aim: "Reach the base with the least energy.",
  boast: (o) => `rover reached the lunar base using ${o.rows[0].text}`,
  fn: "rover_route",
  task: [
    "Write rover_route(grid, start, goal). Return the route as a list of (row, column) cells, from start to goal.",
    "grid[r][c] is the energy to drive into that cell, from 1 to 9. 0 is a crater. The rover moves up, down, left or right.",
    "Call visit(r, c) each time your search examines a cell. Your code runs on the map you see and on four smaller ones.",
  ],
  starter: `def rover_route(grid, start, goal):
    # A search that finds the fewest moves. It ignores the energy.
    rows, cols = len(grid), len(grid[0])
    seen = []
    for r in range(rows):
        seen.append([False] * cols)
    seen[start[0]][start[1]] = True
    queue = [[start[0], start[1], -1]]
    i = 0
    while i < len(queue):
        r, c, before = queue[i]
        visit(r, c)
        if r == goal[0] and c == goal[1]:
            route = []
            while i >= 0:
                route.append((queue[i][0], queue[i][1]))
                i = queue[i][2]
            return route[::-1]
        for dr, dc in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
            a, b = r + dr, c + dc
            if 0 <= a < rows and 0 <= b < cols and grid[a][b] > 0 and not seen[a][b]:
                seen[a][b] = True
                queue.append([a, b, i])
        i += 1
    return []
`,
  cases: (seed) => roverMaps(seed).map(({ grid, start, goal }) => ({ args: [grid, start, goal], rover: true })),
  pack: (seed, played) => {
    const first = new Set<number>();
    const calls = (played[0]?.calls ?? []) as { v: Cell }[];
    for (const { v } of calls) if (Number.isInteger(v[0]) && Number.isInteger(v[1]) && v[0] >= 0 && v[0] < ROVER_ROWS && v[1] >= 0 && v[1] < ROVER_COLS) first.add(v[0] * ROVER_COLS + v[1]);
    return [roverMaps(seed).map(({ start }, i) => (played[i]?.error ? "x" : lettersOf(start, played[i]?.result))), Array.from(first, (k) => k.toString(36).padStart(2, "0")).join(""), calls.length];
  },
  judge: (seed, packed) => {
    const [routes, seen, calls] = list(packed, 3);
    const maps = roverMaps(seed);
    const all = list(routes, maps.length);
    const cells = maps.map(({ start }, i) => cellsOf(start, text(all[i], 4000)));
    if (!arrives(maps[0].grid, cells[0], maps[0].goal)) return fail("The route does not reach the base. Every step must go to a neighbouring cell that is not a crater.");
    const reached = maps.filter(({ grid, goal }, i) => arrives(grid, cells[i], goal)).length;
    const energy = routeEnergy(maps[0].grid, cells[0]);
    const examined = new Set(visitsOf(text(seen, 2 * ROVER_ROWS * ROVER_COLS)).map(String)).size;
    const again = Math.max(0, Math.min(1e6, real(calls)) - examined);
    return {
      ok: true,
      rows: [
        { name: "Energy used", value: energy, text: `${n(energy)} energy units`, better: "low" },
        { name: "Distance", value: cells[0].length - 1, text: `${n(cells[0].length - 1)} moves`, better: "low" },
        { name: "Cells explored", value: examined, text: examined ? n(examined) : "visit() not called", better: examined ? "low" : null },
        { name: "Cells looked at again", value: again, text: examined ? n(again) : "visit() not called", better: examined ? "low" : null },
        { name: "Maps where it arrives", value: reached, text: `${reached} of ${maps.length}`, better: "high" },
      ],
    };
  },
  best: (seed) => {
    const { grid, start, goal } = roverMaps(seed)[0];
    return `${n(search("dijkstra", grid, start, goal).energy!)} energy units`;
  },
};

// ---------------------------------------------------------------- escape
/** Where the escape speed of each planet lies, in km/s: below the first number never, above the second always. */
const SPAN: [PlanetId, number, number][] = [
  ["earth", 11, 12],
  ["moon", 2, 3],
  ["mars", 4.5, 5.5],
  ["jupiter", 59, 61],
];
export const launches = memo((seed) => {
  const r = random(seed);
  const epsilon = [0.05, 0.02, 0.01][Math.floor(r() * 3)];
  return Array.from({ length: 4 }, () => {
    const [planet, a, b] = SPAN[Math.floor(r() * SPAN.length)];
    return { planet, low: tidy(a - r() * 0.8 * a, 2), high: tidy(b + r() * 6, 2), epsilon };
  });
});
const SHOWN = 24;
const escape: Duel = {
  id: "escape",
  title: "Escape the planet",
  aim: "Find the escape speed with the fewest launches.",
  boast: (o) => `code found four escape speeds with ${o.rows[0].text}`,
  fn: "find_speed",
  task: [
    "Write find_speed(low, high, epsilon). Return a speed that escapes and is at most epsilon above the slowest one that does.",
    "escapes(v) launches a rocket at v km/s and says True or False. Each call counts. low never escapes and high always does.",
    "Your launches must prove the answer: one that escapes and one that does not, at most epsilon apart, with your answer between them. Four planets are played, and your code is not told which.",
  ],
  starter: `def find_speed(low, high, epsilon):
    # Tests every step on the way up. It works, but it needs many launches.
    v = low
    while not escapes(v):
        v = v + epsilon
    return v
`,
  cases: (seed) => launches(seed).map(({ planet, low, high, epsilon }) => ({ planet, args: [low, high, epsilon] })),
  // A slow scan launches thousands of times: the first launches and the two that prove the answer are enough for the drawing.
  pack: (seed, played) =>
    launches(seed).map(({ planet, low, high }, i) => {
      const calls = (played[i]?.calls ?? []).map(({ v }) => tidy(v as number, 7));
      const result = played[i]?.error || typeof played[i]?.result !== "number" ? null : tidy(played[i].result as number, 7);
      if (calls.length <= SHOWN) return [result, calls.length, calls];
      let no = low;
      let yes = high;
      for (const v of calls) {
        if (escapes(PLANETS[planet], v)) yes = Math.min(yes, v);
        else no = Math.max(no, v);
      }
      return [result, calls.length, [...calls.slice(0, SHOWN - 2), no, yes]];
    }),
  judge: (seed, packed) => {
    const plan = launches(seed);
    const rounds = list(packed, plan.length);
    let total = 0;
    for (const [i, { planet, low, high, epsilon }] of Array.from(plan.entries())) {
      const [result, count, shown] = list(rounds[i], 3);
      if (result === null) return fail(`Planet ${i + 1}: the code gave back no speed.`);
      const answer = real(result);
      const tests = list(shown, SHOWN).map(real);
      let no = low;
      let yes = high;
      for (const v of tests) {
        if (escapes(PLANETS[planet], v)) yes = Math.min(yes, v);
        else no = Math.max(no, v);
      }
      if (!escapes(PLANETS[planet], answer + 2e-6)) return fail(`Planet ${i + 1}: a rocket at ${n(answer, 4)} km/s falls back.`);
      if (yes - no > epsilon + 2e-6 || answer < no - 2e-6 || answer > yes + 2e-6) return fail(`Planet ${i + 1}: the launches do not prove the answer to within ${epsilon} km/s.`);
      total += Math.max(tests.length, Math.floor(Math.min(1e6, real(count))));
    }
    return { ok: true, rows: [{ name: "Launches used", value: total, text: `${n(total)} launches`, better: "low" }] };
  },
  best: () => null,
};

// ---------------------------------------------------------------- brake
export const roads = memo((seed) => {
  const r = random(seed);
  return Array.from({ length: 5 }, () => {
    const v = between(r, 10, 35);
    const a = between(r, 3, 9, 0.5);
    const D = Math.ceil(0.7 * v + (v * v) / (2 * a) + between(r, 2, 60));
    return { v, D, a, best: (D - (v * v) / (2 * a)) / v - 0.7 };
  });
});
const brake: Duel = {
  id: "brake",
  title: "Emergency braking",
  aim: "Decide to brake as late as the model allows, without a crash.",
  boast: (o) => `code gave away ${o.rows[0].text} on five roads`,
  fn: "decide",
  task: [
    "Write decide(v, D, a). Return how many seconds the driver may wait before deciding to brake.",
    "The car drives at v m/s and the barrier is D metres away. After the decision it takes 0.7 s until the brakes work. Then the car slows down at a m/s².",
    "Five roads are played. A crash on any of them does not count as a solution. This is a model for learning, not advice for real roads.",
  ],
  starter: `def decide(v, D, a):
    # Safe on every road, but far too early.
    return 0
`,
  cases: (seed) => roads(seed).map(({ v, D, a }) => ({ args: [v, D, a] })),
  pack: (seed, played) => roads(seed).map((_, i) => (played[i]?.error || typeof played[i]?.result !== "number" ? null : tidy(played[i].result as number, 9))),
  judge: (seed, packed) => {
    const waits = list(packed, 5);
    let lost = 0;
    let room = 0;
    for (const [i, { v, D, a, best }] of Array.from(roads(seed).entries())) {
      if (waits[i] === null) return fail(`Road ${i + 1}: the code gave back no time.`);
      const wait = real(waits[i]);
      if (wait < 0) return fail(`Road ${i + 1}: nobody can decide in the past (${n(wait)} s).`);
      const run = brakeRun({ v, D, a, wait });
      if (run.touch) return fail(`Road ${i + 1}: the car hits the barrier at ${n(run.touch.v * 3.6, 1)} km/h.`);
      lost += Math.max(0, best - wait);
      room += Math.max(0, -run.over);
    }
    return {
      ok: true,
      rows: [
        { name: "Time given away", value: tidy(lost, 4), text: `${n(lost, 3)} s`, better: "low" },
        { name: "Road left over", value: tidy(room, 3), text: `${n(room, 1)} m`, better: "low" },
      ],
    };
  },
  best: () => "0 s",
};

// ---------------------------------------------------------------- throw
/** A throw through air: the drag slows the ball by k times its speed squared, against its motion. Small steps, fourth order. */
export function flyBall(speed: number, degrees: number, k: number) {
  const angle = (degrees * Math.PI) / 180;
  const dt = 0.01;
  const change = (u: number, w: number): [number, number] => {
    const s = Math.hypot(u, w);
    return [-k * s * u, -9.81 - k * s * w];
  };
  let [x, y, u, w] = [0, 0, speed * Math.cos(angle), speed * Math.sin(angle)];
  const points: [number, number][] = [[0, 0]];
  for (let i = 1; i < 4000; i++) {
    const [a1, b1] = change(u, w);
    const [a2, b2] = change(u + (dt / 2) * a1, w + (dt / 2) * b1);
    const [a3, b3] = change(u + (dt / 2) * a2, w + (dt / 2) * b2);
    const [a4, b4] = change(u + dt * a3, w + dt * b3);
    const nx = x + dt * u + (dt * dt * (a1 + a2 + a3)) / 6;
    const ny = y + dt * w + (dt * dt * (b1 + b2 + b3)) / 6;
    u += (dt / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    w += (dt / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
    if (ny <= 0) {
      const part = y > 0 ? y / (y - ny) : 0;
      const land = x + (nx - x) * part;
      points.push([land, 0]);
      return { land, time: (i - 1 + part) * dt, points };
    }
    [x, y] = [nx, ny];
    points.push([x, y]);
  }
  return { land: x, time: 4000 * dt, points };
}
export const targets = memo((seed) => {
  const r = random(seed);
  return Array.from({ length: 3 }, () => {
    const speed = between(r, 18, 45);
    const drag = between(r, 0.002, 0.012, 0.001);
    const far = Math.max(...Array.from({ length: 12 }, (_, i) => flyBall(speed, 20 + i * 3, drag).land));
    return { distance: Math.round(far * (0.5 + r() * 0.42)), speed, drag };
  });
});
const shot: Duel = {
  id: "throw",
  title: "Hit the target",
  aim: "Land as close to the target as you can, through air.",
  boast: (o) => `three throws missed by ${o.rows[0].text} in all`,
  fn: "aim",
  task: [
    "Write aim(distance, speed, drag). Return the angle of the throw in degrees, between 0 and 90.",
    "The ball starts on the ground at speed m/s and lands on the ground. Gravity is 9.81 m/s². The air slows the ball by drag × speed², against its motion.",
    "With air there is no short formula. You can follow the throw in small steps of time, and try angles. Three targets are played.",
  ],
  starter: `def aim(distance, speed, drag):
    # The formula without air. With air the ball falls short.
    s = 9.81 * distance / speed ** 2
    if s > 1:
        s = 1
    return degrees(atan2(s, sqrt(1 - s * s))) / 2
`,
  cases: (seed) => targets(seed).map(({ distance, speed, drag }) => ({ args: [distance, speed, drag] })),
  pack: (seed, played) => targets(seed).map((_, i) => (played[i]?.error || typeof played[i]?.result !== "number" ? null : tidy(played[i].result as number, 9))),
  judge: (seed, packed) => {
    const angles = list(packed, 3);
    let miss = 0;
    let worst = 0;
    for (const [i, { distance, speed, drag }] of Array.from(targets(seed).entries())) {
      if (angles[i] === null) return fail(`Throw ${i + 1}: the code gave back no angle.`);
      const angle = real(angles[i]);
      if (angle < 0 || angle > 90) return fail(`Throw ${i + 1}: the angle must be between 0 and 90 degrees, not ${n(angle)}.`);
      const off = Math.abs(flyBall(speed, angle, drag).land - distance);
      miss += off;
      worst = Math.max(worst, off);
    }
    return {
      ok: true,
      rows: [
        { name: "Missed by, in all", value: tidy(miss, 3), text: `${n(miss, 3)} m`, better: "low" },
        { name: "Worst throw", value: tidy(worst, 3), text: `${n(worst, 3)} m`, better: "low" },
      ],
    };
  },
  best: () => null,
};

// ---------------------------------------------------------------- relay
export const SATELLITES = 12;
export const sky = memo((seed) => {
  const r = random(seed);
  const at = Array.from({ length: SATELLITES }, (_, i): [number, number] => {
    const angle = Math.PI * (1 - i / (SATELLITES - 1));
    const height = 0.62 + r() * 0.36;
    return [Math.cos(angle) * height, Math.sin(angle) * height];
  });
  const cost = at.map(() => Array<number>(SATELLITES).fill(0));
  for (let i = 0; i < SATELLITES; i++)
    for (let j = i + 1; j < SATELLITES; j++) {
      const gap = Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]);
      // Neighbours always hear each other, so there is always a way through.
      if (j === i + 1 || (gap < 1.05 && r() < 0.42)) cost[i][j] = cost[j][i] = Math.max(1, Math.round(gap * 22 + r() * 22));
    }
  return { at, cost };
});
const cheapest = (cost: number[][]) => {
  const d = cost.map((_, i) => (i ? Infinity : 0));
  for (let k = 0; k < cost.length; k++) for (let i = 0; i < cost.length; i++) for (let j = 0; j < cost.length; j++) if (cost[i][j]) d[j] = Math.min(d[j], d[i] + cost[i][j]);
  return d[cost.length - 1];
};
const relay: Duel = {
  id: "relay",
  title: "Satellite relay",
  aim: "Pass the message on for the lowest total cost.",
  boast: (o) => `message crossed the sky for ${o.rows[0].text}`,
  fn: "relay",
  task: [
    "Write relay(cost, start, goal). Return the list of satellites the message passes, from start to goal.",
    `cost[i][j] is the price of sending from satellite i to satellite j. 0 means that they cannot hear each other. There are ${SATELLITES} satellites, numbered from 0.`,
    "These costs are made up for the challenge: further apart is dearer, and some links are noisier.",
  ],
  starter: `def relay(cost, start, goal):
    # Passes every satellite in turn. It arrives, but it is dear.
    path = []
    for i in range(start, goal + 1):
        path.append(i)
    return path
`,
  cases: (seed) => [{ args: [sky(seed).cost, 0, SATELLITES - 1] }],
  pack: (_seed, played) => (played[0]?.error || !Array.isArray(played[0]?.result) ? null : (played[0].result as unknown[]).slice(0, 200)),
  judge: (seed, packed) => {
    if (packed === null) return fail("The code gave back no list of satellites.");
    const path = list(packed, 200).map(real);
    const { cost } = sky(seed);
    if (path[0] !== 0 || path[path.length - 1] !== SATELLITES - 1) return fail(`The path must begin at satellite 0 and end at satellite ${SATELLITES - 1}.`);
    let total = 0;
    for (let i = 1; i < path.length; i++) {
      const price = cost[path[i - 1]]?.[path[i]];
      if (!price) return fail(`Satellites ${path[i - 1]} and ${path[i]} cannot hear each other.`);
      total += price;
    }
    return {
      ok: true,
      rows: [
        { name: "Total cost", value: total, text: `a cost of ${n(total)}`, better: "low" },
        { name: "Links used", value: path.length - 1, text: n(path.length - 1), better: null },
      ],
    };
  },
  best: (seed) => `a cost of ${n(cheapest(sky(seed).cost))}`,
};

// ---------------------------------------------------------------- cargo
export const hold = memo((seed) => {
  const r = random(seed);
  const boxes = Array.from({ length: 14 }, () => ({ mass: between(r, 8, 70), volume: between(r, 5, 60) }));
  const sum = (k: "mass" | "volume") => boxes.reduce((s, b) => s + b[k], 0);
  return { boxes, maxMass: Math.round(sum("mass") * 0.5), maxVolume: Math.round(sum("volume") * 0.42) };
});
export const mostCargo = memo((seed) => {
  const { boxes, maxMass, maxVolume } = hold(seed);
  let best = 0;
  for (let set = 0; set < 1 << boxes.length; set++) {
    let mass = 0;
    let volume = 0;
    for (let i = 0; i < boxes.length; i++)
      if (set & (1 << i)) {
        mass += boxes[i].mass;
        volume += boxes[i].volume;
      }
    if (mass <= maxMass && volume <= maxVolume && mass > best) best = mass;
  }
  return best;
});
const cargo: Duel = {
  id: "cargo",
  title: "Cargo flight",
  aim: "Carry the most mass that fits the limits.",
  boast: (o) => `cargo flight took off with ${o.rows[0].text}`,
  fn: "load",
  task: [
    "Write load(mass, volume, max_mass, max_volume). Return the list of the boxes to take, numbered from 0.",
    "Box i has mass[i] kilograms and fills volume[i] litres. Both limits must hold, and every box can be taken once.",
  ],
  starter: `def load(mass, volume, max_mass, max_volume):
    # Takes each box in turn if it still fits.
    chosen = []
    m = 0
    v = 0
    for i in range(len(mass)):
        if m + mass[i] <= max_mass and v + volume[i] <= max_volume:
            chosen.append(i)
            m = m + mass[i]
            v = v + volume[i]
    return chosen
`,
  cases: (seed) => {
    const { boxes, maxMass, maxVolume } = hold(seed);
    return [{ args: [boxes.map((b) => b.mass), boxes.map((b) => b.volume), maxMass, maxVolume] }];
  },
  pack: (_seed, played) => (played[0]?.error || !Array.isArray(played[0]?.result) ? null : (played[0].result as unknown[]).slice(0, 50)),
  judge: (seed, packed) => {
    if (packed === null) return fail("The code gave back no list of boxes.");
    const chosen = list(packed, 50).map(real);
    if (!chosen.length) return fail("The hold is empty.");
    const { boxes, maxMass, maxVolume } = hold(seed);
    if (new Set(chosen).size !== chosen.length) return fail("A box was taken twice.");
    if (chosen.some((i) => !boxes[i])) return fail("There is no box with that number.");
    const mass = chosen.reduce((s, i) => s + boxes[i].mass, 0);
    const volume = chosen.reduce((s, i) => s + boxes[i].volume, 0);
    if (mass > maxMass) return fail(`Too heavy: ${n(mass)} kg, and the limit is ${n(maxMass)} kg.`);
    if (volume > maxVolume) return fail(`Too big: ${n(volume)} litres, and the limit is ${n(maxVolume)} litres.`);
    return {
      ok: true,
      rows: [
        { name: "Payload", value: mass, text: `${n(mass)} kg`, better: "high" },
        { name: "Volume filled", value: volume, text: `${n(volume)} of ${n(maxVolume)} litres`, better: null },
        { name: "Boxes", value: chosen.length, text: n(chosen.length), better: null },
      ],
    };
  },
  best: (seed) => `${n(mostCargo(seed))} kg`,
};

export const DUELS: Duel[] = [rover, escape, brake, shot, relay, cargo];
export const duelOf = (id: unknown): Duel | null => DUELS.find((d) => d.id === id) ?? null;

/** Never throws: a solution from a damaged link is a solution that does not count. */
export function judge(duel: Duel, seed: number, packed: unknown): Outcome {
  try {
    return duel.judge(seed, packed);
  } catch {
    return fail("This solution cannot be read.");
  }
}
/** Below 0: the first is better. 0: the same. */
export function compare(a: Row, b: Row): number {
  if (!a.better || a.better !== b.better || Math.abs(a.value - b.value) < 1e-9) return 0;
  return (a.better === "low" ? a.value - b.value : b.value - a.value) < 0 ? -1 : 1;
}
