import { t, type T } from "./words.ts";

/**
 * Phi inside a search investigation ("Escape Earth in 10 launches"). Everything it says about the launches is worked out here from the
 * launches themselves. Nothing is invented and no model is asked. Help comes in five steps; the last one only when the student asks for it.
 * The speed that is looked for is never told before the student's own launches have found it.
 */
export interface Seek {
  id: string;
  /** How many candidates there are, in rising order, and how many tests are allowed. At least one candidate works. */
  count: number;
  budget: number;
  /** The value of a place is first + place * step. */
  first: number;
  step: number;
  unit: string;
  /** The tests in the order in which they were made, by place, and what the page's own physics said. */
  tries: { at: number; ok: boolean }[];
  /** What the student left open by hand, both ends included. */
  open?: [number, number];
  /** The prediction from before the first test. */
  guess?: number;
  /** The page has told the name of the method. */
  named?: boolean;
  code?: "whole" | "broken";
  /** The test, by its number in the list, after which the student crossed out the real answer. A fact of the page. */
  lost?: number;
  /** What the student's own function did when it was run: the place it returned, and how many tests it made. */
  run?: { result: number | null; calls: number; right: boolean };
}
export interface Partner {
  says: T[];
  level?: number;
  /** Written like Python, because the page reads and draws it. */
  maths?: { left?: string; right: string; note?: T }[];
  code?: string;
  /** Buttons that ask Phi for something else, by name. */
  asks: { label: T; arg: Move }[];
  /** Buttons that show something on the page, from the closed list. */
  acts: string[];
}
export type Move = "hint" | "whole" | "status" | "check" | "why" | "million" | "alone";

export const METHOD = `def first_escape(speeds):
    low = 0
    high = len(speeds) - 1
    while low < high:
        mid = (low + high) // 2
        if escapes(speeds[mid]):
            high = mid
        else:
            low = mid + 1
    return speeds[low]`;

const L = {
  hint: t("Give me a hint", "একটা ইঙ্গিত দাও"), next: t("Next hint", "পরের ইঙ্গিত"), whole: t("Show the whole method", "পুরো পদ্ধতিটা দেখাও"),
  alone: t("I try it myself", "আমি নিজে চেষ্টা করি"), check: t("Check my plan so far", "আমার কৌশলটা দেখো"), tell: t("Tell me", "বলো"),
};

/** What the tests prove: the places that can still be the first one that works. */
export function left({ count, tries }: Seek): [number, number] {
  let [low, high] = [0, count - 1];
  for (const { at, ok } of tries) ok ? (high = Math.min(high, at)) : (low = Math.max(low, at + 1));
  return [low, high];
}
/** The tests that are enough for n candidates in the worst case. */
export const enough = (n: number) => Math.ceil(Math.log2(Math.max(1, n)));
/** What each test did to the range. A test whose result was already known leaves it as it was. */
export function steps(seek: Seek) {
  return seek.tries.map(({ at, ok }, i) => {
    const before = left({ ...seek, tries: seek.tries.slice(0, i) });
    const after = left({ ...seek, tries: seek.tries.slice(0, i + 1) });
    const size = ([a, b]: [number, number]) => b - a + 1;
    // The best place leaves at most half, rounded up, whatever happens.
    const worst = at < before[0] || at >= before[1] ? size(before) : Math.max(at - before[0] + 1, before[1] - at);
    return { at, ok, before: size(before), after: size(after), worst, wasted: size(before) === size(after) };
  });
}
const places = (step: number) => Math.max(0, Math.ceil(-Math.log10(step) - 1e-9));
const num = (n: number) => n.toLocaleString("en");
export const valueAt = (s: Seek, place: number) => `${(s.first + place * s.step).toFixed(places(s.step))} ${s.unit}`;
const launches = (n: number) => t(`${n} ${n === 1 ? "launch" : "launches"}`, `${n}টা উৎক্ষেপণ`);

/** The facts of the moment, from the launches only. */
function now(s: Seek) {
  const [low, high] = left(s);
  const list = steps(s);
  return { low, high, open: high - low + 1, list, last: list[list.length - 1], rest: s.budget - s.tries.length, found: low === high && s.tries.some(({ at, ok }) => ok && at === low) };
}
/** Someone who goes on step by step: three useful launches in a row that each could only take away a small piece. */
const creeping = (list: ReturnType<typeof steps>) => list.length >= 3 && list.slice(-3).every(({ worst, before }) => worst > before * 0.85);

