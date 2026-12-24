import { CHAPTERS } from "../learn/chapters.ts";
import { CLAIMS, claimById } from "../learn/claims.ts";
import { CONCEPTS } from "../learn/concepts.ts";
import { describePoint, type Report, type Step } from "../learn/diagnose.ts";
import { CONSTANTS, envOf, equationById, EQUATIONS, findEquation, valueOf, type ConceptId, type Equation } from "../learn/equations.ts";
import { code as textOf, evaluate, show, type Env, type Node } from "../learn/expr.ts";
import { questionById, questionsOn } from "../learn/questions.ts";
import { actionById, GO_ACTIONS } from "./actions.ts";
import { termById, termIn, termsIn } from "./glossary.ts";
import { conceptIn, understand, type Intent } from "./route.ts";
import type { RunSeen } from "./happened.ts";
import type { Seek } from "./partner.ts";
import type { Energy } from "./energy.ts";
import type { Stop } from "./stopping.ts";
import type { Focus } from "./lesson.ts";
import type { Worked } from "./tools.ts";
import { canJudge, judge, lessonById, LESSONS, nextAsk, understood, type Judged } from "./teach.ts";
import { IDEAS, onlyEnglish, OUTSIDE, RULES, t, type T } from "./words.ts";

/**
 * Phi's own thinking. It runs in the browser, costs nothing, and uses only the checked lessons and the physics engine.
 * The same question in the same place always gets the same answer. No AI model is involved.
 */

/** What Phi can see. Pages hand it over, and the student can take any part away. */
export interface Context {
  path: string;
  chapter?: { title: string; step: string };
  concept?: ConceptId;
  equation?: string;
  values?: Env;
  prediction?: string;
  /** The code checker on the page, with its last test. */
  code?: { text: string; report: Report | null; mistake?: string };
  claim?: { id: string; tests: number; done: boolean };
  /** The problem, mission or lesson that is open, by its id. */
  at?: string;
  /** The search investigation that is open, with the student's own launches. */
  seek?: Seek;
  /** The braking investigation that is open, with the student's own drives. */
  stop?: Stop;
  /** The energy investigation that is open, with the student's own pushes. */
  energy?: Energy;
  /** The last run on the page, for "Why did this happen?". */
  run?: RunSeen;
  /** While a question is open, Phi gives nothing away. */
  question?: { id: string; exam: boolean; answered: boolean };
  selection?: string;
  /** Work on the page that is not kept anywhere, in one sentence. */
  unsaved?: string;
}
/** The student's own record, in the few facts that Phi needs. Null when the student does not want it used. */
export interface Own {
  due: number;
  open: { title: string; concept?: ConceptId }[];
  /** Coding problems that were answered wrong first, with what the check saw. */
  wrong?: { problem: string; title: string; what: string }[];
  next: { title: string; why: string; href: string }[];
  signedIn: boolean;
}

export type Mood = "idle" | "thinking" | "explaining" | "investigating" | "awaiting" | "discovery" | "uncertain" | "error" | "revision" | "offline" | "limited";
/** Where an answer comes from. It is shown beside every answer. */
export type Source = "guide" | "engine" | "reference" | "ai" | "offline";
export type Ask = { text: string } | { intent: Intent; arg?: string; focus?: Focus };
export interface Option {
  label: T;
  ask?: Ask;
  act?: string;
  href?: string;
}
export interface Reply {
  intent: Intent;
  mood: Mood;
  source: Source;
  say: T[];
  options: Option[];
  maths?: { left?: string; right: string; note?: T }[];
  steps?: { title: T; lines: Step[]; wrong?: boolean }[];
  marks?: Judged[];
  /** Phi points at something on this page now. Opening another page always needs a press. */
  act?: string;
  /** What the next typed text answers. */
  awaits?: { kind: "cause" } | { kind: "teach"; lesson: string; said: string };
  /** How much help this was, 0 to 5. */
  level?: number;
  /** Phi could not answer. An AI model may be asked, if the student wants that and the server allows it. */
  stuck?: true;
  /** A hint on this question turns its answer into practice. */
  helps?: string;
  /** A question to answer here. */
  quiz?: string;
  taught?: { lesson: string; clear: string[]; missing: string[] };

  // ---------- Added by the conversation (talk.ts) ----------
  /** The subject of this answer. Its buttons carry the same key. */
  topic?: string;
  tongue?: "en" | "bn";
  /** Python to read. It is written by us or made from the equation, never by a model. */
  code?: string;
  /** A calculation with its working. */
  worked?: Worked;
  table?: { head: T[]; rows: T[][] };
  picture?: Picture;
  /** Passages of PhyCode that this answer was taken from. */
  sources?: { title: string; href: string | null }[];
  /** A question on a physics word, by its id. */
  termQuiz?: string;
  /** Less important buttons. */
  extras?: Option[];
  /** One video on this topic. The page chooses it from the learner's own records and says why. */
  video?: { topic: string; minutes?: number };
  /** Something to keep. The page saves it, and only when the student pressed a button or asked in words. */
  keep?: { kind: "card"; id: string; front: string; back: string; concept?: ConceptId; href: string } | { kind: "note"; where: string; href: string; text: string };
  /** A typed answer to a written question. */
  answered?: { question: string; right: boolean };
}
/** Drawings are made by the page from this name and these numbers. Never from text of a model. */
export type Picture =
  | { kind: "equation"; equation: string; values: Env }
  | { kind: "pair"; of: "electron" | "proton" | "atom" }
  | { kind: "wave"; of: "wave" | "interference" | "doppler" }
  | { kind: "decay" }
  | { kind: "seeds"; seeds: number; angle: number };

