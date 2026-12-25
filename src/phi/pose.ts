// What Phi's figure shows for an answer. "right" only comes from the calculated drives or from a checked option, never from how a sentence sounds.
import type { FilmAnswer } from "./film";

export type Pose = "thinking" | "asking" | "unsure" | "explaining" | "right";

/** Null as the answer means that Phi is still at work. */
export function poseOf(a: Pick<FilmAnswer, "kind" | "verdict"> | null): Pose {
  if (!a) return "thinking";
  if (a.verdict === "right") return "right";
  if (a.kind === "unknown" || a.verdict === "open") return "unsure";
  // A change ends with a question about the two drives.
  return a.kind === "choose" || a.kind === "change" || a.kind === "challenge" ? "asking" : "explaining";
}
/** For the options under a question. A wrong choice gets an explanation, no sad or happy face. */
export const poseOfChoice = (right: boolean): Pose => (right ? "right" : "explaining");
