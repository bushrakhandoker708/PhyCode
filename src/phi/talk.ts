import { fallReply, type FallStep } from "./fall.ts";
import { chat, chatOf, SAYS } from "./chat.ts";
import { followOf } from "./follow.ts";
import { isFound, LIMIT, momentOf, partner, partnerFor, type Move, type Partner } from "./partner.ts";
import { LINES } from "./lines.ts";
import { energyFor, energyMoment, energyMove } from "./energy.ts";
import { stopFor, stopMoment, stopMove } from "./stopping.ts";
import { conceptById } from "../learn/concepts.ts";
import { equationById, EQUATIONS, findEquation, starts, valueOf, type ConceptId } from "../learn/equations.ts";
import { show } from "../learn/expr.ts";
import { claimById } from "../learn/claims.ts";
import { questionById, questionsOn } from "../learn/questions.ts";
import { actionById } from "./actions.ts";
import { respond, teachAnswer, teachStart, type Ask, type Context, type Option, type Own, type Picture, type Reply } from "./brain.ts";
import { KNOWN, termsIn } from "./glossary.ts";
import { hasBengali, repair, romanised, type Tongue } from "./language.ts";
import { canTeach, focusOn, lessonReply, lessonWayIn, nextLessonWay, questionFor, topicOf, type Focus, type LessonWay } from "./lesson.ts";
import { DERIVATIONS, nameOf, subjectBy, subjectById, type Key, type Subject } from "./registry.ts";
import { ENOUGH, retrieve, tokens } from "./retrieve.ts";
import { asksWhy as asksWhyRun, happened } from "./happened.ts";
import { claimIn, minutesIn, nearestConcept, pointedTerm, understand, type Intent } from "./route.ts";
import { PATHS, placeOn } from "../learn/paths.ts";
import { topicFor, TOPICS } from "../learn/videos.ts";
import { whyIn } from "./whys.ts";
import { discover, investigation } from "../learn/discover.ts";
import { canJudge, lessonById, LESSONS, understood } from "./teach.ts";
import { calculate, expressionIn, traceExpression, type Worked } from "./tools.ts";
import { IDEAS, onlyEnglish, OUTSIDE, t, type T } from "./words.ts";

/**
 * The conversation. It keeps the subject, the running exercise and what waits, so a new question always wins and nothing is lost.
 * `converse` is a plain function: the same state and the same words always give the same answer and the same new state.
 * Facts about the page and the code still come from brain.ts, calculations from tools.ts, texts from registry.ts and retrieve.ts.
 */
export type Mode =
  | "GENERAL_CONVERSATION" | "CONCEPT_EXPLANATION" | "CODE_DEBUGGING" | "SCIENTIFIC_EXPERIMENT" | "TEACH_PHI" | "KNOWLEDGE_QUIZ" | "INDEPENDENT_ASSESSMENT" | "REVISION" | "NAVIGATION_HELP";
export type Topic = Key | "code";
export interface Activity {
  kind: "teach" | "quiz";
  name: T;
  key?: Key;
  lesson?: string;
  /** Everything the student has explained so far. It comes back when the lesson goes on. */
  said?: string;
  /** A written question, or "term:…" for the question of a physics word. */
  question?: string;
}
export type Depth = "simple" | "school" | "university" | "derivation" | "research";
export interface Talk {
  mode: Mode;
  topic: Topic | null;
  before: Topic[];
  doing: Activity | null;
  paused: Activity[];
  tongue: Tongue;
  /** The student asked for this language in words. It stays until they ask for another. */
  asked?: Tongue;
  depth: Depth;
  /** For each subject: which ways of explaining were used already. */
  tried: Record<string, string[]>;
  /** The way of the last answer, to say it again in the other language. */
  way: string;
  /** The equation, letter or explainer that the student asked about, with its numbers. It stays through the follow-ups. */
  focus?: Focus | null;
  /** The last thing said about the subject, when it came from a passage. */
  quizzes: string[];
  /** The last help in a search investigation, and at which moment of the search it was given. */
  helped?: { id: string; at: string; level: number };
  /** The test of two falling balls, once the student said that the heavy one is faster. */
  fall?: FallStep;
}
export const NEW_TALK: Talk = { mode: "GENERAL_CONVERSATION", topic: null, before: [], doing: null, paused: [], tongue: "en", depth: "school", tried: {}, way: "what", quizzes: [] };

const L = {
  plain: t("Explain simply", "সহজ করে বলো"), example: t("Show an example", "একটা উদাহরণ দাও"), maths: t("Show the mathematics", "গণিতটা দেখাও"), derive: t("Where does it come from?", "এটা কোথা থেকে আসে?"),
  show: t("Visualise it", "ছবিতে দেখাও"), test: t("Test my understanding", "আমাকে একটা প্রশ্ন করো"), more: t("Explain more", "আরও বলো"), wrong: t("A common wrong idea", "একটা সাধারণ ভুল ধারণা"),
  card: t("Make a flashcard", "ফ্ল্যাশকার্ড বানাও"), note: t("Save to my notes", "নোটে রাখো"), bn: t("বাংলায় বলো", "বাংলায় বলো"), en: t("Say it in English", "ইংরেজিতে বলো"), teach: t("Teach Phi this", "এটা ফাইকে শেখাই"), related: t("A related experiment", "কাছাকাছি একটা পরীক্ষা"),
};
const ONLY_IDEA = t("I have no text that answers exactly your question, so this is only the idea behind it.", "ঠিক তোমার প্রশ্নের উত্তর আমার লেখায় নেই, তাই এটা শুধু পেছনের ধারণা।");
const bound = (label: T, intent: Intent, topic: Topic): Option => ({ label, ask: { intent, arg: topic } });
const say = (intent: Intent, says: T[], more: Partial<Reply> = {}): Reply => ({ intent, mood: "explaining", source: "guide", say: says, options: [], ...more });

// ---------- What a sentence asks for ----------
interface Found {
  subject: Subject;
  at: number;
  size: number;
  everyday: boolean;
}
/** Every subject that is named, the longest names first, without names inside other names. */
function subjectsIn(text: string): Found[] {
  const ideas: Found[] = (Object.keys(IDEAS) as ConceptId[]).flatMap((id) => {
    const hit = IDEAS[id].words.exec(text);
    return hit ? [{ subject: subjectById(id)!, at: hit.index, size: hit[0].length, everyday: false }] : [];
  });
  const words: Found[] = termsIn(text).map(({ item, at, size }) => ({ subject: subjectBy(`term:${item.id}`)!, at, size, everyday: Boolean(item.everyday) }));
  const all = [...ideas, ...words].sort((a, b) => b.size - a.size);
  return all.filter((one, i) => !all.slice(0, i).some((other) => one.at < other.at + other.size && other.at < one.at + one.size));
}

