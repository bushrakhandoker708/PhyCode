import type { Pose } from "../phi/quill.ts";

/**
 * Which gesture Quill makes on an investigation page. Only facts of the page and results of the solver come in, never a sentence of Phi:
 * so nothing that a model or a rule writes can make the bird celebrate. And nothing goes back from here to the solver.
 */
export interface Gesture {
  pose: Pose;
  /** After one gesture it goes over to this one. Without it, the pose stays. */
  then?: Pose;
  /** A new key is a new gesture, also when the pose is the same. */
  key: string;
  /** The golden tail draws the road between the decision and the brakes. */
  draws?: boolean;
}
export interface BrakeFacts {
  /** What the learner has reached: the guess, the missing decision, the reaction, or drives of their own. */
  step: "open" | "clock" | "delay" | "flag";
  playing: boolean;
  /** The run in the picture is over. */
  over: boolean;
  /** Where the first drive proved the guess of the learner wrong. Null: no guess. */
  surprised: boolean | null;
  /** The last drive of their own, as the solver judged it. `now`: it was made in this visit, not read from an earlier one. */
  last: { hit: boolean; best: boolean; now: boolean; n: number } | null;
}
export function brakeGesture(f: BrakeFacts): Gesture {
  if (f.playing) return { pose: "focused", key: "drive" };
  if (f.step === "open") return { pose: "curious", key: "guess" };
  if (f.step === "clock") return f.surprised && f.over ? { pose: "surprised", then: "curious", key: "clock" } : { pose: "curious", key: "clock" };
  if (f.step === "delay") return { pose: "explaining", key: "delay", draws: true };
  if (!f.last) return { pose: "curious", key: "flag", draws: true };
  const key = `try-${f.last.n}`;
  // A hit asks to look closer. It is never sad, and it never smiles.
  if (f.last.hit) return { pose: "focused", key, draws: true };
  if (f.last.best) return f.last.now ? { pose: "delighted", then: "ready", key, draws: true } : { pose: "ready", key, draws: true };
  // It stopped too early: there is road left to use.
  return { pose: "curious", key, draws: true };
}
export interface SkyFacts {
  flying: boolean;
  /** How many launches there were. */
  n: number;
  /** The page asks what the last launch tells about the other speeds. */
  asks: boolean;
  end: "found" | "lost" | "spent" | null;
  /** The last launch was made in this visit. */
  now: boolean;
}
export function skyGesture(f: SkyFacts): Gesture {
  if (f.flying) return { pose: "focused", key: "fly" };
  if (f.end === "found") return f.now ? { pose: "delighted", then: "ready", key: "found" } : { pose: "ready", key: "found" };
  if (f.end) return { pose: "focused", key: f.end };
  return f.asks || !f.n ? { pose: "curious", key: `ask-${f.n}` } : { pose: "ready", key: `next-${f.n}` };
}
/** Beside a panel: the code, the broken programs, the new roads. `solved` counts what was solved in this visit without a given answer. */
export const panelGesture = (part: string, playing: boolean, solved: number): Gesture =>
  playing ? { pose: "focused", key: `${part}-drive` } : solved > 0 ? { pose: "delighted", then: "ready", key: `${part}-solved-${solved}` } : { pose: part === "code" || part === "break" ? "focused" : "curious", key: part };
/** Two drives that Phi compares. The tail draws the reaction of the changed one. */
export const comparedGesture = (playing: boolean, key: string): Gesture => ({ pose: playing ? "focused" : "explaining", key: `${key}-${playing}`, draws: true });
