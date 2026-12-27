import { brakeRun, REACTION } from "../labs/brake.ts";

/**
 * Can you stop before the barrier? The learner brakes, sees where the road went, and finds the rule for the last safe moment.
 * All roads use the assumptions of the coding problem: a steady speed, 0.7 s to react, then one steady slowing.
 */
export const ID = "stop-the-car";
export interface Road {
  v: number;
  D: number;
  a: number;
}
export const ROAD: Road = { v: 20, D: 60, a: 8 };
/** What the first, wrong calculation says: it forgets that the driver has to react. */
export const NAIVE = 1.75;
/** The closing question: faster, with a longer road. */
export const LONGER: Road = { v: 30, D: 100, a: 8 };
/** Another road, where one try has to be enough. */
export const NEXT: Road = { v: 25, D: 100, a: 5 };
/** This close to the wall counts as the last moment. */
export const NEAR = 1;
export const LATEST = 3;

/** Metres that the brakes need, and the last moment to decide. Below zero: it is too late already. */
export const braking = ({ v, a }: { v: number; a: number }) => (v * v) / (2 * a);
export const lastWait = ({ v, D, a }: Road) => (D - braking({ v, a })) / v - REACTION;
/** What the coding problem asks for. */
export const answer = (road: Road) => (lastWait(road) < -1e-9 ? -1 : Math.max(0, lastWait(road)));
/** The three stretches of the road, in metres. */
export const stretches = ({ v, a }: Road, wait: number) => ({ wait: v * wait, react: v * REACTION, brake: braking({ v, a }) });

export interface Try {
  wait: number;
  /** Speed at the wall in m/s, or null when the car stopped in time. */
  hit: number | null;
  /** Metres beyond the wall. Below zero: room left. */
  over: number;
  /** Pressed while the car drove, and not set with the slider. */
  live?: boolean;
}
export function drive(road: Road, wait: number): Try {
  const run = brakeRun({ ...road, wait });
  return { wait, hit: run.touch?.v ?? null, over: run.over };
}
export const found = (t: Try | undefined) => Boolean(t && t.hit === null && t.over > -NEAR);
/** The latest decision that still ended in a stop. */
export const best = (tries: Try[]) => tries.filter((t) => t.hit === null).reduce<Try | null>((a, b) => (!a || b.wait > a.wait ? b : a), null);
export const kmh = (v: number) => v * 3.6;

/* The rule, in the steps in which the learner finds it */
export interface Step {
  id: "brake" | "left" | "drive" | "wait";
  ask: string;
  unit: string;
  help: string;
}
export const STEPS: Step[] = [
  { id: "brake", ask: "Metres that the brakes need", unit: "m", help: "It is the red triangle: half of its width times its height. The width is v / a seconds, the height is v." },
  { id: "left", ask: "Metres that are left before the brakes must work", unit: "m", help: "The whole road, without the red stretch." },
  { id: "drive", ask: "Seconds to drive them", unit: "s", help: "Until the brakes work, the car keeps its speed. How long does it need for these metres?" },
  { id: "wait", ask: "Seconds until you must decide", unit: "s", help: `Between your decision and the brakes there are ${REACTION} s.` },
];
export const solve = (road: Road): Record<Step["id"], number> => {
  const brake = braking(road);
  const left = road.D - brake;
  return { brake, left, drive: left / road.v, wait: left / road.v - REACTION };
};
/** The first step that is wrong. A step is judged by the learner's own numbers before it, so one slip is not counted twice. */
export function firstWrong(road: Road, mine: Partial<Record<Step["id"], number>>): Step["id"] | null {
  const near = (x: number | undefined, want: number) => x !== undefined && Math.abs(x - want) <= Math.max(0.006, Math.abs(want) * 0.006);
  if (!near(mine.brake, braking(road))) return "brake";
  if (!near(mine.left, road.D - mine.brake!)) return "left";
  if (!near(mine.drive, mine.left! / road.v)) return "drive";
  return near(mine.wait, mine.drive! - REACTION) ? null : "wait";
}

