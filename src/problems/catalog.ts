/**
 * PhyCode's problems: coding problems taken from physics, in the style of a coding-challenge site.
 * Each one is one function. Its examples and hidden tests are checked against a reference written here, and
 * tests/problems.mjs runs a Python solution for every problem against the same tests, so the reference is checked too.
 * Nothing here is generated at run time, and no problem has points, ranks or streaks.
 */

export type Difficulty = "Easy" | "Medium" | "Hard";
export type Value = number | number[];
export type Arg = number | number[] | number[][];

export interface TestCase {
  args: Arg[];
  /** For a search that calls floats(rho): the hidden density of the object, in kg/m³. */
  object?: number;
}

export interface Problem {
  id: string;
  title: string;
  /** One line: the real situation. */
  situation: string;
  difficulty: Difficulty;
  /** The algorithmic idea, in plain words. */
  idea: string;
  /** A longer statement, in short paragraphs. */
  statement: string[];
  /** Python function name and signature as shown. */
  fn: string;
  signature: string;
  starter: string;
  examples: { args: TestCase["args"]; object?: number; out: string; why: string }[];
  limits: string[];
  /** Hidden tests. The examples are run first, then these. */
  tests: TestCase[];
  /** The correct answer for a test. */
  expected: (test: TestCase) => Value;
  /** Whether an answer is right. Default: within tolerance of expected. */
  check?: (got: Value, test: TestCase) => boolean;
  tolerance?: number;
  /** A written hint, by hand. Phi Diagnose is not used outside the escape mission, because it was trained only there. */
  hint: string;
  /** Further hints, each one giving away a little more. */
  more?: string[];
  /** The physics idea, the algorithm and its cost, in plain words. */
  physics?: string;
  algorithm?: string;
  complexity?: string;
  /** Edge cases worth thinking about before submitting. */
  edges?: string[];
  /** Off the main list of ten; the page still opens, so no link or saved draft breaks. */
  unlisted?: boolean;
  /** A Python solution, run by tests/problems.mjs against every test. Never shown in the page. */
  solution: string;
  /** Problems that are steps of a mission are solved there. */
  mission?: { href: string; label: string };
  /** The 3D world that can play a test case, when one exists. */
  world?: string;
  /** The Laboratory experiment for the same physics, at /experiment/<lab>. */
  lab?: string;
  /** A follow-up challenge of the Mistake Laboratory: the problems whose idea it revisits. */
  followUpOf?: string[];
}

import { ALGORITHMS } from "./algorithms.ts";
import { FOLLOWUPS } from "./followups.ts";
import { NATURE } from "./nature.ts";

const G = 9.81;
const REACTION = 0.7;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Nearly equal, with a relative tolerance for large numbers. */
export const near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

function minWallSpeed(d: number, h: number, degrees: number): number {
  const t = rad(degrees);
  const rise = d * Math.tan(t) - h;
  if (rise <= 0) return -1;
  return Math.sqrt((G * d * d) / (2 * Math.cos(t) ** 2 * rise));
}

function latestBrake(v: number, D: number, a: number): number {
  const t = (D - (v * v) / (2 * a)) / v - REACTION;
  return t < 0 ? -1 : t;
}

/** Elastic collisions of balls on a line, one event at a time, until no pair approaches. */
export function finalSpeeds(x: number[], v: number[], m: number[]): number[] {
  const pos = [...x];
  const vel = [...v];
  for (let guard = 0; guard < 100000; guard++) {
    let first = -1;
    let when = Infinity;
    for (let i = 0; i + 1 < pos.length; i++) {
      if (vel[i] <= vel[i + 1]) continue;
      const t = (pos[i + 1] - pos[i]) / (vel[i] - vel[i + 1]);
      if (t < when) (when = t), (first = i);
    }
    if (first < 0) return vel;
    for (let i = 0; i < pos.length; i++) pos[i] += vel[i] * when;
    const [a, b] = [first, first + 1];
    const [u1, u2] = [vel[a], vel[b]];
    vel[a] = ((m[a] - m[b]) * u1 + 2 * m[b] * u2) / (m[a] + m[b]);
    vel[b] = ((m[b] - m[a]) * u2 + 2 * m[a] * u1) / (m[a] + m[b]);
    pos[b] = pos[a];
  }
  return vel;
}

