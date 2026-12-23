import { runOf } from "./physics.ts";
import type { LabRecord, Try } from "./session.ts";
import { JOINED, TASKS } from "./tasks.ts";
import { sideOf, WORDS } from "./words.ts";

/** What the Laboratory page says about each experiment, and what it reads from the student's own record. Nothing here is counted or guessed for them. */
export const SUBJECTS = ["Mechanics", "Motion", "Collisions", "Space", "Fluids"] as const;
export type Subject = (typeof SUBJECTS)[number];
export interface Shelf {
  subjects: Subject[];
  level: "Beginner" | "Intermediate" | "Advanced";
  /** Our own estimate for one target, not a measured time. */
  minutes: number;
  /** What the student can say afterwards. */
  learn: string;
}
export const SHELF: Record<string, Shelf> = {
  "kinetic-energy": { subjects: ["Mechanics", "Collisions"], level: "Beginner", minutes: 4, learn: "Twice the speed brings four times the energy." },
  velocity: { subjects: ["Motion"], level: "Beginner", minutes: 3, learn: "Steady acceleration adds the same speed every second." },
  displacement: { subjects: ["Motion"], level: "Beginner", minutes: 4, learn: "An accelerating car covers more ground every second." },
  "second-law": { subjects: ["Mechanics"], level: "Beginner", minutes: 3, learn: "The same pull speeds up twice the load half as fast." },
  momentum: { subjects: ["Mechanics", "Collisions"], level: "Intermediate", minutes: 5, learn: "Balls that collide share their momentum, and none is lost." },
  projectile: { subjects: ["Motion"], level: "Intermediate", minutes: 5, learn: "Two different angles can land in the same place." },
  gravity: { subjects: ["Space"], level: "Intermediate", minutes: 4, learn: "Twice as far from the centre, gravity is a quarter as strong." },
  attraction: { subjects: ["Space"], level: "Intermediate", minutes: 4, learn: "Two worlds pull on each other equally hard." },
  "orbital-speed": { subjects: ["Space"], level: "Advanced", minutes: 5, learn: "A satellite further out needs less speed to stay in its circle." },
  pressure: { subjects: ["Fluids"], level: "Beginner", minutes: 3, learn: "Every metre of water adds the same pressure." },
  buoyancy: { subjects: ["Fluids"], level: "Intermediate", minutes: 4, learn: "Water pushes up as hard as the water weighs that was pushed away." },
};

const played = (record: LabRecord) => record.tries.filter((t): t is Try & { goal: number } => t.mode === "play" && t.goal !== null);
/** An experiment that was begun and whose target was never reached: its last try, in words. */
export function unfinished(record: LabRecord): { last: string; target: string } | null {
  const last = played(record).at(-1);
  if (!last || record.won.length) return null;
  return { last: `Your last try: ${WORDS[record.id].read(runOf(record.id, last.values))}.`, target: TASKS[record.id].say(last.goal) };
}
/** The one experiment to offer now: the last one that was left open, or else the first that was never reached. */
export function offer(records: LabRecord[]): { id: string; kind: "resume" | "start" | "next" | "again" } {
  const open = records.filter(unfinished).sort((a, b) => (b.last ?? 0) - (a.last ?? 0))[0];
  if (open) return { id: open.id, kind: "resume" };
  const fresh = JOINED.find((id) => !records.some((r) => r.id === id && r.won.length));
  if (!fresh) return { id: JOINED[0], kind: "again" };
  return { id: fresh, kind: records.some((r) => r.tries.length) ? "next" : "start" };
}
/** The last wrong prediction of a world, unless a later one was right. */
export function surprise(record: LabRecord): { expected: string; got: string } | null {
  const last = played(record).filter((t) => typeof t.bet === "number").at(-1);
  if (!last || sideOf(last.result - last.goal, TASKS[record.id].within) === last.bet) return null;
  return { expected: WORDS[record.id].bets(last.goal)[last.bet! + 1], got: WORDS[record.id].read(runOf(record.id, last.values)) };
}
