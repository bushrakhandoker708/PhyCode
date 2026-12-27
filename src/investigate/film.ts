import { brakeRun, REACTION } from "../labs/brake.ts";
import { outcome } from "./whatif.ts";
import type { ScenesFile } from "../films/types.ts";
import { braking, NAIVE, ROAD } from "./stop.ts";

/** The film "The missing 14 metres" with its stops. The learner answers or tries something, and what the page says next depends on it. */
export const STOPS = ["guess", "graph", "change", "challenge"] as const;
/** The three stops that every cut of the film has. The fourth, "change", needs the list of scenes. */
const MUST = ["guess", "graph", "challenge"] as const;
export type StopId = (typeof STOPS)[number];
export type Marks = Record<(typeof MUST)[number], number> & { change?: number };
/** What the learner does at a stop. All of them can be skipped. */
export const KINDS: Record<StopId, string> = { guess: "Predict", graph: "Explain", change: "Experiment", challenge: "Apply" };
export const CHANGES = ["What if I doubled the speed?", "What if the brakes were half as strong?", "What if the driver needed twice as long to react?"];
export interface Cue {
  start: number;
  end: number;
  text: string;
}
export interface FilmFiles {
  wide: { src: string; marks: Marks };
  phone: { src: string; marks: Marks } | null;
  captions: string;
  cues: Cue[];
  /** What is on the screen when. Without it nobody can ask about a moment. */
  scenes: ScenesFile | null;
}

/** The times of the three stops, or null when the file does not hold three times in their order. */
export function marksOf(x: unknown): Marks | null {
  const m = x as Marks | null;
  const t = MUST.map((id) => m?.[id]);
  return t.every((v, i) => typeof v === "number" && Number.isFinite(v) && v > (i ? (t[i - 1] as number) : 0)) ? { guess: t[0]!, graph: t[1]!, challenge: t[2]! } : null;
}
/** The list of scenes, when it runs through the film without a gap. */
export function scenesOf(x: unknown): ScenesFile | null {
  const f = x as ScenesFile | null;
  const list = Array.isArray(f?.scenes) ? f!.scenes : [];
  const good = list.length > 0 && list.every((s, i) => typeof s.id === "string" && typeof s.seen === "string" && Number.isFinite(s.start) && s.end > s.start && Math.abs(s.start - (i ? list[i - 1].end : 0)) < 0.05);
  return good && Number.isFinite(f!.length) ? { film: String(f!.film), length: f!.length, scenes: list } : null;
}
/** The film stops for an experiment when both cars have driven, just before that scene ends. */
export function withChange(marks: Marks, scenes: ScenesFile | null): Marks {
  const both = scenes?.scenes.find((s) => s.id === "both");
  return both && both.end > marks.graph && both.end < marks.challenge ? { ...marks, change: both.end - 0.15 } : marks;
}
const seconds = (s: string) => s.split(":").reduce((sum, part) => sum * 60 + Number(part), 0);
export const parseCues = (vtt: string): Cue[] =>
  vtt.replace(/\r/g, "").split(/\n\n+/).flatMap((block) => {
    const lines = block.trim().split("\n");
    const at = lines.findIndex((l) => l.includes("-->"));
    if (at < 0) return [];
    const [start, end] = lines[at].split("-->").map((s) => seconds(s.trim().split(/\s/)[0]));
    const text = lines.slice(at + 1).join(" ").replace(/<[^>]*>/g, "").trim();
    return text && Number.isFinite(start) && Number.isFinite(end) ? [{ start, end, text }] : [];
  });
/** The words of the film in the four stretches between its stops, for people who read instead of watching. */
export const stretchesOf = (cues: Cue[], marks: Marks): string[] => {
  const ends = [...STOPS.flatMap((id) => marks[id] ?? []), Infinity];
  return ends.map((end, i) => cues.filter((c) => c.start < end && c.start >= (i ? ends[i - 1] : 0)).map((c) => c.text).join(" "));
};
/** The stop that the film has just run into. A jump with the time bar is the learner's own choice and stops nowhere. */
export const reached = (before: number, now: number, marks: Marks, done: StopId[]): StopId | null =>
  now > before && now - before < 1 ? STOPS.find((id) => before < (marks[id] ?? 0) && marks[id]! <= now && !done.includes(id)) ?? null : null;

