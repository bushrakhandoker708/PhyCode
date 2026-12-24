import { brakeRun, REACTION } from "../labs/brake.ts";
import type { Partner } from "./partner.ts";
import { t, type T } from "./words.ts";

/**
 * Phi inside "Can you stop before the barrier?". Every number comes from the student's own tries and from the model of the checker.
 * The last safe moment is what the student looks for, so it is not told before a try has shown it or the whole method is asked for.
 */
export interface Stop {
  id: string;
  /** Speed in m/s, metres to the barrier, the reaction time in seconds and the braking in m/s². */
  v: number;
  D: number;
  reaction: number;
  a: number;
  /** Seconds until the decision, the speed at the barrier in m/s or null, and the metres past the barrier: below zero there was room left. */
  tries: { wait: number; hit: number | null; over: number }[];
  guess?: number;
  code?: "whole" | "broken";
  /** What the student's own latest_brake gave. */
  run?: { args: [number, number, number]; result: number | null; right: boolean };
}
export const STOP_METHOD = `def latest_brake(v, D, a):
    t = (D - v * v / (2 * a)) / v - 0.7
    if t < 0:
        return -1
    return t`;

const L = {
  hint: t("Give me a hint", "একটা ইঙ্গিত দাও"), next: t("Next hint", "পরের ইঙ্গিত"), whole: t("Show the whole method", "পুরো পদ্ধতিটা দেখাও"), alone: t("I try it myself", "আমি নিজে চেষ্টা করি"),
};
/** A question about the code on an investigation page, before it was run there. */
export const MY_CODE = /\b(my|this|the) (code|function|program)\b|কোড|ফাংশন/;
export const RUN_FIRST: Partner = { asks: [{ label: L.hint, arg: "hint" }], acts: ["show-code"], says: [t("Run it here first and let it finish. Then I look at the number it gives and compare it with the physics.", "আগে এখানে চালাও, শেষ হতে দাও। তারপর আমি তার দেওয়া সংখ্যাটা দেখে পদার্থবিজ্ঞানের সাথে মেলাব।")] };
const n = (x: number, places = 2) => String(Number(x.toFixed(places)));
/** The three parts of the way: waiting, reacting, braking. */
export const parts = ({ v, a }: { v: number; a: number }, wait: number) => ({ wait: v * wait, react: v * REACTION, brake: (v * v) / (2 * a) });
const best = ({ v, D, a }: { v: number; D: number; a: number }) => (D - (v * v) / (2 * a)) / v - REACTION;
/** Somebody has shown the moment: a try that stopped within half a metre of the barrier. */
export const nailed = (s: Stop) => s.tries.some(({ hit, over }) => hit === null && over > -0.5);

