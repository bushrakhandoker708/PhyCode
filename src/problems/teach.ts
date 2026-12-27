import type { Finding, Meta } from "./detective.ts";
import type { Case } from "./investigator.ts";
import type { Category } from "./misconceptions.ts";

/**
 * Phi's next teaching step. The choice follows from what is still unknown: while several kinds of cause fit, the most useful step is a
 * question, because no further test can separate them. When one kind is left, the step shows that kind of mistake best.
 * Every sentence uses numbers that were measured or worked out by the checked physics. Written rules choose, not a trained model.
 */
export type Move = "ask" | "unit" | "order" | "scale" | "compare" | "formula" | "case" | "inputs";
export interface Lesson {
  move: Move;
  title: string;
  text: string;
  /** Why this step and not another one. */
  why: string;
}
const show = (x: number) => Number(x.toPrecision(7)).toLocaleString("en-GB", { maximumFractionDigits: 6 });
export function lesson(c: Case, f: Finding, meta: Meta, order?: string): Lesson {
  const call = `(${(f.test.args as number[]).map(show).join(", ")})`;
  const got = typeof f.got === "number" ? show(f.got) : "no number", want = show(f.want as number), unit = meta.output.unit;
  if (c.shown?.is === "factor") {
    const { by } = c.shown;
    return { move: "formula", title: "Look for one number", text: by > 0 ? `Your answer is always ${by < 1 ? `${show(1 / by)} times smaller` : `${show(by)} times larger`} than the physics, in every case Phi tried. Which number in your code, or which one missing from it, does that?` : "Your answer always has the opposite sign of the physics, and always the same size beside it. Where does your code change a sign?", why: "This is measured. Phi found no single cause for it, so it cannot say more." };
  }
  if (c.shown?.is === "corner")
    return { move: "case", title: "Look at the case that fails", text: `Your code is right in ${c.tried - c.shown.wrong} of ${c.tried} cases. For ${call} it gives ${got}, and the problem asks for ${want}${want === "-1" ? ", which means: not possible" : unit && ` ${unit}`}. What is different about this case?`, why: c.shown.impossible ? "It is only wrong where physics gives no answer." : "Most cases are right, so the formula probably is too." };
  if (c.level === "ask")
    return { move: "ask", title: "Phi needs to ask you", text: "", why: c.two ? "One mistake alone does not explain your numbers. Two together do, and only you know what you meant." : "Several different mistakes give exactly your numbers, in every case Phi tried. More tests of this kind cannot tell them apart." };
  if (c.level === "open")
    return { move: "case", title: "Start from the smallest case that fails", text: `For ${call} your code gives ${got} and physics gives ${want}${unit && ` ${unit}`}. Work this one out on paper, line by line. Where does your code leave the paper?`, why: "None of the causes Phi knows gives your numbers, so Phi will not guess." };
  const by: Record<Category, Lesson> = {
    units: { move: "unit", title: "Follow the units", text: `The inputs come in ${meta.inputs.map((i) => `${i.name}${i.unit ? ` in ${i.unit}` : " without a unit"}`).join(", ")}. The answer should be in ${unit || "no unit"}. Write the unit beside every number in your code. Where does one change?`, why: "Your numbers fit a unit that is changed on the way." },
    brackets: { move: "order", title: "Look at the order", text: order ? `Python reads your line as ${order}. Compare that with the fraction in the problem: what has to be in the bottom?` : "Python works from left to right through * and /. Say your line aloud in that order. What ends up in the bottom of the fraction?", why: "Your numbers fit a line that is right on paper and is worked out in another order." },
    power: { move: "scale", title: "Double one input", text: "Look at the two cases: only one input changes. How many times larger does the physics column get, and how many times larger does yours?", why: "Doubling one input shows a wrong power more clearly than any single answer." },
    factor: { move: "formula", title: "Look for one number", text: `For ${call} your code gives ${got} and physics gives ${want}. Which number in the equation of the problem would turn one into the other?`, why: "Your numbers fit an equation in which one number is different." },
    part: { move: "compare", title: "Compare the two situations", text: `Watch the case ${call} twice: once with your answer ${got}, once with ${want}. What happens in the real one that your code does not count?`, why: "Your numbers fit a situation in which one part of the physics does not happen." },
    special: { move: "case", title: "Try the unusual case", text: `For ${call} your code gives ${got}, and the problem asks for ${want}. What does your answer mean in the real situation?`, why: "Your code is right in the ordinary cases that Phi tried." },
    unused: { move: "inputs", title: "Change only one input", text: "One input changes in the table and your answer does not follow it as physics does. Should it matter in the real situation? Where does your code use it?", why: "Your numbers do not depend on an input that physics needs." },
    swapped: { move: "compare", title: "Say what should grow", text: "Take one input after the other. If it gets larger, should the answer grow or shrink? Then check your line for each of them.", why: "Your numbers fit an equation in which two things have changed places." },
  };
  return by[c.kinds[0]];
}
/** Phi's question when several causes are left, and the answers a student can pick. No answer is called right or wrong. */
export function question(c: Case, meta: Meta, factor: number | null): { text: string; options: { id: string; says: string }[] } | null {
  const options: { id: string; says: string }[] = [];
  // General causes are said from the student's side. The written ideas would give the repair away.
  const plain = c.left.filter(({ does }) => does);
  for (const { id, says } of plain.length ? plain : c.left) if (options.length < 5 && !options.some((o) => o.says === says)) options.push({ id, says });
  if (!options.length) return null;
  const unit = c.left.some(({ kind, parts }) => kind === "units" && !parts);
  const size = factor === null ? null : factor < 1 ? `${show(1 / factor)} times smaller` : `${show(factor)} times larger`;
  return {
    text: unit && size ? `Your answer is always ${size} than the physics. Which unit did you expect your function to return, and in which units do the inputs come?` : c.two ? "Which of these is closest to what your code does?" : "Which of these is closest to what you meant?",
    options,
  };
}
