import type { BrakeRun } from "./brake.ts";

/** A moment of a run that can be jumped to. All times come from the run itself. */
export interface Mark {
  id: string;
  t: number;
  what: string;
  whose: "mine" | "right";
}
export const marksOf = (run: BrakeRun, whose: Mark["whose"]): Mark[] => {
  const end = run.touch ? run.touch.t : run.bite + run.values.v / run.values.a;
  const all = [
    { what: "decides", t: run.wait },
    { what: "brakes", t: run.bite },
    { what: run.touch ? "hits" : "stops", t: end },
  ];
  // A driver who hits the barrier first never comes to brake.
  return all.filter((m) => m.t <= end + 1e-9).map((m) => ({ ...m, whose, id: `${whose}-${m.what}` }));
};

export interface Placed extends Mark {
  /** The true place on the line, in pixels. */
  x: number;
  /** Where its words begin, and how wide they are. Zero wide when there is no room for them. */
  left: number;
  wide: number;
}
/** Puts one row of marks above a line of `room` pixels. The words may move aside, the ticks never do. */
export function place(marks: Mark[], from: number, to: number, room: number, letter = 6.6): Placed[] {
  const row = [...marks].sort((a, b) => a.t - b.t).map((m) => {
    const wide = Math.ceil((m.what.length + m.t.toFixed(2).length + 3) * letter) + 10;
    const x = ((m.t - from) / (to - from || 1)) * room;
    return { ...m, x, wide, left: Math.min(Math.max(0, x - wide / 2), Math.max(0, room - wide)) };
  });
  if (row.reduce((sum, m) => sum + m.wide, 0) > room) return row.map((m) => ({ ...m, left: Math.min(Math.max(0, m.x - 14), Math.max(0, room - 28)), wide: 0 }));
  for (let i = 1; i < row.length; i++) row[i].left = Math.max(row[i].left, row[i - 1].left + row[i - 1].wide);
  for (let i = row.length - 1, end = room; i >= 0; i--) (row[i].left = Math.min(row[i].left, end - row[i].wide)), (end = row[i].left);
  return row;
}