function why(s: Stop): Partner {
  const last = s.tries[s.tries.length - 1];
  const asks = [{ label: L.hint, arg: "hint" as const }];
  if (!last) {
    // The page opens with a run of its own wrong code, which leaves room for braking and nothing else.
    const p = parts(s, (s.D - (s.v * s.v) / (2 * s.a)) / s.v);
    return { asks, acts: [], says: [t(`You have not driven yourself yet. The run at the start followed the page's code: ${n(p.wait, 1)} m of waiting and ${n(p.brake, 1)} m of braking fill the ${n(s.D, 1)} m exactly. What does the car still do between the decision and the brakes?`, `তুমি নিজে এখনো চালাওনি। শুরুর চালানোটা ছিল পাতার কোডের: ${n(p.wait, 1)} m অপেক্ষা আর ${n(p.brake, 1)} m ব্রেকিং মিলে ঠিক ${n(s.D, 1)} m। সিদ্ধান্ত আর ব্রেকের মাঝখানে গাড়ি আর কী করে?`)] };
  }
  const p = parts(s, last.wait);
  const sum = t(`You drove ${n(p.wait, 1)} m while waiting, ${n(p.react, 1)} m while reacting, and braking needs ${n(p.brake, 1)} m. Together that is ${n(p.wait + p.react + p.brake, 1)} m, and the barrier is ${n(s.D, 1)} m away.`, `অপেক্ষায় গেছে ${n(p.wait, 1)} m, প্রতিক্রিয়ায় ${n(p.react, 1)} m, আর ব্রেক করতে লাগে ${n(p.brake, 1)} m। মোট ${n(p.wait + p.react + p.brake, 1)} m, আর বাধা ${n(s.D, 1)} m দূরে।`);
  if (last.hit !== null)
    return { asks, acts: ["show-last"], says: [sum, t(`So the car was still doing ${n(last.hit * 3.6, 1)} km/h at the barrier. Which of the three parts can you change?`, `তাই বাধায় গাড়ির বেগ তখনো ${n(last.hit * 3.6, 1)} km/h। তিনটা অংশের কোনটা তুমি বদলাতে পারো?`)] };
  return { asks, acts: ["show-last"], says: [sum, nailed(s) ? t("That is as late as it gets in this model.", "এই মডেলে এর চেয়ে দেরি করা যায় না।") : t(`You stopped with ${n(-last.over, 1)} m to spare. How much longer could you have waited?`, `${n(-last.over, 1)} m বাকি থাকতে থেমেছ। আর কতক্ষণ অপেক্ষা করা যেত?`)] };
}

