/**
 * Mission: Escape from Earth. The tests, the reference answers and the diagnosis of a student's search.
 * The diagnosis only states what the run showed. Why the student wrote it is asked, never assumed.
 */
// The physics is plain JavaScript, shared with the Python worker.
import * as physics from "./physics.js";

export interface Planet {
  id: string;
  name: string;
  mu: number;
  radius: number;
  colour: string;
  air?: { drag: number; height: number };
}
export const PLANETS = physics.PLANETS as Record<"earth" | "moon" | "mars" | "jupiter" | "vela", Planet>;
export type PlanetId = keyof typeof PLANETS;
export const escapes = physics.escapes as (planet: Planet, v: number) => boolean;
export const escapeSpeed = physics.escapeSpeed as (planet: Planet) => number;
export const energy = physics.energy as (planet: Planet, v: number) => number;
export const halvings = physics.halvings as (low: number, high: number, epsilon: number) => number;
export const flight = physics.flight as (planet: Planet, v: number, degrees?: number, far?: number) => { points: [number, number][]; times: number[]; outcome: "falls" | "returns" | "escapes"; bound: boolean; hours: number };
export const climb = physics.climb as (planet: Planet, v: number) => { escapes: boolean; heights: number[]; top: number };

/** The slowest speed that escapes, found by the reference search: 60 halvings, far finer than any test needs. */
export function threshold(planet: Planet): number {
  if (!planet.air) return escapeSpeed(planet);
  let low = 0;
  let high = 100;
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (escapes(planet, mid)) high = mid;
    else low = mid;
  }
  return high;
}

export interface Case {
  planet: PlanetId;
  args: [number, number, number];
  trace?: boolean;
}
export const FN = "minimum_escape_velocity";
/** The first case is the one drawn in the visualiser. Every range starts with a speed that fails and ends with one that escapes. */
export const CASES: Case[] = [
  { planet: "earth", args: [1, 20, 0.01], trace: true },
  { planet: "mars", args: [0.5, 12, 0.001] },
  { planet: "moon", args: [0.1, 5, 0.001] },
  { planet: "jupiter", args: [10, 100, 0.05] },
];
/** The new problem, solved without Phi. Its answer is never shown before the student submits. */
export const TRANSFER_FN = "minimum_launch_speed";
export const TRANSFER: Case[] = [
  { planet: "vela", args: [5, 40, 0.01], trace: true },
  { planet: "vela", args: [12, 30, 0.001] },
];

export const STARTER = `def ${FN}(low, high, epsilon):
    # low fails, high escapes. Return a speed that escapes
    # and is at most epsilon above the slowest one that does.
    # Each call of escapes(v) runs one simulation.

    return high
`;
export const SAMPLE = `def ${FN}(low, high, epsilon):
    while high - low > epsilon:
        mid = (low + high) / 2

        if escapes(mid):
            high = mid
        else:
            low = mid

    return high
`;
export const TRANSFER_STARTER = `def ${TRANSFER_FN}(low, high, epsilon):
    # Vela has air. escapes(v) now runs a simulation with air.
    # low fails, high escapes. Write the whole search yourself.

    return high
`;

export interface Call {
  v: number;
  ok: boolean;
  /** The trace state at which the call happened. */
  state: number;
}
export interface State {
  line: number;
  vars: Record<string, number | string>;
  /** Simulations run before this line. */
  calls: number;
}
export interface CaseResult {
  planet: PlanetId;
  args: [number, number, number];
  result?: number;
  calls?: Call[];
  states?: State[];
  cut?: boolean;
  error?: string;
  line?: number;
  status?: RunStatus;
}
/** Who stopped a run. No status means the student's own Python raised the error. Only those count as attempts or research data. */
export type RunStatus = "timeout" | "cancelled" | "unavailable" | "internal";
export type RunResult = { results: CaseResult[] } | { error: string; line?: number; status?: RunStatus };