const L = {
  simple: t("Explain simply", "সহজ করে বলো"),
  trace: t("Trace my code", "আমার কোড ধাপে ধাপে দেখাও"),
  maths: t("Show the mathematics", "গণিতটা দেখাও"),
  hint: t("Give me a hint", "একটা ইঙ্গিত দাও"),
  test: t("Test my understanding", "আমাকে একটা প্রশ্ন করো"),
  why: t("Why is my code wrong?", "আমার কোড ভুল কেন?"),
  teach: t("Let me teach you", "আমি তোমাকে শেখাব"),
  plan: t("What should I do next?", "এরপর কী করব?"),
  similar: t("A similar problem", "এরকম আরেকটা সমস্যা"),
  precedence: t("Explain operator order", "হিসাবের ক্রম বোঝাও"),
  go: t("Continue with my code", "কোডে ফিরে যাই"),
};
const ask = (label: T, intent: Intent, arg?: string): Option => ({ label, ask: { intent, arg } });
/** Only listed actions can become a button. An unknown id fails here, in the tests, and not in front of a student. */
const act = (id: string, label?: T): Option => ({ label: label ?? actionById(id)!.what, act: id });
const reply = (intent: Intent, mood: Mood, source: Source, say: T[], options: Option[] = [], more: Partial<Reply> = {}): Reply => ({ intent, mood, source, say, options, ...more });

const lessonOn = (concept?: ConceptId) => LESSONS.find((lesson) => lesson.concept === concept)?.id;
const teachOption = (concept?: ConceptId) => (lessonOn(concept) ? ask(L.teach, "teach", lessonOn(concept)) : ask(L.teach, "lessons"));

/** 0.25 reads better as "a quarter of what it was". */
const change = (x: number): T => {
  const known: [number, string, string][] = [
    [0.25, "falls to a quarter", "চার ভাগের এক ভাগ হয়"], [0.5, "falls to a half", "অর্ধেক হয়"], [1, "stays the same", "একই থাকে"],
    [2, "doubles", "দ্বিগুণ হয়"], [4, "becomes 4 times as large", "চার গুণ হয়"],
  ];
  const hit = known.find(([value]) => Math.abs(value - x) < 1e-9);
  return hit ? { en: hit[1], bn: hit[2] } : { en: `is multiplied by ${show(x)}`, bn: `${show(x)} গুণ হয়` };
};

/** What the code does when one input doubles, calculated from the expression itself. */
export function behaviour(equation: Equation, tree: Node): { symbol: string; mine: number; right: number } | null {
  const base: Env = { ...CONSTANTS, ...Object.fromEntries(equation.vars.map((v) => [v.id, v.start || v.max])) };
  for (const { id, symbol } of equation.vars) {
    const factor = (f: (env: Env) => number) => f({ ...base, [id]: base[id] * 2 }) / f(base);
    try {
      const mine = factor((env) => evaluate(tree, env));
      const right = factor((env) => valueOf(equation, env));
      if (Number.isFinite(mine) && Number.isFinite(right) && Math.abs(mine - right) > 1e-9) return { symbol, mine, right };
    } catch {} // No value there. Try the next input.
  }
  return null;
}

/** One sentence about what the tested code does, offered once beside the code. It does not say why yet. */
export function notice(c: Context): T | null {
  const report = c.code?.report;
  const equation = equationById(c.equation ?? "");
  if (!report?.diagnosis || !equation) return null;
  const seen = report.read && report.status === "differs" ? behaviour(equation, report.read.value) : null;
  if (!seen) {
    const { see } = RULES[report.diagnosis.rule];
    return t(`${see.en} Shall we look at it together?`, `${see.bn} একসঙ্গে দেখব?`);
  }
  const { symbol } = seen;
  if (Math.abs(seen.mine - 1) < 1e-9) return t(`Your code gives the same result for every ${symbol}. Would you like to find out why?`, `তোমার কোড প্রতিটা ${symbol} এর জন্য একই ফল দেয়। কেন, খুঁজে দেখবে?`);
  return t(`When ${symbol} doubles, your result ${change(seen.mine).en}. In the equation it ${change(seen.right).en}. Shall we find out why?`, `${symbol} দ্বিগুণ হলে তোমার ফল ${change(seen.mine).bn}। সূত্রে সেটা ${change(seen.right).bn}। কেন, খুঁজে দেখব?`);
}

const ideaOf = (c: Context) => c.concept ?? equationById(c.equation ?? "")?.concept ?? (c.claim && claimById(c.claim.id)?.concept);
/** Where PhyCode teaches an idea: the chapter when there is one, else the equation. */
const placeFor = (concept: ConceptId): string | undefined => {
  const chapter = CHAPTERS.find((item) => item.chapter.concept === concept)?.chapter;
  const equation = EQUATIONS.find((e) => e.concept === concept);
  return chapter ? `chapter:${chapter.id}` : equation && `equation:${equation.id}`;
};

function aboutIdea(intent: Intent, concept: ConceptId, c: Context): Reply {
  const place = placeFor(concept);
  const equation = EQUATIONS.find((e) => e.concept === concept);
  const here = place && c.path === actionById(place)?.href?.split("?")[0];
  return reply(intent, "explaining", "guide", [IDEAS[concept].simple], [...(equation ? [ask(L.maths, "equation", equation.id)] : []), ...(place && !here ? [act(place)] : []), ...(lessonOn(concept) ? [teachOption(concept)] : []), ask(L.test, "test", concept)], { level: 3 });
}

function aboutEquation(equation: Equation): Reply {
  const { values } = equation.example;
  return reply(
    "equation", "explaining", "reference",
    [onlyEnglish(equation.about), onlyEnglish(`True only if: ${equation.assumptions.join(" ")}`), onlyEnglish(`Try it: ${equation.look}`)],
    [act(`equation:${equation.id}`), ask(L.simple, "concept", equation.concept), act(`code:${equation.id}`), ask(L.test, "test", equation.concept)],
    { level: 3, maths: [{ left: equation.left, right: equation.python, note: onlyEnglish(`${describePoint(equation, equation.vars.map(({ id }) => values[id]))}: ${equation.left} = ${show(valueOf(equation, values))} ${equation.unit}`) }] }
  );
}

