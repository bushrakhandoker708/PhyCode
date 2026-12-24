import type { Problem, TestCase } from "./catalog.ts";

/**
 * Follow-up challenges for the Mistake Laboratory: a new situation on the same idea as a problem the learner once got wrong.
 * They are off the list of ten, have their own hidden tests, and keep their hints closed until the first try.
 */

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const REACTION = 0.7;

export function maxSafeSpeed(D: number, a: number): number {
  return a * (-REACTION + Math.sqrt(REACTION * REACTION + (2 * D) / a));
}

export function smallestSpeeds(m: number, speeds: number[], energies: number[]): number[] {
  return energies.map((E) => {
    let lo = 0;
    let hi = speeds.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (0.5 * m * speeds[mid] * speeds[mid] >= E) hi = mid;
      else lo = mid + 1;
    }
    return lo < speeds.length ? speeds[lo] : -1;
  });
}

/** Large sorted speeds and many energies: checking every speed for every energy is too slow in the browser's Python. */
function bigCase(seed: number, n: number, q: number): TestCase {
  const r = rng(seed);
  const speeds: number[] = [];
  let s = 0;
  for (let i = 0; i < n; i++) speeds.push((s += 0.01 + Math.round(r() * 100) / 1000));
  const m = 1 + Math.round(r() * 50);
  const top = 0.5 * m * s * s;
  const energies = Array.from({ length: q }, () => Math.round(r() * top * 1.1 * 100) / 100);
  return { args: [m, speeds.map((x) => Math.round(x * 1000) / 1000), energies] };
}

