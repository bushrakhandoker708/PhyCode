/**
 * Mission 00: grow a sunflower with code. A simplified model of phyllotaxis (Vogel, 1979):
 * seed n sits at angle n·θ and at distance c·√n from the centre, with θ the golden angle.
 * The real flower grows by a more complex process; this model reproduces its spirals, not its biology.
 */
import type { Finding } from "./escape.ts";

export const PHI = (1 + Math.sqrt(5)) / 2;
/** In radians: π(3 − √5), the same as 2π(1 − 1/φ). About 137.507764°. */
export const GOLDEN = Math.PI * (3 - Math.sqrt(5));
export const deg = (rad: number) => (rad * 180) / Math.PI;
export const rad = (degrees: number) => (degrees * Math.PI) / 180;

export type Point = [number, number];
export function seeds(n: number, c: number, angle = GOLDEN): Point[] {
  return Array.from({ length: n }, (_, i) => {
    const r = c * Math.sqrt(i);
    return [r * Math.cos(i * angle), r * Math.sin(i * angle)] as Point;
  });
}

/** The smallest distance between two seeds: how crowded the tightest spot is. */
export function closestGap(points: Point[]): number {
  let best = Infinity;
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++) best = Math.min(best, Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]));
  return best;
}

export const FN = "sunflower";
export const STARTER = `import math

def ${FN}(n, c):
    # Return a list of n points (x, y), one for each seed.
    # Seed i: angle i times the golden angle, distance c times the square root of i.
    angle = math.pi * (3 - math.sqrt(5))
    points = []

    return points
`;
export const SAMPLE = `import math

def ${FN}(n, c=4):
    angle = math.pi * (3 - math.sqrt(5))
    points = []

    for i in range(n):
        radius = c * math.sqrt(i)

        x = radius * math.cos(i * angle)
        y = radius * math.sin(i * angle)

        points.append((x, y))

    return points
`;
export const CASES = [
  { args: [12, 4] as number[], trace: true },
  { args: [300, 4] as number[] },
  { args: [500, 2.5] as number[] },
];

export const TRANSFER_FN = "closest_gap";
export const TRANSFER_STARTER = `import math

def ${TRANSFER_FN}(points):
    # points is a list of [x, y] pairs.
    # Return the smallest distance between any two different points.

    return 0
`;
/** Patterns for the new problem. The answers are computed here and shown only after a right submission. */
export const PATTERNS = [
  { name: "golden angle", angle: GOLDEN },
  { name: "137.5°", angle: rad(137.5) },
  { name: "90°", angle: rad(90) },
  { name: "120°", angle: rad(120) },
];
export const TRANSFER_CASES = PATTERNS.map(({ angle }, i) => ({ args: [seeds(i === 0 ? 150 : 120, 4, angle)] as unknown[] }));
export const TRANSFER_EXTRA = [{ args: [[[0, 0], [3, 4], [10, 0], [3, 4.5]]] as unknown[] }];

const near = (a: Point[], b: Point[], tol = 1e-6) => a.length === b.length && a.every(([x, y], i) => Math.abs(x - b[i][0]) <= tol * Math.max(1, Math.abs(b[i][0])) && Math.abs(y - b[i][1]) <= tol * Math.max(1, Math.abs(b[i][1])));

export interface SeedRun {
  results?: { args: number[]; result?: number | Point[]; error?: string; line?: number }[];
  error?: string;
  line?: number;
}