const codeOptions = (c: Context): Option[] => [
  ...(c.code?.report?.steps.length ? [ask(L.trace, "trace")] : []),
  ask(L.maths, "maths"),
  ...(c.code?.report?.read && c.code.report.status === "differs" ? [act("see-compare")] : []),
  ask(L.hint, "hint"),
  ask(L.simple, "simple"),
];

function aboutCode(intent: "why" | "trace" | "maths" | "simple" | "hint", c: Context, level: number): Reply {
  const equation = equationById(c.equation ?? "");
  const report = c.code?.report;
  if (!c.code || !equation) return reply("why", "awaiting", "guide", [t("Open the code checker and paste your function there. Then I can test it against the physics.", "কোড পরীক্ষার পাতা খুলে তোমার ফাংশনটা বসাও। তখন আমি পদার্থবিজ্ঞানের সঙ্গে মিলিয়ে দেখতে পারব।")], [act("my-code")]);
  if (!report)
    return reply("why", "awaiting", "guide", [t("Write your line, then press “Test my code”. Your own attempt comes first. I can say much more when I see what it does.", "তোমার লাইনটা লেখো, তারপর “Test my code” চাপো। আগে নিজের চেষ্টা। ফল দেখলে আমি অনেক বেশি বলতে পারব।")], [act("see-code"), ask(L.simple, "concept", equation.concept)], { level: 0 });
  const d = report.diagnosis;
  if (!d) return reply("why", "discovery", "engine", [t(`Your code agrees with the equation in all ${report.tested} tests. I see nothing wrong.`, `${report.tested}টা পরীক্ষার সবগুলোতেই তোমার কোড সূত্রের সঙ্গে মিলেছে। আমি কোনো ভুল দেখছি না।`)], [ask(L.test, "test", equation.concept), teachOption(equation.concept), ask(L.plan, "plan")]);

  const rule = RULES[d.rule];
  const seen = report.counterexample;
  const at = seen && describePoint(equation, seen.point);
  const measured = seen && t(`At ${at} your code gives ${show(seen.got)}. The equation gives ${show(seen.expected)}.`, `${at} এ তোমার কোড দেয় ${show(seen.got)}। সূত্র দেয় ${show(seen.expected)}।`);

  if (intent === "trace" && report.steps.length)
    return reply("trace", "investigating", "engine", [t(`This is what Python did at ${at}, one step at a time. Below it is what the equation asks for.`, `${at} বসালে পাইথন এক এক করে যা করেছে। নিচে সূত্র যা চায়।`), rule.ask], codeOptions(c).slice(1), {
      steps: [{ title: t("Your code", "তোমার কোড"), lines: report.steps, wrong: true }, { title: t("The equation", "সূত্র"), lines: report.wantedSteps }], awaits: { kind: "cause" }, level: 1,
    });
  if (intent === "maths") {
    const drawn = report.read ? [{ left: equation.left, right: textOf(report.read.value), note: t("your code", "তোমার কোড") }] : [];
    return reply("maths", "explaining", "engine", [report.read ? t("First what your code means on paper, then the equation.", "আগে কাগজে তোমার কোডের মানে, তারপর সূত্র।") : t("I cannot draw your code, because I can only read a function with one return line. This is the equation.", "তোমার কোডটা আঁকতে পারছি না, কারণ আমি শুধু এক return লাইনের ফাংশন পড়তে পারি। এটা সূত্র।"), rule.ask], [act("see-reads"), ask(L.hint, "hint")], {
      maths: [...drawn, { left: equation.left, right: equation.python, note: t("the equation", "সূত্র") }], awaits: { kind: "cause" }, level: 2,
    });
  }
  if (intent === "simple") return reply("simple", "explaining", "guide", [rule.what, rule.ask], codeOptions(c).slice(0, 3), { awaits: { kind: "cause" }, level: 3 });
  if (intent === "hint") {
    // One level at a time: a fact, a question, the idea, the last hint, the whole line.
    const top = d.repaired ? 5 : 4;
    const next = Math.min(top, level + 1);
    const says: T[] =
      next === 1 ? [measured ?? rule.see]
      : next === 2 ? [rule.ask]
      : next === 3 ? [rule.what]
      : next === 4 ? [onlyEnglish(d.hints[d.hints.length - 1])]
      : [t(`This line passes the tests: return ${d.repaired}`, `এই লাইনটা সব পরীক্ষায় পাস করে: return ${d.repaired}`), t("Type it yourself and say why each part is there. A new question follows, to see if it stays with you.", "নিজে টাইপ করো, আর প্রতিটা অংশ কেন আছে বলো। পরে একটা নতুন প্রশ্ন আসবে, মনে থাকল কি না দেখতে।")];
    const more = next < top ? [ask(t(`Next hint (${next + 1} of ${top})`, `পরের ইঙ্গিত (${next + 1}/${top})`), "hint")] : [];
    return reply("hint", next < 5 ? "awaiting" : "explaining", "engine", says, [...more, act("see-code", L.go)], { level: next, awaits: next < 5 ? { kind: "cause" } : undefined });
  }

  // "why": point at the line, give one measured fact, and ask. The student finds the cause.
  const follows = report.read && report.status === "differs" ? behaviour(equation, report.read.value) : null;
  const before = c.prediction
    ? t(`You predicted “${c.prediction}”.`, `তুমি অনুমান করেছিলে “${c.prediction}”।`)
    : follows && t(`When ${follows.symbol} doubles, the right result ${change(follows.right).en}.`, `${follows.symbol} দ্বিগুণ হলে সঠিক ফল ${change(follows.right).bn}।`);
  const says = [report.read && d.reads ? t(`Python reads your line as ${d.reads}`, `পাইথন তোমার লাইনটা এভাবে পড়ে: ${d.reads}`) : rule.see, measured, before, rule.ask].filter((line): line is T => Boolean(line));
  return reply("why", d.rule === "unknown" ? "uncertain" : "investigating", "engine", says, codeOptions(c), {
    steps: report.steps.length > 0 && report.steps.length < 6 ? [{ title: t("Step by step", "ধাপে ধাপে"), lines: report.steps, wrong: true }] : undefined,
    act: report.read ? "see-reads" : undefined, awaits: { kind: "cause" }, level: 2,
  });
}