function closestSeeds(n: number, degrees: number): number {
  const turn = rad(degrees);
  const p = Array.from({ length: n }, (_, k) => [Math.sqrt(k + 1) * Math.cos((k + 1) * turn), Math.sqrt(k + 1) * Math.sin((k + 1) * turn)]);
  let best = Infinity;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) best = Math.min(best, Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]));
  return best;
}

const BASE: Problem[] = [
  {
    id: "kinetic-energy",
    lab: "kinetic-energy",
    title: "Energy of a moving car",
    situation: "How much energy must the brakes of a moving car turn into heat?",
    difficulty: "Easy",
    idea: "Formula",
    statement: ["A body of mass m kilograms moving at v metres per second has kinetic energy ½·m·v², in joules.", "Return the kinetic energy. The speed can be negative when the body moves backwards."],
    fn: "kinetic_energy",
    signature: "kinetic_energy(m, v)",
    starter: "def kinetic_energy(m, v):\n    # m in kg, v in m/s. Return the energy in joules.\n    return 0\n",
    examples: [
      { args: [1200, 25], out: "375000.0", why: "½ × 1200 × 25² = 375,000 J." },
      { args: [2, -3], out: "9.0", why: "Backwards still carries energy: ½ × 2 × 9." },
    ],
    limits: ["0 < m ≤ 100,000", "−100 ≤ v ≤ 100", "Answers within 0.0001% are accepted."],
    tests: [{ args: [1, 0] }, { args: [0.5, 10] }, { args: [70, 9.5] }, { args: [1500, -30] }, { args: [100000, 100] }],
    expected: ({ args: [m, v] }) => 0.5 * (m as number) * (v as number) ** 2,
    hint: "Square the speed first, then multiply by the mass and by one half. In Python, v ** 2 squares v.",
    solution: "def kinetic_energy(m, v):\n    return 0.5 * m * v * v\n",
    world: "kinetic-energy",
  },
  {
    id: "braking-distance",
    title: "Braking distance",
    situation: "How far does a car slide after the driver brakes hard?",
    difficulty: "Easy",
    idea: "Formula",
    statement: [
      "Friction slows a braking car at μ·g, where μ is the friction coefficient between tyre and road and g = 9.81 m/s².",
      "Starting at speed v and slowing at a steady rate a, a car stops after v² / (2a) metres. Return that distance.",
    ],
    fn: "braking_distance",
    signature: "braking_distance(v, mu)",
    starter: "def braking_distance(v, mu):\n    g = 9.81\n    # v in m/s, mu has no unit. Return the distance in metres.\n    return 0\n",
    examples: [
      { args: [20, 0.7], out: "29.12…", why: "a = 0.7 × 9.81 = 6.867 m/s², and 20² / (2 × 6.867) ≈ 29.12 m." },
      { args: [20, 0.35], out: "58.25…", why: "A wet road halves μ, which doubles the distance." },
    ],
    limits: ["0 ≤ v ≤ 70", "0.05 ≤ mu ≤ 1.2", "Answers within 0.0001% are accepted."],
    tests: [{ args: [0, 0.5] }, { args: [13.9, 0.8] }, { args: [30, 0.1] }, { args: [70, 1.2] }, { args: [5, 0.05] }],
    expected: ({ args: [v, mu] }) => (v as number) ** 2 / (2 * (mu as number) * G),
    hint: "First find the slowing rate a = mu × g. Then the distance is v × v / (2 × a). Brackets matter: divide by the whole of 2 × a.",
    solution: "def braking_distance(v, mu):\n    a = mu * 9.81\n    return v * v / (2 * a)\n",
  },
  {
    id: "fall-time",
    title: "How long does it fall?",
    situation: "A stone is dropped from a bridge. When does it hit the water?",
    difficulty: "Easy",
    idea: "Formula",
    statement: ["Dropped from rest, a body falls h = ½·g·t² metres in t seconds, with g = 9.81 m/s² and no air.", "Return the time it takes to fall h metres."],
    fn: "fall_time",
    signature: "fall_time(h)",
    starter: "import math\n\ndef fall_time(h):\n    g = 9.81\n    # h in metres. Return the time in seconds.\n    return 0\n",
    examples: [
      { args: [20], out: "2.019…", why: "t = √(2 × 20 / 9.81) ≈ 2.02 s." },
      { args: [80], out: "4.038…", why: "Four times the height takes only twice the time." },
    ],
    limits: ["0 ≤ h ≤ 10,000", "math.sqrt is available.", "Answers within 0.0001% are accepted."],
    tests: [{ args: [0] }, { args: [1] }, { args: [45] }, { args: [828] }, { args: [10000] }],
    expected: ({ args: [h] }) => Math.sqrt((2 * (h as number)) / G),
    hint: "Turn h = ½ g t² around: t² = 2h / g, so t = math.sqrt(2 * h / g).",
    solution: "import math\n\ndef fall_time(h):\n    return math.sqrt(2 * h / 9.81)\n",
  },
  {
    id: "escape-from-earth",
    title: "Escape from Earth",
    situation: "What is the slowest launch that never falls back?",
    difficulty: "Medium",
    idea: "Binary search",
    statement: ["The flagship mission. Launch rockets, learn why the rocket's mass does not matter, then write a search that finds the escape speed in as few simulations as you can."],
    fn: "minimum_escape_velocity",
    signature: "minimum_escape_velocity(low, high, epsilon)",
    starter: "",
    examples: [],
    limits: [],
    tests: [],
    expected: () => 0,
    hint: "",
    solution: "",
    mission: { href: "/mission/escape-from-earth", label: "Open the mission" },
    world: "escape",
  },
  {
    id: "planet-with-air",
    title: "A planet with air",
    situation: "On a planet with thick air there is no formula for the escape speed. Find it anyway.",
    difficulty: "Medium",
    idea: "Binary search",
    statement: ["The last step of Escape from Earth: the same search, alone, on a planet where drag slows the rocket."],
    fn: "vela_escape_velocity",
    signature: "vela_escape_velocity(low, high, epsilon)",
    starter: "",
    examples: [],
    limits: [],
    tests: [],
    expected: () => 0,
    hint: "",
    solution: "",
    mission: { href: "/mission/escape-from-earth", label: "Unlocks at the end of the mission" },
  },
  {
    id: "floating-fluid",
    title: "The lightest fluid that floats it",
    situation: "A sealed sample of unknown material: in which fluids does it float?",
    difficulty: "Medium",
    idea: "Binary search",
    statement: [
      "You can drop the sample into a fluid of any density rho (kg/m³) and see if it floats: floats(rho) returns True or False. Denser fluids hold it up better, so once it floats, it floats in every denser fluid too.",
      "Return the lightest fluid density in which it floats, to within epsilon. Each call of floats() is one experiment: use as few as you can.",
    ],
    fn: "lightest_fluid",
    signature: "lightest_fluid(low, high, epsilon)",
    starter: "def lightest_fluid(low, high, epsilon):\n    # floats(rho) is True when the sample floats in a fluid of density rho.\n    # It does not float at low. It floats at high.\n\n    return high\n",
    examples: [
      { args: [500, 2000, 1], object: 917, out: "a density from 917 to 918", why: "Ice is 917 kg/m³. Your answer must float, and be at most 1 above the true value." },
      { args: [100, 15000, 0.5], object: 7870, out: "a density from 7870 to 7870.5", why: "Iron floats only in a fluid at least as dense as itself, such as mercury." },
    ],
    limits: ["floats(answer) must be True.", "answer − true density ≤ epsilon.", "At most 60 experiments per test. A good search needs about log₂((high − low) / epsilon)."],
    tests: [
      { args: [0, 3000, 0.01], object: 1000 },
      { args: [200, 1200, 0.001], object: 680 },
      { args: [1000, 22000, 0.1], object: 19300 },
      { args: [10, 100, 0.0001], object: 10.5 },
      { args: [500, 3000, 1], object: 2699.5 },
    ],
    expected: (t) => t.object!,
    check: (got, t) => typeof got === "number" && got >= t.object! && got - t.object! <= (t.args[2] as number) + 1e-9,
    hint: "Keep low (sinks) and high (floats). Test mid = (low + high) / 2: if it floats, the answer is mid or lower, so high = mid. Otherwise low = mid. Stop when high − low ≤ epsilon and return high, the end that floats.",
    solution:
      "def lightest_fluid(low, high, epsilon):\n    while high - low > epsilon:\n        mid = (low + high) / 2\n        if floats(mid):\n            high = mid\n        else:\n            low = mid\n    return high\n",
    lab: "buoyancy",
  },
  {
    id: "clear-the-wall",
    lab: "projectile",
    title: "Clear the wall",
    situation: "A ball is kicked at a fixed angle. What is the slowest kick that gets it over the wall?",
    difficulty: "Medium",
    idea: "Binary search or algebra",
    statement: [
      "A ball is kicked from the ground at an angle of `degrees` above the horizontal. A wall of height h metres stands d metres away. There is no air, and g = 9.81 m/s².",
      "At distance d the ball is at height d·tan(θ) − g·d² / (2·v²·cos²θ). Return the slowest speed v (m/s) at which that height is at least h. If no speed is enough, because the wall is above the ball's line of flight, return -1.",
      "You can solve the inequality, or search: a faster kick is always higher at the wall.",
    ],
    fn: "min_speed",
    signature: "min_speed(d, h, degrees)",
    starter: "import math\n\ndef min_speed(d, h, degrees):\n    g = 9.81\n    angle = math.radians(degrees)\n    # Return the slowest speed that clears the wall, or -1.\n    return -1\n",
    examples: [
      { args: [20, 3, 45], out: "15.19…", why: "At 15.19 m/s the ball is exactly 3 m high when it reaches the wall." },
      { args: [10, 12, 45], out: "-1", why: "A 45° line reaches only 10 m high at 10 m. No speed lifts it to 12 m." },
    ],
    limits: ["1 ≤ d ≤ 200", "0 ≤ h ≤ 100", "5 ≤ degrees ≤ 85", "Answers within 0.001 m/s are accepted."],
    tests: [{ args: [30, 2, 30] }, { args: [5, 0, 60] }, { args: [100, 10, 45] }, { args: [12, 20, 60] }, { args: [50, 49.9, 45] }, { args: [8, 9, 45] }],
    expected: ({ args: [d, h, deg] }) => minWallSpeed(d as number, h as number, deg as number),
    tolerance: 0.001,
    check: (got, t) => {
      const want = minWallSpeed(...(t.args as [number, number, number]));
      return typeof got === "number" && (want < 0 ? got === -1 : Math.abs(got - want) <= 0.001);
    },
    hint: "First check whether the wall is below the line of flight: d × tan(angle) must be more than h, or return -1. Then either solve for v, or binary search on v with the height formula, moving low up when the ball is too low.",
    solution:
      "import math\n\ndef min_speed(d, h, degrees):\n    g = 9.81\n    a = math.radians(degrees)\n    rise = d * math.tan(a) - h\n    if rise <= 0:\n        return -1\n    return math.sqrt(g * d * d / (2 * math.cos(a) ** 2 * rise))\n",
  },
  {
    id: "latest-brake",
    lab: "second-law",
    title: "Emergency braking: the last safe moment",
    situation: "A barrier blocks the road ahead. How long can the driver wait before braking?",
    difficulty: "Easy",
    idea: "Conditions",
    physics: "Uniform motion during the reaction time, then steady deceleration: stopping distance v² / (2a).",
    algorithm: "Add the distances, solve for the wait, and handle the case where even braking now is too late.",
    complexity: "O(1): a formula and one condition. A search over the wait time also works, in O(log(1/ε)).",
    statement: [
      "A car moves at v m/s towards an obstacle D metres ahead. When the driver decides to brake, the brakes start 0.7 s later (the reaction time), then slow the car at a steady a m/s².",
      "Return the latest moment, in seconds from now, at which the driver can decide and still stop at or before the obstacle. If even deciding now is too late, return -1.",
    ],
    fn: "latest_brake",
    signature: "latest_brake(v, D, a)",
    starter: "def latest_brake(v, D, a):\n    reaction = 0.7\n    # Return the latest time to decide, in seconds, or -1.\n    return -1\n",
    examples: [
      { args: [20, 60, 8], out: "1.05", why: "Deciding at 1.05 s, the car covers 20 × (1.05 + 0.7) = 35 m before the brakes work, then 20² / (2 × 8) = 25 m braking: 60 m in all." },
      { args: [30, 50, 8], out: "-1", why: "Braking from 30 m/s alone needs 56.25 m, more than 50." },
    ],
    limits: ["1 ≤ v ≤ 60", "1 ≤ D ≤ 1000", "1 ≤ a ≤ 12", "Answers within 0.001 s are accepted."],
    tests: [{ args: [13.9, 40, 7] }, { args: [10, 7, 9] }, { args: [27.8, 150, 6] }, { args: [5, 100, 1] }, { args: [60, 400, 10] }, { args: [20, 39, 8] }],
    expected: ({ args: [v, D, a] }) => latestBrake(v as number, D as number, a as number),
    check: (got, t) => {
      const want = latestBrake(...(t.args as [number, number, number]));
      return typeof got === "number" && (want < 0 ? got === -1 : Math.abs(got - want) <= 0.001);
    },
    world: "latest-brake",
    hint: "Before braking, the car moves at v for (wait + 0.7) seconds. Braking then takes v × v / (2 × a) metres. The total must be at most D. Solve for the wait, or search for it.",
    solution:
      "def latest_brake(v, D, a):\n    t = (D - v * v / (2 * a)) / v - 0.7\n    if t < 0:\n        return -1\n    return t\n",
  },
  {
    id: "closest-seeds",
    title: "The tightest spot in a sunflower",
    situation: "Why do sunflowers turn by 137.5° between seeds? Measure how crowded each angle makes them.",
    difficulty: "Medium",
    idea: "Nested loops",
    statement: [
      "In a simple model of a sunflower (Vogel, 1979), seed i sits at angle i × degrees and at distance √i from the centre, for i = 1 to n.",
      "Return the smallest distance between any two seeds. A larger answer means the seeds are packed more evenly. Try the golden angle, 137.507764°, against its neighbours.",
    ],
    fn: "closest_gap",
    signature: "closest_gap(n, degrees)",
    starter: "import math\n\ndef closest_gap(n, degrees):\n    turn = math.radians(degrees)\n    # Seed i, for i from 1 to n: angle i * turn, distance math.sqrt(i).\n    return 0\n",
    examples: [
      { args: [2, 90], out: "1.732…", why: "Seed 1 at (1, 0) and seed 2 at (0, 1.414): √3 apart." },
      { args: [100, 137.507764], out: "1.6019…", why: "The golden angle. At 90° the same 100 seeds come within 0.202 of each other." },
    ],
    limits: ["2 ≤ n ≤ 200", "0 < degrees < 360", "Answers within 0.0001% are accepted."],
    tests: [{ args: [100, 137] }, { args: [200, 135] }, { args: [50, 180] }, { args: [150, 99.5] }, { args: [30, 222.492236] }, { args: [200, 137.507764] }],
    expected: ({ args: [n, deg] }) => closestSeeds(n as number, deg as number),
    hint: "Make the list of points first, for i from 1 to n. Then compare every pair i < j with two loops and keep the smallest math.hypot(x1 − x2, y1 − y2).",
    solution:
      "import math\n\ndef closest_gap(n, degrees):\n    t = math.radians(degrees)\n    pts = []\n    for i in range(1, n + 1):\n        r = math.sqrt(i)\n        pts.append((r * math.cos(i * t), r * math.sin(i * t)))\n    best = 1e18\n    for i in range(n):\n        for j in range(i + 1, n):\n            best = min(best, math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]))\n    return best\n",
  },
  {
    id: "billiard-line",
    lab: "momentum",
    title: "Billiard balls in a line",
    situation: "Balls roll along a rail and bounce off each other. How fast is each one going at the end?",
    difficulty: "Hard",
    idea: "Event simulation",
    statement: [
      "Balls sit on a straight rail at positions x (in order, left to right), with velocities v (m/s, positive is right) and masses m (kg). No friction, and every collision is perfectly elastic.",
      "When two balls of masses m1, m2 and velocities u1, u2 collide, they leave with v1 = ((m1 − m2)·u1 + 2·m2·u2) / (m1 + m2) and v2 = ((m2 − m1)·u2 + 2·m1·u1) / (m1 + m2).",
      "Return the list of final velocities, in the same order, once no two balls will ever meet again. Collisions happen one at a time: find the next one, move every ball to that moment, apply it, repeat.",
    ],
    fn: "final_speeds",
    signature: "final_speeds(x, v, m)",
    starter: "def final_speeds(x, v, m):\n    x = list(x)\n    v = list(v)\n    # Find the next collision between neighbours, move everyone, collide, repeat.\n    return v\n",
    examples: [
      { args: [[0, 1], [1, 0], [1, 1]], out: "[0.0, 1.0]", why: "Equal masses swap velocities, like a Newton's cradle." },
      { args: [[0, 2, 5], [2, 0, -1], [1, 3, 1]], out: "[-1.0, 0.0, 2.0]", why: "The heavy middle ball is hit from both sides, more than once. Only the final velocities count." },
    ],
    limits: ["2 ≤ len(x) ≤ 8", "Positions are different and in order.", "Answers within 0.000001 are accepted for each ball."],
    tests: [
      { args: [[0, 3], [2, -1], [2, 1]] },
      { args: [[0, 1, 2], [1, 0, 0], [1, 1, 1]] },
      { args: [[0, 4, 7, 11], [3, 0, -1, -2], [1, 2, 1, 3]] },
      { args: [[0, 1], [0, 1], [1, 1]] },
      { args: [[0, 2.5, 6, 6.5, 10], [1.5, -0.5, 0.25, 0, -2], [3, 1, 2, 1, 5]] },
    ],
    expected: ({ args: [x, v, m] }) => finalSpeeds(x as number[], v as number[], m as number[]),
    check: (got, t) => {
      const want = finalSpeeds(...(t.args as [number[], number[], number[]]));
      return Array.isArray(got) && got.length === want.length && got.every((g, i) => near(g, want[i]));
    },
    hint: "Only neighbours can meet next. For each pair i, i+1 with v[i] > v[i+1], the time to meet is (x[i+1] − x[i]) / (v[i] − v[i+1]). Take the smallest, move every ball by v × t, apply the formula to that pair, and loop until no pair approaches.",
    solution:
      "def final_speeds(x, v, m):\n    x = list(x)\n    v = list(v)\n    n = len(x)\n    while True:\n        first = -1\n        when = 1e18\n        for i in range(n - 1):\n            if v[i] > v[i + 1]:\n                t = (x[i + 1] - x[i]) / (v[i] - v[i + 1])\n                if t < when:\n                    when = t\n                    first = i\n        if first < 0:\n            return v\n        for i in range(n):\n            x[i] = x[i] + v[i] * when\n        a = first\n        b = first + 1\n        u1 = v[a]\n        u2 = v[b]\n        v[a] = ((m[a] - m[b]) * u1 + 2 * m[b] * u2) / (m[a] + m[b])\n        v[b] = ((m[b] - m[a]) * u2 + 2 * m[a] * u1) / (m[a] + m[b])\n        x[b] = x[a]\n",
  },
];