export type Kind = "physics" | "maths" | "code" | "numerical" | "speed";
export const KIND_NAMES: Record<Kind, string> = {
  physics: "A physics idea",
  maths: "A maths step",
  code: "A bug in the code",
  numerical: "A precision problem",
  speed: "A slow algorithm",
};
export interface Finding {
  id: string;
  kind: Kind;
  title: string;
  /** What the run showed, with its real numbers. */
  evidence: string;
  /** One question that makes the student look at the evidence. */
  question: string;
  hint: string;
}
export interface Verdict {
  passed: boolean;
  /** Correct answers on every test. */
  correct: boolean;
  /** Correct and within the halving budget. */
  efficient: boolean;
  rows: { planet: string; args: [number, number, number]; result?: number; answer: number; calls: number; budget: number; ok: boolean; error?: string }[];
  findings: Finding[];
  /** Set when the run did not finish because of something other than the student's code: then nothing is judged. */
  stopped?: RunStatus;
}

const km = (v: number) => `${Number(v.toFixed(5))} km/s`;
const count = (n: number) => n.toLocaleString("en-GB");

/** Checks every case against the reference and names what the run showed. */
export function judge(run: RunResult, cases: Case[]): Verdict {
  const stopped = "error" in run ? run.status : run.results.find((item) => item.status)?.status;
  if (stopped) return { passed: false, correct: false, efficient: false, rows: [], findings: [], stopped };
  if ("error" in run) {
    const finding = codeError(run.error, run.line);
    return { passed: false, correct: false, efficient: false, rows: [], findings: [finding] };
  }
  const findings: Finding[] = [];
  const add = (finding: Finding) => findings.some(({ id }) => id === finding.id) || findings.push(finding);
  const rows = run.results.map((item, i) => {
    const planet = PLANETS[item.planet];
    const [low, high, epsilon] = item.args;
    const answer = threshold(planet);
    const budget = halvings(low, high, epsilon) + 2;
    const calls = item.calls?.length ?? 0;
    const row = { planet: planet.name, args: item.args, result: item.result, answer, calls, budget, ok: false, error: item.error };
    if (item.error) {
      add(codeError(item.error, item.line));
      return row;
    }
    const result = item.result!;
    const slack = 1e-9 * Math.max(1, answer);
    const above = result - answer;
    // The answer must itself escape, by the same rule the student's escapes() uses, so a speed a hair below never passes.
    // It may be at most epsilon above the slowest escape.
    if (Number.isFinite(result) && physics.escapes(planet, result) && result <= answer + epsilon + slack) {
      row.ok = true;
      if (calls > budget)
        add({
          id: "slow-search",
          kind: "speed",
          title: "Right answer, too many simulations",
          evidence: `On ${planet.name} your search ran ${count(calls)} simulations. Halving the gap from ${low} to ${high} km/s until it is ${epsilon} km/s wide needs ${budget - 2}. Each simulation is a whole launch.`,
          question: `If ${km(low)} fails and ${km(high)} escapes, which single speed would tell you the most?`,
          hint: "Test the middle of the gap. Its result removes half of the speeds you still have to consider.",
        });
      return row;
    }
    const probes = item.calls ?? [];
    const firstOk = probes.find(({ ok }) => ok);
    if (probes.length > 2 && (Math.abs(result - high) <= epsilon || Math.abs(result - low) <= epsilon)) {
      add({
        id: "wrong-way",
        kind: "code",
        title: "The gap moves the wrong way",
        evidence: `On ${planet.name} your search ended at ${km(result)}, at the edge of the range ${low}–${high} km/s. The slowest speed that escapes is ${km(answer)}. Your tests were: ${describe(probes)}.`,
        question: "When escapes(mid) is True, is the answer above mid or at mid and below?",
        hint: "If mid escapes, the answer is mid or slower, so high moves down to mid. If it fails, low moves up to mid.",
      });
      return row;
    }
    if (!physics.escapes(planet, result)) {
      // Show enough digits that the two speeds look different.
      const fine = (v: number) => (Math.abs(above) < 1e-5 ? `${v.toPrecision(15)} km/s` : km(v));
      add(
        -above <= epsilon + slack
          ? {
              id: "returns-failing-speed",
              kind: "numerical",
              title: "The answer is just below the escape speed",
              evidence: `On ${planet.name} you returned ${fine(result)}, but the slowest speed that escapes is ${fine(answer)}. escapes(${fine(result).replace(" km/s", "")}) is False: a rocket at your speed falls back, even though the gap is narrower than epsilon.`,
              question: "At the end, one end of the gap escapes and the other fails. Which one did you return?",
              hint: "Return the end of the gap that is known to escape.",
            }
          : {
              id: "wrong-speed",
              kind: "code",
              title: "The answer does not escape",
              evidence: `On ${planet.name} you returned ${km(result)}. escapes(${Number(result.toFixed(4))}) is False: the slowest speed that escapes is ${km(answer)}.`,
              question: "After a test fails, where can the answer no longer be?",
              hint: "After a failed test the answer is above that speed, so the low end of the gap moves up to it.",
            },
      );
      return row;
    }
    if (!probes.length) {
      add({
        id: "no-search",
        kind: "code",
        title: "No speed was tested",
        evidence: `On ${planet.name} your function returned ${km(result)} without calling escapes() once. The slowest speed that escapes is ${km(answer)}.`,
        question: "What do you know about the speeds between low and high before you test any of them?",
        hint: "Start a loop that tests one speed in each pass and makes the gap smaller.",
      });
      return row;
    }
    if (firstOk && Math.abs(result - firstOk.v) < 1e-12 && probes.length <= 3) {
      add({
        id: "first-success",
        kind: "code",
        title: "The search stops at the first speed that escapes",
        evidence: `On ${planet.name} your code tested ${probes.map(({ v, ok }) => `${km(v)} (${ok ? "escapes" : "fails"})`).join(", ")} and returned ${km(result)}. The slowest speed that escapes is ${km(answer)}, so ${km(result - answer)} of speed was never examined.`,
        question: "Could a speed just below the one you returned also escape? What would prove it either way?",
        hint: "A speed that escapes is only an upper end. Keep it as high, and keep halving until the gap is narrower than epsilon.",
      });
      return row;
    }
    add({
      id: "stops-early",
      kind: "numerical",
      title: "The search stops before the gap is narrow enough",
      evidence: `On ${planet.name} you returned ${km(result)}, which is ${km(above)} above the slowest speed that escapes, ${km(answer)}. The allowed error was ${epsilon} km/s. Tests run: ${probes.length}.`,
      question: "What should be true about high − low when the loop stops?",
      hint: "Keep halving while high − low is larger than epsilon.",
    });
    void i;
    return row;
  });
  const correct = rows.length === cases.length && rows.every(({ ok }) => ok);
  const efficient = correct && rows.every(({ calls, budget }) => calls <= budget);
  return { passed: correct && efficient, correct, efficient, rows, findings };
}