/** The student's own answer to “what is the cause?” */
function aboutCause(text: string, c: Context): Reply {
  const d = c.code?.report?.diagnosis;
  if (!d) return reply("cause", "discovery", "engine", [t("Your last test agrees with the equation, so there is nothing left to find here.", "শেষ পরীক্ষায় কোড মিলে গেছে, এখানে আর কিছু খোঁজার নেই।")], [ask(L.similar, "similar"), ask(L.plan, "plan")]);
  const rule = RULES[d.rule];
  if (d.rule === "unknown") return reply("cause", "uncertain", "guide", [t("I cannot check that, because I do not know this mistake. Change your code and test it again. The numbers will tell us.", "এটা আমি যাচাই করতে পারছি না, কারণ ভুলটা আমার চেনা নয়। কোড বদলে আবার পরীক্ষা করো। সংখ্যাই বলে দেবে।")], [act("see-code", L.go), ask(L.trace, "trace")]);
  // This only looks for the idea in the words. The proof is the next test of the code.
  if (rule.cause.test(text))
    return reply("cause", "discovery", "guide", [rule.right, t("Change your line and test it again. That is the real check.", "লাইনটা বদলে আবার পরীক্ষা করো। সেটাই আসল যাচাই।")], [act("see-code", L.go), act("see-card"), ask(L.similar, "similar"), ...(d.rule === "order" ? [ask(L.precedence, "concept", "expressions")] : [])]);
  return reply("cause", "awaiting", "guide", [t("I cannot see the cause in that answer. I may have missed it.", "এই উত্তরে আমি কারণটা দেখতে পাচ্ছি না। আমারও ভুল হতে পারে।"), rule.ask], [ask(L.trace, "trace"), ask(L.hint, "hint"), act("see-reads")], { awaits: { kind: "cause" } });
}

export function teachStart(id?: string): Reply {
  const lesson = lessonById(id ?? "");
  if (!lesson) return reply("lessons", "awaiting", "guide", [t("I have some wrong ideas, on purpose. Choose one and teach me. I will say what is clear and what is missing.", "ইচ্ছে করেই আমার মাথায় কিছু ভুল ধারণা আছে। একটা বেছে আমাকে শেখাও। কী পরিষ্কার আর কী বাদ গেছে, আমি বলব।")], LESSONS.map((item) => ask(item.title, "teach", item.id)));
  return reply("teach", "awaiting", "guide", [lesson.says, t("Explain it to me in words, with an equation or in Python. English, বাংলা or both.", "কথায়, সূত্রে বা পাইথনে বোঝাও। বাংলা, ইংরেজি বা দুটোই চলবে।")], [], { awaits: { kind: "teach", lesson: lesson.id, said: "" } });
}

export function teachAnswer(id: string, before: string, text: string): Reply {
  const lesson = lessonById(id);
  if (!lesson) return teachStart();
  const said = `${before}\n${text}`.trim().slice(-2000);
  const marks = judge(lesson, said);
  const awaits = { kind: "teach" as const, lesson: id, said };
  if (!canJudge(said, marks))
    return reply("explanation", "uncertain", "guide", [t("I cannot judge this. I look for certain ideas and found none of them, which may be my fault. Try other words, a number or an equation.", "এটা আমি বিচার করতে পারছি না। আমি কিছু নির্দিষ্ট ধারণা খুঁজি, একটাও পাইনি। দোষটা আমারও হতে পারে। অন্য শব্দে, একটা সংখ্যা বা সূত্র দিয়ে চেষ্টা করো।"), lesson.criteria[0].ask], [ask(L.simple, "concept", lesson.concept), ask(t("Choose another idea", "অন্য ধারণা বেছে নাও"), "lessons")], { awaits, stuck: true });
  const clear = marks.filter(({ mark }) => mark === "yes");
  const wrong = marks.find(({ mark }) => mark === "unclear");
  const list = (lang: "en" | "bn") => clear.map(({ name }) => name[lang].toLowerCase()).join(", ");
  const taught = { lesson: id, clear: clear.map((m) => m.id), missing: marks.filter(({ mark }) => mark !== "yes").map((m) => m.id) };
  const follow = nextAsk(lesson, marks);
  if (understood(marks))
    return reply("explanation", "discovery", "guide", [t(`Now I see it. You made this clear: ${list("en")}.`, `এবার বুঝেছি। তুমি পরিষ্কার করেছ: ${list("bn")}।`), ...(follow ? [t(`To make it even stronger: ${follow.en}`, `আরও শক্ত করতে: ${follow.bn}`)] : [])], [ask(t("Now a question for me, alone", "এবার আমার জন্য একটা প্রশ্ন, একা"), "test", `q:${lesson.after}`), ask(t("Teach you something else", "আরেকটা কিছু শেখাই"), "lessons")], { marks, awaits: follow ? awaits : undefined, taught });
  return reply(
    "explanation", "awaiting", "guide",
    [
      ...(clear.length ? [t(`Clear to me: ${list("en")}.`, `পরিষ্কার: ${list("bn")}।`)] : []),
      ...(wrong ? [t(`I read this as the opposite of what you may mean: “${wrong.quote}”. Can you say it again?`, `এটা আমি উল্টো অর্থে পড়ছি: “${wrong.quote}”। আবার বলবে?`)] : []),
      ...(follow ? [follow] : []),
    ],
    [ask(t("I did say that", "আমি তো সেটা বলেছি"), "evidence", "teach"), ask(L.simple, "concept", lesson.concept)],
    { marks, awaits, taught }
  );
}