function ended(s: Seek): Partner | null {
  const n = now(s);
  if (n.found)
    return { says: [
      t(`You found it: ${valueAt(s, n.low)} is the slowest speed that escapes here, after ${launches(s.tries.length).en}. Everything slower is ruled out by your own launches.`, `পেয়ে গেছ: এখানে ${valueAt(s, n.low)} সবচেয়ে ধীর যে গতি মুক্তি পায়, ${launches(s.tries.length).bn} লেগেছে। এর চেয়ে ধীর সবগুলো তোমার উৎক্ষেপণেই বাদ পড়েছে।`),
    ], asks: [{ label: L.check, arg: "check" }], acts: ["show-range"] };
  if (n.rest <= 0)
    return { says: [
      t(`All ${s.budget} launches are used, and ${num(n.open)} speeds are still possible. That is what your launches could prove.`, `${s.budget}টা উৎক্ষেপণই শেষ, এখনো ${num(n.open)}টা গতি সম্ভব। তোমার উৎক্ষেপণ থেকে এটুকুই প্রমাণ হয়।`),
      t("Which launch took away the fewest speeds?", "কোন উৎক্ষেপণে সবচেয়ে কম গতি বাদ পড়েছে?"),
    ], asks: [{ label: L.check, arg: "check" }, { label: L.whole, arg: "whole" }], acts: ["show-range"] };
  return null;
}

/** What the student crossed out although no test proves it. The answer may be in there, and Phi does not say whether it is. */
function unproved(s: Seek): Partner | null {
  const n = now(s);
  const [low, high] = s.open ?? [n.low, n.high];
  const asks: Partner["asks"] = [{ label: L.hint, arg: "hint" }];
  const kept = s.tries.some(({ at, ok }) => ok && at === n.high);
  if (low <= n.low && high >= n.high && s.lost === undefined) return null;
  if (high < n.high && kept)
    return { asks, acts: ["show-range"], says: [t(`${valueAt(s, n.high)} escaped, and you crossed it out. Is there a slower one that you have already seen escape?`, `${valueAt(s, n.high)} মুক্তি পেয়েছিল, আর তুমি সেটা কেটে দিয়েছ। এর চেয়ে ধীর কোনোটাকে কি মুক্তি পেতে দেখেছ?`), t("Until then it can still be the answer, so keep it.", "না দেখা পর্যন্ত সেটাই উত্তর হতে পারে, তাই রেখে দাও।")] };
  const when = s.lost !== undefined && s.tries[s.lost] ? t(` Look again at what you crossed out after launch ${s.lost + 1}.`, ` ${s.lost + 1} নম্বর উৎক্ষেপণের পরে কী কেটেছ, আবার দেখো।`) : t(" Which launch made you cross it out?", " কোন উৎক্ষেপণ দেখে কেটেছিলে?");
  return { asks, acts: ["show-range"], says: [t(`Something is crossed out that no launch has ruled out.${when.en}`, `এমন কিছু কাটা হয়েছে, যা কোনো উৎক্ষেপণ বাদ দেয়নি।${when.bn}`)] };
}

