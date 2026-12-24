import { FAMILIES } from "../problems/misconceptions.ts";
import type { Move, Partner } from "./partner.ts";
import { MY_CODE, RUN_FIRST } from "./stopping.ts";
import { t, type T } from "./words.ts";

/**
 * Phi inside "Can a lighter car hit harder than a heavy one?": two cars push a plate that pushes back with one steady force.
 * Every number is worked out from what the student pushed. Which one wins is not told before both have pushed.
 */
export interface Energy {
  id: string;
  /** Masses in kg, speeds in m/s. a is the heavy one, b the fast one. */
  a: { m: number; v: number };
  b: { m: number; v: number };
  /** The force of the plate in newtons: the distance is energy / force. */
  force: number;
  guess?: "heavy" | "fast" | "same";
  /** Both have pushed. */
  seen: boolean;
  tries: { m: number; v: number; joules: number }[];
  code?: "whole" | "broken";
  /** What the student's own kinetic_energy gave. */
  run?: { args: [number, number]; result: number | null; right: boolean };
}
export const ENERGY_METHOD = `def kinetic_energy(m, v):
    return 0.5 * m * v * v`;

const L = {
  hint: t("Give me a hint", "একটা ইঙ্গিত দাও"), next: t("Next hint", "পরের ইঙ্গিত"), whole: t("Show the whole method", "পুরো পদ্ধতিটা দেখাও"), alone: t("I try it myself", "আমি নিজে চেষ্টা করি"),
};
const n = (x: number, places = 2) => String(Number(x.toFixed(places)));
const kmh = (v: number) => n(v * 3.6, 1);
const joules = ({ m, v }: { m: number; v: number }) => 0.5 * m * v * v;
/** 69,444 J is said as 69.4 kJ. */
const amount = (j: number) => (Math.abs(j) >= 1000 ? `${n(j / 1000, 1)} kJ` : `${n(j)} J`);
const asksAt = (level: number): Partner["asks"] => (level < 4 ? [{ label: L.next, arg: "hint" }] : [{ label: L.whole, arg: "whole" }, { label: L.alone, arg: "alone" }]);

/** Two pushes of the student with one mass and two speeds, the later pair first. */
function pair(e: Energy) {
  for (let j = e.tries.length - 1; j > 0; j--)
    for (let i = j - 1; i >= 0; i--)
      if (e.tries[i].m === e.tries[j].m && e.tries[i].v !== e.tries[j].v) return [e.tries[i], e.tries[j]].sort((x, y) => x.v - y.v);
  return null;
}
function why(e: Energy): Partner {
  const asks: Partner["asks"] = [{ label: L.hint, arg: "hint" }];
  if (!e.seen) return { asks, acts: [], says: [t("Both have not pushed the plate yet. Make your guess, let them push, and we compare.", "দুটো এখনো পাতটা ঠেলেনি। আগে অনুমান করো, তারপর ঠেলতে দাও, আমরা মিলিয়ে দেখব।")] };
  const [a, b] = [joules(e.a), joules(e.b)];
  return { asks, acts: ["show-last"], says: [
    t(`The heavy one, ${n(e.a.m)} kg at ${kmh(e.a.v)} km/h, had ${amount(a)} and pushed the plate ${n(a / e.force)} m. The fast one, ${n(e.b.m)} kg at ${kmh(e.b.v)} km/h, had ${amount(b)} and pushed it ${n(b / e.force)} m.`, `ভারীটা, ${n(e.a.m)} kg, ${kmh(e.a.v)} km/h বেগে, শক্তি ${amount(a)}, পাত ঠেলেছে ${n(a / e.force)} m। দ্রুতটা, ${n(e.b.m)} kg, ${kmh(e.b.v)} km/h বেগে, শক্তি ${amount(b)}, ঠেলেছে ${n(b / e.force)} m।`),
    t(`The fast one has ${n(e.b.m / e.a.m)} times the mass and ${n(e.b.v / e.a.v)} times the speed, and ${n(b / a)} times the energy. Which of the two counts more?`, `দ্রুতটার ভর ${n(e.b.m / e.a.m)} গুণ, বেগ ${n(e.b.v / e.a.v)} গুণ, আর শক্তি ${n(b / a)} গুণ। কোনটার প্রভাব বেশি?`),
  ] };
}