/* The first stop: does 1.75 s work? */
export const GUESSES = [
  { id: "works", text: "Yes, 1.75 seconds works", right: false, says: "Every step of the calculation is right, and still this car hit the wall at 54 km/h. So look for something that the calculation never mentions." },
  { id: "missing", text: "Something is missing", right: true },
  { id: "test", text: "Let me test it myself" },
] as { id: "works" | "missing" | "test"; text: string; right?: boolean; says?: string }[];
export const WHYS = [
  { id: "driver", text: "The driver needs time to react", right: true, says: "You saw it before the film says it. At 20 m/s, how much road goes by in 0.7 s? Watch the golden stretch." },
  { id: "brakes", text: "The brakes need more than 25 m", right: false, says: "A fair suspicion. But 20² ÷ (2 · 8) is 25 m, and the graph later in the film shows why. So those metres go missing somewhere else." },
  { id: "speed", text: "The car is faster than 20 m/s", right: false, says: "The car keeps exactly 20 m/s until the brakes work. Look at the time between deciding and slowing down." },
] as const;

/* The learner's own test: when the driver decides, and how long the driver needs */
export interface Test {
  wait: number;
  reaction: number;
}
export const testRun = ({ wait, reaction }: Test) => brakeRun({ ...ROAD, wait, reaction });
export function testSays(t: Test) {
  const run = testRun(t);
  const gap = ROAD.v * t.reaction;
  const facts = `Decided after ${t.wait.toFixed(2)} s with ${t.reaction.toFixed(1)} s to react: the car ${outcome(run)}.`;
  const why =
    t.reaction < 1e-9
      ? run.touch ? "Even a driver who needs no time was too late here." : Math.abs(t.wait - NAIVE) < 0.006 ? "So 1.75 s is right for a driver who needs no time at all. Nobody is that quick." : "This driver needs no time at all. Nobody is that quick."
      : `While the driver reacts, the car drives ${Number(gap.toFixed(1))} m at full speed.`;
  return { run, facts, why };
}

/* The second stop: which rectangle is as large as the triangle? */
const TAKES = ROAD.v / ROAD.a;
export const AREAS = [20, 10, 5].map((v) => ({
  v,
  metres: v * TAKES,
  right: v * TAKES === braking(ROAD),
  says: v === 20 ? "20 m/s for 2.5 s is 50 m. That car would never slow down." : v === 10 ? "The speed falls evenly from 20 to 0, so 10 m/s is its average." : "5 m/s for 2.5 s is only 12.5 m. The car is faster than that for most of the time.",
}));

/* What the learner did in the film, kept in this browser */
export interface FilmState {
  at: number;
  stop: StopId | null;
  done: StopId[];
  guess?: (typeof GUESSES)[number]["id"];
  why?: (typeof WHYS)[number]["id"];
  area?: number;
  tests: Test[];
  /** Only watch: the film does not stop for questions. */
  watch?: boolean;
}
export const FILM: FilmState = { at: 0, stop: null, done: [], tests: [] };
export function restoreFilm(x: unknown): FilmState {
  const s = x as Partial<FilmState> | null | undefined;
  if (!s || typeof s !== "object") return FILM;
  const stop = (v: unknown): v is StopId => STOPS.includes(v as StopId);
  const within = (v: unknown, max: number) => typeof v === "number" && v >= 0 && v <= max;
  return {
    at: within(s.at, 3600) ? s.at! : 0,
    stop: stop(s.stop) ? s.stop : null,
    done: Array.isArray(s.done) ? s.done.filter(stop) : [],
    guess: GUESSES.find((g) => g.id === s.guess)?.id,
    why: WHYS.find((w) => w.id === s.why)?.id,
    area: AREAS.find((a) => a.v === s.area)?.v,
    tests: (Array.isArray(s.tests) ? s.tests : []).filter((t) => t && within(t.wait, 3) && within(t.reaction, 2)).slice(-6),
    ...(s.watch === true ? { watch: true } : {}),
  };
}
/** What the learner found out so far, in their own results. */
export function resultsOf(s: FilmState): string[] {
  const best = s.tests[s.tests.length - 1];
  return [
    s.guess === "works" ? "You said that 1.75 s works. It leaves out the 14 m of the reaction." : s.guess === "missing" ? (s.why === "driver" ? "You found the missing reaction before the film did." : "You felt that something was missing.") : "",
    best ? testSays(best).facts : "",
    s.area ? (s.area === 10 ? "You chose the right rectangle: 10 m/s for 2.5 s." : `You chose ${s.area} m/s for the rectangle. The average is 10.`) : "",
  ].filter(Boolean);
}
export { REACTION };
