/**
 * Short routes for a first visit, on real problems. Only the starting code is an example, and it is labelled:
 * the run, the replay, the line trace and the breaker are the same as for everyone. Nothing is saved to the visitor's record.
 */
export const DEMO_QUERY = "journey=demo";

const STEPS = {
  "latest-brake": [
    { id: "run", label: "Run incorrect code", seconds: 10 },
    { id: "watch", label: "Watch the collision", seconds: 10 },
    { id: "inspect", label: "Step through the code", seconds: 15 },
    { id: "diagnose", label: "Read what went wrong", seconds: 15 },
    { id: "repair", label: "Repair the code", seconds: 15 },
    { id: "challenge", label: "Try to break the repair", seconds: 10 },
    { id: "rover", label: "See five searches race", seconds: 15 },
  ],
  "kinetic-energy": [
    { id: "run", label: "Run code that passes every test", seconds: 10 },
    { id: "challenge", label: "Ask Phi to break it", seconds: 10 },
    { id: "broken", label: "See the smallest failing case", seconds: 20 },
    { id: "held", label: "Repair it and try again", seconds: 20 },
  ],
} as const;

export type DemoId = keyof typeof STEPS;
export type DemoStep = (typeof STEPS)[DemoId][number]["id"];

export const DEMOS: Record<DemoId, { title: string; wrong: string; fixed: string; steps: readonly { id: DemoStep; label: string; seconds: number }[] }> = {
  "latest-brake": {
    title: "The missing 14 metres",
    wrong: `def latest_brake(v, D, a):
    # Example answer: it forgets the driver's 0.7 s reaction.
    t = (D - v * v / (2 * a)) / v
    if t < 0:
        return -1
    return t
`,
    fixed: `def latest_brake(v, D, a):
    # The reaction time is now included.
    t = (D - v * v / (2 * a)) / v - 0.7
    if t < 0:
        return -1
    return t
`,
    steps: STEPS["latest-brake"],
  },
  "kinetic-energy": {
    title: "Break my algorithm",
    wrong: `def kinetic_energy(m, v):
    # Example answer: it passes every test, but hides a limit.
    if v > 60 and m < 1000:
        v = 60
    return 0.5 * m * v * v
`,
    fixed: `def kinetic_energy(m, v):
    # The hidden limit is gone.
    return 0.5 * m * v * v
`,
    steps: STEPS["kinetic-energy"],
  },
};

export const isDemo = (id: string): id is DemoId => id in DEMOS;

/** Kept for the tour of the braking problem, which links and tests name. */
export const DEMO_PROBLEM = "latest-brake";
export const DEMO_WRONG = DEMOS["latest-brake"].wrong;
export const DEMO_FIXED = DEMOS["latest-brake"].fixed;
export const DEMO_STEPS = DEMOS["latest-brake"].steps;

/** Parts of the page tell the route what the visitor has done, without knowing about it. */
export const DEMO_EVENT = "phycode-demo";
export function demoDid(step: DemoStep) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(DEMO_EVENT, { detail: step }));
}