type Want = "plain" | "example" | "maths" | "derive" | "show" | "more" | "wrong" | "test" | "confused" | "card" | "note" | "translate" | "experiment" | "teach" | "what";
const WANTS: [Want, RegExp][] = [
  ["teach", /\b(teach you|teach phi|let me (teach|explain)|i (will|want to|'ll) teach)\b|শেখাব|শেখাতে চাই|শেখাই/],
  ["card", /\bflash ?cards?\b|\b(make|create|turn)\b.{0,25}\bcards?\b|কার্ড/],
  ["note", /\b(save|add|put|keep)\b.{0,25}\bnotes?\b|নোটে/],
  ["test", /\b(test (me|my|on)|quiz|ask me|practi[cs]e question|check my understanding|give me a question)\b|প্রশ্ন করো|পরীক্ষা নাও|প্রশ্ন দাও/],
  ["confused", /\b(don'?t|do not|didn'?t|did not|can'?t|cannot) (really |quite )?(understand|get|follow)\b|\bconfus\w*|\blost me\b|\bmakes no sense\b|\bno idea\b|বুঝি না|বুঝিনি|বুঝতে পার(ছি|িনি|লাম) ?না|বুঝলাম না/],
  ["derive", /\b(deriv(e|ation|ed)|where does .{0,30} come from|prove the (formula|equation))\b|প্রতিপাদন|কোথা থেকে আসে/],
  ["example", /\b(with|in|use|some) (real )?numbers\b|\bexamples?\b|উদাহরণ/],
  ["experiment", /\b(experiments?|simulations?|try it myself)\b|এক্সপেরিমেন্ট/],
  ["maths", /\b(equations?|formulas?|maths?|mathematics|mathematical|mathematically)\b|সূত্র(?!.*(প্রথম|দ্বিতীয়|তৃতীয়))|গণিত|সমীকরণ/],
  ["show", /\b(visuali[sz]e|picture|draw(ing)?|diagram|graph|plot|show (me|it)( that| this)?|can i see)\b|ছবি|দেখাও|আঁকো/],
  ["wrong", /\b(misconceptions?|common (mistake|error)|wrong ideas?|typical mistake)\b|ভুল ধারণা/],
  ["more", /\b((tell|say|explain|know) (me )?more|more (detail|about|please)|in (more )?detail|go deeper|deeper|elaborate)\b|আরও|বিস্তারিত/],
  ["plain", /\b(simpl\w*|easier|easy|eli5|like i'?m (5|five|a child))\b|সহজ/],
];
const DEPTH_WORDS: [Depth, RegExp][] = [
  ["university", /\b(at|for|on) (a |the )?(university|college|undergraduate|degree)( level)?\b|\b(university|college|undergraduate) (level|depth)\b|বিশ্ববিদ্যালয়/],
  ["research", /\b(research|phd|graduate) (level|depth)\b|\bat (a )?(research|phd) level\b|গবেষণা পর্যায়/],
  ["school", /\b(at|for) (a |the )?(high )?school level\b|\b(high )?school (level|depth)\b|স্কুল পর্যায়/],
  ["derivation", /\bderivation (level|depth|mode)\b/],
  ["simple", /\b(beginner|very simple) (level|depth)\b|\bat (a )?beginner level\b/],
];
const wantIn = (text: string): Want | undefined => WANTS.find(([, words]) => words.test(text))?.[0];
const LEAD = String.raw`^(?:(?:hi|hello|hey|hold on|one moment|by the way|but|so|and|ok|okay|wait|actually|please|hey|phi|no|well|now|hmm|um|then|also|sorry|can you|could you)[,.!]?\s+)*`;
const REQUEST = new RegExp(`${LEAD}(what|whats|why|how|when|where|who|which|explain|define|describe|tell me|show|give me|can|could|is|are|does|do|did|will|would|test me|quiz|make|save|draw|visuali|compare|open|take me|translate|say it|calculate|i (still )?(don't|do not|have|want|need)|stop|help)\\b`);
const asksBn = /(কী|কি|কেন|কীভাবে|কিভাবে|কোথায়|কত|কোন|বোঝাও|বুঝাও|বলো|দেখাও)(?=[\s?।.!]|$)/;
/** A question or a wish, not an explanation given to Phi. */
const isRequest = (text: string) => REQUEST.test(text) || /[?？]\s*$/.test(text) || asksBn.test(text) || (wantIn(text) !== undefined && text.split(/\s+/).length <= 6);
const NOT_WORDS = new RegExp("[^\\p{L}\\p{M}\\p{N}*/^%.−-]+", "gu");
const open = (text: string) => new RegExp(`${LEAD}(why|how|does|do|can|is|are|what (happens|keeps|makes|if|would)|if|when|which)\\b`).test(text) || /কেন|কীভাবে|কিভাবে/.test(text);

const PLAIN_WORDS = "explain define describe tell show give simply simple simpler simplest easier easy example examples equation equations formula formulas math maths mathematics derive derivation picture visualise visualize draw diagram graph test quiz understanding understand confused flashcard card note notes save make create translate bengali bangla english please again more detail details related experiment experiments common mistake wrong idea thing word words question practice still yes ok okay actually wait now about called meaning topic subject concept previous one another briefly quickly physics science school turn into say said put still again numbers teach phi know want need learn see lesson compare difference between versus same step steps test tests".split(" ");
const FILL = new Set([...PLAIN_WORDS, ...PLAIN_WORDS.flatMap((word) => tokens(word))]);
/** Words that Phi has never seen. Two of them mean that the question is about something else. */
const strangers = (text: string) => Array.from(new Set(text.toLowerCase().match(/[a-z]{4,}/g) ?? [])).filter((word) => !FILL.has(word) && !KNOWN.has(word) && tokens(word).length > 0 && !retrieve(word, { most: 1 }).length);

// ---------- Drawings ----------
const PICTURES: Record<string, Picture> = {
  "term:antiparticle": { kind: "pair", of: "electron" }, "term:positron": { kind: "pair", of: "electron" }, "term:electron": { kind: "pair", of: "electron" }, "term:proton": { kind: "pair", of: "proton" }, "term:antimatter": { kind: "pair", of: "atom" },
  "term:wave": { kind: "wave", of: "wave" }, "term:frequency": { kind: "wave", of: "wave" }, "term:wavelength": { kind: "wave", of: "wave" }, "term:light": { kind: "wave", of: "wave" }, "term:sound": { kind: "wave", of: "wave" }, "term:interference": { kind: "wave", of: "interference" }, "term:doppler effect": { kind: "wave", of: "doppler" },
  "term:half-life": { kind: "decay" }, "term:radioactivity": { kind: "decay" },
  "term:escape velocity": { kind: "equation", equation: "orbital-speed", values: { M: 5.97e24, r: 6.8e6 } }, "concept:density": { kind: "equation", equation: "buoyancy", values: { rho: 1000, g: 9.8, V: 0.5 } },
};
export function pictureOf(subject: Subject): Picture | undefined {
  return PICTURES[subject.key] ?? (subject.equation && { kind: "equation", equation: subject.equation.id, values: subject.equation.example.values });
}

// ---------- One subject, many ways ----------
type Way = "what" | "plain" | "example" | "maths" | "derive" | "show" | "wrong" | "needs";
/** When a student does not understand, the next answer takes another road. */
const LADDER: Way[] = ["plain", "example", "show", "wrong", "maths", "needs"];
const place = (subject: Subject): Option[] => [
  ...(subject.equation ? [{ label: onlyEnglish(`Try it: ${subject.equation.title}`), act: `equation:${subject.equation.id}` }] : []),
  ...(subject.home ? [{ label: subject.home.href.startsWith("/learn") ? onlyEnglish(`Read: ${subject.home.title}`) : t("Open where PhyCode teaches it", "যেখানে শেখানো হয় সেখানে যাও"), href: subject.home.href }] : []),
];
const nearOptions = (subject: Subject, intent: Intent = "topic"): Option[] => subject.near.flatMap((id) => { const other = subjectById(id); return other ? [bound(nameOf(other), intent, other.key)] : []; });

function aboutSubject(subject: Subject, way: Way, talk: Talk, intent: Intent): Reply {
  const { key } = subject;
  const used = [...(talk.tried[key] ?? []), way];
  const picture = pictureOf(subject);
  const maths = subject.maths ? [{ left: subject.maths[0], right: subject.maths[1] }] : undefined;
  const left: Option[] = [
    ...(used.includes("plain") ? [] : [bound(L.plain, "plain", key)]),
    ...(used.includes("example") ? [] : [bound(L.example, "example", key)]),
    ...(picture && !used.includes("show") ? [bound(L.show, "show", key)] : []),
    ...(maths && !used.includes("maths") ? [bound(L.maths, "maths", key)] : []),
    ...(DERIVATIONS[key] && used.includes("maths") && !used.includes("derive") ? [bound(L.derive, "derive", key)] : []),
    bound(L.test, "test", key),
  ].slice(0, 5);
  const teaches = LESSONS.some(({ concept }) => concept === subject.id);
  const extras: Option[] = [
    ...(used.includes("wrong") ? [] : [bound(L.wrong, "wrong", key)]),
    bound(talk.tongue === "bn" ? L.en : L.bn, "translate", key), bound(L.card, "card", key), bound(L.note, "note", key), bound(L.related, "experiment", key), ...(teaches && subject.kind === "concept" ? [bound(L.teach, "teach", key)] : []),
  ];
  const base = { topic: key, options: [...left, ...place(subject).slice(0, 1)], extras, level: 3 } satisfies Partial<Reply>;
  switch (way) {
    case "plain":
      return say(intent, [subject.plain], base);
    case "example":
      return say(intent, [subject.example], base);
    case "wrong":
      return say(intent, [t(`Many people get this wrong. ${subject.wrong.en}`, `অনেকে এখানে ভুল করে। ${subject.wrong.bn}`)], base);
    case "show":
      return picture
        ? say(intent, [picture.kind === "equation" ? t(`A drawing of ${subject.name.en}, made with the numbers below.`, `${subject.name.bn} এর ছবি, নিচের সংখ্যা দিয়ে আঁকা।`) : t(`${nameOf(subject).en} in one drawing.`, `এক ছবিতে ${subject.name.bn}।`)], { ...base, picture, source: picture.kind === "equation" ? "engine" : "guide" })
        : say(intent, [t("I have no drawing for this. An example may do the same job.", "এর কোনো ছবি আমার কাছে নেই। একটা উদাহরণ হয়তো একই কাজ করবে।"), subject.example], base);
    case "maths": {
      const e = subject.equation;
      if (!maths) return say(intent, [t("There is no single equation for this at school level. This is the idea in words.", "স্কুল পর্যায়ে এর কোনো একক সূত্র নেই। কথায় ধারণাটা এই।"), subject.what], base);
      const values = e?.example.values;
      return say(intent, [e ? onlyEnglish(e.about) : subject.example, ...(e ? [t(`True only if: ${e.assumptions.join(" ")}`, "")] : [])], {
        ...base, source: e ? "reference" : "guide",
        maths: [{ ...maths[0], note: e && values ? onlyEnglish(`${e.vars.map(({ id, symbol, unit }) => `${symbol} = ${show(values[id])}${unit ? ` ${unit}` : ""}`).join(", ")}: ${e.left} = ${show(valueOf(e, values))} ${e.unit}`) : undefined }],
        options: [...(DERIVATIONS[key] ? [bound(L.derive, "derive", key)] : []), ...base.options.filter((option) => !(option.ask && "intent" in option.ask && option.ask.intent === "derive"))].slice(0, 6),
      });
    }
    case "derive": {
      const steps = DERIVATIONS[key];
      if (!steps) return { ...aboutSubject(subject, "maths", talk, intent), say: [t("I have no checked derivation for this. This is what I have.", "এর যাচাই করা প্রতিপাদন আমার কাছে নেই। যা আছে তা এই।"), ...aboutSubject(subject, "maths", talk, intent).say] };
      return say(intent, [t(`Where the equation for ${subject.name.en} comes from, in ${steps.length} steps.`, `${subject.name.bn} এর সূত্র কোথা থেকে আসে, ${steps.length} ধাপে।`)], { ...base, maths: steps.map(([a, b, note], i) => ({ left: a, right: b, note: t(`${i + 1}. ${note.en}`, `${i + 1}. ${note.bn}`) })) });
    }
    case "needs": {
      const first = subject.needs.map((id) => subjectById(id)!).filter(Boolean);
      const list = first.length ? first : subject.near.map((id) => subjectById(id)!).filter(Boolean).slice(0, 3);
      return say(intent, [t("I have explained this in every way that I have. Perhaps something before it is missing. Which of these is not clear yet?", "আমার জানা সব উপায়ে বুঝিয়েছি। হয়তো এর আগের কিছু বাদ আছে। এর মধ্যে কোনটা এখনো পরিষ্কার নয়?")], { ...base, mood: "awaiting", options: [...list.map((other) => bound(nameOf(other), "topic", other.key)), bound(L.test, "test", key)], stuck: true });
    }
    default: {
      if (talk.depth === "simple") return say(intent, [subject.plain], base);
      if (talk.depth === "school") return say(intent, [subject.what], base);
      if (talk.depth === "derivation" && DERIVATIONS[key]) return { ...aboutSubject(subject, "derive", talk, intent), say: [subject.what, ...aboutSubject(subject, "derive", talk, intent).say] };
      const limits = subject.equation?.assumptions.join(" ");
      return say(intent, [
        subject.what,
        ...(limits ? [t(`True only if: ${limits}`, `শুধু তখনই সত্য: ${limits}`)] : []),
        ...(talk.depth === "derivation" ? [t("I have no checked derivation for this.", "এর যাচাই করা প্রতিপাদন আমার কাছে নেই।")] : []),
        ...(talk.depth === "research" ? [subject.wrong, t("My checked texts stop here. For open questions you need papers or a teacher, and I do not invent references.", "আমার যাচাই করা লেখা এখানেই শেষ। খোলা প্রশ্নের জন্য গবেষণাপত্র বা শিক্ষক দরকার। আমি সূত্র বানাই না।")] : []),
      ], { ...base, maths, sources: talk.depth === "research" && subject.home ? [{ title: subject.home.title, href: subject.home.href }] : undefined });
    }
  }
}
const nextWay = (subject: Subject, talk: Talk): Way => {
  const tried = talk.tried[subject.key] ?? [];
  return LADDER.find((way) => !tried.includes(way) && (way !== "show" || pictureOf(subject)) && (way !== "maths" || subject.maths)) ?? "needs";
};

function workedReply(worked: Worked, talk: Talk): Reply {
  const subject = worked.concept && subjectById(worked.concept);
  const topic = worked.tool === "calculate_escape_velocity" ? "term:escape velocity" : subject?.key;
  return say("calculate", [worked.say], {
    source: "engine", topic, worked, maths: worked.maths && [{ left: worked.maths[0], right: worked.maths[1] }], picture: worked.picture && { kind: "equation", ...worked.picture },
    options: [...(topic ? [bound(L.plain, "plain", topic as Key), bound(L.test, "test", topic as Key)] : []), ...(worked.place ? [{ label: t("Change the numbers yourself", "নিজে সংখ্যা বদলাও"), act: worked.place }] : [])],
    tongue: talk.tongue,
  });
}

function comparison(a: Subject, b: Subject): Reply {
  const maths = (s: Subject): T => (s.maths ? onlyEnglish(`${s.maths[0]} = ${s.maths[1]}`) : t("none at school level", "স্কুল পর্যায়ে নেই"));
  return say("compare", [t(`${nameOf(a).en} and ${b.name.en} are not the same.`, `${a.name.bn} আর ${b.name.bn} এক নয়।`), t(`${nameOf(a).en}: ${a.what.en}`, `${a.name.bn}: ${a.what.bn}`), t(`${nameOf(b).en}: ${b.what.en}`, `${b.name.bn}: ${b.what.bn}`)], {
    topic: a.key,
    table: { head: [t("", ""), nameOf(a), nameOf(b)], rows: [[t("Example", "উদাহরণ"), a.example, b.example], [t("Equation", "সূত্র"), maths(a), maths(b)], [t("Wrong idea", "ভুল ধারণা"), a.wrong, b.wrong]] },
    options: [bound(nameOf(a), "topic", a.key), bound(nameOf(b), "topic", b.key), ...place(a).slice(0, 1)],
  });
}

const activityName = (kind: Activity["kind"], name: T): T => (kind === "teach" ? t(`Teach Phi: ${name.en}`, `ফাইকে শেখাও: ${name.bn}`) : t(`Question: ${name.en}`, `প্রশ্ন: ${name.bn}`));

/** Where the conversation is after an answer. Shown to nobody, checked by the tests. */
function modeOf(reply: Reply, talk: Talk, c: Context): Mode {
  if (c.question?.exam && !c.question.answered) return "INDEPENDENT_ASSESSMENT";
  if (talk.doing) return talk.doing.kind === "teach" ? "TEACH_PHI" : "KNOWLEDGE_QUIZ";
  if (["why", "trace", "hint", "cause"].includes(reply.intent) || talk.topic === "code") return "CODE_DEBUGGING";
  if (["plan", "mistakes", "card"].includes(reply.intent)) return "REVISION";
  if (["find", "blocked"].includes(reply.intent)) return "NAVIGATION_HELP";
  if (["experiment", "claim"].includes(reply.intent)) return "SCIENTIFIC_EXPERIMENT";
  return reply.topic ? "CONCEPT_EXPLANATION" : "GENERAL_CONVERSATION";
}

/** Small talk and short follow-ups. Off unless NEXT_PUBLIC_PHI_MEMORY=1 at build time, like the memory beside the films. */
const SMALL_TALK = process.env.NEXT_PUBLIC_PHI_MEMORY === "1";
export interface Answered {
  reply: Reply;
  talk: Talk;
}
export function converse(asked: Ask, seen: Context, own: Own | null = null, level = 0, before: Talk = NEW_TALK, last: Reply | null = null, small = SMALL_TALK): Answered {
  const talk: Talk = { ...before, before: [...before.before], paused: [...before.paused], tried: { ...before.tried }, quizzes: [...before.quizzes] };
  // "A heavier object always falls faster": Phi offers the experiment instead of a verdict. Not during a question or a search.
  if (small && "text" in asked && !talk.doing && !seen.question && !seen.seek) {
    const found = fallReply(asked.text, before.fall);
    talk.fall = found?.step;
    if (found) { const tongue: Tongue = talk.asked ?? (/[\u0980-\u09ff]|(?<![a-z])(?:bhari|vari|beshi|taratari|jinish|pore|cholo|dekhao|hyan?|batas)(?![a-z])/i.test(asked.text) ? "bn" : before.fall ? talk.tongue : "en"); return { reply: { ...found.reply, tongue }, talk: { ...talk, tongue } }; }
  }
  // The page reports an open question a moment after it is drawn. Phi's own question is known at once.
  const mine = talk.doing?.kind === "quiz" ? talk.doing.question : undefined;
  const c: Context = !seen.question && mine && questionById(mine) ? { ...seen, question: { id: mine, exam: false, answered: false } } : seen;
  const ideaHere = c.concept ?? equationById(c.equation ?? "")?.concept;

  // ---------- Steps that the rest is built from ----------
  const enter = (topic: Topic) => {
    if (talk.topic && talk.topic !== topic) talk.before = [...talk.before.filter((old) => old !== talk.topic), talk.topic].slice(-8);
    if (talk.focus && topicOf(talk.focus) !== topic) talk.focus = null;
    talk.topic = topic;
  };
  const pause = () => {
    if (!talk.doing) return;
    const waits = talk.doing;
    talk.paused = [...talk.paused.filter(({ kind, lesson, question }) => kind !== waits.kind || lesson !== waits.lesson || question !== waits.question), waits].slice(-4);
    talk.doing = null;
  };
  const start = (activity: Activity) => {
    if (talk.doing && (talk.doing.lesson !== activity.lesson || talk.doing.question !== activity.question)) pause();
    talk.paused = talk.paused.filter(({ kind, lesson, question }) => kind !== activity.kind || lesson !== activity.lesson || question !== activity.question);
    talk.doing = activity;
  };
  const finish = (reply: Reply): Answered => {
    talk.mode = modeOf(reply, talk, c);
    const waits = talk.paused[talk.paused.length - 1];
    // Offered once, when it begins to wait. After that the line on top of the panel keeps it in sight.
    const options = waits && !before.paused.includes(waits) && !talk.doing && reply.intent !== "stop" ? [...reply.options, { label: t(`Return to “${waits.name.en}”`, `“${waits.name.bn}” এ ফিরে যাও`), ask: { intent: "resume" as const } }] : reply.options;
    return { reply: { ...reply, options, tongue: talk.tongue }, talk };
  };
  /** Help on the subject of an open question of this page is asked for first. Phi's own questions are only practice. */
  const guard = (topic: Topic): Reply | null => {
    if (!c.question || c.question.answered || topic === "code") return null;
    const subject = subjectBy(topic)!;
    const held = respond(subject.kind === "concept" ? { intent: "concept", arg: subject.id } : { intent: "term", arg: subject.id }, c, own, level, last);
    return held.intent === "exam" ? held : null;
  };
  const tell = (topic: Topic, way: Way | "auto", intent: Intent): Answered => {
    if (topic === "code") {
      enter("code");
      return finish({ ...respond({ intent: "simple" }, { ...c, selection: undefined }, own, level, last), topic: "code" });
    }
    const held = guard(topic);
    if (held) return finish(held);
    // The number that the launches are looking for is not told on that page, in no way of explaining.
    if (c.seek && topic === "term:escape velocity" && !isFound(c.seek)) return beside(LIMIT);
    const subject = subjectBy(topic)!;
    enter(topic);
    pause();
    const chosen = way === "auto" ? nextWay(subject, talk) : way;
    const reply = aboutSubject(subject, chosen, talk, intent);
    talk.tried[topic] = chosen === "needs" ? [] : [...(talk.tried[topic] ?? []), chosen];
    talk.way = chosen;
    return finish(reply);
  };
  const quiz = (topic: Topic): Answered => {
    if (topic === "code") return finish(respond({ intent: "test" }, c, own, level, last));
    const subject = subjectBy(topic)!;
    const held = guard(topic);
    if (held) return finish(held);
    enter(topic);
    const name = activityName("quiz", subject.name);
    const intro = t("Try this without help. The reason comes afterwards.", "সাহায্য ছাড়া চেষ্টা করো। কারণটা পরে আসবে।");
    if (subject.kind === "term") {
      start({ kind: "quiz", name, key: subject.key, question: subject.key });
      return finish(say("test", [intro], { mood: "awaiting", topic, termQuiz: subject.id, level: 0 }));
    }
    const all = questionsOn(subject.id as ConceptId);
    const fresh = all.find(({ id }) => !talk.quizzes.includes(id)) ?? all.find(({ id }) => id !== last?.quiz);
    if (!fresh) return finish({ ...respond({ intent: "test" }, c, own, level, last), topic });
    talk.quizzes = [...talk.quizzes, fresh.id].slice(-40);
    start({ kind: "quiz", name, key: subject.key, question: fresh.id });
    return finish(say("test", [intro], { mood: "awaiting", topic, quiz: fresh.id, level: 0 }));
  };
  const teach = (lessonId?: string, said = "", about?: Subject): Answered => {
    const lesson = lessonById(lessonId ?? "");
    if (!lesson) {
      pause();
      const list = teachStart();
      return finish(about ? { ...list, say: [t(`I have no teaching exercise about ${about.name.en.toLowerCase()} yet. Here are wrong ideas that I do have. Choose one and teach me.`, `${about.name.bn} নিয়ে শেখানোর অনুশীলন এখনো নেই। যে ভুল ধারণাগুলো আমার আছে, সেগুলো এখানে। একটা বেছে আমাকে শেখাও।`)] } : list);
    }
    const key = `concept:${lesson.concept}` as Key;
    enter(key);
    start({ kind: "teach", name: activityName("teach", lesson.title), key, lesson: lesson.id, said });
    const first = teachStart(lesson.id);
    return finish({ ...first, topic: key, awaits: { kind: "teach", lesson: lesson.id, said }, say: said ? [t("Here we were. You had already told me something, and I remember it.", "এখানে ছিলাম। তুমি কিছু বলেছিলে, আমার মনে আছে।"), ...first.say] : first.say });
  };
  const lessonFor = (subject?: Subject) => LESSONS.find(({ concept }) => subject?.kind === "concept" && concept === subject.id)?.id;
  const resume = (kind?: Activity["kind"], key?: Key): Answered => {
    const at = [...talk.paused].reverse().find((item) => (!kind || item.kind === kind) && (!key || item.key === key)) ?? [...talk.paused].reverse().find((item) => !kind || item.kind === kind) ?? talk.paused[talk.paused.length - 1];
    const activity = at ?? talk.doing;
    if (!activity) return finish(say("resume", [t("Nothing is waiting. What would you like to do?", "কিছু অপেক্ষায় নেই। কী করতে চাও?")], { mood: "awaiting", options: start4(talk, ideaHere) }));
    if (activity.kind === "teach") return teach(activity.lesson, activity.said);
    enter(activity.key!);
    start(activity);
    const back = t("Here is your question again.", "তোমার প্রশ্নটা আবার।");
    return finish(say("resume", [back], { mood: "awaiting", topic: activity.key, ...(activity.question?.startsWith("term:") ? { termQuiz: activity.question.slice(5) } : { quiz: activity.question }) }));
  };
  const card = (topic: Topic, kind: "card" | "note"): Answered => {
    if (topic === "code") return finish(respond({ intent: "card" }, c, own, level, last));
    const subject = subjectBy(topic)!;
    enter(topic);
    const bn = talk.tongue === "bn";
    const pick = (text: T) => (bn && text.bn ? text.bn : text.en);
    const href = subject.home?.href ?? "/learn";
    const body = `${pick(subject.what)} ${pick(subject.example)}`;
    return finish(
      say(kind, [kind === "card" ? t("This is the card. Press “Keep” and it goes into your revision.", "কার্ডটা এই। “রাখো” চাপলে তোমার রিভিশনে যাবে।") : t("This is the note. Press “Keep” and it goes into your notes.", "নোটটা এই। “রাখো” চাপলে তোমার নোটে যাবে।")], {
        mood: "revision", topic,
        keep: kind === "card" ? { kind, id: `phi:${subject.key}`, front: bn ? `${subject.name.bn} কী? নিজের ভাষায় বলো।` : `What is meant by: ${subject.name.en}? Say it in your own words.`, back: body, concept: subject.kind === "concept" ? (subject.id as ConceptId) : undefined, href } : { kind, where: pick(nameOf(subject)), href: `${href}#phi-${encodeURIComponent(subject.id)}`, text: body },
        options: [bound(L.test, "test", topic), bound(L.more, "more", topic)],
      })
    );
  };
  /** Help with exactly what is on the screen. The way is remembered, so "in Bengali" repeats it and "I still don't get it" takes another. */
  const lesson = (about: Focus, way: LessonWay | "test" | "language" | "next"): Answered => {
    // The sliders may have moved since the last question, so the numbers on the page now come first.
    const focus = c.equation === about.id && c.values ? { ...about, values: c.values } : about;
    const topic = topicOf(focus);
    const held = guard(topic);
    if (held) return finish(held);
    const place = `lesson:${focus.id}${focus.part ? `.${focus.part}` : ""}`;
    const used = talk.tried[place] ?? [];
    const keepFocus = () => {
      enter(topic);
      talk.focus = focus;
    };
    if (way === "test") {
      const wanted = questionById(questionFor(focus) ?? "");
      const answer = wanted && !talk.quizzes.includes(wanted.id) ? converse({ intent: "test", arg: `q:${wanted.id}` }, c, own, level, talk, last) : quiz(topic);
      answer.talk.topic = topic;
      answer.talk.focus = focus;
      return { ...answer, reply: { ...answer.reply, topic } };
    }
    if (way === "language") talk.asked = talk.tongue = talk.tongue === "bn" ? "en" : "bn";
    const chosen: LessonWay = way === "language" ? ((used[used.length - 1] as LessonWay) ?? "simple") : way === "next" ? nextLessonWay(used) : way;
    keepFocus();
    pause();
    // Saying it again in another language is not a new example.
    const reply = lessonReply(focus, chosen, way === "language" ? used.slice(0, -1) : used, own, talk.tongue === "bn");
    talk.tried[place] = way === "language" ? used : [...used, chosen].slice(-12);
    return finish(reply);
  };
  const experiment = (topic: Topic | null): Answered => {
    const subject = subjectBy(topic ?? undefined);
    if (c.equation && (!subject || subject.equation?.id === c.equation)) {
      const equation = equationById(c.equation)!;
      enter(`concept:${equation.concept}`);
      pause();
      return finish(say("experiment", [t(`Your experiment is on this page: ${equation.title}. ${equation.look}`, "তোমার পরীক্ষাটা এই পাতাতেই। স্লাইডার সরাও, সংখ্যা, ছবি আর গ্রাফ একসঙ্গে বদলাবে।")], { topic: talk.topic!, act: "see-sliders", options: [{ label: onlyEnglish(equation.title), act: `equation:${equation.id}` }] }));
    }
    const near = subject?.equation ? subject : subject?.near.map((id) => subjectById(id)).find((other) => other?.equation);
    if (near?.equation) return finish(say("experiment", [near === subject ? t("You can test it yourself here.", "এখানে নিজে পরীক্ষা করতে পারো।") : t(`PhyCode has no experiment for ${subject!.name.en}. The nearest one is about ${near.name.en}.`, `${subject!.name.bn} এর কোনো পরীক্ষা PhyCode এ নেই। সবচেয়ে কাছেরটা ${near.name.bn} নিয়ে।`)], { topic: topic ?? undefined, options: [{ label: onlyEnglish(`Try it: ${near.equation.title}`), act: `equation:${near.equation.id}` }] }));
    return finish(say("experiment", [subject ? t(`PhyCode has no experiment close to ${subject.name.en}. These are the ones it has.`, `${subject.name.bn} এর কাছাকাছি কোনো পরীক্ষা নেই। যা আছে তা এখানে।`) : t("These are the experiments.", "পরীক্ষাগুলো এখানে।")], { topic: topic ?? undefined, options: [{ label: t("Open the experiments", "পরীক্ষাগুলো খোলো"), act: "experiment" }] }));
  };
  /** Does what is wanted with one subject. */
  const doWith = (want: Want, topic: Topic): Answered => {
    const subject = subjectBy(topic);
    switch (want) {
      case "test": return quiz(topic);
      case "card": case "note": return card(topic, want);
      case "experiment": return experiment(topic);
      case "teach": return teach(lessonFor(subject), "", subject);
      case "translate": return tell(topic, topic === talk.topic ? (talk.way as Way) : "what", "translate");
      case "confused": return tell(topic, "auto", "confused");
      case "plain": return tell(topic, talk.tried[topic]?.includes("plain") ? "auto" : "plain", "plain");
      case "more": {
        const way = (["maths", "derive", "example", "wrong"] as Way[]).find((item) => !talk.tried[topic]?.includes(item) && (item !== "maths" || subject?.maths) && (item !== "derive" || DERIVATIONS[topic]));
        return tell(topic, way ?? "needs", "more");
      }
      case "example": case "maths": case "derive": case "show": case "wrong": case "what": return tell(topic, want, want === "what" ? (subject?.kind === "term" ? "term" : "concept") : want);
    }
  };
  const clarify = (says?: T, more: Partial<Reply> = {}): Answered =>
    finish(say("unknown", [says ?? t("I am not sure what you mean. What is it about?", "ঠিক বুঝতে পারিনি কী নিয়ে বলছ। বিষয়টা কী?")], { mood: "uncertain", options: start4(talk, ideaHere), stuck: true, ...more }));

  // ---------- An investigation: every number comes from the student's own tries ----------
  // Only a question that counts holds the help back. A practice question of Phi on another subject can wait.
  const held = c.question?.exam && !c.question.answered;
  const scene = held ? null
    : c.seek ? { id: c.seek.id, at: momentOf(c.seek), move: (move: Move, level: number) => partner(c.seek!, move, level, true), read: (words: string, level: number) => partnerFor(c.seek!, words, level) }
    : c.stop ? { id: c.stop.id, at: stopMoment(c.stop), move: (move: Move, level: number) => stopMove(c.stop!, move, level), read: (words: string, level: number) => stopFor(c.stop!, words, level) }
    : c.energy ? { id: c.energy.id, at: energyMoment(c.energy), move: (move: Move, level: number) => energyMove(c.energy!, move, level), read: (words: string, level: number) => energyFor(c.energy!, words, level) }
    : null;
  /** The next step of the help at this very moment of the work. It stops before the whole method. */
  const step = () => (scene && talk.helped?.id === scene.id && talk.helped.at === scene.at ? Math.min(4, talk.helped.level + 1) : 1);
  const beside = (help: Partner): Answered => {
    if (help.level && scene) talk.helped = { id: scene.id, at: scene.at, level: help.level };
    return finish(say("partner", help.says, {
      source: "engine", mood: help.level && help.level < 4 ? "awaiting" : "explaining", maths: help.maths, code: help.code, level: help.level,
      options: [...help.asks.map(({ label, arg }) => ({ label, ask: { intent: "partner" as const, arg } })), ...help.acts.map((act) => ({ label: actionById(act)!.what, act }))],
    }));
  };
  if ("intent" in asked && (asked.intent === "partner" || (asked.intent === "hint" && scene))) {
    if (scene) return beside(scene.move((asked.arg as Move) ?? "hint", step()));
    if (asked.intent === "partner") return held ? finish(respond({ intent: "hint" }, c, own, level, last)) : clarify(t("That investigation is not open on this page any more.", "ওই অনুসন্ধানটা এই পাতায় আর খোলা নেই।"));
  }

  // ---------- Buttons ----------
  if ("intent" in asked) {
    const { intent, arg } = asked;
    const topic = arg === "code" || subjectBy(arg) ? (arg as Topic) : null;
    if (intent === "lesson") {
      const focus = asked.focus ?? talk.focus;
      return canTeach(focus) ? lesson(focus, (arg as LessonWay) ?? "unclear") : clarify();
    }
    if (intent === "resume") return resume();
    if (intent === "topic" && topic) return tell(topic, "what", "topic");
    if (topic && intent === "translate") {
      talk.asked = talk.tongue = talk.tongue === "bn" ? "en" : "bn";
      return tell(topic, topic === talk.topic ? (talk.way as Way) : "what", "translate");
    }
    if (topic && ["plain", "example", "maths", "derive", "show", "more", "wrong", "test", "confused", "card", "note", "experiment", "teach"].includes(intent)) return doWith(intent as Want, topic);
    // Older buttons of brain.ts name a concept without its prefix.
    if (intent === "teach" || intent === "lessons") return teach(arg);
    if (intent === "concept" && subjectById(arg ?? "")) return tell(subjectById(arg!)!.key, "plain", "concept");
    if (intent === "term" && subjectBy(`term:${arg}`)) return tell(`term:${arg}`, "what", "term");
    if (intent === "test" && arg && !arg.startsWith("q:") && subjectById(arg)) return quiz(subjectById(arg)!.key);
    if (intent === "test" && arg?.startsWith("q:")) {
      const question = questionById(arg.slice(2));
      if (question && !(c.question?.exam && !c.question.answered)) {
        start({ kind: "quiz", name: activityName("quiz", IDEAS[question.concept].name), key: `concept:${question.concept}`, question: question.id });
        talk.quizzes = [...talk.quizzes, question.id].slice(-40);
      }
    }
    const reply = respond(asked, c, own, level, last);
    if (["why", "trace", "hint"].includes(intent) && c.code) {
      enter("code");
      pause();
      reply.topic = "code";
    }
    return finish(reply);
  }

  // ---------- Typed words ----------
  const raw = asked.text.trim().slice(0, 2000);
  const roman = romanised(raw);
  const fixed = repair(roman.english);
  const plain = fixed.text.replace(/^\s*(hi|hello|hey)( phi| there)?[,.!]*\s+(?=\S+\s+\S+)/i, "").replace(/^(hold on|one moment|by the way|wait)[,.!]*\s+(?=\S)/i, "");
  const text = plain.toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, " ").trim();
  const toBengali = /\bin (bengali|bangla)\b|বাংলায়|বাংলাতে/.test(text) || /\bin (bengali|bangla)\b/i.test(raw);
  const toEnglish = /\bin english\b|ইংরেজিতে|ইংরেজী/.test(text);
  if (toBengali || toEnglish) talk.asked = toBengali ? "bn" : "en";
  else if (hasBengali(raw) || roman.is) talk.asked = talk.asked === "bn" ? "bn" : undefined;
  talk.tongue = talk.asked ?? (hasBengali(raw) || roman.is ? "bn" : "en");
  if (!text) return clarify();
  if (c.question?.exam && !c.question.answered) return finish(respond({ text: fixed.text }, c, own, level, last));
  /** Says once what a mistyped word was taken for. Numbers, names in code and formulas are never touched. */
  const heard = (answer: Answered): Answered => {
    const subject = subjectBy(answer.reply.topic);
    const changed = fixed.heard.filter((word) => subject && `${subject.name.en} ${subject.id}`.toLowerCase().includes(word.replace(/s$/, "")));
    if (!changed.length || !subject) return answer;
    return { ...answer, reply: { ...answer.reply, say: [t(`Did you mean ${subject.name.en}? Here is an explanation.`, `তুমি কি ${subject.name.bn} বোঝাতে চেয়েছ? এই নাও।`), ...answer.reply.say] } };
  };

  // “at university level” stays until another depth is asked for.
  const depth = DEPTH_WORDS.find(([, words]) => words.test(text))?.[0];
  if (depth) {
    talk.depth = depth;
    const named = subjectsIn(text).filter(({ everyday }) => !everyday).sort((a, b) => b.size - a.size)as { subject: Subject }[];
    const about: Topic | null = named.length ? named[0].subject.key : talk.topic;
    return about && about !== "code" ? heard(tell(about, "what", "topic")) : finish(say("topic", [t("All right, I answer at that depth from now on. What is it about?", "ঠিক আছে, এখন থেকে এই গভীরতায় উত্তর দেব। কোন বিষয়?")], { mood: "awaiting" }));
  }

  const found = subjectsIn(text);
  const clear = found.filter(({ everyday }) => !everyday);
  const want = wantIn(text);
  const request = isRequest(text);
  const here = (): Topic | null => talk.topic ?? (c.code?.report ? "code" : ideaHere ? `concept:${ideaHere}` : null);

  // ---------- Small talk and short follow-ups ----------
  // Never while an answer is expected: "no" and "sure" are answers then.
  if (small && !talk.doing && !last?.awaits && !(c.question && !c.question.answered)) {
    const id = chatOf(raw), follow = followOf(raw, talk.topic ? "explain" : null, false), about = talk.topic && talk.topic !== "code" ? talk.topic : null;
    const simpler = (follow && "say" in follow && follow.say === "explain it simpler") || (id === "hard" && Boolean(about));
    if (simpler && about) return doWith(talk.way === "plain" ? "example" : "plain", about);
    if (simpler && !id && !c.code?.report && !ideaHere) return clarify(t("Gladly. Which idea shall I make simpler?", "অবশ্যই। কোন ধারণাটা সহজ করব?"));
    if (follow && "ask" in follow && about) return doWith("more", about);
    if (about && /^\W*(?:(?:ar|but|kintu|accha|ok|আচ্ছা|কিন্তু) )?(?:(?:eita|eta|ota|oita|emon|erokom|এটা|এইটা|ওটা|এমন|এরকম) )?(?:keno|kno|কেন)(?: (?:eta|emon|erokom|এমন|এরকম))?(?: (?:hoy|hocche|hochche|hoche|hoi|ghote|hobe|হয়|হয়|হচ্ছে|ঘটে|হবে))?\W*$/i.test(raw)) return doWith("more", about);
    if (id && id !== "ok" && id !== "no") {
      // The next wording after the one that was said last.
      const said = SAYS[id].say.findIndex(({ en }) => en === last?.say[0]?.en), { say: lines, mood, offers } = chat(id, said + 1);
      return finish(say("greet", lines, { mood, options: offers.map(({ label, href, text: words }) => (href ? { label, href } : { label, ask: { text: words!.en } })) }));
    }
  }

  // ---------- The student's own launches ----------
  if (scene) {
    const line = `${raw.toLowerCase()} ${text}`;
    const help = asksWhyRun(text) || /\bwhy (did|does|do) (it|my|the|that|this) ?(\w+ )?(fall|fell|come|came|escape|return|go)|\b(keno|kano)\b.*\b(fire|pore|porlo|elo)\b|\b(fire|pore) \w+ (keno|kano)\b|কেন.*ফিরে|ফিরে.*কেন/.test(line) ? scene.move("why", 1) : scene.read(line, step());
    if (help) return beside(help);
  }

  // Words that steer the conversation. They work at any moment.
  if (/^(please )?(stop|quit|end|cancel|enough|that'?s enough)\b(?! me from)|\bstop (testing|asking|quizzing|this|the (quiz|test|lesson))\b|\b(don'?t|do not) (want to )?(test|quiz) me\b|^(থামো|বন্ধ করো|আর না)/.test(text) && !clear.length) {
    const had = talk.doing ?? talk.paused[talk.paused.length - 1];
    talk.doing = null;
    talk.paused = [];
    return finish(say("stop", [had ? t("Stopped. Nothing is waiting any more. What would you like to know?", "থামালাম। আর কিছু অপেক্ষায় নেই। কী জানতে চাও?") : t("All right. What would you like to know?", "ঠিক আছে। কী জানতে চাও?")], { mood: "idle", options: start4(talk, ideaHere) }));
  }
  if (/\b(i have|one|got) (a |an |one )?(another|different|new|other|more)? ?(question)s?\b(?!.*\b(about|on)\b)|^(another|different|new) question\b|আরেকটা প্রশ্ন|আরেকটি প্রশ্ন/.test(text) && !clear.length) {
    pause();
    return finish(say("topic", [t("Ask it. What you were doing waits for you.", "জিজ্ঞেস করো। আগের কাজটা তোমার জন্য অপেক্ষা করবে।")], { mood: "awaiting" }));
  }
  if (/\b(change|switch) (the |my )?(topic|subject)\b|^(new|another|different) (topic|subject)\b|বিষয় (বদলাও|পাল্টাও)/.test(text) && !clear.length) {
    pause();
    if (talk.topic) talk.before = [...talk.before.filter((old) => old !== talk.topic), talk.topic];
    talk.topic = null;
    return finish(say("topic", [t("Gladly. What would you like to look at?", "অবশ্যই। কোন বিষয় দেখতে চাও?")], { mood: "awaiting", options: start4(talk, undefined) }));
  }
  if (/\b(forget|ignore) (about )?(that|this|it|the|my)( last)?( question| topic)?\b|^never ?mind\b|ভুলে যাও|বাদ দাও/.test(text) && !clear.length) {
    talk.doing = null;
    if (talk.topic) delete talk.tried[talk.topic];
    talk.topic = null;
    return finish(say("topic", [t("Forgotten. What comes next?", "বাদ দিলাম। এবার কী?")], { mood: "idle", options: start4(talk, undefined) }));
  }
  if (/^(please |let'?s )?(start (again|over)|restart|reset|begin again|new conversation)\b|নতুন করে শুরু/.test(text)) {
    Object.assign(talk, { ...NEW_TALK, tongue: talk.tongue, asked: talk.asked, depth: talk.depth, before: [], paused: [], tried: {}, quizzes: [] });
    return finish(say("again", [t("A fresh start. Your notes, cards and progress are untouched. What would you like to know?", "নতুন শুরু। তোমার নোট, কার্ড আর অগ্রগতি আগের মতোই আছে। কী জানতে চাও?")], { mood: "idle", options: start4(talk, ideaHere) }));
  }
  // "How do I fix it?" means the thing just discussed. Right after a claim, "it" is the claim; with code on the page, the code.
  const fixing = /\b(fix|repair|correct|solve|mend)\b.*\b(it|this|that|my code|the code|code|function|line|mistake|error|bug|claim|law|formula|equation)\b|^\s*(how (do|can|should) i |what should i )?(fix|repair|correct|change)\b|ঠিক কর/.test(text);
  const claimHref = [...(last?.sources ?? []), ...(last?.options ?? [])]
    .map((item) => ("href" in item && item.href ? item.href : "act" in item && typeof item.act === "string" && item.act.startsWith("claim:") ? `/experiment/claims/${item.act.slice(6)}` : null))
    .find((href) => href?.startsWith("/experiment/claims/"));
  const lastClaim = claimById(claimHref?.slice(19) ?? "");
  if (fixing && lastClaim && !/\b(my code|the code|function|line|bug)\b/.test(text)) {
    return finish(say("found", [t(`To fix the claim “${lastClaim.claim}”: ${lastClaim.fix}`, `দাবিটা ঠিক করতে: ${lastClaim.fix}`)], { topic: `concept:${lastClaim.concept}` as Key, sources: [{ title: lastClaim.title, href: `/experiment/claims/${lastClaim.id}` }], options: [{ label: t("Test it in the experiment", "পরীক্ষায় যাচাই করো"), href: `/experiment/claims/${lastClaim.id}` }] }));
  }
  if (fixing && /\b(fix|repair|correct|mend)\b|ঠিক কর/.test(text) && !c.code?.report && !clear.length) {
    const about = talk.topic && talk.topic !== "code" ? subjectBy(talk.topic) : null;
    return finish(say("topic", [about ? t(`Fix what exactly? We were talking about ${about.name.en}. Is it your code, or an idea about ${about.name.en} that does not work?`, `ঠিক কী ঠিক করবে? আমরা ${about.name.bn} নিয়ে কথা বলছিলাম। তোমার কোড, নাকি ${about.name.bn} নিয়ে কোনো ধারণা?`) : t("Fix what exactly: your code, or an idea? Run your code first and I can read what it did.", "ঠিক কী ঠিক করবে: তোমার কোড, নাকি কোনো ধারণা? আগে কোড চালাও, তাহলে দেখতে পারব কী হলো।")], { mood: "awaiting", options: [{ label: t("Check my code", "আমার কোড পরীক্ষা করো"), act: "my-code" }, ...(about ? [bound(L.wrong, "wrong", about.key)] : [])] }));
  }
  // With code on the page: give the next hint, never a dictionary match on "fixed".
  if (c.code?.report && fixing) {
    enter("code");
    pause();
    const reply = respond({ intent: "hint" }, c, own, Math.max(level, last?.intent === "hint" ? last.level ?? 0 : 0), last);
    return finish({ ...reply, topic: "code" });
  }
  const back = /\b(return|resume|continue|go back|back|carry on|go on)\b|ফিরে যা|চালিয়ে যাও|আবার শুরু/.test(text);
  if (back) {
    if (/\bcode\b|কোড/.test(text) && !/exercise|lesson/.test(text) && c.code) {
      enter("code");
      pause();
      const reply = respond({ intent: "why" }, c, own, level, last);
      return finish({ ...reply, topic: "code", say: [t("Back to your code.", "তোমার কোডে ফিরলাম।"), ...reply.say] });
    }
    if (/\b(experiment|simulation|sliders?)\b|পরীক্ষায়/.test(text)) return experiment(talk.before.concat(talk.topic ?? []).reverse().find((key) => subjectBy(key)?.equation) ?? (ideaHere ? `concept:${ideaHere}` : null));
    if (/\b(quiz|question|test)\b|প্রশ্ন/.test(text)) return resume("quiz");
    if (/\b(exercise|lesson|teaching|python)\b|পাঠ/.test(text)) return resume(talk.paused.some(({ kind }) => kind === "teach") ? "teach" : undefined, clear[0]?.subject.key);
    if (!clear.length && !/\b(topic|subject|concept|previous|before)\b|বিষয়/.test(text) && (talk.paused.length || talk.doing)) return resume();
  }
  if (/\b(previous|last|earlier|former) (topic|subject|concept|one|thing|idea)\b|\bwhat (we|i) (had|talked about) before\b|আগের (বিষয়|টা)/.test(text) || (back && !clear.length && /\b(topic|subject|concept|before)\b/.test(text))) {
    const old = talk.before[talk.before.length - 1];
    if (old) {
      talk.before = talk.before.slice(0, -1);
      return tell(old, old === "code" ? "what" : "what", "topic");
    }
    return clarify(t("There was no subject before this one.", "এর আগে কোনো বিষয় ছিল না।"));
  }

  // A running exercise takes what looks like an answer. A question always gets out of it.
  if (talk.doing?.kind === "teach" && !request) {
    const { lesson, said = "" } = talk.doing;
    const reply = teachAnswer(lesson!, said, raw);
    const marks = reply.marks ?? [];
    const full = [said, raw].join("\n").trim().slice(-2000);
    const good = marks.length > 0 && understood(marks);
    const verdict = !marks.length ? t("Verdict: not enough evidence.", "ফল: যথেষ্ট প্রমাণ নেই।")
      : good ? t("Verdict: correct.", "ফল: সঠিক।")
      : marks.some(({ mark }) => mark === "unclear") ? t("Verdict: one part reads as incorrect.", "ফল: একটা অংশ ভুল মনে হচ্ছে।")
      : t("Verdict: partially correct. Some parts are missing.", "ফল: আংশিক সঠিক। কিছু অংশ বাদ আছে।");
    if (good) talk.doing = null;
    else if (canJudge(full, marks) || marks.length) talk.doing = { ...talk.doing, said: full };
    return finish({ ...reply, topic: talk.topic ?? undefined, say: [verdict, ...reply.say] });
  }
  if (talk.doing?.kind === "quiz" && talk.doing.question && (!request || /^[a-d1-4][).]?$/.test(text))) {
    const term = talk.doing.question.startsWith("term:") ? subjectBy(talk.doing.question)?.quiz : undefined;
    const written = term ? undefined : questionById(talk.doing.question);
    const options = term ? term.options.map(({ en, bn }) => [en, bn]) : (written?.options ?? []).map((option) => [option]);
    const tidy = (line: string) => line.toLowerCase().replace(NOT_WORDS, " ").replace(/^ ?(the|it is|it's|its|answer|is|a|an) /, "").trim();
    const letter = /^([a-d1-4])[).]?$/.exec(text)?.[1];
    const chosen = letter && !options.some((names) => names.some((name) => tidy(name) === letter)) ? "abcd".indexOf(letter) + 1 || Number(letter) : options.findIndex((names) => names.some((name) => tidy(name) === tidy(raw) || (tidy(name).length > 3 && tidy(raw).includes(tidy(name))))) + 1;
    const right = term?.right ?? written?.right;
    if (chosen > 0 && chosen <= options.length) {
      const good = chosen - 1 === right;
      const key = talk.doing.key!;
      const why = term?.why ?? onlyEnglish(written!.why);
      const question = talk.doing.question;
      talk.doing = null;
      return finish(say("mark", [good ? t("Right.", "ঠিক।") : t("Not yet.", "এখনো হয়নি।"), why], { mood: good ? "discovery" : "explaining", topic: key, answered: written ? { question, right: good } : undefined, options: [good ? bound(t("Another question", "আরেকটা প্রশ্ন"), "test", key) : bound(L.plain, "plain", key), bound(L.more, "more", key)] }));
    }
  }
  if (last?.awaits?.kind === "cause" && c.code && !request && !clear.some(({ subject }) => subject.kind === "term")) return finish({ ...respond({ text: raw }, c, own, level, last), topic: "code" });

  // “Let me teach you” showed a list. The next words choose from it.
  if (last?.intent === "lessons" && clear.length) {
    const lesson = clear.map(({ subject }) => lessonFor(subject)).find(Boolean);
    if (lesson && (!request || want === "teach")) return heard(teach(lesson));
  }

  // ---------- An investigation page: only its written, sourced answers. Elsewhere Phi does not use them. ----------
  const investigated = c.at?.startsWith("why/") ? investigation(c.at.slice(4)) : undefined;
  if (investigated) {
    const deeper = /\b(tell me |say |know )?more\b|\bdeeper\b|\bdetails?\b|আরও|আরো/.test(text);
    const source = /\b(sources?|proof|evidence|who says|how do you know|where (is|did) (this|that|it|you))\b|উৎস|প্রমাণ/.test(text);
    const vague = !clear.length && text.split(" ").length <= 6 && (deeper || source || asksWhyRun(text) || /^(but )?why\??$|\b(explain|summari[sz]e|understand)\b|বোঝাও|বুঝি/.test(text));
    const found = discover(raw).answer;
    const item = found ?? (vague ? investigated : undefined);
    if (item) {
      pause();
      const lines = source && !found ? ["This answer was written from the sources below."] : deeper ? item.deeper : [item.answer];
      return finish(say("found", [...(talk.tongue === "bn" ? [t("The checked answer is in English.", "যাচাই করা উত্তরটা ইংরেজিতে আছে।")] : []), ...lines.map((line) => t(line, line))], {
        source: "reference", sources: item.sources.map(({ title, who, href }) => ({ title: `${title}, ${who}`, href })),
        options: [...(deeper ? [] : [{ label: t("Tell me more", "আরও বলো"), ask: { text: item === investigated ? "Tell me more" : `${item.question} Tell me more` } }]), ...(item === investigated ? [] : [{ label: t("Open its page", "পাতাটা খোলো"), href: `/why/${item.id}` }])],
      }));
    }
  }

  // ---------- The run on the screen ----------
  const tellRun = (): Answered => {
    const run = c.run!;
    enter("code");
    pause();
    const video = !run.passed && topicFor(c.at) ? [{ label: t("Find a video on this", "এ নিয়ে একটা ভিডিও দাও"), ask: { text: "Is there a video on this?" } }] : [];
    return finish(say("happened", happened(run), { source: "engine", topic: "code", options: [...(run.can && !run.passed ? [{ label: actionById(run.can)!.what, act: run.can }] : []), ...video] }));
  };
  if (!clear.some(({ size }) => size > 4) && asksWhyRun(text)) {
    if (c.run) return tellRun();
    if (!c.code?.report && !talk.topic) return finish(say("happened", [t("I can't see a run on this page yet. Run your code or launch something, then ask me again.", "এই পাতায় এখনো কোনো রান দেখছি না। কোড চালাও বা কিছু একটা ছাড়ো, তারপর আবার জিজ্ঞেস করো।")], { mood: "awaiting", options: [{ label: t("Open the coding problems", "কোডিং সমস্যা খোলো"), act: "problems" }] }));
  }

  // ---------- A video ----------
  if (/\b(any|a|an|some|good|best|better|another|short|recommend\w*|show|find|give|watch|which|there|have|want)\b.*\bvideos?\b|^(please )?videos?\b|\byoutube\b|ভিডিও/.test(text) && !/\bvideos? (says?|said|claims?|told)\b/.test(text)) {
    const small = raw.toLowerCase();
    const written = TOPICS.find(({ id, name }) => small.includes(name.toLowerCase()) || (id.length > 3 && small.includes(id.replace(/-/g, " "))) || new RegExp(`\\b${id}\\b`).test(small));
    const asked = [...clear].sort((a, b) => b.size - a.size).map(({ subject }) => subject);
    const named = written ?? asked.map((subject) => topicFor(subject.id) ?? topicFor(subject.equation?.id)).find(Boolean);
    const topic = named ?? (asked.length ? undefined : [c.at, talk.topic, c.equation, ideaHere].map((key) => topicFor(key ?? undefined)).find(Boolean));
    pause();
    if (topic) return finish(say("video", [t(`This one on ${topic.name.toLowerCase()} fits best. It loads only when you press the button.`, "এটা সবচেয়ে ভালো মানায়। বোতাম চাপলে তবেই লোড হবে।")], { video: { topic: topic.id, minutes: minutesIn(text) ?? undefined } }));
    return finish(say("video", [asked.length ? t(`My list has no video on ${asked[0].name.en.toLowerCase()}, and I don't want to send you to one that nobody checked.`, `${asked[0].name.bn} নিয়ে আমার তালিকায় ভিডিও নেই। কেউ যাচাই করেনি এমন ভিডিও দিতে চাই না।`) : t("A video on what? Name a topic, such as kinetic energy or binary search.", "কী নিয়ে ভিডিও? একটা বিষয় বলো, যেমন গতিশক্তি বা বাইনারি সার্চ।")], { mood: "awaiting" }));
  }

  // ---------- The thing on the screen that the conversation is about ----------
  const lessonWay = lessonWayIn(text);
  const only = clear.length === 0 || clear.every(({ subject }) => talk.focus && subject.key === topicOf(talk.focus));
  if (canTeach(talk.focus) && only && text.split(" ").length <= 12) {
    if (want === "test") return lesson(talk.focus, "test");
    if (lessonWay) return lesson(talk.focus, lessonWay === "unclear" ? "next" : lessonWay);
    // Only the words that ask for the language: say the last thing again in it.
    if ((toBengali || toEnglish) && !want) {
      talk.tongue = toBengali ? "en" : "bn"; // lesson() turns it round.
      return lesson(talk.focus, "language");
    }
  }
  if ((lessonWay === "code" || lessonWay === "discover") && !(c.code && /\bmy\b/.test(text))) {
    const named = clear[0]?.subject.key ?? (talk.topic && talk.topic !== "code" ? talk.topic : undefined);
    const onPage = c.equation && (!named || named === `concept:${ideaHere}`) ? { id: c.equation, values: c.values } : null;
    const focus = onPage ?? focusOn(named);
    if (focus) return heard(lesson(focus, lessonWay));
  }

  // ---------- The page: code, places, plans, claims ----------
  const page = { hasCode: Boolean(c.code), equation: c.equation };
  const routed = understand(plain, page);
  const pass = (intent: Intent, arg?: string, topic?: Topic): Answered => {
    const reply = respond({ intent, arg }, c, own, level, last);
    if (topic) enter(topic);
    if (!["thanks", "evidence"].includes(intent)) pause();
    return finish(topic ? { ...reply, topic } : reply);
  };
  if (/\b(what|how) can you (do|help)|^(help|who are you|what are you)\b|তুমি কী (পারো|করতে পারো)|তুমি কে/.test(text)) return pass("greet");
  // What comes next, and why it follows from what the student is doing now.
  const leads = /\b(where|what) (does|do|will) (this|that|it|these) (lead|connect|go)\b|\bwhat comes (next|after)\b|\bhow (does|do) (this|that|it) connect\b|\bwhy (would|should|do) i (need|learn) (this|that|it)\b/.test(text);
  if (leads || (routed.intent === "plan" && minutesIn(text) === null)) {
    const place = placeOn(c.at) ?? placeOn(talk.topic?.replace(/^(concept|term):/, "")) ?? placeOn(ideaHere);
    if (place) {
      pause();
      const { step, next, path } = place;
      const start = PATHS.find((other) => other.id !== path.id)!;
      return finish(
        next
          ? say("next", [onlyEnglish(`Now: ${step.name}. Next: ${next.name}.`), onlyEnglish(next.why)], { options: [{ label: onlyEnglish(`Open: ${next.name}`), href: next.href }, { label: t("Find a video on it", "এ নিয়ে একটা ভিডিও দাও"), ask: { text: `Is there a video on ${topicFor(next.topic)!.name.toLowerCase()}?` } }] })
          : say("next", [onlyEnglish(`${step.name} is the last step of “${path.name}”.`), onlyEnglish(`Another path starts with ${start.steps[0].name.toLowerCase()}. ${start.steps[0].why}`)], { options: [{ label: onlyEnglish(`Open: ${start.steps[0].name}`), href: start.steps[0].href }] })
      );
    }
  }
  if (["greet", "thanks", "blocked", "plan"].includes(routed.intent)) return pass(routed.intent, routed.arg);
  if (routed.intent === "mistakes" && !/\bcommon\b/.test(text)) return pass("mistakes");
  if (routed.intent === "evidence") return finish(respond({ intent: "evidence" }, { ...c, concept: c.concept ?? (talk.topic?.startsWith("concept:") ? (talk.topic.slice(8) as ConceptId) : undefined) }, own, level, last));
  if (c.run && !c.code?.report && routed.intent === "why") return tellRun();
  if (routed.intent === "why" || (c.code && /^(so )?(what('?s| is) (wrong|the (bug|mistake|problem))|why is it wrong|is (it|this) right)\b|কী ভুল|ভুল কোথায়/.test(text))) return pass("why", undefined, "code");
  if (c.code && !found.length && (/\bwhy\b.{0,20}\bmy (code|function|answer|result|output|number|graph|line)\b/.test(text) || /\b(i|my (code|function|answer|result|output)|it|this) (always |only |still |just |keeps? )*(get|gets|gives?|giving|returns?|shows?|prints?|is)\b/.test(text) && /\b(why|wrong|always|same|constant|\d)\b/.test(text))) return pass("why", undefined, "code");
  const known = whyIn(text) ?? whyIn(raw);
  if (known) {
    const held = guard(known.about);
    if (held) return finish(held);
    enter(known.about);
    pause();
    return finish({ ...aboutSubject(subjectBy(known.about)!, "what", talk, "found"), say: known.say });
  }
  if (c.code && (routed.intent === "trace" || /^(please )?trace\b/.test(text))) return pass("trace", undefined, "code");
  if (routed.intent === "hint") return pass("hint", undefined, c.code ? "code" : undefined);
  if (/^(please |can you |could you )?(where|open|take me|go to|find|navigate|bring me)\b|^how (do|can) i (get|go|change|set|see|open|find)\b|কোথায়|খোলো|নিয়ে চলো/.test(text) && want !== "derive" && want !== "show") {
    const place = respond({ intent: "find", arg: fixed.text }, c, own, level, last);
    if (place.intent === "find") {
      pause();
      return finish({ ...place, topic: clear[0]?.subject.key });
    }
  }
  // The student's own things and the pages, asked without the word “where”.
  const way = /\b(all|every|list( of)?|the) (the )?(chapters|books|lessons)\b/.test(text) ? ["library"]
    : /\b(delete|remove|clear|erase|see|what do) (you )?.{0,20}\b(you )?(remember|know about me|memory|history)\b/.test(text) ? ["phi"]
    : !clear.length && /\b(where|what|something|how|anything)\b.{0,25}\b(start|begin)\b|\bi('?m| am) (new|a beginner)\b/.test(text) ? ["library", "gravity"] : null;
  if (way) {
    pause();
    const pages: Record<string, Option> = { library: { label: t("Open the library", "লাইব্রেরি খোলো"), href: "/learn" }, phi: { label: t("What Phi remembers", "Phi কী মনে রাখে"), href: "/phi" }, gravity: bound(t("Begin with gravity", "মহাকর্ষ দিয়ে শুরু"), "topic", "concept:gravitation") };
    return finish(say("find", [way[0] === "phi" ? t("You can see, change and delete all of it on this page.", "এই পাতায় সব দেখতে, বদলাতে ও মুছতে পারো।") : way.length > 1 ? t("The library begins with the easiest chapter. Or start right here with gravity.", "লাইব্রেরি সবচেয়ে সহজ অধ্যায় দিয়ে শুরু। অথবা এখানেই মহাকর্ষ দিয়ে শুরু করো।") : t("All books and chapters are in the library.", "সব বই ও অধ্যায় লাইব্রেরিতে আছে।")], { options: way.map((id) => pages[id]) }));
  }
  const claim = claimIn(text);
  if ((claim && !open(text)) || routed.intent === "claim") {
    const id = routed.intent === "claim" ? routed.arg ?? claim : claim;
    const reply = respond({ intent: "claim", arg: id }, c, own, level, last);
    const about = LESSONS.find((lesson) => lesson.id === id)?.concept ?? nearestConcept(text)?.id;
    if (about) enter(`concept:${about}`);
    pause();
    return finish({ ...reply, topic: about ? `concept:${about}` : undefined });
  }
  if (c.selection && /^(please )?(explain|what (is|does)) (this|that|it|the marked text)\b/.test(text) && !clear.length) return pass("selection");

  // ---------- Calculations ----------
  const solving = /\b(solve|factori[sz]e|integrate|differentiate)\b/.test(text);
  const expression = !solving && !/[^=!<>]=[^=]/.test(raw) ? expressionIn(raw) : null;
  if (expression) {
    const traced = traceExpression(expression.text);
    enter("concept:expressions");
    pause();
    if (!traced.ok) return finish(say("calculate", [traced.why], { mood: "uncertain", source: "engine", topic: "concept:expressions", options: [bound(L.plain, "plain", "concept:expressions")] }));
    return finish(workedReply(traced.value, talk));
  }
  const sum = solving ? null : calculate(fixed.text, clear.find(({ subject }) => subject.kind === "concept")?.subject.id ?? (talk.topic?.startsWith("concept:") ? talk.topic.slice(8) : undefined));
  if (sum) {
    pause();
    if (!sum.ok) return finish(say("calculate", [sum.why], { mood: "awaiting", source: "engine", topic: clear[0]?.subject.key }));
    const reply = workedReply(sum.value, talk);
    if (reply.topic) enter(reply.topic as Topic);
    return finish(reply);
  }
  if (/=/.test(raw) && !solving) {
    const typed = /[A-Za-z]\w{0,3}\s*=\s*[^,?]+/.exec(raw)?.[0].replace(/\s+(mean|work|do|explain|please|about|from)\b.*$/i, "").trim();
    const match = typed ? findEquation(typed) : null;
    if (match && match.kind !== "none") return heard(tell(`concept:${match.equation.concept}`, want === "derive" ? "derive" : "maths", "equation"));
  }

  // ---------- Subjects ----------
  const pointed = !want && pointedTerm(text);
  if (pointed) return heard(tell(`term:${pointed}` as Topic, "what", "found"));
  const unknown = strangers(text);
  // “the mass of the Sun” is not a question about mass. “what is mass” is.
  const bare = tokens(text).filter((word) => !FILL.has(word) && !found.some(({ at, size }) => tokens(text.slice(at, at + size)).includes(word)));
  const named = clear.length ? (found.length > 1 && /\b(and|or|vs|versus|between|than|same)\b|পার্থক্য|আর|এবং/.test(text) ? found : clear) : bare.length === 0 ? found : [];
  const asIt = [...named].sort((a, b) => a.at - b.at).map(({ subject }) => subject);
  const unheard = unknown.length > 1 || (unknown.length > 0 && (want === "derive" || want === "maths" || solving)) || (solving && !named.length);
  if (!unheard) {
    if (asIt.length > 1 && !want && /\b(difference|differ|compare\w*|versus|vs|same|unlike|better|and|or)\b|পার্থক্য|তুলনা|একই/.test(text) && !/\d/.test(text) && !(open(text) && !/\b(same|differ\w*)\b/.test(text))) {
      enter(asIt[0].key);
      pause();
      return heard(finish(comparison(asIt[0], asIt[1])));
    }
    const subject = [...named].sort((a, b) => b.size - a.size || a.at - b.at)[0]?.subject;
    const asksWhy = (open(text) || /\b(why|returns?)\b/.test(text)) && !want;
    // “is it the same as energy” compares with the subject of the conversation.
    if (subject && asIt.length === 1 && /\b(it|this|that)\b/.test(text) && /\b(same|different|differ|compared?|unlike|versus|vs)\b/.test(text) && talk.topic && talk.topic !== "code" && talk.topic !== subject.key) {
      const first = subjectBy(talk.topic)!;
      pause();
      return heard(finish(comparison(first, subject)));
    }
    // “which is heavier” after two subjects is about these two.
    const earlier = talk.before[talk.before.length - 1];
    if (!subject && /^(and )?which( one| of them| of these)?\b/.test(text) && talk.topic && talk.topic !== "code" && earlier && earlier !== "code") {
      const two = comparison(subjectBy(talk.topic)!, subjectBy(earlier)!);
      return finish({ ...two, stuck: true, say: [ONLY_IDEA, ...two.say.slice(1)] });
    }
    if (subject && !asksWhy) {
      const answer = heard(doWith(want ?? "what", subject.key));
      // “what is gravity like for ants”: the rest of the question is not answered by the general text.
      const { what, plain, example } = subject;
      const told = new Set(tokens(`${what.en} ${plain.en} ${example.en}`));
      const rest = bare.filter((word) => !["work", "happen", "mean", "like", "function", "kind", "type"].includes(word) && !told.has(word) && !/[^a-z]/.test(word) && word.length > 3);
      return !want && rest.length > 0 && answer.reply.intent !== "exam" ? { ...answer, reply: { ...answer.reply, stuck: true, say: [...answer.reply.say, ONLY_IDEA] } } : answer;
    }

    // ---------- Follow-ups belong to the subject of the conversation ----------
    const about = here();
    const follow = want ?? (toBengali || toEnglish ? "translate" : undefined);
    if (!subject && follow && about && !unknown.length && (bare.length === 0 || follow === "confused" || follow === "translate")) return doWith(follow, about);
    if (!subject && follow === "teach") {
      const near = retrieve(text.replace(/.*\b(teach|explain|shekha\w*)( to)?( you)?\b/, ""), { most: 3 }).find(({ covers, passage }) => covers >= ENOUGH && passage.key && lessonFor(subjectBy(passage.key)));
      return teach(near && lessonFor(subjectBy(near.passage.key!)));
    }
    if (!subject && about && /\b(this|the) (equation|formula|page|chapter|experiment)\b|এই (সূত্র|পাতা)/.test(text) && ideaHere) return doWith(want ?? "maths", `concept:${ideaHere}`);
    if (!subject && about && !unknown.length && bare.length === 0 && /^(so |but |and )?(why|how|what)( is| does)?( that| this| it| so)?\s*[?!.]*$/.test(text) && talk.topic) return tell(about, "auto", "more");

    // ---------- A question in the student's own words ----------
    const bn = talk.tongue === "bn";
    const words = tokens(text).some((word) => !FILL.has(word));
    const hits = (words ? retrieve(text, { most: 6 }) : []).filter(({ passage }) => !bn || passage.say.bn || passage.kind !== "chapter");
    const hit = hits.find(({ passage, covers, score }) => (passage.kind === "coding" ? covers >= 0.95 && score > 4 : covers >= (subject && passage.key === subject.key ? ENOUGH - 0.1 : ENOUGH)));
    if (hit && (!follow || want === "plain" || want === "show" || want === "example")) {
      const { passage } = hit;
      // A question for a number needs a number.
      const short = /\bhow (hot|cold|big|large|small|far|old|long|many|much|heavy|high|deep|tall|bright)\b|কত/.test(text) && !/\d/.test(passage.say.en);
      const key = passage.key;
      if (!key) return finish(say("found", [passage.say], { sources: [passage.source], options: [{ label: t("Open the coding book", "কোডিং বই খোলো"), href: "/dsa" }] }));
      if (passage.kind === "subject") {
        const answer = heard(tell(key, "what", "found"));
        return short ? { ...answer, reply: { ...answer.reply, stuck: true, say: [...answer.reply.say, ONLY_IDEA] } } : answer;
      }
      const held = guard(key);
      if (held) return finish(held);
      enter(key);
      pause();
      const base = aboutSubject(subjectBy(key)!, "what", talk, "found");
      talk.tried[key] = [...(talk.tried[key] ?? []), "what"];
      talk.way = "what";
      return heard(finish({ ...base, say: [passage.say], sources: [passage.source], ...(passage.kind === "claim" ? { options: [{ label: onlyEnglish(passage.source.title), href: passage.source.href! }, ...base.options.slice(0, 3)] } : {}) }));
    }
    if (subject && !unknown.length) {
      const answer = doWith("what", subject.key);
      // Honest about the gap: the idea is here, an answer to exactly this question is not.
      return heard(answer.reply.intent === "exam" ? answer : { ...answer, reply: { ...answer.reply, stuck: true, say: [...answer.reply.say, ONLY_IDEA] } });
    }
  }

  if (OUTSIDE.test(text)) {
    const reply = respond({ intent: "outside" }, c, own, level, last);
    return finish({ ...reply, stuck: true });
  }
  // Words without any subject: ask back, and offer the likeliest meanings.
  const guess = retrieve(text, { most: 4 }).filter(({ covers, passage }) => covers >= 0.5 && passage.key);
  const keys = Array.from(new Set(guess.map(({ passage }) => passage.key!))).slice(0, 2);
  return clarify(
    unknown.length || bare.length
      ? keys.length ? t("I have nothing checked that answers this, and I do not want to guess. Is it one of these?", "এর যাচাই করা উত্তর আমার কাছে নেই, আন্দাজ করতে চাই না। এগুলোর কোনোটা কি?") : t(LINES.open, "এ নিয়ে যাচাই করা কিছু আমার কাছে নেই, আন্দাজ করতে চাই না।")
      : undefined,
    keys.length ? { options: keys.map((key) => bound(nameOf(subjectBy(key)!), "topic", key)) } : {}
  );
}

/** Ways to begin. The subject of the page comes first. */
function start4(talk: Talk, idea?: ConceptId): Option[] {
  const key: Key | null = idea ? `concept:${idea}` : null;
  const old = talk.before[talk.before.length - 1];
  return [
    ...(key ? [bound(t(`Explain ${conceptById(idea!).name.toLowerCase()}`, `${IDEAS[idea!].name.bn} বোঝাও`), "topic", key)] : []),
    ...(old && old !== key && old !== "code" ? [bound(t(`Back to ${subjectBy(old)!.name.en}`, `${subjectBy(old)!.name.bn} এ ফিরে যাও`), "topic", old)] : []),
    ...(key ? [] : [bound(t("Gravity", "মহাকর্ষ"), "topic", "concept:gravitation"), bound(t("Why things float", "জিনিস ভাসে কেন"), "topic", "concept:buoyancy")]),
    { label: t("Check my code", "আমার কোড পরীক্ষা করো"), act: "my-code" },
    { label: t("Let me teach you", "আমি তোমাকে শেখাব"), ask: { intent: "lessons" } },
  ];
}
export const PICTURE_START = (equation: string) => starts(equationById(equation) ?? EQUATIONS[0]);