/** What a wrong result of the function looks like. Each cause is only named when its number fits exactly. */
export function slip({ args: [v, D, a], result }: NonNullable<Stop["run"]>): T | null {
  if (result === null || !Number.isFinite(result)) return null;
  const want = best({ v, D, a });
  const is = (x: number) => Number.isFinite(x) && Math.abs(result - x) < 1e-3;
  if (want < 0) return result === -1 ? null : result < 0 ? t("It is already too late in this case, and your code gives a time in the past. What does the problem ask for then?", "এখানে আগেই দেরি হয়ে গেছে, আর তোমার কোড অতীতের একটা সময় দিচ্ছে। তখন প্রশ্নে কী ফেরত দিতে বলা হয়েছে?") : t("Here nobody could stop in time, but your code still gives a moment to brake.", "এখানে কেউ সময়মতো থামতে পারত না, তবু তোমার কোড ব্রেক করার একটা সময় দিচ্ছে।");
  if (is(want + REACTION)) return t("Your answer is exactly 0.7 s too late. What does the driver do in the first 0.7 s?", "তোমার উত্তর ঠিক 0.7 s বেশি। প্রথম 0.7 সেকেন্ডে চালক কী করে?");
  if (is((D - v / (2 * a)) / v - REACTION)) return t("Your number fits a braking distance of v / (2a). If the speed doubles, does the braking distance only double?", "তোমার সংখ্যাটা v / (2a) ব্রেকিং দূরত্বের সাথে মেলে। বেগ দ্বিগুণ হলে ব্রেকিং দূরত্ব কি শুধু দ্বিগুণ হয়?");
  if (is((D - (v * v) / a) / v - REACTION)) return t("Your number fits a braking distance of v² / a. The car gets slower while it brakes. What is its average speed?", "তোমার সংখ্যাটা v² / a ব্রেকিং দূরত্বের সাথে মেলে। ব্রেক করার সময় গাড়ি ধীর হয়। তখন গড় বেগ কত?");
  if (is(D / v - REACTION)) return t("Your number leaves no room for braking at all. How far does the car still roll after the brakes work?", "তোমার সংখ্যায় ব্রেক করার জন্য কোনো জায়গা রাখা হয়নি। ব্রেক কাজ শুরু করার পর গাড়ি আর কত দূর যায়?");
  if (is(D - (v * v) / (2 * a) - v * REACTION)) return t("Your number is a distance in metres. The question asks for a time. How do you turn one into the other?", "তোমার সংখ্যাটা মিটারে, একটা দূরত্ব। প্রশ্নে সময় চাওয়া হয়েছে। একটাকে আরেকটায় কীভাবে বদলাবে?");
  if (result === -1) return t("Your code says it is already too late, but this car can still stop.", "তোমার কোড বলছে আগেই দেরি হয়ে গেছে, কিন্তু এই গাড়িটা এখনো থামতে পারে।");
  return null;
}
function codeHelp(s: Stop, level: number): Partner {
  const { args, result } = s.run!;
  const [v, D, a] = args;
  const asks: Partner["asks"] = level < 4 ? [{ label: L.next, arg: "hint" }] : [{ label: L.whole, arg: "whole" }, { label: L.alone, arg: "alone" }];
  const base = { level, asks, acts: ["show-code"] };
  const call = `latest_brake(${args.map((x) => n(x)).join(", ")})`;
  if (level <= 1) {
    if (result === null) return { ...base, says: [t(`${call} gave no number back. Which line should return it?`, `${call} কোনো সংখ্যা ফেরত দেয়নি। কোন লাইনটার ফেরত দেওয়ার কথা?`)] };
    const drive = best({ v, D, a }) >= 0 && result >= 0 ? brakeRun({ v, D, a, wait: result }) : null;
    const did = !drive ? t(`${call} returned ${n(result)}.`, `${call} ফেরত দিয়েছে ${n(result)}।`)
      : drive.touch ? t(`${call} returned ${n(result)} s. A car that waits so long hits the barrier at ${n(drive.touch.v * 3.6, 1)} km/h.`, `${call} ফেরত দিয়েছে ${n(result)} s। এতক্ষণ অপেক্ষা করলে গাড়ি ${n(drive.touch.v * 3.6, 1)} km/h বেগে বাধায় লাগে।`)
      : t(`${call} returned ${n(result)} s. That car stops ${n(-drive.over, 1)} m before the barrier, so it could have waited longer.`, `${call} ফেরত দিয়েছে ${n(result)} s। ওই গাড়ি বাধার ${n(-drive.over, 1)} m আগে থামে, তাই আরও অপেক্ষা করা যেত।`);
    return { ...base, says: [did, slip(s.run!) ?? t("I see that the number is wrong, not yet why. Which part of the way does each term of your line stand for?", "সংখ্যাটা ভুল দেখছি, কেন ভুল তা এখনো নয়। তোমার লাইনের প্রতিটা অংশ পথের কোন অংশ বোঝায়?")] };
  }
  return { ...ladder(level), asks, acts: ["show-code"] };
}
/** Steps two to five are the same for the picture and for the code. */
function ladder(level: number): Partner {
  if (level === 2)
    return { level, asks: [], acts: ["show-last"], says: [t("Look at the three coloured parts of the way: waiting, reacting, braking. Two of them do not depend on when you decide.", "পথের তিনটা রঙিন অংশ দেখো: অপেক্ষা, প্রতিক্রিয়া, ব্রেক। কখন সিদ্ধান্ত নাও, তার উপর দুটো নির্ভর করে না।"), t("Take those two away from the whole distance. What is left for waiting?", "পুরো দূরত্ব থেকে ওই দুটো বাদ দাও। অপেক্ষার জন্য কতটা থাকে?")] };
  if (level === 3)
    return { level, asks: [], acts: ["show-last"], maths: [{ left: "D", right: "v * (t + 0.7) + v**2 / (2 * a)", note: t("t is the time you may wait", "t হলো যতক্ষণ অপেক্ষা করা যায়") }], says: [t("At the last safe moment the three parts fill the distance exactly. Which steps leave t alone on one side?", "শেষ নিরাপদ মুহূর্তে তিনটা অংশ মিলে ঠিক পুরো দূরত্ব হয়। t কে একা এক পাশে আনতে কী কী করবে?")] };
  const [v, D, a] = [10, 30, 5];
  const p = parts({ v, a }, 0);
  return { level: 4, asks: [], acts: [], says: [
    t(`Other numbers: ${v} m/s, ${D} m to go, braking at ${a} m/s². Braking takes ${n(p.brake)} m and reacting ${n(p.react)} m. That leaves ${n(D - p.brake - p.react)} m for waiting.`, `অন্য সংখ্যা: ${v} m/s, সামনে ${D} m, ব্রেক ${a} m/s²। ব্রেকে লাগে ${n(p.brake)} m, প্রতিক্রিয়ায় ${n(p.react)} m। অপেক্ষার জন্য থাকে ${n(D - p.brake - p.react)} m।`),
    t(`At ${v} m/s those metres last ${n(best({ v, D, a }))} s. Now do the same with your car.`, `${v} m/s বেগে ওই পথ যেতে লাগে ${n(best({ v, D, a }))} s। এবার তোমার গাড়ির জন্য একই কাজ করো।`),
  ] };
}