/** Help with the student's own function: before its first run, and after a run that was not right. */
function codeHelp(s: Seek, level: number): Partner {
  const n = now(s);
  const asks: Partner["asks"] = level < 4 ? [{ label: L.next, arg: "hint" }] : [{ label: L.whole, arg: "whole" }, { label: L.alone, arg: "alone" }];
  const base = { level, asks, acts: ["show-code"] };
  if (s.code === "broken" && level < 4)
    return { ...base, says: [level <= 1 ? t("Read what this version does when speeds[mid] escapes. Which speed does it throw away, and is it sure about that one?", "speeds[mid] মুক্তি পেলে এই কোডটা কী করে, পড়ো। কোন গতিটা সে ফেলে দেয়, আর সেটা নিয়ে কি সে নিশ্চিত?")
      : level === 2 ? t("It goes wrong only for some lists. Think about where the first speed that escapes must sit.", "সব তালিকায় ভুল হয় না। প্রথম যে গতি মুক্তি পায়, সেটা কোথায় থাকলে ভুল হবে ভাবো।")
      : t("Make mid hit the first one that escapes. Work out mid for low = 0 and high = the last place, then put the answer there.", "mid যেন ঠিক প্রথম সফলটায় পড়ে। low = 0 আর high = শেষ ঘর ধরে mid বের করো, তারপর উত্তরটা সেখানে রাখো।")] };
  if (!s.run && level <= 1)
    return { ...base, says: [t("Think of your own launches. After one that escaped, which speeds did you keep? Was the one you had just launched among them?", "নিজের উৎক্ষেপণগুলোর কথা ভাবো। একটা মুক্তি পাওয়ার পর কোন গতিগুলো রেখেছিলে? যেটা এইমাত্র ছাড়লে, সেটাও কি ছিল?"), t("Now say that with low, high and mid.", "এবার সেটা low, high আর mid দিয়ে বলো।")] };
  const { result, calls } = s.run ?? { result: null, calls: 0 };
  // A run that was stopped has no count, so none is claimed.
  if (s.run && result === null && !calls && level <= 1)
    return { ...base, says: [t("Your function gave no speed back. Either Python stopped at a line, or a round goes by in which neither low nor high changes. Then the loop never ends.", "তোমার ফাংশন কোনো গতি ফেরত দেয়নি। হয় পাইথন কোনো লাইনে থেমে গেছে, নয়তো এমন রাউন্ড আছে যেখানে low বা high কোনোটাই বদলায় না। তখন লুপ কখনো শেষ হয় না।"), t("Which one does the page show?", "পাতায় কোনটা দেখাচ্ছে?")] };
  const did = result === null ? t(`Your function made ${launches(calls).en} and returned no speed.`, `তোমার ফাংশন ${launches(calls).bn} করেছে, কিন্তু কোনো গতি ফেরত দেয়নি।`)
    : t(`Your function returned ${valueAt(s, result)} after ${launches(calls).en}. That is not the slowest speed that escapes.`, `তোমার ফাংশন ${launches(calls).bn} করে ${valueAt(s, result)} ফেরত দিয়েছে। মুক্তি পাওয়ার সবচেয়ে ধীর গতি এটা নয়।`);
  if (level <= 1)
    return { ...base, says: [did, result === null ? t("Which line should hand the answer back, and does Python ever get there?", "কোন লাইনটা উত্তর ফেরত দেওয়ার কথা, আর পাইথন কি সেখানে পৌঁছায়?")
      : n.found && result < n.low ? t("Your own launches show that this one falls back. When did your code throw away the speed that works?", "তোমার নিজের উৎক্ষেপণ বলছে এটা ফিরে আসে। যে গতিটা কাজ করে, কোডটা সেটা কখন ফেলে দিল?")
      : n.found ? t("Your own launches found a slower one that escapes. Where did your code stop looking?", "তোমার নিজের উৎক্ষেপণ আরও ধীর একটা সফল গতি পেয়েছে। কোডটা কোথায় খোঁজা থামাল?")
      : t("Launch that speed yourself, and the one just below it. What do you see?", "গতিটা নিজে ছেড়ে দেখো, আর ঠিক তার নিচেরটাও। কী দেখলে?")] };
  if (level === 2) return { ...base, says: [t("Follow low, high and mid through one round. Which of the three speeds is still possible after the test, and is it still between low and high?", "এক রাউন্ডে low, high আর mid অনুসরণ করো। পরীক্ষার পর কোনটা এখনো সম্ভব, আর সেটা কি low আর high এর মধ্যে আছে?")] };
  if (level === 3) return { ...base, says: [t("There are two decisions. mid escaped: does high become mid, or mid − 1? mid fell back: does low become mid, or mid + 1?", "সিদ্ধান্ত দুটো। mid মুক্তি পেল: high কি mid হবে, নাকি mid − 1? mid ফিরে এল: low কি mid হবে, নাকি mid + 1?"), t("Ask each time: can mid itself still be the answer?", "প্রতিবার ভাবো: mid নিজেই কি এখনো উত্তর হতে পারে?")] };
  return { ...base, says: [t("Take three speeds, where the first falls back and the other two escape. low is 0, high is 2, mid is 1.", "তিনটা গতি নাও: প্রথমটা ফিরে আসে, বাকি দুটো মুক্তি পায়। low 0, high 2, mid 1।"), t("mid escapes. The answer is place 1, so it must stay in. Then low 0, high 1, mid 0: it falls back, and only place 1 is left. Walk your code through the same three.", "mid মুক্তি পায়। উত্তর ১ নম্বর ঘর, তাই সেটা থাকতেই হবে। তারপর low 0, high 1, mid 0: ফিরে আসে, শুধু ১ নম্বর বাকি। তোমার কোডকেও এই তিনটার মধ্যে দিয়ে চালাও।")] };
}