export const FOLLOWUPS: Problem[] = [
  {
    id: "sprint-energy",
    followUpOf: ["kinetic-energy"],
    title: "Follow-up: the energy of a sprinter",
    situation: "A sprinter crosses the line. How much energy of motion did their average pace carry?",
    difficulty: "Easy",
    idea: "Formula",
    statement: [
      "A sprinter of mass m kilograms runs 100 metres in t seconds. Their average speed is 100 / t metres per second.",
      "Return the kinetic energy at that average speed, in joules.",
    ],
    fn: "sprint_energy",
    signature: "sprint_energy(m, t)",
    starter: "def sprint_energy(m, t):\n    # m in kg, t in seconds for 100 m. Return joules.\n    return 0\n",
    examples: [
      { args: [80, 10], out: "4000.0", why: "Average speed 100 / 10 = 10 m/s, so ½ × 80 × 10² = 4,000 J." },
      { args: [60, 12.5], out: "1920.0", why: "100 / 12.5 = 8 m/s, so ½ × 60 × 8² = 1,920 J." },
    ],
    limits: ["30 ≤ m ≤ 150", "9 ≤ t ≤ 30", "Answers within 0.0001% are accepted."],
    tests: [{ args: [70, 9.58] }, { args: [50, 20] }, { args: [100, 11] }, { args: [45, 30] }, { args: [150, 9] }],
    expected: ({ args: [m, t] }) => 0.5 * (m as number) * (100 / (t as number)) ** 2,
    hint: "Work out the speed first, then use the same energy formula as before.",
    more: ["speed = 100 / t, then 0.5 * m * speed * speed."],
    physics: "Kinetic energy ½·m·v², with the speed found from a distance and a time.",
    solution: "def sprint_energy(m, t):\n    v = 100 / t\n    return 0.5 * m * v * v\n",
    unlisted: true,
  },
  {
    id: "safe-speed",
    followUpOf: ["latest-brake", "braking-distance"],
    title: "Follow-up: the fastest safe speed",
    situation: "A school sign is 40 metres ahead of a hidden crossing. What is the fastest a car may drive and still stop in time?",
    difficulty: "Easy",
    idea: "Conditions",
    statement: [
      "A driver sees danger D metres ahead. For the reaction time of 0.7 s the car keeps its speed, then it slows at a steady a m/s².",
      "Return the highest speed v, in m/s, at which the car still stops within D metres.",
    ],
    fn: "max_safe_speed",
    signature: "max_safe_speed(D, a)",
    starter: "def max_safe_speed(D, a):\n    # D in metres, a in m/s². Reaction time 0.7 s.\n    return 0\n",
    examples: [
      { args: [60, 8], out: "25.886", why: "At 25.886 m/s the car covers 18.1 m while reacting and 41.9 m braking: 60 m in all." },
      { args: [10, 5], out: "7.095", why: "7.095 × 0.7 + 7.095² / 10 = 10 m." },
    ],
    limits: ["1 ≤ D ≤ 500", "1 ≤ a ≤ 12", "Answers within 0.01% are accepted."],
    tests: [{ args: [40, 7] }, { args: [1, 1] }, { args: [500, 12] }, { args: [100, 3] }, { args: [25, 9.5] }],
    expected: ({ args: [D, a] }) => maxSafeSpeed(D as number, a as number),
    tolerance: 1e-4,
    hint: "The stopping distance is v × 0.7 + v² / (2a). Set it equal to D and solve for v, or search for v.",
    more: ["It is a quadratic in v: v² / (2a) + 0.7·v − D = 0. Take the positive root."],
    physics: "Reaction distance plus braking distance, solved the other way round: from the distance to the speed.",
    solution: "import math\n\ndef max_safe_speed(D, a):\n    return a * (-0.7 + math.sqrt(0.49 + 2 * D / a))\n",
    world: undefined,
    unlisted: true,
  },
  {
    id: "smallest-speeds",
    followUpOf: ["escape-from-earth", "clear-the-wall"],
    title: "Follow-up: the smallest speed that is enough",
    situation: "A test track offers a sorted list of speeds. For each energy target, which is the slowest speed that reaches it?",
    difficulty: "Medium",
    idea: "Binary search",
    statement: [
      "A body of mass m kg can be run at any speed in the list speeds, which is sorted from slowest to fastest.",
      "For each target in energies, return the smallest speed s with ½·m·s² at least that target, or -1 if no speed is enough. Return the answers as a list, in the order of the targets.",
      "The hidden tests have thousands of speeds and targets, so checking every speed for every target is too slow.",
    ],
    fn: "smallest_speeds",
    signature: "smallest_speeds(m, speeds, energies)",
    starter: "def smallest_speeds(m, speeds, energies):\n    answers = []\n    return answers\n",
    examples: [
      { args: [2, [1, 2, 3, 4], [1, 4, 10, 20]], out: "[1, 2, 4, -1]", why: "With m = 2 the energy is s². 1 needs s = 1, 4 needs 2, 10 needs 4 (16 ≥ 10), and 20 is more than 4² = 16." },
      { args: [10, [0.5, 1.5, 2.5], [0, 11.25]], out: "[0.5, 1.5]", why: "A target of 0 is met by the slowest speed. ½ × 10 × 1.5² = 11.25 exactly." },
    ],
    limits: ["1 ≤ m ≤ 51", "Up to 4,000 speeds and 4,000 targets", "Each answer within 0.0001% is accepted."],
    tests: [{ args: [3, [2], [6, 6.01]] }, { args: [1, [1, 2, 3], []] }, bigCase(7, 4000, 4000), bigCase(11, 4000, 4000)],
    expected: ({ args: [m, speeds, energies] }) => smallestSpeeds(m as number, speeds as number[], energies as number[]),
    hint: "More speed always means more energy, so the speeds that are enough form one block at the end of the list. Find where it starts by halving.",
    more: ["Keep lo and hi as list positions. If speeds[mid] is enough, the answer is at mid or before it; otherwise it is after mid."],
    physics: "Energy grows with speed, so the question has a yes/no boundary: the same reason binary search found the escape speed.",
    algorithm: "Binary search for each target over the sorted speeds.",
    complexity: "O(q log n) for q targets and n speeds, instead of O(q·n).",
    solution:
      "def smallest_speeds(m, speeds, energies):\n    answers = []\n    for e in energies:\n        lo = 0\n        hi = len(speeds)\n        while lo < hi:\n            mid = (lo + hi) // 2\n            s = speeds[mid]\n            if 0.5 * m * s * s >= e:\n                hi = mid\n            else:\n                lo = mid + 1\n        if lo < len(speeds):\n            answers.append(speeds[lo])\n        else:\n            answers.append(-1)\n    return answers\n",
    unlisted: true,
  },
];

/** The follow-up for a problem the learner once got wrong, if there is one. */
export const followUpFor = (id: string) => FOLLOWUPS.find((f) => f.followUpOf?.includes(id));