export function stopHint(s: Stop, level: number): Partner {
  if (level >= 5) {
    const w = best(s);
    return { level: 5, asks: [], acts: s.code ? ["show-code"] : ["show-last"], code: STOP_METHOD, says: [
      t("Take the braking distance away from the whole distance, divide by the speed, and take away the reaction time. If that is below zero, it is already too late: return −1.", "পুরো দূরত্ব থেকে ব্রেকিং দূরত্ব বাদ দাও, বেগ দিয়ে ভাগ করো, তারপর প্রতিক্রিয়ার সময় বাদ দাও। শূন্যের নিচে হলে আগেই দেরি হয়ে গেছে: −1 ফেরত দাও।"),
      w < 0 ? t("For your car it is already too late.", "তোমার গাড়ির জন্য আগেই দেরি হয়ে গেছে।") : t(`For your car that is ${n(w)} s.`, `তোমার গাড়ির জন্য সেটা ${n(w)} s।`),
    ] };
  }
  if (s.run && !s.run.right) return codeHelp(s, level);
  const asks: Partner["asks"] = level < 4 ? [{ label: L.next, arg: "hint" }] : [{ label: L.whole, arg: "whole" }, { label: L.alone, arg: "alone" }];
  if (level > 1) return { ...ladder(level), asks };
  if (!s.tries.length) return { level: 1, asks, acts: [], says: [t("When you decide to brake, does the car start to slow down at once? What happens in between?", "ব্রেক করার সিদ্ধান্ত নিলেই কি গাড়ি সঙ্গে সঙ্গে ধীর হতে শুরু করে? মাঝখানে কী হয়?")] };
  return { ...why(s), level: 1, asks };
}