/** The last result is in, but the student has not crossed out yet what it proves. Then Phi does not do that step for them. */
const pending = (s: Seek) => {
  const n = now(s);
  return Boolean(n.last && s.open && (s.open[0] < n.low || s.open[1] > n.high));
};
const codeRight = (s: Seek): Partner => { const run = s.run!; return { asks: [], acts: ["show-code"], says: [run.calls <= enough(s.count) ? t(`Your function is right here, with ${launches(run.calls).en}. That is one planet and one list, so it is a test, not a proof.`, `তোমার ফাংশন এখানে ঠিক, ${launches(run.calls).bn} লেগেছে। এটা একটা গ্রহ আর একটা তালিকা, তাই এটা পরীক্ষা, প্রমাণ নয়।`) : t(`The answer is right, but it took ${launches(run.calls).en}. ${enough(s.count)} are always enough for ${num(s.count)} speeds.`, `উত্তর ঠিক, কিন্তু ${launches(run.calls).bn} লেগেছে। ${num(s.count)}টা গতিতে ${enough(s.count)}টাই সবসময় যথেষ্ট।`)] }; };
/** One of the five steps. */
export function hint(s: Seek, level: number): Partner {
  if (level < 5 && s.run?.right && s.code === "whole") return codeRight(s);
  if (level < 5 && (s.run ? !s.run.right : s.code)) return codeHelp(s, level);
  // Something thrown away by mistake comes first: no plan can work without the answer in the range.
  const slip = level === 1 && unproved(s);
  if (slip) return { ...slip, level: 1, asks: [{ label: L.next, arg: "hint" }] };
  const over = ended(s);
  if (over && level < 5) return over;
  const n = now(s);
  const asks: Partner["asks"] = level < 4 ? [{ label: L.next, arg: "hint" }] : level === 4 ? [{ label: L.whole, arg: "whole" }, { label: L.alone, arg: "alone" }] : [];
  if (level <= 1) {
    const says = !n.last
      ? [t("Say you launch at one speed and the ship falls back. Which other speeds do you then know about, without launching them?", "ধরো একটা গতিতে ছাড়লে আর যানটা ফিরে এল। না ছেড়েই আর কোন কোন গতির কথা তুমি তখন জানো?")]
      : n.last.wasted
      ? [t(`Your launch at ${valueAt(s, n.last.at)} ruled out nothing new. Did you already know how it would end?`, `${valueAt(s, n.last.at)} এর উৎক্ষেপণে নতুন কিছু বাদ পড়েনি। ফল কী হবে, তা কি আগেই জানতে?`)]
      : creeping(n.list)
      ? [t(`Your last three launches each risked taking away only a few speeds. ${num(n.open)} are still possible, with ${launches(n.rest).en} left. Will small steps be enough?`, `শেষ তিনটা উৎক্ষেপণের প্রতিটায় খুব অল্প গতি বাদ পড়ার ঝুঁকি ছিল। এখনো ${num(n.open)}টা সম্ভব, হাতে ${launches(n.rest).bn}। ছোট ছোট ধাপে কি হবে?`)]
      : s.open && !pending(s)
      ? [t(`You have ${num(n.open)} speeds and ${launches(n.rest).en} left. Before you launch: how many stay if it falls back, and how many if it escapes?`, `বাকি ${num(n.open)}টা গতি আর ${launches(n.rest).bn}। ছাড়ার আগে ভাবো: ফিরে এলে কয়টা থাকবে, আর মুক্তি পেলে কয়টা?`)]
      : n.last.ok
      ? [t(`${valueAt(s, n.last.at)} escaped. Could a slower speed also work? And do you still need the faster ones?`, `${valueAt(s, n.last.at)} মুক্তি পেয়েছে। আরও ধীর কোনো গতিতেও কি হতে পারে? আর দ্রুতগুলো কি এখনো দরকার?`)]
      : [t(`${valueAt(s, n.last.at)} fell back. Can any slower speed escape?`, `${valueAt(s, n.last.at)} ফিরে এসেছে। এর চেয়ে ধীর কোনো গতি কি মুক্তি পেতে পারে?`)];
    return { says, level: 1, asks, acts: !n.last ? [] : s.open && !pending(s) ? ["show-range"] : ["show-last"] };
  }
  if (pending(s) && (level === 2 || level === 3)) {
    const { ok, at } = n.last;
    const v = valueAt(s, at);
    return level === 2
      ? { level, asks, acts: ["show-range"], says: [ok ? t(`Find ${v} in the range. Everything to its right gets a stronger push. What must happen to those launches?`, `খোলা অংশে ${v} খুঁজে বের করো। তার ডানের সবগুলো আরও জোরে ধাক্কা পায়। ওই উৎক্ষেপণগুলোর কী হবে?`) : t(`Find ${v} in the range. Everything to its left gets a weaker push. What must happen to those launches?`, `খোলা অংশে ${v} খুঁজে বের করো। তার বাঁয়ের সবগুলো আরও আস্তে ধাক্কা পায়। ওই উৎক্ষেপণগুলোর কী হবে?`)] }
      : { level, asks, acts: ["show-range"], maths: [{ left: "E", right: "v**2 / 2", note: t("the energy of the push, for each kilogram", "ধাক্কার শক্তি, প্রতি কিলোগ্রামে") }], says: [ok ? t(`The energy grows with the speed, and at ${v} it was enough. For which other speeds is it enough too?`, `গতি বাড়লে শক্তি বাড়ে, আর ${v} এ তা যথেষ্ট ছিল। আর কোন কোন গতিতে তা যথেষ্ট?`) : t(`The energy grows with the speed, and at ${v} it was too little. For which other speeds is it too little too?`, `গতি বাড়লে শক্তি বাড়ে, আর ${v} এ তা কম পড়েছে। আর কোন কোন গতিতে তা কম পড়বে?`)] };
  }
  if (level === 2)
    return { level: 2, asks, acts: ["show-range"], says: [
      t(`Look at the range that is still open: ${num(n.open)} speeds, from ${valueAt(s, n.low)} to ${valueAt(s, n.high)}.`, `যে অংশটা এখনো খোলা, সেটা দেখো: ${num(n.open)}টা গতি, ${valueAt(s, n.low)} থেকে ${valueAt(s, n.high)}।`),
      t("One launch cuts it into two parts, and the physics decides which part you keep. Where do you cut, if you might get the bigger one?", "একটা উৎক্ষেপণ একে দুই ভাগ করে, কোন ভাগটা থাকবে তা ঠিক করে পদার্থবিজ্ঞান। বড় ভাগটা পেতে পারো ভেবে কোথায় কাটবে?"),
    ] };
  if (level === 3)
    return { level: 3, asks, acts: ["show-range"], maths: [{ left: "below", right: "x" }, { left: "above", right: "n - x", note: t(`n = ${num(n.open)} speeds are open now`, `এখন n = ${num(n.open)}টা গতি খোলা`) }], says: [
      t("Say n speeds are open, and your launch splits them into x and n − x. At worst you keep the bigger part.", "ধরো nটা গতি খোলা, আর তোমার উৎক্ষেপণ সেগুলোকে x আর n − x এ ভাগ করে। সবচেয়ে খারাপ হলে বড় ভাগটা থাকবে।"),
      t("Which x makes that as small as possible?", "কোন x এ সেটা সবচেয়ে ছোট হয়?"),
    ] };
  if (level === 4)
    return { level: 4, asks, acts: [], says: [
      t("Here is a smaller case: 16 doors in a row. From some door on, all of them open. You look for the first. Door 8 is shut: 9 to 16 are left. Door 12 opens: 9 to 12. Door 10 is shut: 11 and 12. Door 11 opens, so it is door 11.", "একটা ছোট উদাহরণ: সারিতে ১৬টা দরজা। কোনো একটা থেকে শুরু করে সবগুলো খোলে। প্রথমটা খুঁজছ। ৮ নম্বর বন্ধ: বাকি ৯ থেকে ১৬। ১২ নম্বর খোলে: ৯ থেকে ১২। ১০ নম্বর বন্ধ: ১১ আর ১২। ১১ নম্বর খোলে, তাই উত্তর ১১।"),
      t("Four tries for 16 doors. How would you do that with your speeds?", "১৬টা দরজায় চারবার চেষ্টা। তোমার গতিগুলোতে এটা কীভাবে করবে?"),
    ] };
  const mid = Math.floor((n.low + n.high) / 2);
  if (s.code === "broken") return { ...KEEP_MID, level: 5 };
  return { level: 5, asks: [{ label: L.check, arg: "check" }], acts: [...(s.code ? ["show-code"] : []), "show-range"], code: METHOD, says: [
    t("Always launch the middle of the range that is open. If it falls back, drop it and everything slower. If it escapes, keep it and drop everything faster. This is called binary search.", "সবসময় খোলা অংশের মাঝখানটা ছাড়ো। ফিরে এলে সেটা আর তার চেয়ে ধীর সব বাদ। মুক্তি পেলে সেটা রেখে দ্রুত সব বাদ। এর নাম binary search।"),
    ...(over ? [] : [t(`For you the middle is ${valueAt(s, mid)} now. ${enough(n.open) <= n.rest ? `${launches(enough(n.open)).en} are enough from here` : `From here it can take ${launches(enough(n.open)).en}, and you have ${n.rest}`}.`, `এখন তোমার মাঝখান ${valueAt(s, mid)}। ${enough(n.open) <= n.rest ? `এখান থেকে ${launches(enough(n.open)).bn} যথেষ্ট` : `এখান থেকে ${launches(enough(n.open)).bn} লাগতে পারে, হাতে আছে ${n.rest}টা`}।`)]),
    t("It only works because a faster launch can never do worse here.", "এটা চলে, কারণ এখানে বেশি গতিতে কখনো খারাপ ফল হয় না।"),
  ] };
}

