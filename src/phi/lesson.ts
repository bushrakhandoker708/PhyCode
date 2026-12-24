import { envOf, equationById, valueOf, type Equation, type Variable } from "../learn/equations.ts";
import { evaluate, parse, show, type Env } from "../learn/expr.ts";
import { meaning } from "../learn/symbols.ts";
import type { Option, Own, Reply } from "./brain.ts";
import { subjectBy, type Key } from "./registry.ts";
import { IDEAS, t, type T } from "./words.ts";

/**
 * Help with exactly the thing on the screen: an equation, one of its letters, or a beginner explainer, with the numbers it shows now.
 * Every sentence is written by us and every number is calculated here. No AI model is involved, so it is the same on the public site.
 */
export interface Focus {
  /** An equation id, "braking" or "binary-search". */
  id: string;
  /** The letter that is selected. */
  part?: string;
  values?: Env;
}
export type LessonWay = "unclear" | "simple" | "another" | "maths" | "code" | "discover";
export const LESSON_WAYS: LessonWay[] = ["unclear", "simple", "another", "maths", "code", "discover"];

const v = (id: string, name: string, unit: string, min: number, max: number, start: number): Variable => ({ id, symbol: id, name, unit, min, max, step: 1, start });
/** Stopping a car. Shaped like the other equations, so the same code explains it. */
const BRAKING = {
  id: "braking", title: "Stopping a car", left: "d", result: "Stopping distance", unit: "m", fn: "stopping_distance", python: "v * t + v**2 / (2 * a)", concept: "acceleration",
  vars: [v("v", "Speed", "m/s", 1, 60, 20), v("t", "Reaction time", "s", 0, 3, 1), v("a", "Braking", "m/s²", 1, 10, 8)],
  assumptions: ["The road is flat and the braking stays the same until the car stops."],
  example: { values: { v: 10, t: 1, a: 8 }, story: "A car in a town, a driver who needs one second to react." },
  points: [[20, 1, 8], [20, 1, 4], [30, 2, 8]],
} as unknown as Equation;
const MEANS: Record<string, string> = {
  "braking.d": "All the road the car needs: first while the driver reacts, then while the brakes work.",
  "braking.v": "How fast the car goes. It counts in both parts, and squared in the braking part.",
  "braking.t": "The time before the brakes are pressed. The car keeps its full speed during it.",
  "braking.a": "How many metres per second the brakes take away in every second. A wet road makes it smaller.",
};
const NAMES_BN: Record<string, string> = {
  m: "ভর", v: "বেগ", u: "শুরুর বেগ", a: "ত্বরণ", t: "সময়", r: "কেন্দ্র থেকে দূরত্ব", F: "মোট বল", g: "মহাকর্ষের টান", h: "গভীরতা", rho: "তরলের ঘনত্ব", V: "ডোবা অংশের আয়তন", angle: "ছোড়ার কোণ", M: "গ্রহের ভর", m1: "প্রথম বস্তুর ভর", m2: "দ্বিতীয় বস্তুর ভর", G: "মহাকর্ষ ধ্রুবক",
  E: "গতিশক্তি", p: "ভরবেগ", R: "পাল্লা", P: "চাপ", B: "প্লবতা", s: "সরণ", d: "থামার দূরত্ব", "braking.a": "ব্রেকের জোর", "braking.t": "সাড়া দেওয়ার সময়",
};
const nameBn = (id: string, part: string) => NAMES_BN[`${id}.${part}`] ?? NAMES_BN[part] ?? part;

const SEARCH_KEY: Key = "term:binary search";
const formula = (id: string): Equation | undefined => (id === "braking" ? BRAKING : equationById(id));
export const canTeach = (focus: Focus | null | undefined): focus is Focus => Boolean(focus && (focus.id === "binary-search" || formula(focus.id)));
export const topicOf = (focus: Focus): Key => (focus.id === "binary-search" ? SEARCH_KEY : `concept:${formula(focus.id)!.concept}`);
/** The written question that fits best, when the topic alone would find another one. */
export const questionFor = (focus: Focus) => (focus.id === "braking" ? "brake-1" : undefined);
/** The coding problems that practise the same thing, to find an earlier mistake. */
const PRACTISED: Record<string, string[]> = {
  "kinetic-energy": ["kinetic-energy", "sprint-energy"], braking: ["braking-distance", "safe-speed", "latest-brake"], projectile: ["clear-the-wall"],
  "binary-search": ["escape-from-earth", "planet-with-air", "floating-fluid", "smallest-speeds"],
};

