/**
 * The 90-second route for a first visit, on the real braking problem. Only the starting code is an example, and it is labelled:
 * the run, the replay, the line trace, the breaker and the rover are the same as for everyone. Nothing is saved to the visitor's record.
 */
export const DEMO_PROBLEM = "latest-brake";
export const DEMO_QUERY = "journey=demo";
export const DEMO_WRONG = `def latest_brake(v, D, a):
    # Example answer: it forgets the driver's 0.7 s reaction.
    t = (D - v * v / (2 * a)) / v
    if t < 0:
        return -1
    return t
`;
export const DEMO_FIXED = `def latest_brake(v, D, a):
    # The reaction time is now included.
    t = (D - v * v / (2 * a)) / v - 0.7
    if t < 0:
        return -1
    return t
`;
export const DEMO_STEPS = [
  { id: "run", label: "Run incorrect code", seconds: 10 },
  { id: "watch", label: "Watch the collision", seconds: 10 },
  { id: "inspect", label: "Step through the code", seconds: 15 },
  { id: "diagnose", label: "Read what went wrong", seconds: 15 },
  { id: "repair", label: "Repair the code", seconds: 15 },
  { id: "challenge", label: "Try to break the repair", seconds: 10 },
  { id: "rover", label: "See five searches race", seconds: 15 },
] as const;
export type DemoStep = (typeof DEMO_STEPS)[number]["id"];

/** Parts of the page tell the route what the visitor has done, without knowing about it. */
export const DEMO_EVENT = "phycode-demo";
export function demoDid(step: DemoStep) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(DEMO_EVENT, { detail: step }));
}