function status(s: Seek): Partner {
  const over = ended(s);
  if (over) return over;
  const n = now(s);
  if (pending(s)) return hint(s, 1);
  return { asks: [{ label: L.hint, arg: "hint" }], acts: ["show-range"], says: [
    n.last ? t(`${num(n.open)} of ${num(s.count)} speeds are still possible, from ${valueAt(s, n.low)} to ${valueAt(s, n.high)}. You have ${launches(n.rest).en} left.`, `${num(s.count)}টার মধ্যে ${num(n.open)}টা গতি এখনো সম্ভব, ${valueAt(s, n.low)} থেকে ${valueAt(s, n.high)}। হাতে ${launches(n.rest).bn}।`)
      : t(`Nothing is ruled out yet: all ${num(s.count)} speeds are possible, and you have ${launches(n.rest).en}.`, `এখনো কিছু বাদ যায়নি: ${num(s.count)}টা গতিই সম্ভব, হাতে ${launches(n.rest).bn}।`),
  ] };
}

/** Whether the student's plan holds: first what was thrown away without proof, then launches that told nothing, then the pace. */
function check(s: Seek): Partner {
  const n = now(s);
  const asks: Partner["asks"] = n.found ? [] : [{ label: L.hint, arg: "hint" }];
  if (!n.last) return { ...status(s), asks };
  const slip = unproved(s);
  if (slip) return slip;
  const [low, high] = s.open ?? [n.low, n.high];
  const wasted = n.list.filter((one) => one.wasted);
  const says: T[] = [];
  if (low < n.low || high > n.high) says.push(t("Your launches already rule out more than you crossed off. Look at the last result again.", "তোমার উৎক্ষেপণে যতটা বাদ পড়ে, তুমি তার চেয়ে কম কেটেছ। শেষ ফলটা আবার দেখো।"));
  if (wasted.length) says.push(t(`${launches(wasted.length).en} told you nothing new. The first was ${valueAt(s, wasted[0].at)}: you already knew how it would end.`, `${launches(wasted.length).bn} নতুন কিছু জানায়নি। প্রথমটা ${valueAt(s, wasted[0].at)}: ফল আগেই জানা ছিল।`));
  if (n.found) {
    const best = enough(s.count);
    says.push(s.tries.length <= best ? t(`You needed ${launches(s.tries.length).en}. No plan can promise fewer than ${best} for ${num(s.count)} speeds.`, `তোমার ${launches(s.tries.length).bn} লেগেছে। ${num(s.count)}টা গতির জন্য ${best}টার কমে নিশ্চয়তা কোনো কৌশলই দিতে পারে না।`)
      : t(`You needed ${launches(s.tries.length).en}. A plan exists that never needs more than ${best}.`, `তোমার ${launches(s.tries.length).bn} লেগেছে। এমন কৌশল আছে যাতে কখনো ${best}টার বেশি লাগে না।`));
    return { asks, acts: ["show-range"], says };
  }
  if (n.rest <= 0) {
    const worst = [...n.list].sort((a, b) => b.after / b.before - a.after / a.before)[0];
    if (!wasted.length) says.push(t(`The launch at ${valueAt(s, worst.at)} helped least: ${num(worst.before)} speeds before it, ${num(worst.after)} after it.`, `${valueAt(s, worst.at)} এর উৎক্ষেপণ সবচেয়ে কম কাজে লেগেছে: আগে ${num(worst.before)}টা গতি, পরে ${num(worst.after)}টা।`));
    return { asks: [{ label: L.whole, arg: "whole" }], acts: ["show-range"], says };
  }
  const sure = enough(n.open) <= n.rest;
  says.push(sure ? t(`You can still be sure to find it: ${num(n.open)} speeds and ${launches(n.rest).en}. It depends on where you cut.`, `এখনো নিশ্চিতভাবে পাওয়া সম্ভব: ${num(n.open)}টা গতি, ${launches(n.rest).bn}। কোথায় কাটছ, তার উপর নির্ভর করে।`)
    : t(`${num(n.open)} speeds are open and you have ${launches(n.rest).en}. No plan can be sure any more, so you would need some luck.`, `${num(n.open)}টা গতি খোলা, হাতে ${launches(n.rest).bn}। আর কোনো কৌশলেই নিশ্চয়তা নেই, কিছুটা ভাগ্য লাগবে।`));
  return { asks, acts: ["show-range"], says: says.slice(0, 3) };
}

