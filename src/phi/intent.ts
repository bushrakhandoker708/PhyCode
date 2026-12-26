import { LIMITS, type Quantity } from "../investigate/propose.ts";
import type { Kept } from "./memory.ts";

/**
 * What a student wants, as data, before anything happens. Reading and doing are apart: this file never changes an experiment.
 * `act` is an order. `predict` is a question about a change: it is calculated on a copy. `leave` is "do not". `ask`: two meanings are possible.
 */
export type Operation = "set" | "add" | "multiply" | "restore" | "keep";
export type Base = "current" | "previous" | "original";
export interface Step { parameter: Quantity; operation: Operation; value: number | null; base: Base; to: number }
export type Reading =
  | { intent: "act" | "predict"; steps: Step[]; execute: boolean }
  | { intent: "leave" | "cancel" | "commit" | "keep"; steps: Step[]; execute: boolean }
  | { intent: "ask"; between: Quantity[]; change: string; execute: false }
  | { intent: "absent"; execute: false }
  | { intent: "howmuch"; parameter: Quantity; execute: false }
  | { intent: "clash"; parameter: Quantity; unit: string; execute: false };

/** Every value with its own history. The last one is on the screen. It is read from the screen, so a refused change never gets in. */
export type Trail = Partial<Record<Quantity, number[]>>;
export const MOVING: Quantity[] = ["speed", "distance", "deceleration", "reaction"];
const same = (a: number, b: number) => Math.abs(a - b) < 1e-6;
export function follow(trail: Trail | undefined, original: Record<Quantity, number>, current: Record<Quantity, number>): Trail {
  const out: Trail = {};
  for (const q of MOVING) {
    const old = trail?.[q] ?? [original[q]], x = current[q], last = old[old.length - 1];
    out[q] = same(last, x) ? old : old.length > 1 && same(old[old.length - 2], x) ? old.slice(0, -1) : [...old, x].slice(-12);
  }
  return out;
}

export interface Seen { original: Record<Quantity, number>; current: Record<Quantity, number>; trail: Trail; last: Quantity | null; changed: Quantity[]; pending: Kept["pending"]; between?: Quantity[]; subject: Quantity | null; /** What was changed together in the last step. */ together: Quantity[] }
const before = (m: Seen, q: Quantity): number => { const l = m.trail[q] ?? []; return l.length > 1 ? l[l.length - 2] : m.original[q]; };

const latin = (list: string) => new RegExp(`(?<![a-z])(?:${list})(?![a-z])`);
const KIND: [Quantity, RegExp][] = [["reaction", /\breaction\b|\bseconds to react\b/], ["deceleration", /\bbrake\b/], ["speed", /\bspeed\b/], ["distance", /\broad\b/]];
export const kindsIn = (s: string): Quantity[] => { const r = s.replace(/\b(?:brake|stop|stopping|reaction) road\b/g, " "); return KIND.filter(([, re]) => re.test(r)).map(([q]) => q); };