/* The program */
export const FN = "latest_brake";
export const STARTER = `def latest_brake(v, D, a):
    braking = v**2 / (2 * a)
    brake_time = (D - braking) / v
    return brake_time
`;
export const SOLUTION = `def latest_brake(v, D, a):
    braking = v**2 / (2 * a)
    wait = (D - braking) / v - 0.7
    if wait < 0:
        return -1
    return wait
`;
export const HINTS = [
  "Two clocks: one tells when the brakes must work, the other when the driver must decide. Which one does the function return?",
  "The decision comes 0.7 s before the brakes. Seconds can only be taken from seconds, so look for the line that holds a time.",
  "On some roads your last number is below zero. Nobody can decide in the past, so return -1 there.",
];
export const ROADS: Road[] = [ROAD, NEXT, { v: 10, D: 40, a: 5 }, { v: 30, D: 60, a: 8 }, { v: 20, D: 38, a: 8 }, { v: 20, D: 39, a: 8 }, LONGER, { v: 13.9, D: 45, a: 7 }];
export const CLOSE = 0.001;

export type Verdict =
  | { kind: "error"; text: string; line?: number }
  | { kind: "none"; text: string; test: number }
  | { kind: "crash" | "early" | "past" | "gave-up" | "never"; text: string; test: number; got: number; clue?: string }
  | { kind: "right"; text: string };
export interface Out {
  result?: unknown;
  error?: string;
  line?: number;
}
const say = ({ v, D, a }: Road) => `${v} m/s, ${D} m, ${a} m/s²`;
/** Values that typical slips give, so that the page can say what kind of slip it looks like, without the repaired line. */
const SLIPS: { clue: string; of: (r: Road) => number }[] = [
  { clue: "Your function took 0.7 from metres, but 0.7 is a time. How many metres does the car drive in 0.7 s at this speed?", of: ({ v, D, a }) => (D - (v * v) / (2 * a) - REACTION) / v },
  { clue: "The car crashed as if the driver had needed no time to react.", of: ({ v, D, a }) => (D - (v * v) / (2 * a)) / v },
  { clue: "Look at the red triangle again. A triangle is only half of its box.", of: ({ v, D, a }) => (D - (v * v) / a) / v - REACTION },
  { clue: "Python worked out v² / 2 first and then multiplied by a. Stronger brakes would then need more road.", of: ({ v, D, a }) => (D - ((v * v) / 2) * a) / v - REACTION },
  { clue: "Your braking road grows with v. In the graph the triangle gets wider and higher.", of: ({ v, D, a }) => (D - v / (2 * a)) / v - REACTION },
  { clue: "It counts the reaction twice, or in the wrong direction.", of: ({ v, D, a }) => (D - (v * v) / (2 * a)) / v + REACTION },
  { clue: "It uses the whole road for waiting. The brakes need some of it.", of: ({ v, D }) => D / v - REACTION },
];
/** `test` is the road to drive: the first one where the program is wrong. */
export function judge(outs: Out[], error?: string, line?: number): Verdict {
  const said = error ?? outs.find((o) => o.error)?.error;
  if (said || !outs.length) return { kind: "error", text: said ? (/time limit|TimeLimit/i.test(said) ? "Your program never stops." : said) : "Python did not answer. Run it again.", line: line ?? outs.find((o) => o.error)?.line };
  for (let test = 0; test < ROADS.length; test++) {
    const road = ROADS[test];
    const want = answer(road);
    const got = outs[test]?.result;
    if (typeof got !== "number" || !Number.isFinite(got)) return { kind: "none", test, text: "Your function gave no number back." };
    // Exactly at the line counts as a stop. Rounding inside Python may fall on either side of it.
    if (Math.abs(got - want) <= CLOSE || (Math.abs(lastWait(road)) < 1e-9 && got === -1)) continue;
    const before = test ? `${test} ${test === 1 ? "road is" : "roads are"} right. On this one (${say(road)}): ` : "";
    // One number alone proves no cause: the same slip has to explain every road.
    const clue = SLIPS.find((s) => ROADS.every((r, i) => { const [x, y] = [s.of(r), outs[i]?.result]; return typeof y === "number" && (Math.abs(x - y) < 0.002 || (x < 0 && y < 0)); }))?.clue ?? (test > 0 && outs.every((o) => o.result === outs[0].result) ? "Your function gives the same time for every road." : undefined);
    if (want === -1) return got < 0 ? { kind: "past", test, got, text: `${before}your code says ${got.toFixed(2)} s. Nobody can decide in the past, and even braking at once is too late. The answer here is -1.` } : { kind: "never", test, got, clue, text: `${before}your code says there is time. But even a driver who brakes at once hits this wall.` };
    if (got === -1) return { kind: "gave-up", test, got, text: `${before}your code says it is impossible, but there is still time.` };
    if (got < 0) return { kind: "past", test, got, clue, text: `${before}your code says ${got.toFixed(2)} s. That moment is over before the drive begins.` };
    const t = drive(road, got);
    if (t.hit !== null) return { kind: "crash", test, got, clue, text: `${before}your code waits ${got.toFixed(2)} s, and the car hits the wall at ${kmh(t.hit).toFixed(1)} km/h.` };
    return { kind: "early", test, got, clue, text: `${before}your code waits ${got.toFixed(2)} s. The car stops ${(-t.over).toFixed(1)} m too early, so this is not the last moment.` };
  }
  return { kind: "right", text: `Right on all ${ROADS.length} roads, also on those where it is too late from the start.` };
}