function findPlace(raw: string, c: Context): Reply {
  const text = raw.toLowerCase();
  const moves = /\b(change|set|move|sliders?|adjust|controls?)\b|বদলা|স্লাইডার/.test(text);
  if (moves && /launch|orbit lab|gravity lab/.test(text))
    return reply("find", "awaiting", "guide", [t("In the Gravity Lab, choose a prediction first. Then move the slider “Launch radius” under the code, and press “Run Python”.", "গ্র্যাভিটি ল্যাবে আগে একটা অনুমান বেছে নাও। তারপর কোডের নিচে “Launch radius” স্লাইডার সরাও, আর “Run Python” চাপো।")], [act("orbit-lab")]);
  if (moves && c.values) return reply("find", "explaining", "guide", [t("Move these sliders. The number, the picture and the graph change together.", "এই স্লাইডারগুলো সরাও। সংখ্যা, ছবি আর গ্রাফ একসঙ্গে বদলাবে।")], [], { act: "see-sliders" });
  if (OUTSIDE.test(text)) return respond({ intent: "outside" }, c);
  const mine = /\b(my|saved?)\b|আমার/.test(text);
  if (mine && /\bexperiments?\b|পরীক্ষা/.test(text))
    return reply("find", "explaining", "guide", [t("Runs that you saved in the Gravity Lab are inside the lab. The page you used last is on your start page.", "গ্র্যাভিটি ল্যাবে রাখা পরীক্ষাগুলো ল্যাবের ভিতরেই আছে। শেষ ব্যবহার করা পাতাটা তোমার শুরুর পাতায় পাবে।")], [act("orbit-lab"), act("home")]);

  // "Where do I learn about gravity" is about a subject. "Where are my notes" is about the student's own things.
  const concept = /\bfluids?\b|তরল/.test(text) ? "buoyancy" : conceptIn(text);
  const place = concept && placeFor(concept);
  const named = GO_ACTIONS.filter(({ words }) => words?.test(text));
  const ids = new Set<string>();
  if (/\b(gravity|orbit) lab\b/.test(text)) ids.add("orbit-lab");
  if (mine || !place) named.forEach(({ id }) => ids.add(id));
  if (place && !(mine && ids.size)) {
    ids.add(place);
    const equation = EQUATIONS.find((e) => e.concept === concept);
    if (equation) ids.add(`equation:${equation.id}`);
    named.filter(({ id }) => id === "orbit-lab" || id === "problems").forEach(({ id }) => ids.add(id));
  }
  if (!ids.size) return respond({ intent: "unknown" }, c);
  return reply("find", "explaining", "guide", [t("I found this. Press it and I take you there.", "এটা পেয়েছি। চাপ দিলে নিয়ে যাব।")], Array.from(ids).slice(0, 4).map((id) => act(id)));
}

function plan(minutes: number, own: Own | null): Reply {
  if (!own) return reply("plan", "revision", "guide", [t("I am not using your learning record, so this is the same start for everybody. One chapter takes 15 to 20 minutes.", "তোমার শেখার রেকর্ড ব্যবহার করছি না, তাই সবার জন্য একই শুরু। একটা অধ্যায়ে ১৫ থেকে ২০ মিনিট লাগে।")], [act("chapter:inverse-square"), act("my-session")]);
  const says = [t(`For ${minutes} minutes I suggest this.`, `${minutes} মিনিটের জন্য আমার পরামর্শ।`)];
  if (own.due) {
    const time = Math.max(1, Math.ceil(own.due * 0.75));
    says.push(t(`First the ${own.due === 1 ? "card that is" : `${own.due} cards that are`} due, about ${time} min.`, `আগে আজকের ${own.due}টা কার্ড, প্রায় ${time} মিনিট।`));
  }
  if (own.open.length) says.push(t(`Then your open mistake: “${own.open[0].title}”.`, `তারপর তোমার খোলা ভুলটা: “${own.open[0].title}”।`));
  const next = own.next.find(({ href }) => !href.startsWith("/review"));
  const fits = next && (minutes >= 15 || says.length === 1);
  if (fits) says.push(t(`${says.length > 1 ? "With the time left" : "Start here"}: ${next.title}. ${next.why}`, `${says.length > 1 ? "বাকি সময়ে" : "এটা দিয়ে শুরু করো"}: ${next.title}`));
  return reply("plan", "revision", "guide", says, [...(own.due || own.open.length ? [act("my-session")] : []), ...(fits ? [{ label: onlyEnglish(next.title), href: next.href }] : [])]);
}

/** While a question is open, these would give its answer away. */
const TELLS: Intent[] = ["concept", "simple", "maths", "hint", "equation", "compare", "test", "evidence", "teach", "lessons", "claim", "selection", "why", "trace", "term"];
/** These are new questions, also in the middle of a conversation. */
const BREAKS: Intent[] = ["greet", "thanks", "blocked", "plan", "mistakes", "hint", "trace", "lessons", "teach", "evidence", "card", "outside"];