/** Why the last launch ended as it did. The limit itself is not named, because it is what the student looks for. */
function why(s: Seek): Partner {
  if (s.run && !s.run.right) return codeHelp(s, 1);
  const last = s.tries[s.tries.length - 1];
  if (!last) return { asks: [{ label: L.hint, arg: "hint" }], acts: [], says: [t("There is no launch yet. Launch once, then ask me again.", "এখনো কোনো উৎক্ষেপণ নেই। একবার ছাড়ো, তারপর আবার জিজ্ঞেস করো।")] };
  const v = valueAt(s, last.at);
  return { asks: [{ label: L.hint, arg: "hint" }], acts: ["show-last"], says: last.ok
    ? [t(`At ${v} the push gave more energy than gravity can take back, however far the ship goes. It slows down all the way, but it never stops.`, `${v} এ ধাক্কা থেকে যত শক্তি এসেছে, যান যত দূরেই যাক মহাকর্ষ ততটা ফেরত নিতে পারে না। পুরো পথে গতি কমে, কিন্তু থামে না।`), t("A faster launch has even more energy. What does that tell you about the faster speeds?", "আরও দ্রুত ছাড়লে শক্তি আরও বেশি। তাহলে দ্রুত গতিগুলো নিয়ে কী বলা যায়?")]
    : [t(`At ${v} the push gave less energy than it takes to leave Earth for good. Gravity used it up on the way, so the ship came back.`, `${v} এ ধাক্কা থেকে যত শক্তি এসেছে, পৃথিবী ছেড়ে চিরতরে যেতে তার চেয়ে বেশি লাগে। পথে মহাকর্ষ তা শেষ করে দিয়েছে, তাই যান ফিরে এসেছে।`), t("A slower launch has even less energy. What does that tell you about the slower speeds?", "আরও ধীরে ছাড়লে শক্তি আরও কম। তাহলে ধীর গতিগুলো নিয়ে কী বলা যায়?")] };
}