/* ---- Order, question or "do not"? ---- */
const NOT = /^\W*leave (?:it|that|this|everything|all)(?: \w+){0,4}\W*$|\bnot (?:want|wanna|like)\b(?! to see\b).{0,40}\b(?:chang\w*|move|different|faster|slower|double|half|reset|touch\w*)\b|\b(?:not|never|no need to|without|stop(?= (?:\w+ )?\w+ing\b))\s+(?:\w+\s+){0,2}?(?:double|triple|half|change|chang\w*|set|increas\w*|reduc\w*|decreas\w*|make|mak\w*|touch|reset|undo|raise|lower|run|move|put|less|faster|slower|alter|modify|start|do|apply)\b/;
const NOT_BN = /(?:করো|কোরো|করবে|করবেন|করিস|করবা|দিও|দিবে|দেবে|বাড়িও|বাড়াবে|কমিও|কমাবে|বদলিও|বদলাবে|বদলিয়ো|বাড়াও|কমাও|বদলাও|পাল্টাও|চালাও|পাল্টিও|পাল্টাবে|চালিও|চালাবে|করতে হবে|করার দরকার|বদলানোর দরকার|দরকার|করতে চাই) ?(?:না|নেই|নাই)(?![\u0980-\u09ff])/;
const NOT_BL = latin("(?:kor(?:o|io|iyo|be|ben|is|ba|te hobe|ar dorkar)|dio|diyo|dibe|bariyo|bariye dio|barabe|komiyo|komabe|bodl(?:io|abe|iyo)|palt(?:io|abe)|chalabe|chalio|barao|komao|bodlao|paltao|chalao|dorkar|korte chai) ?(?:na|nai|nei)");
const YES = /^(?:(?:oh|ok|okay|well|phi|bhai|and|now|acha|accha|আচ্ছা) )*(?:yes|yeah|yep|yup|yea|ya|sure|of course|please do|do it|do that|go ahead|run it|run that|try it|try that|show me|show it|let'?s (?:do it|go|see|try it|run it)|make it so|apply it|ha|haa|haan|hae|hya|hyan|ji|hoy|dekhao|koro|kore dao|cholo|chalao|হ্যাঁ|হ্যা|হুম|জি|দেখাও|করো|চলো|করে দাও|চালাও|চালিয়ে দাও)(?: (?:please|plz|phi|bhai|then|now|dekhao|koro|do it|run it|show me|try it|chalao|kore dao|দেখাও|করো|চালাও|প্লিজ|করে দাও))*$/;
const NO = /^(?:(?:oh|ok|okay|phi|bhai|actually|আচ্ছা|acha) )*(?:no|nope|nah|no thanks?|cancel(?: (?:it|that|this))?|never ?mind|forget (?:it|that|about it)|leave it(?: as it is| alone)?|not now|na|na thak|thak|thak na|bad dao|ota bad dao|eta bad dao|dorkar nai|lagbe na|না|না থাক|থাক|থাক না|বাদ দাও|ওটা বাদ দাও|এটা বাদ দাও|দরকার নেই|লাগবে না)(?: (?:please|plz|phi|bhai|thanks?|thak|bad dao|থাক|বাদ দাও|ধন্যবাদ))*$/;
/** An order in the words of the student. `s` is the small vocabulary, where many verbs are the same in all languages. */
const DO = /(?:^|[.!?,;] ?|\b(?:and|but|then|now|so|ok|okay|please|just|also|next|first|actually|no|wait|well|instead|finally|yes|right|alright|fine|good|great|hmm|phi|hey|hi|thanks|only|ar|er por|tarpor|ebar|eta|ota)\b[ ,]*)(?:please |just |now |then |only |maybe |also )*(?:try|run|set|make|change|keep|put|use|test|increase|reduce|decrease|raise|lower|give|start|do|show|double|triple|quadruple|multiply|divide|cut|add|drop|bring|take|go|restore|reset|undo|revert|return|move|turn|switch|let'?s|let us|let me|play|repeat|replace|speed up|simulate|halve|adjust|swap)\b/;
const DO_BN = /কর(?:ো|ুন|েন|ে দা|ে দে|ে দি|ে ফেল|ে নাও|তে চাই|া যাক|িয়ে দাও)(?![\u0980-\u09ff])|করে? (?:দাও|দিন|দেখাও|দেখি|দেখ|নাও|ফেলো)|(?<![\u0980-\u09ff])(?:দাও|দিন|দাও তো|রাখো|রাখুন|রাখি|চালাও|চালান|চালাই|দেখাও|দেখান|নাও|আনো|বসাও|কমাও|বাড়াও|ফেরাও|ফিরিয়ে|বদলাও|পাল্টাও|বানাও|চলো|চাই|ধরো)(?![\u0980-\u09ff])|দেখতে চাই|দেখি(?![\u0980-\u09ff])/;
const DO_BL = latin("kor(?:o|en|un|te chai|e dao|e daw|e den|e dekhao|e dekhi|e nao|bo|i cholo)|kore? (?:dao|daw|den|din|dekhao|dekhi|nao|phelo|felo)|dao|daw|den|din|rakho|rakhun|rakhen|chalao|chalan|dekhao|dekhan|dekhi|nao|ano|boshao|bosao|komao|barao|ferao|firiye|fire jao|phire jao|bodlao|paltao|banao|cholo|chai|dhoro");
const ASKS = /\b(?:can|could|would|will|may|shall|should) (?:you|we|i|u)\b(?: please| also| just| now| maybe)? (?:try|run|set|make|change|keep|put|use|test|increase|reduce|decrease|raise|lower|give|start|do|show|double|triple|half|see|have|go|undo|reset|restore|bring|slow|add|cut|drive|simulate|repeat|move|return|less|get)\b|\b(?:want|wanna|would like|'d like|i'?d love|gonna|going to)\b(?: \w+){0,3}? (?:try|run|set|make|change|see|test|increase|reduce|decrease|double|half|raise|lower|give|use|put|drive|go|do)\b/;
const SHOWS = /\bshow me\b|\brun it\b|\btry it\b|\bsee (?:it|that)\b|\b(?:and|then) (?:show|run|try)\b|\brun (?:a|the|another|this|that|one) (?:new |same )?(?:simulation|test|drive|experiment|comparison|run)?/;
/** A question about a change that nobody ordered. */
const MAYBE = /\bwhat if\b|\bif\b|\bsuppose\b|\bimagine\b|\bwhat happens\b|\bwhat would\b|\bwhat will\b|\bwhat about\b|\bhow about\b|\bwould\b|\bwill\b|\bhow (?:much|far|long|does|do|would|will|did)\b|\bwhat does\b|\bdoes\b|\bdo i\b|\bdid\b|\bis (?:it|there|that)\b|\bwhy\b/;
const MAYBE_BN = /যদি|হলে|করলে|দিলে|রাখলে|বাড়ালে|কমালে|থাকলে|হতো|কেন|(?<![\u0980-\u09ff])(?:কি|কী)(?![\u0980-\u09ff])/;
const MAYBE_BL = latin("jodi|hole|hoile|korle|dile|rakhle|barale|komale|thakle|hoto|keno|ki|kemon|dhorbo|dhori|dhorle");

const SHORT = /(?<![\w/])-?\d+(?:\.\d+)?%?|[,.!()'"]|(?<![a-z])(?:speed|brake|road|reaction|driver|wall|car|times|percent|m\/s|km\/h|mph|mss|metres|seconds|double|triple|half|faster|slower|stronger|weaker|longer|shorter|more|less|wet|original|immediately|tired|time|to|at|now|with|by|the|a|an|of|as|and|then|please|just|only|maybe|instead|again|ok|okay|yes|no|but|same|bit|little|much|earlier|later|back|before|for|in|every|per|i|meant|mean|sorry|ta|e|er|ke|eta|ota|ebar|ekhon|ar|aro|ektu|shudhu|sudhu|kintu|it|that|this|new|another|onek)(?![a-z])|(?<![\u0980-\u09ff])(?:এবার|এখন|আর|আরও|একটু|শুধু|কিন্তু|এটা|ওটা|টা|এ|তে|এর|র|করে|নতুন|সময়|অনেক)(?![\u0980-\u09ff])/g;
export type Mood = "act" | "predict" | "leave" | "none";
/** `raw`: the words of the student in lower case. `s`: the same in the small vocabulary. */
export function moodOf(raw: string, s: string): Mood {
  const parts = raw.split(/(?<=[?!।])\s*|(?<=[^\d]\.)\s+|\n/).filter((x) => /[a-z\u0980-\u09ff\d]/.test(x));
  let best: Mood = "none";
  const own = s.replace(/\bnot (?:sure|understand|know)\b/g, " ");
  for (const part of parts.length ? parts : [raw]) {
    const no = NOT.test(part.replace(/\bdo ?n'?t\b|\bdont\b|\bdo not\b|\bshould ?n'?t\b|\bmust ?n'?t\b/g, "not").replace(/\bnot (?:you|we|i)\b/g, " ")) || NOT_BN.test(part) || NOT_BL.test(part);
    if ((no || (/\bnever ?mind\b/.test(part) && /\b(?:brakes?|speed|road|driver|reaction)\b/.test(part))) && !/\bwhy (?:not|don'?t)\b|\?/.test(part)) { if (best === "none") best = "leave"; continue; }
    const asks = ASKS.test(part), maybe = MAYBE.test(part) || MAYBE_BN.test(part) || MAYBE_BL.test(part), lead = part.replace(/^\W+/, ""), order = DO.test(lead) || /^(?:let'?s|let me|i want|i wanna|i would like|i'd like)\b/.test(lead);
    const bn = /[\u0980-\u09ff]/.test(part), said = part.replace(/(?<![a-z])dekhi (?:koto|ki|kemon)(?![a-z])/g, " ").replace(/(?<![a-z])(?:check|hisab|calculate|explain|bujhte help) kor(?:o|e dao|e dekhao)(?![a-z])|(?:চেক|হিসাব|ব্যাখ্যা) কর(?:ো|ে দাও|ে দেখাও)/g, " "), must = !/[?]/.test(part) && (/(?:বাড়াতে|কমাতে|করতে|দিতে|রাখতে|বদলাতে) হবে(?! ?(?:না|কি|কত))/.test(part) || latin("(?:barate|komate|korte|dite|rakhte|bodlate) hobe").test(part)) && !/কত|কি |কী |কেন/.test(part) && !latin("koto|ki|keno|na").test(part), verb = must || (bn ? DO_BN.test(said) : DO_BL.test(said));
    // "If I set it to 30, what happens?" holds an order word, but it is a question. "..., show me" makes it an order again.
    const conditional = /\bwhat if\b|\bif\b|\bsuppose\b|\bimagine\b|\bwhat happens (?:when|if)\b|\bhow (?:does|do|would|will|much|far|long)\b/.test(part) || /যদি|হলে|করলে|দিলে|বাড়ালে|কমালে/.test(part) || latin("jodi|hole|hoile|korle|dile|barale|komale").test(part);
    const shows = SHOWS.test(part) || (conditional && (/(?:দেখাও|চালাও|দেখান|দেখতে চাই|করে দেখি)/.test(part) || latin("dekhao|chalao|dekhan|dekhte chai|kore dekhi").test(part))) || (asks && /\b(?:run|show|try|test|simulate|see)\b/.test(part));
    const now: Mood = shows ? "act" : conditional ? (/^(?:let'?s|let me|try|run|test|show|set|make|change)\b/.test(lead) ? "act" : "predict") : asks || order || verb ? (/^(?:why|does|did|how|would|is|are)\b/.test(lead) && !asks ? "predict" : "act") : maybe || /\?/.test(part) ? "predict" : "none";
    if (now === "act") return "act";
    if (now === "predict") best = "predict";
  }
  // "Speed 30", "60 km/h now": a short line with a number and no question is an order.
  if (best === "none" && own.split(" ").length < 10 && !/\?/.test(raw) && own.replace(SHORT, " ").trim() === "") return "act";
  return best;
}

/* ---- One value back ---- */
const BACK = /\b(?:put|set|bring|change|turn|get|move|make|take|go|give|switch|want|need)\b.{0,40}\b(?:back|as (?:it|they) (?:was|were)|like (?:it was|before)|as before|the way it was|how it was|to normal|to (?:what|how|where) it was)\b|\b(?:restore|revert|undo|reset|return)\b|\bback to\b|\b(?:old|previous|earlier|original|former|last|initial|starting|first|same old) (?:speed|brake|road|reaction)\b|\b(?:speed|brake|road|reaction)(?: time)? (?:back|as before|like before|as it was)\b/;
const BACK_BN = /আগের|ফির|ফেরত|আসল|মূল|শুরুর|প্রথমের/;
const BACK_BL = latin("ager|agerta|fire|phire|firiye|phiriye|ferot|pherot|asol|ashol|mul|shurur|surur|prothomer|original");
const FIRST = /\boriginal(?:ly)?\b|\bfilm\b|\bvideo\b|\bnormal\b|\binitial\b|\bstarting\b|\bbeginning\b|\bdefault\b|\bfirst\b|আসল|মূল|শুরুর|প্রথম|ফিল্ম|ভিডিও|(?<![a-z])(?:asol|ashol|mul|shurur|surur|prothom(?:er)?)(?![a-z])/;
const KEEP = /\b(?:keep|leave|hold|maintain|not (?:change|touch|move|alter))\b|\bsame\b|\bunchanged\b|\bstays?\b|\bconstant\b|\bfixed\b|একই|ঠিক রাখ|অপরিবর্তিত|(?<![a-z])(?:eki|same|thik rakh\w*)(?![a-z])/;
const ONLY = /\bexcept\b|\bapart from\b|\bbut (?:not|keep|leave)\b|বাদে|ছাড়া|(?<![a-z])(?:bade|chara|chhara)(?![a-z])/;
const ALL = /\b(?:everything|all|whole|both)\b|সব|(?<![a-z])(?:shob|sob|sobkichu)(?![a-z])/;

/* ---- How much? ---- */
const NUM = "(\\d+(?:\\.\\d+)?)";
const UP = /\b(?:increas\w*|rais\w*|more|faster|stronger|longer|higher|add|bigger|later|slower to react)\b|বাড়া|(?<![a-z])bar(?:ao|iye|ate|alo|ay)/, DOWN = /\b(?:less|reduce\w*|decreas\w*|lower|slower|weaker|shorter|cut|drop|down)\b|কম|(?<![a-z])kom/;
interface Size { operation: Operation; value: number }
function sizeOf(whole: string, q: Quantity | null): Size | null {
  const s = whole.replace(/\bdouble[- ]check\w*/g, " ").replace(/\bthan \d+(?:\.\d+)?(?: ?(?:mss|m\/s|km\/h|mph|metres|seconds))?(?![\w/])/g, " ");
  const quick = q === "reaction" && /\b(?:faster|quicker|quick\w*|fast|sooner)\b/.test(s), down = DOWN.test(s) || quick;
  const pc = new RegExp(`${NUM} ?%`).exec(s);
  if (pc) return { operation: "multiply", value: /% ?(?:of|এর|er)\b/.test(s) || new RegExp(`\\b(?:to|at) ${NUM} ?%`).test(s) ? Number(pc[1]) / 100 : 1 + (down ? -1 : 1) * (Number(pc[1]) / 100) };
  const times = new RegExp(`${NUM} ?(?:times|fold|x)\\b|\\b(?:multiply|multiplied)\\b.{0,24}\\bby ${NUM}|\\bfactor (?:of )?${NUM}`).exec(s);
  if (times) { const k = Number(times[1] ?? times[2] ?? times[3]); return { operation: "multiply", value: down && k > 1 ? 1 / k : k }; }
  const parts = new RegExp(`\\bdivided?\\b.{0,24}\\bby ${NUM}`).exec(s);
  if (parts) return { operation: "multiply", value: 1 / Number(parts[1]) };
  if (/\btriple\b/.test(s)) return { operation: "multiply", value: quick || down ? 1 / 3 : 3 };
  if (/\bhalf\b/.test(s)) return { operation: "multiply", value: 0.5 };
  if (/\bdouble\b/.test(s)) return { operation: "multiply", value: quick || /\breduce\b|\bcut\b/.test(s) ? 0.5 : 2 };
  if (/\b(?:to|at) \d/.test(s)) return null;
  const by = new RegExp(`\\b(?:by|another|extra|add) ${NUM} ?(km/h|mph)?|${NUM} ?(km/h|mph|m/s|mss|metres|seconds)? (?:ta |টা )?(?:more|extra|less|reduce|faster|slower|longer|shorter|increase|raise|further|higher|lower|বেশি|কম|বাড়া|bar(?:ao|iye|ate)|kom(?:ao|iye|ate))`).exec(s);
  if (by && (UP.test(s) || down)) { const k = Number(by[1] ?? by[3]), u = by[2] ?? by[4]; return { operation: "add", value: (down ? -1 : 1) * k * (u === "km/h" ? 1 / 3.6 : u === "mph" ? 0.44704 : 1) }; }
  return null;
}
const SUPPOSE = /ধরি|ধরলে|(?<![a-z])dhor(?:bo|i|le)(?![a-z])|\bwhat if\b|\bif\b|\bsuppose\b|\bimagine\b|\bwhat about\b|\bhow about\b|\bwhat happens\b|\bwould\b|\bshould i\b|\band (?:half|double|triple|\d)/;
const ONLY_A_NUMBER = /(?<![a-z])(?:what|about|how|if|make|set|try|put|were|was|is|let'?s|let|me|do|koro|kore|dao|din|rakho|could|can|you|we|i|change|go|run|with|using|use|show|happens|would|hole|hoy|be|say|like|kor|use|explain me|করো|দাও|রাখো|দিন|করে|হলে|চাই|chai|want|give|take|need)(?![a-z\u0980-\u09ff])/g;
const FOREIGN = /(\d+(?:\.\d+)?) ?(kg|kilograms?|kilos?|grams?|newtons?|degrees?|volts?|litres?|liters?|কেজি|গ্রাম|ডিগ্রি)(?![a-z])/;
const CLASS: Record<Quantity, RegExp> = { speed: /^(?:m\/s|km\/h|mph)$/, deceleration: /^(?:mss|m\/s)$/, reaction: /^seconds$/, distance: /^metres$/, decision: /^seconds$/ };

/** `clauses`: the parts of the message in the small vocabulary, each beside the student's own words. */
export function readIntent(raw: string, s: string, clauses: { raw: string; s: string }[], numbers: (raw: string, about: Quantity | null, order: boolean) => Partial<Record<Quantity, number>> | null, m: Seen): Reading | null {
  const x = raw.replace(/[^a-z'\u0980-\u09ff ]/g, " ").replace(/\s+/g, " ").trim(), clear = clauses.filter((c) => moodOf(c.raw, c.s) !== "leave"), whole = moodOf(raw, s), mood = whole === "leave" && clear.length ? moodOf(clear.map((c) => c.raw).join(" , "), clear.map((c) => c.s).join(" , ")) : whole;
  if (clauses.length && !/\d/.test(raw) && s.split(" ").length < 9 && (/\bboth speeds?\b/.test(raw) || latin("duto speed|dui speed|duita speed").test(raw) || /দুটো (?:বেগ|গতি|স্পিড)/.test(raw))) return { intent: "keep", steps: [{ parameter: "speed", operation: "keep", value: null, base: "current", to: m.current.speed }], execute: false };
  if (m.pending && Object.keys(m.pending.set).length && !/\d/.test(raw) && YES.test(x)) return { intent: "commit", steps: [], execute: true };
  if (m.pending && NO.test(x)) return { intent: "cancel", steps: [], execute: false };
  if (m.between?.length && x.split(" ").length < 5) { const [q] = kindsIn(s); if (q && kindsIn(s).length === 1 && m.between.includes(q) && m.pending?.how) return finish([make(q, m.pending.how as Size, m, "current")], m, "act"); }
  // "And the road?" only asks for its value.
  const alone = /^\W*(?:and|what about|how about|ar|আর) (?:the )?(?:speed|brakes?|road|reaction(?: time)?)\W*$/.test(s.trim()) || /^\W*(?:ar|আর) \S+(?: ta|টা)?\W*\?$/.test(raw.trim());
  if (alone && kindsIn(s).length === 1) return { intent: "keep", steps: [{ parameter: kindsIn(s)[0], operation: "keep", value: null, base: "current", to: m.current[kindsIn(s)[0]] }], execute: false };
  // "Set the speed to 20 kg"
  const foreign = FOREIGN.exec(s), about = kindsIn(s);
  if (foreign && about.length === 1 && mood !== "none") return { intent: "clash", parameter: about[0], unit: foreign[2], execute: false };
  const wrong = /\b(speed|brake|road|reaction)\b(?: time)?(?: (?:ta|to|at|is|be|=|of|were|was|e|কে|টা))* (\d+(?:\.\d+)?) ?(m\/s|km\/h|mph|mss|metres|seconds)(?![\w/])/.exec(s);
  if (wrong && mood === "act" && about.length === 1) { const q = about[0]; if (!CLASS[q].test(wrong[3]) && !(q === "deceleration" && /km\/h/.test(wrong[3]))) return { intent: "clash", parameter: q, unit: wrong[3], execute: false }; }

  // "If the speed doubles, then the road doubles": the second half is what the student expects. It is a claim, and nothing of it is a wish.
  if (mood === "predict" && !/[?]/.test(raw) && (/\bthen\b|\bmust\b|\bmeans?\b|\bwill\b/.test(raw) || /তাহলে|তবে/.test(raw) || latin("tahole|tahle|tobe").test(raw)) && /\bif\b|\bincreas\w*|\bdoubl\w*|যদি|হলে|করলে/.test(raw + " " + s) && !/\bwhat\b|\bhow\b|\bshow\b|কী|কি|কত/.test(raw) && !latin("ki|koto|kemon|dekhao|dekhi").test(raw)) return null;
  const steps: Step[] = [], open: Quantity[] = [];
  let left = 0, unread = 0, kept = 0, special = 0, last: Quantity | null = null;
  const restoring = (r: string, c: string) => BACK.test(c) || (/[\u0980-\u09ff]/.test(r) ? BACK_BN.test(r) : BACK_BL.test(r));
  // "Everything back except the road"
  if (ONLY.test(s + " " + raw) && ALL.test(s + " " + raw) && clauses.some((c) => restoring(c.raw, c.s)) && about.length) { const rest = m.changed.filter((q) => MOVING.includes(q) && !about.includes(q)); return rest.length ? finish(rest.map((q) => back(q, m, "original")), m, mood === "predict" ? "predict" : "act") : { intent: "keep", steps: about.map((q) => ({ parameter: q, operation: "keep", value: null, base: "current", to: m.current[q] })), execute: false }; }
  for (const c of clauses) {
    const kinds = kindsIn(c.s), clause = moodOf(c.raw, c.s);
    if (clause === "leave") { left++; continue; }
    const found = /\d/.test(c.s) ? numbers(c.raw, last, mood === "act" && clause === "act") : null, named = found ? (Object.keys(found) as Quantity[]) : [], size = sizeOf(c.s, kinds[0] ?? null);
    if (/\bwhy\b|\bbecause\b|\baffect\b/.test(c.s)) { if (size || named.length) return null; continue; }
    const verbs = clause === "act" || (mood === "act" && clause === "none") || /\b(?:put|bring|go|restore|undo|reset|revert|return)\b/.test(c.s);
    if (kinds.length && verbs && restoring(c.raw, c.s) && !named.length && !size && !/\bwhy\b|\bcompare\b|\bdifferen\w*|\bthan\b|\?.*\bhow\b/.test(c.s) && !/(?:এর|er) (?:চেয়ে|cheye)/.test(c.raw)) {
      // Put only the speed back. "The first run" and "the original speed" mean the film.
      special++;
      for (const q of kinds) steps.push(back(q, m, FIRST.test(c.s) || FIRST.test(c.raw) ? "original" : "previous"));
      last = kinds[kinds.length - 1]; continue;
    }
    // The mass of the car is not in this experiment. Nothing else may move in its place.
    if (size && !kinds.length && clause !== "none" && /\b(?:mass|gravity|weight)\b/.test(c.s)) return { intent: "absent", execute: false };
    // A claim or a question that supposes nothing goes to the explanations.
    if (size && mood !== "act" && !SUPPOSE.test(`${s} ${raw}`)) return null;
    if (size && kinds.length < 2) {
      let q: Quantity | null = kinds[0] ?? null;
      const other = /\bother one\b|\bthe other\b/.test(c.raw) || /অন্যটা/.test(c.raw) || latin("onno ?ta").test(c.raw);
      const rest = m.changed.filter((k) => MOVING.includes(k) && k !== m.last);
      if (!q && other) q = rest.length === 1 ? rest[0] : null;
      if (!q && !other) {
        const tried = Object.keys(m.pending?.set ?? {}) as Quantity[], goes = clause !== "act" || !m.last || tried[0] === m.last;
        const could: Quantity[] = last ? [last] : tried.length === 1 && goes ? tried : m.together.length > 1 ? m.together : m.subject && m.last && m.subject !== m.last ? [m.last, m.subject] : m.last ? [m.last] : m.subject ? [m.subject] : [];
        if (could.length > 1) return { intent: "ask", between: could, change: JSON.stringify(size), execute: false };
        q = could[0] ?? null;
      }
      if (!q) { unread++; continue; }
      const original = /\b(?:original|film|video)\b/.test(c.s), instead = /\binstead\b|\brather\b/.test(c.s) || /বরং/.test(c.raw) || latin("bodole|borong").test(c.raw) || (/^\W*(?:no|actually|wait|na|না)\b/.test(raw.trim()) && m.last === q) || (/^\W*(?:and|what about|how about|or|then)\b/.test(c.s) && m.last === q && !/\bagain\b|\bit\b/.test(c.s));
      special++; steps.push(make(q, size, m, original ? "original" : instead ? "previous" : "current")); last = q; continue;
    }
    if (size && kinds.length > 1) {
      // "Keep the speed but halve the brakes" comes apart at "but". Anything else with two names is not clear enough.
      const near = nearest(c.s, kinds); if (near) { special++; steps.push(make(near, size, m, "current")); last = near; } else unread++;
      continue;
    }
    const home = /\bback to -?\d/.test(c.s) ? /\bback to (\d+(?:\.\d+)?) ?(mss|m\/s|km\/h|mph|metres|seconds)?(?![\w/])/.exec(c.s) : null;
    if (home && kinds.length === 1 && (!home[2] || CLASS[kinds[0]].test(home[2]))) { special++; steps.push({ parameter: kinds[0], operation: "restore", value: null, base: "original", to: Number(home[1]) * (home[2] === "km/h" ? 1 / 3.6 : home[2] === "mph" ? 0.44704 : 1) }); last = kinds[0]; continue; }
    if (named.length) { for (const q of named) if (MOVING.includes(q)) steps.push({ parameter: q, operation: "set", value: found![q]!, base: "current", to: found![q]! }); last = named[named.length - 1]; continue; }
    // "Set the speed to 20" when it is 20 already, and "what about 5?" after the brakes
    const only = Array.from(c.s.matchAll(/(?<![\w.*+/^-])(\d+(?:\.\d+)?) ?(mss|m\/s|km\/h|mph|metres|seconds)?(?![\w/]|\.\d| ?[*+=^%])/g));
    if (only.length === 1 && (clause === "act" || (clause === "predict" && !kinds.length)) && c.s.replace(SHORT, " ").replace(ONLY_A_NUMBER, " ").trim() === "" && !/\bwhy\b|\bhow\b|\bfrom\b|\bstep\b/.test(c.s)) {
      const unit = only[0][2], tried = Object.keys(m.pending?.set ?? {}) as Quantity[], q: Quantity | null = kinds.length === 1 ? kinds[0] : kinds.length ? null : last ?? tried[0] ?? (unit === "km/h" || unit === "mph" ? "speed" : m.last ?? m.subject);
      const value = Number(only[0][1]) * (unit === "km/h" ? 1 / 3.6 : unit === "mph" ? 0.44704 : 1);
      if (q && MOVING.includes(q) && (!unit || CLASS[q].test(unit)) && (!kinds.length || same(value, m.current[q]))) { special++; steps.push({ parameter: q, operation: "set", value, base: "current", to: value }); last = q; continue; }
    }
    if (kinds.length && KEEP.test(c.s + " " + c.raw)) { kept++; for (const q of kinds) steps.push({ parameter: q, operation: "keep", value: null, base: "current", to: m.current[q] }); continue; }
    // An order with a name and no amount
    if (kinds.length === 1 && clause === "act" && /\bchange\b|\bdifferent\b|\banother\b|\bset\b|বদল|পাল্ট|পরিবর্তন/.test(c.s) && !/\bwhy\b|\bhow\b/.test(c.s)) open.push(kinds[0]);
    else if (clause === "act" && /\d/.test(c.s)) unread++;
  }
  const real = steps.filter((x) => x.operation !== "keep");
  if (left && !real.length && clauses.some((c) => moodOf(c.raw, c.s) === "act")) return open.length ? { intent: "howmuch", parameter: open[0], execute: false } : null;
  if (left && !real.length && !open.length && !unread) return { intent: "leave", steps: [], execute: false };
  // Only plain numbers: the reader of whole messages binds them, and the gate in film.ts decides whether they may move anything.
  if (real.length && !special && !left && !open.length) return null;
  if (!real.length) return open.length === 1 && !unread ? null : kept && mood !== "predict" && !unread && !open.length && s.split(" ").length < 9 ? { intent: "keep", steps, execute: false } : null;
  // Never half of an order: a part that has no amount comes first.
  if (open.some((q) => !real.some((x) => x.parameter === q))) return { intent: "howmuch", parameter: open[0], execute: false };
  if (unread) return null;
  // "What if the road were twice as long?" once more, when it is: the same drive is meant, not a third one.
  if (mood === "predict" || /\bwhat if\b|করলে|হলে/.test(raw) || latin("korle|hole").test(raw)) for (const x of real) if (x.operation === "multiply" && same(m.current[x.parameter], m.original[x.parameter] * x.value!) && !/\bagain\b|\bit\b|\bnow\b/.test(s)) x.to = m.current[x.parameter];
  return finish(real, m, mood === "act" ? "act" : mood === "predict" ? "predict" : "none");
}
function nearest(s: string, kinds: Quantity[]): Quantity | null {
  const at = s.search(/\b(?:double|triple|half|\d+(?:\.\d+)? ?(?:times|%))/), hit = KIND.filter(([q]) => kinds.includes(q)).map(([q, re]) => { const i = s.search(re); return { q, d: i > at ? i - at : (at - i) * 1.01 }; }).sort((a, b) => a.d - b.d);
  return at >= 0 && hit.length > 1 && hit[1].d - hit[0].d > 6 ? hit[0].q : null;
}
const back = (q: Quantity, m: Seen, base: Base): Step => ({ parameter: q, operation: "restore", value: null, base, to: base === "original" ? m.original[q] : before(m, q) });
const make = (q: Quantity, size: Size, m: Seen, base: Base): Step => { const from = base === "original" ? m.original[q] : base === "previous" ? before(m, q) : m.current[q]; return { parameter: q, operation: size.operation, value: size.value, base, to: size.operation === "multiply" ? from * size.value : from + size.value }; };
function finish(steps: Step[], m: Seen, mood: "act" | "predict" | "none"): Reading | null {
  // The same value twice in one message: the later word counts, but two different numbers for one value are not clear.
  const by = new Map<Quantity, Step>();
  for (const x of steps) by.set(x.parameter, x);
  if (mood === "none" || !by.size) return null;
  return { intent: mood, steps: Array.from(by.values()), execute: mood === "act" };
}
export const setOf = (steps: Step[]) => Object.fromEntries(steps.filter((x) => x.operation !== "keep").map((x) => [x.parameter, { value: Number(x.to.toFixed(6)) }])) as Partial<Record<Quantity, { value: number }>>;
export const unitOf = (q: Quantity) => LIMITS[q].unit;