/** Phi's answer. `level` is the help already given for the mistake on the page, `last` is Phi's last answer. */
export function respond(asked: Ask, c: Context, own: Own | null = null, level = 0, last: Reply | null = null): Reply {
  const { question } = c;
  const guarded = question && !question.answered;
  if ("text" in asked) {
    const text = asked.text.trim().slice(0, 2000);
    const { read, ...found } = understand(text, { hasCode: Boolean(c.code), equation: c.equation });
    const fresh = BREAKS.includes(found.intent) || ((/[?？]\s*$/.test(text) || (found.intent === "term" && /^(what|explain|define|tell me)\b/i.test(read ?? text))) && found.intent !== "unknown");
    if (last?.awaits && !fresh && !(guarded && question.exam)) {
      if (last.awaits.kind === "teach") return teachAnswer(last.awaits.lesson, last.awaits.said, text);
      if (c.code) return aboutCause(text, c);
    }
    const answer = respond(found, c, own, level, last);
    return read ? { ...answer, say: [t(`I read that as “${read}”.`, `আমি এটাকে “${read}” ধরে নিয়েছি।`), ...answer.say] } : answer;
  }
  const { intent, arg } = asked;

  if (guarded && (TELLS.includes(intent) || (question.exam && intent === "unknown"))) {
    if (question.exam) return reply("exam", "awaiting", "guide", [t("This is the part you do alone, so I stay quiet. Choose the answer you believe in. Afterwards I explain everything you want.", "এই অংশটা তোমার একার, তাই আমি চুপ থাকছি। যেটা ঠিক মনে হয় বেছে নাও। তারপর যা জানতে চাও সব বোঝাব।")], [act("see-question")]);
    // A page about code or an equation also has a question on it. Only help on the question's own idea is held back.
    const idea = questionById(question.id)?.concept;
    const about = intent === "why" || intent === "trace" || (c.code && ["hint", "maths", "simple"].includes(intent)) ? null : (arg as ConceptId) ?? ideaOf(c);
    if (intent === "hint" && arg === "question")
      return reply("hint", "explaining", "guide", [idea ? IDEAS[idea].simple : t("Read the question once more and write down what is given.", "প্রশ্নটা আবার পড়ো, আর কী দেওয়া আছে লিখে নাও।"), t("Now look at the question again, with its own numbers.", "এখন প্রশ্নের নিজের সংখ্যা দিয়ে আবার দেখো।")], [act("see-question")], { level: 3, helps: question.id });
    // An experiment page stays open for questions, also when the student hides the sliders from Phi.
    const lab = c.code || c.values || /^\/experiment\/(?!claims)/.test(c.path);
    if (!lab && (about === idea || intent === "hint"))
      return reply("exam", "awaiting", "guide", [t("There is an open question on this page. If I help, your answer counts as practice, not as something you did alone.", "এই পাতায় একটা প্রশ্ন খোলা আছে। আমি সাহায্য করলে উত্তরটা অনুশীলন হিসেবে ধরা হবে, একা করা হিসেবে নয়।")], [act("see-question", t("I try it alone", "একাই চেষ্টা করি")), ask(t("Help me anyway", "তবুও সাহায্য করো"), "hint", "question")]);
  }

  switch (intent) {
    case "greet": {
      const first = own?.next[0];
      return reply("greet", "idle", "guide", [t("I am Phi. I can look at your code, explain an equation, find a page, or let you teach me something.", "আমি ফাই। তোমার কোড দেখতে পারি, সূত্র বোঝাতে পারি, পাতা খুঁজে দিতে পারি, আবার তুমি আমাকে শেখাতেও পারো।")], [...(c.code ? [ask(L.why, "why")] : ideaOf(c) ? [ask(L.simple, "simple")] : []), teachOption(ideaOf(c)), ask(L.plan, "plan"), ...(first ? [{ label: onlyEnglish(first.title), href: first.href }] : [])]);
    }
    case "thanks":
      return reply("thanks", "idle", "guide", [t("Glad to help. Try the next step on your own first.", "ভালো লাগল। পরের ধাপটা আগে নিজে চেষ্টা করো।")], [ask(L.plan, "plan")]);
    case "why":
    case "trace":
      return aboutCode(intent, c, level);
    case "maths":
      return c.code?.report ? aboutCode("maths", c, level) : c.equation ? aboutEquation(equationById(c.equation)!) : respond({ intent: "unknown" }, c, own);
    case "simple": {
      if (!arg && c.code?.report?.diagnosis) return aboutCode("simple", c, level);
      if (!arg && c.selection) return respond({ intent: "selection" }, c, own, level);
      const idea = (arg as ConceptId) ?? ideaOf(c);
      if (idea) return aboutIdea("simple", idea, c);
      return reply("unknown", "awaiting", "guide", [t("Explain what? Mark a sentence on the page, or name a subject such as gravity, density or kinetic energy.", "কী বোঝাব? পাতার একটা বাক্য চিহ্নিত করো, অথবা বিষয়ের নাম বলো, যেমন মহাকর্ষ, ঘনত্ব বা গতিশক্তি।")], [act("learn")]);
    }
    case "selection": {
      const text = c.selection ?? "";
      const found = text.includes("=") ? findEquation(text) : null;
      if (found?.kind === "match") return aboutEquation(found.equation);
      const idea = OUTSIDE.test(text) ? undefined : conceptIn(text.toLowerCase());
      if (idea) return { ...aboutIdea("selection", idea, c), say: [t(`I take this to be about ${IDEAS[idea].name.en}.`, `আমার মনে হচ্ছে এটা ${IDEAS[idea].name.bn} নিয়ে।`), IDEAS[idea].simple] };
      const term = termIn(text.toLowerCase())?.item.id;
      if (term) return respond({ intent: "term", arg: term }, c, own);
      return reply("unknown", "uncertain", "guide", [t("I have no checked explanation for the text you marked.", "চিহ্নিত লেখাটার কোনো যাচাই করা ব্যাখ্যা আমার কাছে নেই।")], ideaOf(c) ? [ask(L.simple, "concept", ideaOf(c))] : [act("learn")], { stuck: true });
    }
    case "concept":
      return aboutIdea("concept", arg as ConceptId, c);
    case "term": {
      const term = termById(arg ?? "");
      if (!term) return respond({ intent: "outside" }, c, own);
      return reply("term", "explaining", "guide", [term.say, t("This is a short entry from my word list. PhyCode has no experiment for it yet, so check it in a book too.", "এটা আমার শব্দতালিকার ছোট একটা লেখা। PhyCode এ এর কোনো পরীক্ষা এখনো নেই, তাই বইতেও মিলিয়ে নাও।")], [act("experiment")], { level: 3, stuck: true });
    }
    case "equation":
      return aboutEquation(equationById(arg ?? c.equation ?? "") ?? EQUATIONS[0]);
    case "hint": {
      if (c.code) return aboutCode("hint", c, level);
      if (c.claim && !c.claim.done) return reply("hint", "awaiting", "guide", [t("Do not ask whether it sounds right. Ask which test could show that it is wrong. Move a slider far from its start.", "শুনতে ঠিক লাগে কি না ভেবো না। ভাবো, কোন পরীক্ষায় এটা ভুল প্রমাণ হতে পারে। একটা স্লাইডার শুরু থেকে অনেক দূরে সরাও।")], [], { level: 2 });
      const idea = ideaOf(c);
      return idea ? aboutIdea("hint", idea, c) : respond({ intent: "unknown" }, c, own);
    }
    case "test": {
      const only = arg?.startsWith("q:") ? questionById(arg.slice(2)) : undefined;
      const idea = only?.concept ?? (arg as ConceptId) ?? ideaOf(c);
      const question = only ?? (idea && questionsOn(idea).find(({ id }) => id !== last?.quiz));
      if (!question) return reply("test", "awaiting", "guide", [t("A revision session gives you new questions and the cards that are due.", "রিভিশনে নতুন প্রশ্ন আর আজকের কার্ড পাবে।")], [act("my-session")]);
      return reply("test", "awaiting", "guide", [t("Try this without help. The reason comes afterwards.", "সাহায্য ছাড়া চেষ্টা করো। কারণটা পরে আসবে।")], [], { quiz: question.id, level: 0 });
    }
    case "similar": {
      const divides = equationById(c.equation ?? "")?.python.includes("/");
      const other = EQUATIONS.find((e) => e.id !== c.equation && e.python.includes("/") === Boolean(divides)) ?? EQUATIONS[0];
      const idea = c.code?.report?.diagnosis?.concept ?? other.concept;
      return reply("similar", "awaiting", "guide", [t("The same skill, another equation. Write it from the beginning and test it.", "একই দক্ষতা, অন্য সূত্র। শুরু থেকে লেখো, তারপর পরীক্ষা করো।")], [act(`code:${other.id}`), ask(L.test, "test", idea)]);
    }
    case "compare": {
      const text = (arg ?? "").toLowerCase();
      const ideas = CONCEPTS.flatMap(({ id }) => {
        const hit = IDEAS[id].words.exec(text);
        return hit ? [{ at: hit.index, size: hit[0].length, name: IDEAS[id].name, say: IDEAS[id].simple, place: placeFor(id) }] : [];
      });
      const words = termsIn(text).map(({ item, at, size }) => ({ at, size, name: t(item.names[0], item.bengali[0] ?? item.names[0]), say: item.say, place: undefined }));
      // "Potential energy" is one thing, not potential energy and energy.
      const all = [...ideas, ...words].sort((a, b) => b.size - a.size);
      const two = all.filter((one, i) => !all.slice(0, i).some((other) => one.at < other.at + other.size && other.at < one.at + one.size)).slice(0, 2).sort((a, b) => a.at - b.at);
      if (two.length < 2) return respond(conceptIn(text) ? { intent: "concept", arg: conceptIn(text) } : { intent: "unknown" }, c, own);
      const title = (text: string) => text[0].toUpperCase() + text.slice(1);
      return reply("compare", "explaining", "guide", two.map(({ name, say }) => t(`${title(name.en)}: ${say.en}`, `${name.bn}: ${say.bn}`)), two.flatMap(({ place }) => (place ? [act(place)] : [])), { level: 3 });
    }
    case "claim": {
      const claim = claimById(arg ?? c.claim?.id ?? "");
      if (claim && c.claim?.id === claim.id) {
        if (c.claim.done) return reply("claim", "discovery", "engine", [onlyEnglish(claim.verdictWhy)], [teachOption(claim.concept)]);
        const { tests } = c.claim;
        return reply("claim", "awaiting", "guide", [tests ? t(`You have ${tests} ${tests === 1 ? "test" : "tests"}. Is there a setting you have not tried, where the claim could fail?`, `তুমি ${tests}টা পরীক্ষা করেছ। এমন কোনো মান বাকি আছে কি, যেখানে দাবিটা ভুল হতে পারে?`) : t("I will not tell you yet. Say first what you think and how sure you are. Then choose a test that could prove you wrong.", "এখনই বলব না। আগে বলো তোমার কী মনে হয়, আর কতটা নিশ্চিত। তারপর এমন পরীক্ষা বেছে নাও যা তোমাকে ভুল প্রমাণ করতে পারে।")]);
      }
      if (claim) return reply("claim", "investigating", "guide", [t("That is a claim, not a checked fact yet. I have an experiment for exactly this claim. I do not give you my verdict. You test it and decide.", "এটা একটা দাবি, এখনো যাচাই করা সত্য নয়। ঠিক এই দাবির জন্য আমার কাছে একটা পরীক্ষা আছে। রায় আমি দেব না, পরীক্ষা করে তুমি ঠিক করবে।")], [act(`claim:${claim.id}`)]);
      return reply("claim", "uncertain", "guide", [t(`I can only check claims for which I have an experiment, and there are ${CLAIMS.length}. I cannot judge this one, so do not take it as a yes.`, `যেসব দাবির পরীক্ষা আমার কাছে আছে, শুধু সেগুলোই যাচাই করতে পারি। এমন ${CLAIMS.length}টা আছে। এটা বিচার করতে পারছি না, তাই একে “হ্যাঁ” ধরো না।`)], CLAIMS.slice(0, 3).map(({ id }) => act(`claim:${id}`)), { stuck: true });
    }
    case "find":
      return findPlace(arg ?? "", c);
    case "plan":
      return plan(Math.min(120, Math.max(5, Number(arg) || 15)), own);
    case "mistakes": {
      const open = own?.open.length;
      return reply("mistakes", "revision", "guide", [!own ? t("Your mistakes are kept on the Review page.", "তোমার ভুলগুলো রিভিউ পাতায় থাকে।") : open ? t(`You have ${open} open ${open === 1 ? "mistake" : "mistakes"}. A mistake closes when you repair it and then answer a new question alone.`, `তোমার ${open}টা খোলা ভুল আছে। ঠিক করে একা একটা নতুন প্রশ্নের উত্তর দিলে ভুলটা বন্ধ হয়।`) : t("You have no open mistakes. When your code is wrong, the mistake is kept there by itself.", "তোমার কোনো খোলা ভুল নেই। কোড ভুল হলে সেটা নিজে থেকেই সেখানে জমা থাকে।")], [act("my-mistakes"), act("my-session")]);
    }
    case "card":
      return c.code?.mistake
        ? reply("card", "revision", "guide", [t("The card is made from your own line. Read it, change it, then save it.", "কার্ডটা তোমার নিজের লাইন থেকে তৈরি। পড়ো, বদলাও, তারপর রাখো।")], [], { act: "see-card" })
        : reply("card", "awaiting", "guide", [t("Write your own card on the Review page. Cards about mistakes come from the code checker.", "রিভিউ পাতায় নিজের কার্ড লিখতে পারো। ভুলের কার্ড আসে কোড পরীক্ষা থেকে।")], [act("my-cards"), act("my-code")]);
    case "lessons":
      return teachStart();
    case "teach":
      return teachStart(arg);
    case "blocked":
      if (guarded) return reply("blocked", "awaiting", "guide", [t("Choose one of the answers. Your first choice counts, so take your time.", "একটা উত্তর বেছে নাও। প্রথম উত্তরটাই ধরা হয়, তাই সময় নাও।")], [], { act: "see-question" });
      if (c.path.startsWith("/problems"))
        return own?.signedIn
          ? reply("blocked", "awaiting", "guide", [t("You are signed in. Submit needs a program with a main function, and the code runner must be reachable. The message under the editor says which one is missing.", "তুমি সাইন ইন করা আছো। জমা দিতে main ফাংশনসহ কোড লাগে, আর কোড চালানোর সার্ভিস চালু থাকতে হয়। এডিটরের নিচের বার্তায় দেখো কোনটা নেই।")])
          : reply("blocked", "awaiting", "guide", [t("Submitting needs an account, because solved problems are kept there.", "জমা দিতে অ্যাকাউন্ট লাগে, কারণ সমাধানগুলো সেখানে রাখা হয়।")], [{ label: t("Sign in", "সাইন ইন"), href: "/login" }]);
      if (c.claim && !c.claim.done) return reply("blocked", "awaiting", "guide", [t("The decision opens after three different tests, or after one test that disagrees.", "তিনটা আলাদা পরীক্ষার পরে, অথবা একটা উল্টো ফল পেলে, সিদ্ধান্তের অংশ খোলে।")]);
      if (c.chapter) return reply("blocked", "awaiting", "guide", [t(`You are at the step “${c.chapter.step}”. The line beside the button says what is still missing. You can also open any other step.`, `তুমি “${c.chapter.step}” ধাপে আছো। বোতামের পাশের লাইনে লেখা আছে কী বাকি। চাইলে অন্য ধাপও খুলতে পারো।`)]);
      return reply("blocked", "uncertain", "guide", [t("I see no answer to submit on this page. Open the page where it happens and ask me there.", "এই পাতায় জমা দেওয়ার মতো কোনো উত্তর দেখছি না। যেখানে সমস্যা হচ্ছে, সেই পাতা খুলে আমাকে জিজ্ঞেস করো।")]);
    case "evidence": {
      if (arg === "teach" || last?.marks)
        return reply("evidence", "uncertain", "guide", [t("You may be right. I only look for fixed ideas, and I can miss a good explanation. These are the words I used. Your explanation is not graded anywhere.", "তুমি ঠিক হতে পারো। আমি শুধু নির্দিষ্ট ধারণা খুঁজি, ভালো ব্যাখ্যাও চোখ এড়াতে পারে। আমি এই শব্দগুলো দেখেছি। তোমার ব্যাখ্যার কোনো নম্বর কোথাও রাখা হয় না।")], [ask(t("Choose another idea", "অন্য ধারণা বেছে নাও"), "lessons")], { marks: last?.marks, awaits: last?.awaits });
      if (c.code?.report?.steps.length) return { ...aboutCode("trace", c, level), intent: "evidence" };
      const equation = equationById(c.equation ?? "") ?? EQUATIONS.find((e) => e.concept === ideaOf(c));
      if (!equation) return reply("evidence", "awaiting", "guide", [t("A fair question. Tell me which sentence you doubt, and I show you the experiment for it.", "ভালো প্রশ্ন। কোন কথাটায় সন্দেহ, বলো। আমি তার পরীক্ষাটা দেখাব।")], [act("experiment")]);
      const [a, b] = equation.points.map((point) => ({ at: describePoint(equation, point), value: show(valueOf(equation, envOf(equation, point))) }));
      return reply("evidence", "investigating", "engine", [t(`Do not trust me, test me. The engine gives ${a.value} at ${a.at}, and ${b.value} at ${b.at}. Move the sliders and compare.`, `আমাকে বিশ্বাস কোরো না, পরীক্ষা করো। ইঞ্জিন দেয় ${a.at} এ ${a.value}, আর ${b.at} এ ${b.value}। স্লাইডার সরিয়ে মিলিয়ে দেখো।`)], [act(`equation:${equation.id}`)], { maths: [{ left: equation.left, right: equation.python }] });
    }
    case "outside":
      return reply("outside", "uncertain", "guide", [t("PhyCode has no checked material on that, and I do not want to guess.", "এ বিষয়ে PhyCode এ যাচাই করা কিছু নেই, আর আমি আন্দাজে বলতে চাই না।"), t("I know motion, forces, gravity, orbits, throws, energy, momentum, density, pressure, floating, and Python for these.", "আমি জানি: গতি, বল, মহাকর্ষ, কক্ষপথ, নিক্ষেপ, শক্তি, ভরবেগ, ঘনত্ব, চাপ, ভাসা, আর এসবের পাইথন।")], [act("learn")], { stuck: true });
    default:
      return reply("unknown", "uncertain", "guide", [t("I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these.", "বুঝতে পারিনি, আর আন্দাজে বলতে চাই না। কোনো সূত্র, তোমার কোড বা এই সাইটের কোনো জায়গা নিয়ে জিজ্ঞেস করো, অথবা নিচের একটা চেষ্টা করো।")], [...(c.code ? [ask(L.why, "why")] : []), ...(ideaOf(c) ? [ask(L.simple, "concept", ideaOf(c))] : []), ask(L.plan, "plan"), ask(L.teach, "lessons")], { stuck: true });
  }
}
