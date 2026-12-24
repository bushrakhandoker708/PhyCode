/**
 * The /try challenge as one journey: Understand, Investigate, Repair, Demonstrate, Results.
 * Each stage names the lesson stage it matches (Discover, Predict, Visualise, Understand, Implement, Investigate, Master),
 * so a learner meets one system. A stage is done only when this browser's own record says so.
 */
export const JOURNEY_STAGES = [
  { id: "understand", name: "Understand", lesson: "Understand and Implement", what: "Write the energy of a moving car." },
  { id: "investigate", name: "Investigate", lesson: "Investigate", what: "Run the braking function and watch what your code does to the car." },
  { id: "repair", name: "Repair", lesson: "Investigate", what: "Fix the braking function until the car stops in time." },
  { id: "demonstrate", name: "Demonstrate", lesson: "Master", what: "A new braking problem, alone." },
  { id: "results", name: "Results", lesson: "Master", what: "What you did, and a few optional questions." },
] as const;
export type JourneyStage = (typeof JOURNEY_STAGES)[number]["id"];

/** The three problems of the journey, in order, with the stage each one starts at. */
export const JOURNEY_PROBLEMS = [
  { id: "kinetic-energy", stage: "understand", minutes: 2 },
  { id: "latest-brake", stage: "investigate", minutes: 4 },
  { id: "braking-distance", stage: "demonstrate", minutes: 2 },
] as const;

export const JOURNEY_QUERY = "journey=try";
export const journeyHref = (id: string) => `/solve/${id}?${JOURNEY_QUERY}`;

/**
 * Where the learner stands. `failed` says the braking problem has a failed run on this visit: then the stage is Repair.
 */
export function journeyStage(problemId: string, solved: (id: string) => boolean, failed: boolean): JourneyStage {
  if (JOURNEY_PROBLEMS.every((q) => solved(q.id))) return "results";
  const here = JOURNEY_PROBLEMS.find((q) => q.id === problemId);
  if (!here) return "understand";
  if (here.id === "latest-brake" && (failed || solved(here.id))) return "repair";
  return here.stage;
}

/** The next place after this problem: the next unsolved problem of the journey, or the results. */
export function journeyNext(problemId: string, solved: (id: string) => boolean): { href: string; label: string } {
  const at = JOURNEY_PROBLEMS.findIndex((q) => q.id === problemId);
  const next = JOURNEY_PROBLEMS.slice(at + 1).find((q) => !solved(q.id)) ?? JOURNEY_PROBLEMS.find((q) => q.id !== problemId && !solved(q.id));
  if (next) return { href: journeyHref(next.id), label: `Step ${JOURNEY_PROBLEMS.indexOf(next) + 1} of 3` };
  return { href: "/try#results", label: "See your results" };
}

/** Minutes left, from the estimates of the problems not yet solved. */
export const journeyMinutesLeft = (solved: (id: string) => boolean) => JOURNEY_PROBLEMS.filter((q) => !solved(q.id)).reduce((n, q) => n + q.minutes, 0);