export const stopMoment = (s: Stop) => [s.tries.length, s.run && `${s.run.args.join(" ")} ${s.run.result}`].join("/");
export function stopMove(s: Stop, move: string, level: number): Partner {
  if (move === "whole") return stopHint(s, 5);
  if (move === "alone") return { asks: [], acts: s.tries.length ? ["show-last"] : [], says: [t("Good. Everything is where you left it.", "বেশ। সবকিছু যেখানে ছিল সেখানেই আছে।")] };
  if (move === "why" || move === "status" || move === "check") return s.run && !s.run.right ? codeHelp(s, 1) : why(s);
  return stopHint(s, level);
}
export function stopFor(s: Stop, text: string, level: number): Partner | null {
  const has = (words: RegExp) => words.test(text);
  if (has(/\b(whole|full|complete|entire) (method|solution|answer|code)\b|\b(show|give|tell)( me)? (the )?(solution|method)\b|\bjust (tell|solve|show)\b|পুরো (সমাধান|পদ্ধতি|উত্তর)|সমাধান(টা)? (দাও|দেখাও|বলো)/)) return stopHint(s, 5);
  if (has(/\b(tell|give|show)( me)? (the )?(right |correct |final )?answer\b|\bwhat( is|'?s) the (answer|(latest|last|right|best) (safe )?(moment|time))\b|\bwhen (should|must|do|can) i brake\b|উত্তর(টা)? (বলো|দাও|কী|কি)/))
    return { asks: [{ label: L.hint, arg: "hint" }, { label: L.whole, arg: "whole" }], acts: [], says: [t("Your drives can find that moment. I can help you with the next step, or show the whole method.", "তোমার গাড়ি চালানো থেকেই মুহূর্তটা বের হবে। পরের ধাপে সাহায্য করতে পারি, বা পুরো পদ্ধতিটা দেখাতে পারি।")] };
  if (has(/\b(double|twice)\b.*\b(speed|fast|velocity)\b|\bspeed\b.*\b(doubles?|twice)\b|\btwice as fast\b|বেগ.*দ্বিগুণ|গতি.*দ্বিগুণ/)) {
    const [one, two] = [parts(s, 0), parts({ v: 2 * s.v, a: s.a }, 0)];
    return { asks: [], acts: [], says: [
      t("Not all of it. Reacting grows with v, so it doubles. Braking grows with v², so it becomes four times as long.", "পুরোটা নয়। প্রতিক্রিয়ার দূরত্ব v এর সাথে বাড়ে, তাই দ্বিগুণ হয়। ব্রেকিং দূরত্ব v² এর সাথে বাড়ে, তাই চার গুণ হয়।"),
      t(`From ${n(s.v)} to ${n(2 * s.v)} m/s: reacting ${n(one.react, 1)} m becomes ${n(two.react, 1)} m, braking ${n(one.brake, 1)} m becomes ${n(two.brake, 1)} m.`, `${n(s.v)} থেকে ${n(2 * s.v)} m/s এ: প্রতিক্রিয়া ${n(one.react, 1)} m থেকে ${n(two.react, 1)} m, ব্রেক ${n(one.brake, 1)} m থেকে ${n(two.brake, 1)} m।`),
    ] };
  }
  if (has(/\bwhy\b.*\b(square|squared|v\*\*2|v \* v)\b|\bv² ?\?|বর্গ/)) return { asks: [], acts: [], maths: [{ left: "d", right: "v**2 / (2 * a)" }], says: [t("A faster car needs longer to stop, and it also covers more ground in every second of that. The speed counts twice.", "দ্রুত গাড়ির থামতে সময় বেশি লাগে, আবার সেই সময়ের প্রতি সেকেন্ডে সে পথও বেশি যায়। তাই বেগ দুবার গোনা হয়।")] };
  if (has(/\b(area|graph)\b|গ্রাফ|ক্ষেত্রফল/)) return { asks: [{ label: L.hint, arg: "hint" }], acts: ["show-last"], says: [t("Speed times time is distance. On the graph that is height times width, so the area under the line is the way the car went. While braking it is a triangle: half as much.", "বেগ গুণ সময় হলো দূরত্ব। গ্রাফে সেটা উচ্চতা গুণ প্রস্থ, তাই রেখার নিচের ক্ষেত্রফলই গাড়ির পথ। ব্রেকের সময় সেটা ত্রিভুজ: অর্ধেক।")] };
  if (s.code && !s.run && has(MY_CODE)) return RUN_FIRST;
  if (s.run && has(/\bmy (code|function|program)\b|কোড|ফাংশন/) && has(/\b(why|wrong|what|fix|help|check|right)\b|কেন|ভুল|ঠিক/))
    return !s.run.right ? codeHelp(s, level) : { asks: [], acts: ["show-code"], says: [t("Your function passed the tests here. That is a test, not a proof.", "তোমার ফাংশন এখানকার পরীক্ষাগুলো পাস করেছে। এটা পরীক্ষা, প্রমাণ নয়।")] };
  if (has(/\b(hint|stuck|clue|help( me)?$|what (now|next)|what (should|do|can) i (do|try))\b|ইঙ্গিত|আটকে|এখন কী|এরপর কী/)) return stopHint(s, level);
  return null;
}