const SEEN: Record<string, T> = {
  "no-square": t("Your number fits a speed that is used once. Try the same mass at twice the speed: does your code double, or do what the plate did?", "তোমার সংখ্যাটা মেলে যদি বেগ একবার ব্যবহার হয়। একই ভর দ্বিগুণ বেগে চালাও: তোমার কোড কি দ্বিগুণ হয়, নাকি পাতের মতো হয়?"),
  "no-half": t("Your number is exactly twice the right one. The speed is built up from zero. What is the average speed on the way?", "তোমার সংখ্যাটা ঠিক দ্বিগুণ। বেগ শূন্য থেকে তৈরি হয়। পথে গড় বেগ কত?"),
  cube: t("Your number fits a speed that is multiplied in three times. How many times should it be?", "তোমার সংখ্যাটা মেলে যদি বেগ তিনবার গুণ হয়। কতবার হওয়া উচিত?"),
  "all-squared": t("Your number fits if the whole product is squared. What does the square belong to?", "তোমার সংখ্যাটা মেলে যদি পুরো গুণফলটা বর্গ হয়। বর্গটা কোনটার উপর?"),
  swap: t("Your number fits if the mass is squared instead of the speed. Which of the two counted more for the plate?", "তোমার সংখ্যাটা মেলে যদি বেগের বদলে ভর বর্গ হয়। পাতের বেলায় কোনটার প্রভাব বেশি ছিল?"),
  "no-mass": t("Your number does not depend on the mass. Would a bicycle at this speed push the plate as far as a car?", "তোমার সংখ্যায় ভরের কোনো ভূমিকা নেই। এই বেগে একটা সাইকেল কি গাড়ির সমান দূর ঠেলবে?"),
  kmh: t("Your number fits if the speed is divided by 3.6. In which unit does v already come in?", "তোমার সংখ্যাটা মেলে যদি বেগকে 3.6 দিয়ে ভাগ করা হয়। v আগে থেকেই কোন এককে আছে?"),
  double: t("Your number is four times too large. Does the ½ multiply or divide?", "তোমার সংখ্যাটা চারগুণ বড়। ½ দিয়ে গুণ হচ্ছে নাকি ভাগ?"),
};
/** A cause is named only when exactly one known wrong idea gives the student's number. */
export function energySlip({ args, result, right }: NonNullable<Energy["run"]>): T | null {
  if (right || result === null || !Number.isFinite(result)) return null;
  const { slips, give } = FAMILIES["kinetic-energy"];
  const fits = slips.filter(({ on }) => Math.abs(give([...args], new Set([on])) - result) <= 1e-6 * Math.max(1, Math.abs(result)));
  return fits.length === 1 ? SEEN[fits[0].on] : null;
}
function codeHelp(e: Energy, level: number): Partner {
  if (level > 1) return { ...ladder(e, level), asks: asksAt(level), acts: ["show-code"] };
  const { args, result } = e.run!;
  const call = `kinetic_energy(${args.map((x) => n(x)).join(", ")})`;
  const base = { level, asks: asksAt(level), acts: ["show-code"] };
  if (result === null) return { ...base, says: [t(`${call} gave no number back. Which line should return it?`, `${call} কোনো সংখ্যা ফেরত দেয়নি। কোন লাইনটার ফেরত দেওয়ার কথা?`)] };
  const want = joules({ m: args[0], v: args[1] });
  return { ...base, says: [
    t(`${call} returned ${amount(result)}. The plate needed ${amount(want)} for that push.`, `${call} ফেরত দিয়েছে ${amount(result)}। ওই ঠেলায় পাতের লেগেছে ${amount(want)}।`),
    energySlip(e.run!) ?? t("I see that the number is wrong, not yet why. Change only the speed and compare your code with the plate.", "সংখ্যাটা ভুল দেখছি, কেন ভুল তা এখনো নয়। শুধু বেগ বদলাও, আর তোমার কোডকে পাতের সাথে মেলাও।"),
  ] };
}
function ladder(e: Energy, level: number): Partner {
  if (level === 2) {
    const two = pair(e);
    if (!two) return { level, asks: [], acts: ["show-last"], says: [t("Change one thing at a time. Keep the mass, and push once at some speed and once at twice that speed.", "একবারে একটা জিনিস বদলাও। ভর একই রাখো, একবার একটা বেগে আর একবার তার দ্বিগুণ বেগে ঠেলো।")] };
    const [slow, fast] = two;
    return { level, asks: [], acts: ["show-last"], says: [t(`You kept ${n(slow.m)} kg and went from ${n(slow.v)} to ${n(fast.v)} m/s, ${n(fast.v / slow.v)} times the speed. The energy went from ${amount(slow.joules)} to ${amount(fast.joules)}, ${n(fast.joules / slow.joules)} times. How do you get the second number from the first?`, `তুমি ${n(slow.m)} kg রেখে বেগ ${n(slow.v)} থেকে ${n(fast.v)} m/s করেছ, ${n(fast.v / slow.v)} গুণ। শক্তি ${amount(slow.joules)} থেকে ${amount(fast.joules)} হয়েছে, ${n(fast.joules / slow.joules)} গুণ। প্রথম সংখ্যা থেকে দ্বিতীয়টা কীভাবে আসে?`)] };
  }
  if (level === 3)
    return { level, asks: [], acts: ["show-graph"], maths: [{ left: "E", right: "0.5 * m * v * v" }], says: [t("Look at the speed term. It appears twice in the multiplication. What happens if both copies double?", "বেগের অংশটা দেখো। গুণের মধ্যে সেটা দুবার আছে। দুটোই দ্বিগুণ হলে কী হয়?")] };
  return { level: 4, asks: [], acts: ["show-graph"], says: [t("Other numbers: 3 kg at 4 m/s has 0.5 × 3 × 4 × 4 = 24 J. At 8 m/s it has 0.5 × 3 × 8 × 8 = 96 J, four times as much. Now do the same with your two.", "অন্য সংখ্যা: 3 kg, 4 m/s বেগে 0.5 × 3 × 4 × 4 = 24 J। 8 m/s বেগে 0.5 × 3 × 8 × 8 = 96 J, চারগুণ। এবার তোমার দুটোর জন্য একই করো।")] };
}
export function energyHint(e: Energy, level: number): Partner {
  if (level >= 5)
    return { level: 5, asks: [], acts: e.code ? ["show-code"] : ["show-graph"], code: ENERGY_METHOD, says: [t("Multiply the mass by the speed twice, and take one half: the speed is built up from zero, so its average is half of the end speed.", "ভরকে বেগ দিয়ে দুবার গুণ করো, তারপর অর্ধেক নাও: বেগ শূন্য থেকে তৈরি হয়, তাই গড় বেগ শেষ বেগের অর্ধেক।")] };
  if (e.run && !e.run.right) return codeHelp(e, level);
  // Before both have pushed there is nothing to explain, only something to try.
  if (!e.seen) return { ...why(e), level: 1, asks: [] };
  if (level > 1) return { ...ladder(e, level), asks: asksAt(level) };
  return { ...why(e), level: 1, asks: asksAt(1) };
}
export const energyMoment = (e: Energy) => [e.seen, e.tries.length, e.run && `${e.run.args.join(" ")} ${e.run.result}`].join("/");
export function energyMove(e: Energy, move: Move, level: number): Partner {
  if (move === "whole") return energyHint(e, 5);
  if (move === "alone") return { asks: [], acts: [], says: [t("Good. Everything is where you left it.", "বেশ। সবকিছু যেখানে ছিল সেখানেই আছে।")] };
  if (move === "why" || move === "status" || move === "check") return e.run && !e.run.right ? codeHelp(e, 1) : why(e);
  return energyHint(e, level);
}
export function energyFor(e: Energy, text: string, level: number): Partner | null {
  const has = (words: RegExp) => words.test(text);
  if (has(/\b(whole|full|complete|entire) (method|solution|answer|code)\b|\b(show|give|tell)( me)? (the )?(solution|method|formula)\b|\bjust (tell|solve|show)\b|পুরো (সমাধান|পদ্ধতি|উত্তর)|সমাধান(টা)? (দাও|দেখাও)/)) return energyHint(e, 5);
  if (!e.seen && has(/\b(which|who|what)\b.*\b(more|further|farther|wins?|answer)\b|\b(tell|give|show)( me)? (the )?answer\b|কোনটা.*বেশি|উত্তর(টা)? (বলো|দাও|কী|কি)/)) return why(e);
  if (e.seen && has(/\b(double|twice)\b.*\b(speed|fast|velocity)\b|\b(speed|velocity)\b.*\b(doubles?|twice)\b|\btwice as fast\b|বেগ.*দ্বিগুণ|গতি.*দ্বিগুণ/)) {
    const [one, two] = [joules(e.a), joules({ m: e.a.m, v: 2 * e.a.v })];
    return { asks: [], acts: ["show-graph"], says: [t(`Twice the speed gives four times the energy, because the speed is multiplied in twice. ${n(e.a.m)} kg: ${amount(one)} at ${kmh(e.a.v)} km/h, ${amount(two)} at ${kmh(2 * e.a.v)} km/h.`, `দ্বিগুণ বেগে শক্তি চারগুণ, কারণ বেগ দুবার গুণ হয়। ${n(e.a.m)} kg: ${kmh(e.a.v)} km/h বেগে ${amount(one)}, ${kmh(2 * e.a.v)} km/h বেগে ${amount(two)}।`)] };
  }
  if (e.seen && has(/\bwhy\b.*(\bhalf\b|½|0\.5)|কেন.*(অর্ধেক|½|0\.5)/)) return { asks: [], acts: [], says: [t("The car starts from zero and gains speed steadily while it is pushed, so its average speed is half of the end speed. Force times distance then gives one half of m · v · v.", "গাড়ি শূন্য থেকে শুরু করে সমানভাবে বেগ বাড়ায়, তাই গড় বেগ শেষ বেগের অর্ধেক। বল × দূরত্ব থেকে তখন আসে m · v · v এর অর্ধেক।")] };
  if (e.code && !e.run && has(MY_CODE)) return RUN_FIRST;
  if (e.run && has(/\bmy (code|function|program)\b|কোড|ফাংশন/) && has(/\b(why|wrong|what|fix|help|check|right)\b|কেন|ভুল|ঠিক/))
    return !e.run.right ? codeHelp(e, level) : { asks: [], acts: ["show-code"], says: [t("Your function passed the tests here. That is a test, not a proof.", "তোমার ফাংশন এখানকার পরীক্ষাগুলো পাস করেছে। এটা পরীক্ষা, প্রমাণ নয়।")] };
  if (has(/\b(hint|stuck|clue|help( me)?$|what (now|next)|what (should|do|can) i (do|try))\b|ইঙ্গিত|আটকে|এখন কী|এরপর কী/)) return energyHint(e, level);
  if (has(/^(but )?why\b.*\b(happen\w*|further|farther|more|car|truck|this|that|push\w*)\b|^((but )?why[ ?]*)+$|\beta keno\b|কেন (হলো|এমন)|^(কেন[ ?]*)+$/)) return energyMove(e, "why", level);
  return null;
}