/** What the answer is, without its value. */
export const LIMIT: Partner = { asks: [{ label: L.hint, arg: "hint" }], acts: [], says: [
  t("It is the slowest speed at which a push is enough to leave a planet for good, with no engine after that. Slower than that, gravity always wins in the end.", "এটা সেই সবচেয়ে ধীর গতি, যেটুকু ধাক্কায় কোনো গ্রহ ছেড়ে চিরতরে যাওয়া যায়, এরপর ইঞ্জিন লাগে না। এর চেয়ে ধীর হলে শেষ পর্যন্ত মহাকর্ষই জেতে।"),
  t("Its value for the Earth is what you are looking for here, so I keep that number to myself.", "পৃথিবীর জন্য এর মান কত, সেটাই তুমি এখানে খুঁজছ, তাই সংখ্যাটা এখন বলছি না।"),
] };
export const isFound = (s: Seek) => now(s).found;
const KEEP_MID: Partner = { asks: [], acts: ["show-code"], says: [
  t("speeds[mid] escaped, so mid itself may be the slowest one that works. high = mid keeps it. high = mid − 1 would throw it away.", "speeds[mid] মুক্তি পেয়েছে, তাই mid নিজেই সবচেয়ে ধীর সফল গতি হতে পারে। high = mid সেটা রাখে। high = mid − 1 সেটা ফেলে দিত।"),
  t("Try it by hand with three speeds: the first falls back, the other two escape. Which one does the broken version return?", "হাতে করে দেখো: তিনটা গতি, প্রথমটা ফিরে আসে, বাকি দুটো মুক্তি পায়। ভুল কোডটা কোনটা ফেরত দেয়?"),
] };
const PAST_MID: Partner = { asks: [], acts: ["show-code"], says: [
  t("speeds[mid] fell back, so mid is ruled out too. low = mid + 1 steps past it.", "speeds[mid] ফিরে এসেছে, তাই mid ও বাদ। low = mid + 1 সেটা পেরিয়ে যায়।"),
  t("With low = mid, two speeds can be left with mid equal to low. Then nothing changes and the loop never ends.", "low = mid লিখলে দুটো গতি বাকি থাকতে mid আর low সমান হয়ে যেতে পারে। তখন কিছুই বদলায় না, লুপ কখনো থামে না।"),
] };
const million = (s: Seek, tell: boolean): Partner =>
  tell || s.named || now(s).found
    ? { asks: [], acts: [], says: [t(`20 launches are enough. Each one halves what is left, and halving one million 20 times leaves one. For ${num(s.count)} speeds it takes ${enough(s.count)}.`, `২০টা উৎক্ষেপণ যথেষ্ট। প্রতিটায় বাকিটা অর্ধেক হয়, আর দশ লাখকে ২০ বার অর্ধেক করলে একটা থাকে। ${num(s.count)}টা গতিতে লাগে ${enough(s.count)}টা।`), t("That holds when the speeds are in order and faster is never worse.", "এটা তখনই খাটে, যখন গতিগুলো ক্রমে সাজানো আর বেশি গতিতে ফল কখনো খারাপ হয় না।")] }
    : { asks: [{ label: L.tell, arg: "million" }], acts: [], says: [t(`Start smaller: with twice as many speeds as now, ${num(s.count * 2)}, how many more launches would a good plan need?`, `ছোট থেকে শুরু করো: এখনকার দ্বিগুণ, মানে ${num(s.count * 2)}টা গতি হলে ভালো কৌশলে আর কয়টা উৎক্ষেপণ বেশি লাগবে?`)] };