/* One wrong line */
export interface Bug {
  id: string;
  name: string;
  code: string;
  bad: number;
  start: Road;
  reasons: string[];
  right: number;
  why: string;
}
const program = (stopping: string, wait: string, end = "    if wait < 0:\n        return -1\n    return wait\n") => `def latest_brake(v, D, a):\n    stopping = ${stopping}\n    wait = ${wait}\n${end}`;
const GOOD = ["v ** 2 / (2 * a)", "(D - stopping) / v - 0.7"];
const WHYS = ["It forgets that a driver needs time to react", "It never says that it is too late", "The braking road is wrong"];
/** Why a program is innocent of the mistake that a learner suspects. */
export const INNOCENT = ["The last line of the calculation takes away 0.7 s for the reaction. That part is there.", "It does ask: when the time is below zero, it returns -1.", "v ** 2 / (2 * a) is the braking road from your triangle. On the first road it gives 25 m, as it should."];
export const BUGS: Bug[] = [
  { id: "too-late", name: "A", code: program(GOOD[0], GOOD[1], "    return wait\n"), bad: 4, start: ROAD, reasons: WHYS, right: 1, why: "When the road is too short, the last moment lies in the past. A formula gives a number anyway. A program has to ask whether the number makes sense." },
  { id: "brackets", name: "B", code: program("v ** 2 / 2 * a", GOOD[1]), bad: 2, start: { v: 10, D: 60, a: 1 }, reasons: WHYS, right: 2, why: "Python goes from left to right: it divides by 2 and then multiplies by a. At a = 1 nobody notices. Brackets keep 2 * a together." },
  { id: "reaction", name: "C", code: program(GOOD[0], "(D - stopping) / v"), bad: 3, start: ROAD, reasons: WHYS, right: 0, why: "The brakes work only after the driver has reacted. In 0.7 s at 20 m/s the car drives 14 m." },
];
/** Is the program right on this road? */
export const holds = (road: Road, got: unknown) => typeof got === "number" && Math.abs(got - answer(road)) <= CLOSE;

/* The same idea the other way round */
export const TOP_FN = "top_speed";
export const TOP_STARTER = `def top_speed(D, a):
    # road for a speed v: v * 0.7 + v ** 2 / (2 * a)
    # find the fastest v that still stops within D

    return 0
`;
export const TOP_SOLUTION = `def top_speed(D, a):
    low = 0
    high = 200
    while high - low > 0.0001:
        v = (low + high) / 2
        if v * 0.7 + v ** 2 / (2 * a) <= D:
            low = v
        else:
            high = v
    return low
`;
export const topSpeed = (D: number, a: number) => a * (-REACTION + Math.sqrt(REACTION * REACTION + (2 * D) / a));
/** The wet road comes first: the same 60 m with half of the slowing. */
export const WET: Road = { ...ROAD, a: 4 };
export const TOPS: [number, number][] = [[60, 4], [60, 8], [25, 7], [120, 2], [10, 9]];
export const TOP_CLOSE = 0.01;
export const judgeTop = (got: unknown, [D, a]: [number, number]) => typeof got === "number" && got <= topSpeed(D, a) + 1e-6 && got >= topSpeed(D, a) - TOP_CLOSE;

export const restore = (x: unknown): Try[] =>
  (Array.isArray(x) ? x : []).filter((t) => t && typeof t.wait === "number" && t.wait >= 0 && t.wait <= LATEST).slice(-12).map((t) => ({ ...drive(ROAD, t.wait), live: Boolean(t.live) }));
