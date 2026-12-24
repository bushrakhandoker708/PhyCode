import { brakeRun } from "../labs/brake.ts";
import { onlyEnglish, t, type T } from "./words.ts";

/**
 * "Why did this happen?" answered from the run on the screen. Every number is worked out here from that run, with the model of the checker.
 * What the run does not show is said to be unknown: a wrong answer proves that something is wrong, not why.
 */
export interface RunSeen {
  title: string;
  passed: boolean;
  /** One test: how the function was called, what it returned and what was right. */
  call?: string;
  got?: string;
  want?: string;
  /** Python stopped, in plain words. */
  error?: string;
  /** The code gives the same answer whatever the inputs are. */
  constant?: boolean;
  /** The braking problem: the learner's decision and the last safe one, in seconds. */
  brake?: { v: number; D: number; a: number; got: number; want: number };
  /** What the Misconception Detective measured on the page, and the question it asks. */
  belief?: { says: string; ask: string };
  /** What a check of the mission proved. */
  finding?: { title: string; evidence: string };
  /** The page can go back to the moment where the two answers part, or play the run again. */
  can?: "rewind" | "replay";
}
const n = (x: number, places = 2) => String(Number(x.toFixed(places)));
const REWIND = t("Shall we go back to the moment where the two answers part?", "দুটো উত্তর যেখানে আলাদা হলো, সেই মুহূর্তে ফিরে যাব?");

function braking({ v, D, a, got, want }: NonNullable<RunSeen["brake"]>, can: boolean): T[] {
  const mine = brakeRun({ v, D, a, wait: Math.max(0, got) });
  const needs = brakeRun({ v, D, a, wait: 0 }).stop;
  if (want < 0)
    return got < 0 ? [] : [
      t(`Nobody could stop here. Even braking at once needs ${n(needs, 1)} metres, and the barrier is ${n(D, 1)} metres away.`, `এখানে কেউ থামতে পারত না। সঙ্গে সঙ্গে ব্রেক করলেও ${n(needs, 1)} মিটার লাগে, আর বাধা ${n(D, 1)} মিটার দূরে।`),
      t(`Your code still gave a moment to brake: ${n(got)} s. The problem asks for −1 when it is already too late.`, `তবু তোমার কোড ব্রেক করার একটা সময় দিয়েছে: ${n(got)} s। আগেই দেরি হয়ে গেলে −1 দিতে হবে।`),
    ];
  if (got < 0) return [t(`Your code said it was already too late. It was not: the driver still had ${n(want)} seconds.`, `তোমার কোড বলেছে আগেই দেরি হয়ে গেছে। তা নয়: চালকের হাতে আরও ${n(want)} সেকেন্ড ছিল।`)];
  const gap = got - want;
  if (gap > 0)
    return [
      t(`Your car started braking ${n(gap)} seconds later than the latest safe decision allowed by this model.`, `এই মডেলে নিরাপদ থাকার শেষ মুহূর্তের ${n(gap)} সেকেন্ড পরে তোমার গাড়ি ব্রেক করেছে।`),
      t(`At ${n(v, 1)} m/s, that delay used up another ${n(v * gap, 1)} metres.${mine.touch ? ` So the car was still doing ${n(mine.touch.v * 3.6, 1)} km/h at the barrier.` : ""}`, `${n(v, 1)} m/s বেগে ওই দেরিতে আরও ${n(v * gap, 1)} মিটার চলে গেছে।${mine.touch ? ` তাই বাধার কাছে গাড়ির বেগ তখনো ${n(mine.touch.v * 3.6, 1)} km/h।` : ""}`),
      ...(can ? [REWIND] : []),
    ];
  return [
    t(`Nothing crashed. Your car braked ${n(-gap)} seconds earlier than it had to, and stopped ${n(-mine.over, 1)} metres before the barrier.`, `কোনো ধাক্কা লাগেনি। তোমার গাড়ি দরকারের ${n(-gap)} সেকেন্ড আগে ব্রেক করেছে, আর বাধার ${n(-mine.over, 1)} মিটার আগে থেমেছে।`),
    t("That is safe, but the problem asks for the last safe moment.", "এটা নিরাপদ, কিন্তু প্রশ্নে শেষ নিরাপদ মুহূর্তটা চাওয়া হয়েছে।"),
    ...(can ? [REWIND] : []),
  ];
}

/** What happened in this run, in at most four short sentences. */
export function happened(run: RunSeen): T[] {
  if (run.passed) return [t("Your last run passed every test, so there is nothing to explain away. Change something and run it again.", "শেষ রানে সব পরীক্ষা পাস করেছে, তাই ভুলের কিছু নেই। কিছু একটা বদলে আবার চালাও।")];
  if (run.error) return [t(`Python stopped before there was an answer. ${run.error}`, `উত্তর পাওয়ার আগেই পাইথন থেমে গেছে। ${run.error}`)];
  const says = run.brake && [run.brake.v, run.brake.D, run.brake.a, run.brake.got, run.brake.want].every(Number.isFinite) ? braking(run.brake, run.can === "rewind") : [];
  if (run.constant) says.unshift(t("Your code never uses its inputs, so it gives the same answer in every situation.", "তোমার কোড ইনপুটগুলো ব্যবহারই করে না, তাই সব অবস্থায় একই উত্তর দেয়।"));
  if (says.length) return says;
  if (run.finding) return [onlyEnglish(`${run.finding.title}. ${run.finding.evidence}`)];
  if (run.belief) return [onlyEnglish(run.belief.says), onlyEnglish(run.belief.ask)];
  if (run.call && run.got !== undefined && run.want !== undefined)
    return [
      t(`The test called ${run.call}. Your code returned ${run.got}, and the right answer is ${run.want}.`, `পরীক্ষায় ডাকা হয়েছে ${run.call}। তোমার কোড দিয়েছে ${run.got}, সঠিক উত্তর ${run.want}।`),
      t("That shows that something is wrong, not yet why. Which line makes that number?", "এতে বোঝা যায় কিছু একটা ভুল, কেন ভুল তা এখনো নয়। কোন লাইন থেকে ওই সংখ্যাটা আসছে?"),
    ];
  return [t("I can see that the run failed, but not why. Open the result and ask me about one failed test.", "রানটা ব্যর্থ হয়েছে দেখছি, কিন্তু কেন তা দেখছি না। ফলাফল খুলে একটা ব্যর্থ পরীক্ষা নিয়ে জিজ্ঞেস করো।")];
}
/** The words students use for it, in English, Bengali and Romanised Bengali after its words were put into English. */
export const asksWhy = (text: string) =>
  /^(so |but |and |ok |wait )*(why|how come)( did| does| has| is)? (this|that|it|the car|my car|the rocket|my rocket)( \w+)? ?(happen\w*|crash\w*|fail\w*|hit\w*|stop\w*|fell|fall\w*|go wrong|went wrong|explode\w*)\b/.test(text) ||
  /^(so |but |and )*what (just )?(happened|went wrong)\b|^(this|it|the car|my car|the rocket)? ?why (happen|crash|fail|hit|fall)\w*\b/.test(text) ||
  /কেন (এমন|এটা|এরকম)?\s*(হলো|হল|হয়েছে|ক্র্যাশ|ধাক্কা)|(এটা|এমন|গাড়ি\S*|রকেট\S*) কেন .*(হলো|হল|হয়েছে|ক্র্যাশ|ধাক্কা|পড়ে গেল)|কী (হলো|হয়েছিল|ঘটল)/.test(text);
