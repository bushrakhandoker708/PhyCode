/**
 * How physics, mathematics and algorithms lead into each other. Written by hand: each step says why it comes after the one before,
 * and each link is a page that exists (tests/videos.mjs checks that).
 */
export interface PathStep {
  id: string;
  kind: "Physics" | "Maths" | "Algorithm" | "Python";
  name: string;
  /** Why this follows from the step before it. For the first step: what it starts from. */
  why: string;
  href: string;
  /** The topic id in videos.json. */
  topic?: string;
  /** Problems, lessons and Phi subjects that mean the learner is at this step. */
  at: string[];
}
export interface Path {
  id: string;
  name: string;
  steps: PathStep[];
}

export const PATHS: Path[] = [
  {
    id: "braking",
    name: "From one moving car to a thousand",
    steps: [
      { id: "energy", kind: "Physics", name: "Kinetic energy", why: "A moving car has energy ½·m·v². Twice the speed means four times the energy.", href: "/solve/kinetic-energy", topic: "kinetic-energy", at: ["kinetic-energy", "sprint-energy", "energy"] },
      { id: "stopping", kind: "Physics", name: "Braking distance", why: "The brakes must take all of that energy away. That is why the braking distance also grows with v².", href: "/solve/braking-distance", topic: "braking-and-stopping-distance", at: ["braking-distance", "braking"] },
      { id: "conditions", kind: "Python", name: "Conditions: brake now, later or too late", why: "Once you know the braking distance and the reaction time, the program has to decide. Too late is a case of its own.", href: "/solve/latest-brake", topic: "braking-and-stopping-distance", at: ["latest-brake", "wet-road", "safe-speed"] },
      { id: "many", kind: "Algorithm", name: "The same rule for 1,000 cars", why: "One car needs one decision. A road needs the same decision for every car, so the rule goes into a loop, and the work grows with the number of cars.", href: "/solve/thousand-cars", topic: "time-complexity", at: ["thousand-cars"] },
      { id: "search", kind: "Algorithm", name: "Search for the best value", why: "With thousands of speeds and thousands of questions, checking everything is too slow. When the speeds are sorted, each check removes half of them.", href: "/solve/smallest-speeds", topic: "binary-search", at: ["smallest-speeds"] },
    ],
  },
  {
    id: "escape",
    name: "From escape speed to binary search",
    steps: [
      { id: "escape", kind: "Physics", name: "Escape speed", why: "Below one exact speed a rocket falls back. At that speed or above it, it never does.", href: "/prove-phi-wrong?claim=escape-mass", topic: "escape-speed", at: ["escape velocity", "gravitation", "gravity"] },
      { id: "threshold", kind: "Maths", name: "One boundary between no and yes", why: "Slower always fails and faster always works. So a single boundary exists, and each launch says on which side of it you are.", href: "/mission/escape-from-earth", topic: "escape-speed", at: ["escape-from-earth"] },
      { id: "halving", kind: "Algorithm", name: "Binary search", why: "With one boundary, a test in the middle removes half of the speeds.", href: "/solve/floating-fluid", topic: "binary-search", at: ["binary search", "binary-search", "floating-fluid", "planet-with-air"] },
      { id: "cost", kind: "Algorithm", name: "What a search costs", why: "For the Earth, between 1 and 20 km/s and to 0.01 km/s, halving needs 11 launches. Going up in steps of 0.01 needs more than 1,000.", href: "/arena", topic: "time-complexity", at: ["time complexity", "big o"] },
    ],
  },
  {
    id: "rover",
    name: "From a rover's battery to shortest paths",
    steps: [
      { id: "work", kind: "Physics", name: "Moving costs energy", why: "Climbing and soft ground take more energy than flat rock.", href: "/experiment/kinetic-energy", topic: "energy-and-momentum", at: ["work", "power"] },
      { id: "steps", kind: "Algorithm", name: "Every step costs the same: breadth-first search", why: "Start with the easy case: every step costs the same, like water that floods one room a minute. Then the fewest steps win.", href: "/solve/flooded-station", topic: "bfs", at: ["flooded-station", "bfs", "breadth-first search"] },
      { id: "weights", kind: "Algorithm", name: "Steps with different costs: Dijkstra", why: "Real ground, like radio links of different length, costs a different amount for each step. The fewest steps are no longer the cheapest.", href: "/solve/satellite-rescue", topic: "dijkstra", at: ["satellite-rescue", "dijkstra"] },
      { id: "guided", kind: "Algorithm", name: "A* and the rover mission", why: "The rover knows where its base is. A* uses that to look at fewer places, and still finds the cheapest route when its guess is never too high.", href: "/mission/last-signal", topic: "a-star", at: ["last-signal", "rover", "a-star", "a*"] },
    ],
  },
];

/** Where a problem, lesson or subject stands on a path, and what comes after it. */
export function placeOn(at: string | undefined): { path: Path; step: PathStep; next: PathStep | null; before: PathStep | null } | null {
  if (!at) return null;
  for (const path of PATHS) {
    const i = path.steps.findIndex((step) => step.at.includes(at.toLowerCase()));
    if (i >= 0) return { path, step: path.steps[i], next: path.steps[i + 1] ?? null, before: path.steps[i - 1] ?? null };
  }
  return null;
}
