/**
 * The questions that Phi offers before anything was asked. Each one is really answered on the page where it stands: tests/starters.mjs asks
 * them all, in both languages. A page where Phi sees nothing gets questions that work everywhere.
 */
import type { Ask, Context } from "./brain.ts";
import { nameOf, subjectBy } from "./registry.ts";
import { t, type T } from "./words.ts";

/** Without `ask` the words themselves are the question. */
export interface Starter {
  label: T;
  ask?: Ask;
}
const say = (en: string, bn: string): Starter => ({ label: t(en, bn) });

const WHAT = say("What can you do?", "তুমি কী পারো?");
/** Shown on the home page as well. */
export const ANYWHERE: Starter[] = [
  say("Why does a car need more road at double speed?", "দ্বিগুণ বেগে থামার দূরত্ব চার গুণ কেন?"),
  say("What is escape velocity?", "মুক্তিবেগ কী?"),
  say("What is binary search?", "বাইনারি সার্চ কী?"),
  say("Why does a ship float?", "জাহাজ ভাসে কেন?"),
];
const TEACH = say("Let me teach you", "আমি তোমাকে শেখাব");
const HINT = say("Give me a hint", "একটা ইঙ্গিত দাও");
const WHY = say("Why did this happen?", "এটা কেন হলো?");

export function starters(c: Context): Starter[] {
  // A question that is a test: Phi gives nothing away, so it does not offer to.
  if (c.question?.exam && !c.question.answered) return [WHAT];
  if (c.stop || c.energy || c.seek) return [HINT, WHY, WHAT];
  if (c.code?.report?.diagnosis) return [say("Why is my code wrong?", "আমার কোড ভুল কেন?"), HINT, WHAT];
  if (c.run) return [WHY, WHAT];
  const about = c.concept && subjectBy(`concept:${c.concept}`);
  if (about) {
    const name = nameOf(about);
    return [{ ...say(`Explain: ${name.en}`, `বোঝাও: ${name.bn || name.en}`), ask: { intent: "topic", arg: about.key } }, { ...say("Show an example", "একটা উদাহরণ দাও"), ask: { intent: "example", arg: about.key } }, { ...say("Test my understanding", "আমাকে একটা প্রশ্ন করো"), ask: { intent: "test", arg: about.key } }, TEACH];
  }
  return [...ANYWHERE, TEACH, WHAT];
}

/** What Phi can talk about, said before the first question, so that nobody expects a chat about everything. */
export const KNOWS = t(
  "I know motion, forces, energy, gravity, floating, and the Python for them. If I have nothing checked on your question, I say so.",
  "আমি গতি, বল, শক্তি, মহাকর্ষ, ভাসা আর এগুলোর পাইথন জানি। তোমার প্রশ্ন নিয়ে যাচাই করা কিছু না থাকলে সেটাই বলব।"
);