/** Checks the student's seeds and names the most likely slip, with the evidence that shows it. */
export function judgeSeeds(run: SeedRun): { passed: boolean; findings: Finding[]; drawn?: Point[] } {
  const results = run.results;
  if (!results) return { passed: false, findings: [codeError(run.error ?? "Python stopped.", run.line)] };
  const findings: Finding[] = [];
  let drawn: Point[] | undefined;
  for (const item of results) {
    if (item.error) return { passed: false, findings: [codeError(item.error, item.line)] };
    const [n, c] = item.args;
    const got = item.result;
    if (!Array.isArray(got)) return { passed: false, findings: [{ id: "not-points", kind: "code", title: "The function must return a list of points", evidence: `sunflower(${n}, ${c}) returned ${got}.`, question: "What should the function give back: one number, or one pair for every seed?", hint: "Collect each (x, y) in a list with points.append((x, y)) and return the list." }] };
    drawn ??= got;
    const want = seeds(n, c);
    if (near(got, want)) continue;
    if (got.length !== n) {
      findings.push({ id: "count", kind: "code", title: `${got.length} seeds instead of ${n}`, evidence: `sunflower(${n}, ${c}) returned ${got.length} points.`, question: "How many times does your loop run, and does each pass add one point?", hint: "for i in range(n) runs n times, for i = 0, 1, …, n − 1." });
      break;
    }
    const checks: [string, Point[], Finding][] = [
      [
        "rounded",
        seeds(n, c, rad(137.5)),
        { id: "rounded-angle", kind: "maths", title: "137.5° is close, but it is not the golden angle", evidence: `Your seeds match an angle of exactly 137.5°. The golden angle is ${deg(GOLDEN).toFixed(6)}°. After ${n} seeds the difference adds up to ${(n * (deg(GOLDEN) - 137.5)).toFixed(1)}°.`, question: "Look at the drawing at 137.5°: do you see straight spokes appear far from the centre?", hint: "Compute the angle from φ instead of typing a rounded number: math.pi * (3 - math.sqrt(5))." },
      ],
      [
        "degrees",
        seeds(n, c, 137.50776405003785),
        { id: "degrees-as-radians", kind: "maths", title: "The angle is in degrees, but cos and sin expect radians", evidence: "Your seeds match an angle of 137.5 radians, not 137.5 degrees. math.cos and math.sin read every number as radians.", question: "How many radians make a full turn?", hint: "Use math.radians(137.507764), or compute π(3 − √5) directly." },
      ],
      [
        "linear",
        want.map((_, i) => [c * i * Math.cos(i * GOLDEN), c * i * Math.sin(i * GOLDEN)] as Point),
        { id: "linear-radius", kind: "physics", title: "The distance grows with n, not with √n", evidence: "Your seeds lie on the right angles, but the distance is c·n. The outer seeds then spread far apart while the centre is crowded.", question: "If every seed needs the same space, how must the area of the disc grow with the number of seeds? And its radius?", hint: "The area grows like n, so the radius grows like √n: radius = c * math.sqrt(i)." },
      ],
      [
        "swapped",
        want.map(([x, y]) => [y, x] as Point),
        { id: "swapped", kind: "code", title: "x and y are swapped", evidence: "Each of your points is (y, x) of the expected seed, so the flower is mirrored.", question: "Which of cos and sin gives the x coordinate?", hint: "x = r·cos(angle), y = r·sin(angle)." },
      ],
      [
        "from-one",
        seeds(n + 1, c).slice(1),
        { id: "from-one", kind: "code", title: "The seeds start at 1 instead of 0", evidence: "Your first point is seed 1 of the model, not seed 0 at the centre, so every seed is one step ahead.", question: "What values of i does your loop give?", hint: "range(n) starts at 0." },
      ],
    ];
    const match = checks.find(([, pattern]) => near(got, pattern, 1e-4));
    findings.push(match ? match[2] : { id: "other", kind: "code", title: "The seeds are not where the model puts them", evidence: `For sunflower(${n}, ${c}) seed 1 should be at (${want[1]?.map((v) => v.toFixed(3)).join(", ")}), yours is at (${got[1]?.map((v) => v.toFixed(3)).join(", ")}).`, question: "Work out seed 1 by hand: what are its angle and its distance?", hint: "Seed i: radius = c·√i, x = radius·cos(i·angle), y = radius·sin(i·angle)." });
    break;
  }
  return { passed: findings.length === 0, findings, drawn };
}

function codeError(error: string, line?: number): Finding {
  const text = error.replace(/^Error: /, "").replace(/ on line \d+$/, "");
  return { id: /NameError/.test(error) ? "name" : "python-error", kind: "code", title: "Python stopped with an error", evidence: `${text}${line ? ` on line ${line}` : ""}.`, question: "What does that line do with the values it has at that moment?", hint: "Run seed 0 and seed 1 in your head first." };
}
