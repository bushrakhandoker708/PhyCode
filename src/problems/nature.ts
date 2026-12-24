/**
 * Problems that start from an everyday question on the Learn page ("Why does it rain?").
 * The rainfall numbers are made up for practice, not measurements from a real station; the page says so.
 */
import type { Problem, TestCase } from "./catalog.ts";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** Made-up daily rainfall in whole millimetres: mostly dry days, some showers, a few downpours. */
function rainDays(days: number, seed: number): number[] {
  const r = rng(seed);
  return Array.from({ length: days }, () => {
    const x = r();
    return x < 0.55 ? 0 : x < 0.85 ? Math.floor(r() * 12) : Math.floor(12 + r() * 90);
  });
}

/** The largest total over any k days in a row, with a running sum so the 100,000-day test is quick. */
export function wettestRun(rain: number[], k: number): number {
  let sum = 0;
  for (let i = 0; i < k; i++) sum += rain[i];
  let best = sum;
  for (let i = k; i < rain.length; i++) {
    sum += rain[i] - rain[i - k];
    best = Math.max(best, sum);
  }
  return best;
}

const MONTH = [0, 0, 3, 12, 0, 0, 0, 25, 41, 8, 0, 0, 0, 0, 2, 0, 0, 30, 0, 0, 0, 0, 5, 17, 60, 22, 0, 0, 1, 0];

export const NATURE: Problem[] = [
  {
    id: "rainiest-week",
    lab: "rain",
    title: "The rainiest week",
    situation: "A rain gauge is read every morning for a month. Which seven days in a row brought the most rain?",
    difficulty: "Easy",
    idea: "Sliding window",
    physics:
      "Rain is water that evaporated, rose with warm air, condensed into cloud droplets as the air cooled, and fell once the drops grew heavy enough. A rain gauge measures how deep that water would stand on flat ground, in millimetres.",
    algorithm:
      "Keep the total of the current seven days. Moving the window one day on adds the new day and takes away the day that leaves, so each step costs the same, however long the window is.",
    complexity: "O(n) time and O(1) extra space. Adding up all k days for every window is O(n × k), too slow for the long hidden test.",
    statement: [
      "rain[i] is the rain measured on day i, in millimetres. The readings in the tests are made up for practice, not taken from a real weather station.",
      "Return the largest total rainfall over any k days in a row.",
      "One hidden test has 100,000 days with k = 50,000, so adding up every day inside each window is too slow.",
    ],
    fn: "wettest_run",
    signature: "wettest_run(rain, k)",
    starter: "def wettest_run(rain, k):\n    # rain[i]: millimetres on day i. Return the largest total over k days in a row.\n    return 0\n",
    examples: [
      { args: [[0, 5, 20, 0, 3, 40, 0], 3], out: "43", why: "Counting days from 0: days 3 to 5 bring 0 + 3 + 40 = 43 mm, and so do days 4 to 6. No three days in a row bring more." },
      { args: [MONTH, 7], out: "105", why: "A made-up month of 30 days. Days 22 to 28 bring 5 + 17 + 60 + 22 + 0 + 0 + 1 = 105 mm, the week around the 60 mm downpour." },
    ],
    limits: ["1 ≤ k ≤ len(rain) ≤ 100,000", "0 ≤ rain[i] ≤ 500, whole millimetres"],
    edges: ["k = len(rain): the whole record is one window.", "A dry month: every total is 0.", "k = 1: the wettest single day."],
    tests: [
      { args: [[0, 0, 0], 2] },
      { args: [[7], 1] },
      { args: [[4, 0, 9, 1], 4] },
      { args: [[0, 30, 0, 0, 0, 0, 0, 0, 45], 1] },
      { args: [[10, 0, 0, 0, 0, 0, 0, 0, 12], 8] },
      ...[1, 2, 3, 4].map((s) => ({ args: [rainDays(30 + s * 40, s), 7] }) as TestCase),
      { args: [rainDays(100000, 99), 50000] },
    ],
    expected: ({ args: [rain, k] }) => wettestRun(rain as number[], k as number),
    hint: "Work out the total of the first k days. Then, for each next day, add that day and subtract the day that is k places behind it, and keep the largest total you see.",
    more: ["Start best at the first window's total, not at 0, and the dry-month case still works.", "for i in range(k, len(rain)): the day that leaves the window is rain[i - k]."],
    solution:
      "def wettest_run(rain, k):\n    total = 0\n    for i in range(k):\n        total += rain[i]\n    best = total\n    for i in range(k, len(rain)):\n        total += rain[i] - rain[i - k]\n        if total > best:\n            best = total\n    return best\n",
  },
];