/** Changes with every test, every crossing-out and every new result of the student's function. Then the help starts with a question again. */
export const momentOf = (s: Seek) => [s.tries.length, s.open?.join("-"), s.run && `${s.run.result} ${s.run.calls}`].join("/");
export function partner(s: Seek, move: Move, level: number, asked = false): Partner {
  switch (move) {
    case "whole": return hint(s, 5);
    case "status": return status(s);
    case "check": return check(s);
    case "why": return why(s);
    case "million": return million(s, asked);
    case "alone": return { asks: [], acts: ["show-range"], says: [t("Good. Your launches are where you left them.", "বেশ। তোমার উৎক্ষেপণ যেখানে ছিল সেখানেই আছে।")] };
    default: return hint(s, level);
  }
}

/** What a typed sentence asks for in this investigation. Null: it is about something else, and Phi answers as everywhere. */
export function partnerFor(s: Seek, text: string, level: number): Partner | null {
  const has = (words: RegExp) => words.test(text);
  if (has(/\bhigh ?= ?mid( ?[-−] ?1)?|\bmid ?[-−] ?1\b/)) return KEEP_MID;
  if (has(/\blow ?= ?mid( ?\+ ?1)?|\bmid ?\+ ?1\b/)) return PAST_MID;
  if (has(/\b(million|1,?000,?000)\b|মিলিয়ন|দশ লাখ|১০ লাখ/)) return million(s, false);
  if (has(/\b(whole|full|complete|entire) (method|solution|answer|code|strategy|plan)\b|\b(show|give|tell)( me)? (the )?(solution|method|best (plan|strategy|way))\b|\bjust (tell|solve|show)\b|\bsolve it for me\b|পুরো (সমাধান|পদ্ধতি|উত্তর)|সমাধান(টা)? (দাও|দেখাও|বলো)/)) return partner(s, "whole", 5);
  if (has(/\bis (it |the answer )?\d+([.,]\d+)? ?(km\/?s|km per second)?\b/) && !now(s).found)
    return { asks: [{ label: L.hint, arg: "hint" }], acts: ["show-range"], says: [t("A launch can tell you, and it is better proof than my word. Is that speed still in your open range?", "একটা উৎক্ষেপণই তা বলে দেবে, আর আমার কথার চেয়ে সেটা ভালো প্রমাণ। গতিটা কি এখনো তোমার খোলা অংশে আছে?")] };
  if (has(/\bescape (speed|velocity)\b|মুক্তিবেগ|muktibeg/) && !now(s).found) return LIMIT;
  if (has(/\b(tell|give|show)( me)? (the )?(right |correct |final )?(answer|speed)\b|\bwhat( is|'?s)( the)? (answer|(right|correct|minimum|slowest|lowest) speed|(earth'?s )?escape (speed|velocity)( (of|for|from)( the)? earth)?)\b|উত্তর(টা)? (বলো|দাও|কী|কি)/)) {
    if (ended(s)) return ended(s);
    return { asks: [{ label: L.hint, arg: "hint" }, { label: L.whole, arg: "whole" }], acts: [], says: [t("Your launches can find that number, so I keep it to myself for now. I can help you plan the next launch, or show the whole method.", "ওই সংখ্যাটা তোমার উৎক্ষেপণই বের করতে পারবে, তাই আপাতত বলছি না। পরের উৎক্ষেপণের পরিকল্পনায় সাহায্য করতে পারি, বা পুরো পদ্ধতিটা দেখাতে পারি।")] };
  }
  if (s.run && has(/\b(my|the|this) (code|function|loop|program)\b|কোড|ফাংশন/) && has(/\b(why|wrong|what|fix|help|check|right|slow)\b|কেন|ভুল|ঠিক/))
    return s.run.right ? codeRight(s) : codeHelp(s, level);
  if (has(/\bhow many (are |speeds |launches |tests |tries )*(left|open|possible|remain\w*)\b|\bwhat('?s| is) left\b|\bwhere am i\b|\bhow am i doing\b|(কয়টা|কতগুলো|কতটা).*(বাকি|আছে)/)) return status(s);
  if (has(/\b(check|judge|review) my (plan|strategy|launches|range)\b|\b(is|was) (my|this|that) (a )?(good )?(plan|strategy|launch|range|guess|idea)\b|\bam i (doing (it|this) )?(right|wrong)\b|\bwhat did i do wrong\b|কৌশল.*(ঠিক|দেখো)|আমি কি ঠিক/)) return check(s);
  if (has(/\b(can|could|will|would|does|do|is) (any |a |the |it )?(slower|lower|smaller|faster|higher|bigger)\b/)) return s.tries.length ? why(s) : hint(s, 1);
  if (has(/\b(hint|stuck|clue|help( me)?$|what (now|next)|next (launch|speed|step)|(what|which) (speed|launch|one) (should|do|can)|what (should|do|can) i (do|try|launch|pick|choose))\b|ইঙ্গিত|আটকে|এখন কী|এরপর কী|কোন গতি/)) return hint(s, level);
  return null;
}