function describe(probes: Call[]): string {
  const shown = probes.slice(0, 6).map(({ v, ok }) => `${Number(v.toFixed(3))} ${ok ? "✓" : "✗"}`);
  return shown.join(", ") + (probes.length > 6 ? ` and ${probes.length - 6} more` : "");
}

function codeError(error: string, line?: number): Finding {
  const where = line ? ` on line ${line}` : "";
  if (/time limit|TimeLimit|More than \d+ tests/i.test(error))
    return {
      id: "never-stops",
      kind: "code",
      title: "The loop does not stop",
      evidence: `Python stopped your code${where}: ${clean(error)}`,
      question: "Which variable has to change inside the loop for its condition to become False?",
      hint: "Every pass must make the gap smaller: move low or high to mid.",
    };
  if (/NameError/.test(error))
    return { id: "name", kind: "code", title: "A name Python does not know", evidence: `${clean(error)}${where}.`, question: "Is the name spelled the same way where it is given a value and where it is used?", hint: "Define a variable before you use it. The function's inputs are low, high and epsilon." };
  return { id: "python-error", kind: "code", title: "Python stopped with an error", evidence: `${clean(error)}${where}.`, question: "What does that line do with the values it has at that moment?", hint: "Run the case in your head with low = 1, high = 20 and follow one pass of the loop." };
}

const clean = (error: string) => error.replace(/^Error: /, "").replace(/ on line \d+$/, "");

/** A linear scan in steps of epsilon, run for the comparison. It returns the same answer with many more simulations. */
export function scanCount(planet: Planet, low: number, high: number, epsilon: number): { result: number; calls: number } {
  let calls = 0;
  for (let v = low; v <= high + 1e-12; v += epsilon) {
    calls++;
    if (escapes(planet, v)) return { result: v, calls };
  }
  return { result: high, calls };
}