const WAY_NAMES: Record<LessonWay, T> = {
  unclear: t("I don't understand this", "এটা বুঝি না"), simple: t("Explain more simply", "আরও সহজ করে বলো"), another: t("Show another example", "আরেকটা উদাহরণ দাও"), maths: t("Explain mathematically", "গণিত দিয়ে বোঝাও"),
  code: t("Explain through code", "কোড দিয়ে বোঝাও"), discover: t("Let me discover it myself", "আমি নিজে খুঁজে বের করি"),
};
/** Typed words for the same requests. */
const WORDS: [LessonWay, RegExp][] = [
  ["discover", /\b(let me|i want to|i'?ll|help me) (discover|find (it|this|that) out|figure (it|this|that) out|work (it|this|that) out)\b|\bdiscover (it|this) myself\b|\bdon'?t tell me( the answer)?\b|নিজে (খুঁজ|বের কর|আবিষ্কার)/],
  ["code", /\b(through|with|using|as|in) (the |some )?(python|code)\b|\bshow (me )?(the |some )?(python|code)\b|(কোড|পাইথন)(ে| দিয়ে| দিয়ে)/],
  ["another", /\b(another|one more|different|new|an) example\b|\bexamples?\b|উদাহরণ/],
  ["maths", /\b(maths?|mathematics|mathematical(ly)?|equations?|formulas?)\b|গণিত|সূত্র/],
  ["simple", /\b(simpl\w*|easier|eli5)\b|সহজ/],
  ["unclear", /\b(don'?t|do not|didn'?t|can'?t) (really |quite )?(understand|get|follow)\b|\bconfus\w*|বুঝি না|বুঝিনি|বুঝতে পার(ছি|িনি) ?না?/],
];
export const lessonWayIn = (text: string): LessonWay | undefined => WORDS.find(([, words]) => words.test(text))?.[0];

/** The numbers on the screen, or the usual ones. Anything that is not a number of this equation is left out. */
function numbers(e: Equation, focus: Focus): Env {
  return Object.fromEntries(e.vars.map(({ id, start, max }) => [id, Number.isFinite(focus.values?.[id]) ? focus.values![id] : start || max]));
}
const listed = (e: Equation, values: Env) => e.vars.map(({ id, symbol, unit }) => `${symbol} = ${show(values[id])}${unit ? ` ${unit}` : ""}`).join(", ");
const result = (e: Equation, values: Env) => `${e.left} = ${show(valueOf(e, values))} ${e.unit}`;
/** The equation with its numbers written in. */
const filled = (e: Equation, values: Env) => e.python.replace(/[A-Za-z_]\w*/g, (name) => (name in values ? (values[name] < 0 ? `(${show(values[name])})` : show(values[name])) : name));

/** What happens to the result when this one number doubles here. Null when that leaves the range of the equation. */
function doubled(e: Equation, id: string, values: Env): { from: number; to: number; before: number; after: number } | null {
  const one = e.vars.find((x) => x.id === id);
  if (!one || !values[id] || one.unit === "°") return null;
  // Start low enough that the doubled number is still on the slider.
  const from = values[id] * 2 <= one.max ? values[id] : values[id] / 2;
  const [before, after] = [from, from * 2].map((x) => valueOf(e, { ...values, [id]: x }));
  return Number.isFinite(before) && Number.isFinite(after) && from >= one.min ? { from, to: from * 2, before, after } : null;
}
const leading = (e: Equation, focus: Focus, values: Env) => (focus.part && doubled(e, focus.part, values) ? focus.part : e.vars.map(({ id }) => id).find((id) => { const d = doubled(e, id, values); return d && Math.abs(d.after - d.before) > 1e-12; }));
const effect = (e: Equation, id: string, values: Env): T | null => {
  const d = doubled(e, id, values);
  const one = e.vars.find((x) => x.id === id);
  if (!d || !one) return null;
  return t(`Try it: ${one.symbol} from ${show(d.from)} to ${show(d.to)} takes ${e.left} from ${show(d.before)} to ${show(d.after)} ${e.unit}.`, `দেখো: ${one.symbol} ${show(d.from)} থেকে ${show(d.to)} হলে ${e.left} ${show(d.before)} থেকে ${show(d.after)} ${e.unit} হয়।`);
};

/** An earlier mistake on the same thing, from the student's own record. */
function earlier(focus: Focus, own: Own | null): T[] {
  if (!own) return [];
  const problem = own.wrong?.find(({ problem }) => PRACTISED[focus.id]?.includes(problem));
  if (problem) return [t(`This also came up in your problem “${problem.title}”. ${problem.what}`, `তোমার “${problem.title}” সমস্যাতেও এটা এসেছিল। সেখানে প্রথমবার উত্তর মেলেনি।`)];
  const concept = formula(focus.id)?.concept;
  const open = own.open.find((one) => one.concept && one.concept === concept);
  return open ? [t(`You have an open mistake on this idea: “${open.title}”.`, `এই বিষয়ে তোমার একটা খোলা ভুল আছে: “${open.title}”।`)] : [];
}

type Body = Pick<Reply, "say"> & Partial<Reply>;
function equationBody(e: Equation, focus: Focus, way: LessonWay, round: number, own: Own | null): Body {
  const values = numbers(e, focus);
  const part = focus.part && (e.vars.some(({ id }) => id === focus.part) || focus.part === e.left || focus.part === "G") ? focus.part : undefined;
  const idea = e.id === "braking" ? t("Stopping has two parts. First the driver reacts, and the car rolls on at full speed. Then the brakes work, and that part grows with the square of the speed.", "থামার দুই অংশ। আগে চালক সাড়া দেয়, তখন গাড়ি পুরো বেগে চলে। তারপর ব্রেক কাজ করে, আর সেই অংশ বেগের বর্গের সঙ্গে বাড়ে।") : IDEAS[e.concept].simple;
  const now = t(`With the numbers here (${listed(e, values)}): ${result(e, values)}.`, `এখানকার সংখ্যায় (${listed(e, values)}): ${result(e, values)}।`);
  const main = leading(e, focus, values);
  switch (way) {
    case "unclear": {
      if (!part) return { say: [idea, now, ...earlier(focus, own)] };
      const one = e.vars.find(({ id }) => id === part);
      const name = one?.name ?? (part === "G" ? "The constant of gravity" : e.result);
      const unit = one ? one.unit : part === e.left ? e.unit : "";
      const value = one ? values[part] : part === e.left ? valueOf(e, values) : undefined;
      const at = value === undefined ? "" : ` ${show(value)}${unit ? ` ${unit}` : ""}`;
      const text = MEANS[`${e.id}.${part}`] ?? meaning(e, part);
      return {
        say: [
          t(`${one?.symbol ?? part}: ${name[0].toLowerCase()}${name.slice(1)}${at ? `,${at} here` : ""}. ${text}`, `${one?.symbol ?? part} মানে ${nameBn(e.id, part)}।${at ? ` এখানে এর মান${at}।` : ""}`),
          ...[one ? effect(e, part, values) : now].filter((line): line is T => Boolean(line)),
          ...earlier(focus, own),
        ],
      };
    }
    case "simple": {
      const line = main && effect(e, main, values);
      return { say: [idea, ...(line ? [line] : [now])] };
    }
    case "another": {
      const all = [e.example.values, ...e.points.map((point) => Object.fromEntries(e.vars.map(({ id }) => [id, envOf(e, point)[id]])))].filter((one) => e.vars.some(({ id }) => one[id] !== values[id]) && Number.isFinite(valueOf(e, one)));
      const chosen = all[round % all.length];
      const story = chosen === e.example.values ? `${e.example.story} ` : "";
      return { source: "engine", say: [t(`${story}${listed(e, chosen)}: ${result(e, chosen)}.`, `${listed(e, chosen)}: ${result(e, chosen)}।`), t(`On your screen it was ${result(e, values)}. What made the difference?`, `তোমার পর্দায় ছিল ${result(e, values)}। পার্থক্যটা কেন হলো?`)] };
    }
    case "maths":
      return {
        source: "engine",
        say: [t("First the equation, then the same line with your numbers.", "আগে সূত্র, তারপর একই লাইন তোমার সংখ্যা দিয়ে।"), t(`True only if: ${e.assumptions.join(" ")}`, `শর্ত (ইংরেজিতে): ${e.assumptions.join(" ")}`)],
        maths: [{ left: e.left, right: e.python }, { left: e.left, right: filled(e, values), note: t(`= ${show(valueOf(e, values))} ${e.unit}`, `= ${show(valueOf(e, values))} ${e.unit}`) }],
      };
    case "code": {
      const steps: { text: string; value: number }[] = [];
      evaluate(parse(e.python), { G: 6.674e-11, ...values }, (line) => steps.push(line));
      const args = e.vars.map(({ id }) => show(values[id]));
      // A power of ten is written for reading, not for Python, so then the call is left out.
      const call = args.every((arg) => /^-?[\d.]+$/.test(arg)) ? `\n\n${e.fn}(${args.join(", ")})` : "";
      return {
        source: "engine",
        say: [t("The equation is one line of Python. The names in the brackets are the letters of the equation, and return hands the answer back.", "সূত্রটা পাইথনের এক লাইন। বন্ধনীর নামগুলো সূত্রের অক্ষর, আর return উত্তরটা ফেরত দেয়।")],
        code: `def ${e.fn}(${e.vars.map(({ id }) => id).join(", ")}):\n    return ${e.python}${call}`,
        steps: [{ title: t("With your numbers, step by step", "তোমার সংখ্যা দিয়ে, ধাপে ধাপে"), lines: steps }],
      };
    }
    case "discover": {
      const d = main ? doubled(e, main, values) : null;
      const one = e.vars.find(({ id }) => id === main);
      if (!d || !one) return { mood: "awaiting", say: [t("Change one number and keep the others still. Write down the result before and after. What is the rule?", "একটা সংখ্যা বদলাও, বাকিগুলো একই রাখো। আগে ও পরের ফল লিখে রাখো। নিয়মটা কী?")] };
      const third = d.from * 3 <= one.max ? d.from * 3 : d.from / 2;
      return {
        mood: "awaiting",
        say: [
          t(`I will not tell you. Keep everything else still and set ${one.symbol} to ${show(d.from)}. Write down ${e.left}.`, `উত্তর বলব না। বাকি সব একই রেখে ${one.symbol} করো ${show(d.from)}। ${e.left} কত, লিখে রাখো।`),
          t(`Now guess first: what will ${e.left} be at ${one.symbol} = ${show(d.to)}? Then set it and look.`, `এবার আগে অনুমান করো: ${one.symbol} = ${show(d.to)} হলে ${e.left} কত হবে? তারপর বসিয়ে দেখো।`),
          t(`Say your rule in one sentence. Test it at ${one.symbol} = ${show(third)}, where it could fail.`, `নিয়মটা এক বাক্যে বলো। ${one.symbol} = ${show(third)} এ যাচাই করো, সেখানে ভুলও হতে পারে।`),
        ],
      };
    }
  }
}

/** Halvings until one of `count` things is left. */
const halvings = (count: number) => Math.ceil(Math.log2(Math.max(1, count)));
const SEARCH = `def first_true(low, high, works):
    # works(low) is False, works(high) is True
    while high - low > 1:
        mid = (low + high) // 2
        if works(mid):
            high = mid
        else:
            low = mid
    return high`;
function searchBody(focus: Focus, way: LessonWay, round: number, own: Own | null): Body {
  const given = [focus.values?.low, focus.values?.high];
  const [low, high] = given.every((x) => Number.isFinite(x)) && given[1]! > given[0]! ? (given as [number, number]) : [0, 1024];
  const mid = (low + high) / 2;
  const count = Math.max(2, Math.round(high - low));
  switch (way) {
    case "unclear":
      return { say: [t(`The answer is somewhere between ${show(low)} and ${show(high)}. Test the middle, ${show(mid)}. The result tells you which half cannot hold the answer, so you throw that half away.`, `উত্তর আছে ${show(low)} আর ${show(high)} এর মাঝে। মাঝখানে, ${show(mid)} এ পরীক্ষা করো। ফল বলে দেয় কোন অর্ধেকে উত্তর থাকতে পারে না, তাই সেটা বাদ।`), t("If the test works at the middle, the slowest one that works is there or lower. If it fails, it is higher.", "মাঝখানে কাজ করলে সবচেয়ে ছোটটা সেখানে বা তার নিচে। না করলে তার ওপরে।"), ...earlier(focus, own)] };
    case "simple":
      return { say: [t("I think of a number from 1 to 100, and I only say “higher” or “lower”. You would not ask 1, 2, 3. You would ask 50, and half of the numbers are gone.", "আমি ১ থেকে ১০০ এর মধ্যে একটা সংখ্যা ভাবি, আর শুধু বলি “বড়” বা “ছোট”। তুমি ১, ২, ৩ জিজ্ঞেস করবে না। ৫০ বলবে, আর অর্ধেক সংখ্যা বাদ।")] };
    case "another": {
      const [n, en, bn] = ([[1000, "pages in a sorted phone book", "পাতার সাজানো ফোনবই"], [64, "steps of a brake setting, from too weak to strong enough", "ধাপের ব্রেক, দুর্বল থেকে যথেষ্ট জোরালো"], [1_000_000, "sorted numbers", "টা সাজানো সংখ্যা"]] as const)[round % 3];
      return { source: "engine", say: [t(`${n.toLocaleString("en-GB")} ${en}: at most ${halvings(n)} halvings. One by one it could take ${n.toLocaleString("en-GB")} looks.`, `${n.toLocaleString("en-GB")} ${bn}: সর্বোচ্চ ${halvings(n)} বার অর্ধেক করলেই হয়। একটা একটা করে দেখলে ${n.toLocaleString("en-GB")} বার লাগতে পারে।`)] };
    }
    case "maths": {
      const rows = Array.from({ length: Math.min(5, halvings(count)) }, (_, i) => Math.ceil(count / 2 ** (i + 1)));
      return { source: "engine", say: [t(`Every test halves what is left: ${count} → ${rows.join(" → ")}${rows[rows.length - 1] > 1 ? " → …" : ""}. After k tests about n / 2ᵏ are left. One is left when 2ᵏ reaches n, so k = log₂ n.`, `প্রতিটা পরীক্ষায় বাকিটা অর্ধেক হয়: ${count} → ${rows.join(" → ")}${rows[rows.length - 1] > 1 ? " → …" : ""}। k বার পরে প্রায় n / 2ᵏ বাকি। একটা বাকি থাকে যখন 2ᵏ, n ছুঁয়ে ফেলে, তাই k = log₂ n।`), t(`For ${count}: ${halvings(count)} tests. This is why it is called O(log n).`, `${count} এর জন্য: ${halvings(count)} বার। তাই একে O(log n) বলে।`)] };
    }
    case "code":
      return { say: [t("low always fails and high always works. Each pass moves one of them to the middle, and never breaks that rule. When they are neighbours, high is the first that works.", "low সব সময় ব্যর্থ, high সব সময় সফল। প্রতিবার একটাকে মাঝখানে আনা হয়, নিয়মটা কখনো ভাঙে না। পাশাপাশি হলে high ই প্রথম সফল মান।")], code: SEARCH };
    case "discover":
      return { mood: "awaiting", say: [t(`I will not tell you the trick. Something between 1 and 16 is the first that works. Which one do you open first, if you want to be sure to finish in the fewest looks?`, "কৌশলটা বলব না। ১ থেকে ১৬ এর মধ্যে একটা থেকে কাজ করা শুরু হয়। সবচেয়ে কম বার দেখে নিশ্চিত হতে চাইলে আগে কোনটা খুলবে?"), t("Try your plan with 16, then with 32. How many more looks did twice as many cost you?", "১৬ দিয়ে চেষ্টা করো, তারপর ৩২ দিয়ে। দ্বিগুণ হলে কতবার বেশি দেখতে হলো?")] };
  }
}

/** The answer in one way, with buttons for all the others. `used` are the ways already shown for this thing. */
export function lessonReply(focus: Focus, way: LessonWay, used: string[], own: Own | null, bengali: boolean): Reply {
  const key = topicOf(focus);
  const e = formula(focus.id);
  const round = used.filter((one) => one === way).length;
  const body = e ? equationBody(e, focus, way, round, own) : searchBody(focus, way, round, own);
  const button = (label: T, arg: string): Option => ({ label, ask: { intent: "lesson", arg } });
  return {
    intent: "lesson", mood: "explaining", source: "guide", level: way === "discover" ? 1 : 3, topic: key, ...body,
    options: [
      ...LESSON_WAYS.filter((one) => one !== "unclear" && (one !== way || one === "another")).map((one) => button(WAY_NAMES[one], one)),
      button(bengali ? t("Explain in English", "ইংরেজিতে বলো") : t("বাংলায় বলো", "বাংলায় বলো"), "language"),
      button(t("Test my understanding", "আমাকে একটা প্রশ্ন করো"), "test"),
    ],
  };
}
/** Something else to try for a student who still does not follow. */
export const nextLessonWay = (used: string[]): LessonWay => (["unclear", "simple", "another", "code", "maths", "discover"] as LessonWay[]).find((way) => !used.includes(way)) ?? "another";
/** The same help for a subject named in words, when PhyCode has an equation for it. */
export function focusOn(key: string | undefined): Focus | null {
  if (key === SEARCH_KEY) return { id: "binary-search" };
  const equation = subjectBy(key)?.equation;
  return equation ? { id: equation.id } : null;
}