/** The ten, in the order of the progression, then the problems kept off the list. */
const ORDER = ["kinetic-energy", "latest-brake", "fastest-athlete", "rainiest-week", "escape-from-earth", "clear-the-wall", "detect-collision", "satellite-rescue", "flooded-station", "fuel-planning", "billiard-line"];
const ALL = [...BASE, ...ALGORITHMS, ...NATURE, ...FOLLOWUPS];
export const PROBLEMS: Problem[] = [...ORDER.map((id) => ALL.find((p) => p.id === id)!), ...ALL.filter((p) => !ORDER.includes(p.id)).map((p) => ({ ...p, unlisted: true }))];
/** The ten on the list. */
export const LISTED = PROBLEMS.filter((p) => !p.unlisted);

export const problem = (id: string) => PROBLEMS.find((p) => p.id === id);

/** Whether a returned value is right for a test. */
export function correct(p: Problem, got: Value | null | undefined, test: TestCase): boolean {
  if (got === null || got === undefined) return false;
  if (p.check) return p.check(got, test);
  const want = p.expected(test);
  if (Array.isArray(want)) return Array.isArray(got) && got.length === want.length && got.every((g, i) => near(g, want[i]));
  return typeof got === "number" && near(got, want, p.tolerance ?? 1e-6);
}

/** Shows a value the way Python would, briefly. */
export const show = (value: unknown): string =>
  value === null || value === undefined ? "None" : Array.isArray(value) ? `[${value.map((n) => show(n)).join(", ")}]` : typeof value === "number" ? (Number.isInteger(value) ? String(value) : String(Number(value.toPrecision(8)))) : String(value);
