import { LIMITS, type Quantity } from "../investigate/propose.ts";
import type { Memory } from "./memory.ts";

/**
 * Reads the numbers that a student wants to try, in any order and in several sentences: "Speed 10 m/s, brakes 5, reaction 1 s. Ki hobe?"
 * It works on the small vocabulary of film.ts, so English, Bengali and Banglish go through the same rules.
 * It only finds a wish. The engine checks the limits and calculates everything.
 */
export type Wish = Partial<Record<Quantity, number>>;

const WORDS: [Quantity, RegExp][] = [
  ["reaction", /\breaction\b|\bdriver\b/g], ["deceleration", /\bbrake\b|\bmss\b|\bslowdown\b/g], ["speed", /\bspeed\b|\bfast(?:er)?\b|\bslow(?:er)?\b/g], ["distance", /\broad\b|\bwall\b/g],
];
/** Lengths and times that the film itself speaks about. Alone they are no wish. */
const SHOWN: Record<string, number[]> = { metres: [14, 21, 25, 35, 39], seconds: [1.75, 1.05, 2.5], "km/h": [54, 72] };
/** An order or a wish. It counts without a question mark. Bengali verbs are looked for in the student's own words. */
const ORDERS = /\bif (?:i|we|you) (?:change|set|make|reduce|increase|decrease|raise|lower|give|use|put)\b|\bwhat if\b|\bwhat happens\b|\bwhat about\b|\bhow about\b|\blet(?:'?s| me| us)\b|\b(?:can|could|would) (?:you|we|i|u)\b|\b(?:want|wanna|would like|'d like|gonna)\b|^(?:\W|\b(?:ok|okay|now|then|and|so|please|next|just|maybe|finally|wait|also|great|thanks)\b)*(?:try|run|set|make|change|keep|put|use|test|increase|reduce|decrease|raise|lower|give|start|do|show)\b|\bgo again\b|\bshow me\b|\bnext time\b|\bplease\b|\brun (?:it|the|again)\b|\btry\b/;
const ORDERS_BN = /(?<![a-z])(?:kor(?:o|a|en|un|uk|te chai|bo)|kore ?dao|dao|daw|din|rakh(?:o|en|un|le)|chai|chalao|cholo|dekh(?:o|ao|i|te|an)|dhor(?:o|un|en)|ki hobe)(?![a-z])|কর(?:ো|ুন|তে চাই|া যাক)|দা(?:ও|ই)|দি(?:ই|ন)(?![\u0980-\u09ff])|রাখো|চাই|চালা|দেখ|ধর[োুি]|(?:কী|কি) হবে/i;
/** A condition. It is a wish only in a question. */
const CONDITIONS = /\bif\b|\bsuppose\b|\bsay\b|\bnow\b|\bmaybe\b|\blike\b|\bwith\b/;
const CONDITIONS_BN = /(?<![a-z])(?:korle|korlam|kori|kore|dile|dilam|hole|hoy|hoile|jodi|thakle|lagbe)(?![a-z])|করলে|করি|দিলে|হলে|হয়|যদি|থাকলে|করে/i;
/** "What speed do I need?" asks for a number, it does not give one. */
const SEEKS = /\b(?:what|which|how (?:strong|fast)) (?:\w+ )?(?:brake|speed|road|reaction)\b.{0,28}\b(?:needs?|should|must|required|necessary)\b|\bi think\b|\bmust\b|\baverage\b|গড|\bdoes (?:that|this|it) mean\b/;
const NEEDS = /\b(?:needs?|should)\b/;
/** "It stops faster at 30 m/s, right?" and "why 14 metres?" name a number and wish nothing. */
const TELLS = /\bright$|\bcorrect$|তাই না|মানে (?:কি|কী)|\bmane ki\b|\bwhy\b/;
const OUTCOME = /\bwhat happens?\b|\bresult\b|\boutcome\b|\bstop\b|\bcrash\b|\bcalculate\b|\bhow much\b|\bsafe\b/;

const near = (part: string, at: number, end: number): Quantity | null => {
  let best: Quantity | null = null, least = 28;
  for (const [q, re] of WORDS) for (const m of Array.from(part.matchAll(re))) {
    const from = m.index!, d = from >= end ? (from - end) * 1.6 : at - (from + m[0].length);
    // A word behind the next number belongs to that number.
    if (from >= end && /\d/.test(part.slice(end, from))) continue;
    if (from < at && /\d/.test(part.slice(from + m[0].length, at))) continue;
    if (d >= 0 && d < least) [best, least] = [q, d];
  }
  return best;
};

export function readWish(whole: string, plain: (x: string) => string, m: Memory, raw = whole, about: Quantity | null = m.last): Wish | null {
  // "The same as the last run (30 m/s, 60 m)" repeats numbers.
  const bare = whole.replace(/\([^()]*\d[^()]*\)/g, " "), text = (/\d|[০-৯]/.test(bare) ? bare : whole).replace(/\bzero\b|শূন্য/gi, "0"), told = !/\?/.test(raw) && ORDERS_BN.test(raw.toLowerCase());
  const sentences = text.split(/(?<=[?!।])\s+|(?<=[^\d\s]{2}\.|\^2\.|\d\.| [ms]\.)\s+(?=\D)|\n/).filter((x) => /\S/.test(x));
  if (!/\d|[০-৯]/.test(text)) return null;
  const all = plain(text), asked = /\?/.test(text), wish: Wish = {}, seen: Wish = {};
  let ordered = false, last: Quantity | null = null, lastOrder = false;
  for (const sentence of sentences) {
    const s = plain(sentence).replace(/(?:প্রতি|(?<![a-z])(?:proti|per|every|each)) seconds? (?:শুধু |মাত্র |only |shudhu )?(\d+(?:\.\d+)?) ?(m\/s|km\/h)(?!\/| ?s)/g, (_, x: string, unit: string) => `${Number((Number(x) / (unit === "m/s" ? 1 : 3.6)).toFixed(4))} mss`).replace(/(?<![\w.])a (?:to|=|is) -?(?=\d)/g, "brake to ").replace(/\bv_?0 ?= ?(?=\d)/g, "speed ").replace(/(?<= )-(?=\d+(?:\.\d+)? mss)/g, "").replace(/(\d) ?m\/s ?(?:\/ ?s|\/ ?seconds|(?:every|per|each|a) (?:second|1 seconds))(?![a-z])/g, "$1 mss").replace(/(\d) ?m\/s (?:proti|প্রতি) ?seconds?/g, "$1 mss").replace(/(\d) ?m\/s ?(?:\^ ?2|²|2)(?!\d)/g, "$1 mss");
    const own = sentence.toLowerCase(), short = s.split(" ").length < 9, order: boolean = ORDERS.test(s) || ORDERS_BN.test(own) || (asked && (CONDITIONS.test(s) || CONDITIONS_BN.test(own))) || (short && lastOrder) || told;
    lastOrder = order;
    if (!short) last = null;
    if (SEEKS.test(s) || (!/\bif\b/.test(s) && NEEDS.test(s)) || (TELLS.test(s) && !/\bif (?:i|we|you)\b|\bchange\b|\bmake\b|\bset\b/.test(s) && !(/\bif\b.*\d/.test(s) && !/\b(?:right|correct)$|তাই না/.test(s)))) continue;
    for (const part of s.split(/ , |\b(?:and|but|kintu)\b|এবং|আর|কিন্তু/)) {
      const kinds = WORDS.filter(([, re]) => part.search(re) >= 0).map(([q]) => q);
      for (const x of Array.from(part.matchAll(/(?<![\w.*+/^-])(\d+(?:\.\d+)?) ?(mss|m\/s|km\/h|mph|metres|seconds)?(?!\w|\.\d|\s?[*+=^])/g))) {
        const at = x.index!, end = at + x[0].length, before = part.slice(Math.max(0, at - 26), at), unit = x[2];
      if (/\b(?:from|instead of|rather than|than|not|every|per|after|by|factor of|negative|aro|আরও|more|extra|another)(?: the| a| only)?(?: original)? $/.test(before) || /^ ?(?:times|%|percent|er bodole|theke|থেকে|না রেখে|না করে|দিয়ে (?:increase|less)|er jaygay|thing|mark|part)/.test(part.slice(end))) continue;
      // "The stopping distance is 60 m" is a result, not the road to the wall.
      if (unit === "metres" && /\b(?:reaction|brake|stop|stopping|total) road\b[^,]*$/.test(before)) continue;
      const word = near(part, at, end) ?? (kinds.length || unit === "m/s" ? null : last);
      const q: Quantity | null = unit === "mss" ? "deceleration" : unit === "km/h" || unit === "mph" ? "speed" : unit === "m/s" ? (word === "deceleration" ? "deceleration" : "speed")
        : unit === "metres" ? (word === "distance" || (!word && "speed" in seen && Number(x[1]) > 40) || /\b(?:longer|away)\b/.test(part) ? "distance" : null) : unit === "seconds" ? (word === "reaction" || (!word && !kinds.length && about === "reaction") ? "reaction" : null) : word;
      const value = Number(x[1]) * (unit === "km/h" ? 1 / 3.6 : unit === "mph" ? 0.44704 : 1);
      if (!q || (SHOWN[unit]?.includes(Number(x[1])) && !(unit === "seconds" ? asked && /\?/.test(raw) && /\breaction (?:to |is |= ?|of )?$/.test(before) : unit === "km/h" && ordered && !/\bfinal\b/.test(before) && /\bspeed\b/.test(before))) || (value === 0 && q !== "reaction") || (/\b(?:more|less|extra|earlier|later|sooner)\b/.test(part.slice(end, end + 10)) && unit && !(unit === "mss" && /[\u0980-\u09ff]/.test(raw)))) continue;
      seen[q] = value;
      if (order) { wish[q] = value; ordered = true; }
      }
      if (kinds.length) last = kinds[0];
    }
  }
  // Three or more numbers and a question about the result: the student describes a whole drive.
  const drive = Object.keys(seen).length > 2 && OUTCOME.test(all);
  const out: Wish = drive ? { ...seen, ...wish } : ordered ? wish : {};
  // "Back to the original, but with 18 m/s": what is not named gets its number of the film again.
  const back = /\boriginal\b|\bback to\b|\bstart over\b|\breset\b/.test(all) || /(?<![a-z])(?:phire|fire|ferot|asol|ashol)(?![a-z])|আসল|মূল|ফিরে/.test(text.toLowerCase());
  if (back && Object.keys(out).length && m.changed.length && !/\bcompare\b|\bthan\b|\bdifferen/.test(all)) for (const q of m.changed) if (!(q in out) && q !== "decision") out[q] = m.original[q];
  const names = (Object.keys(out) as Quantity[]).filter((q) => Math.abs(out[q]! - m.current[q]) > 1e-6);
  // Everything that was ordered is on the screen already.
  if (!names.length && ordered && m.experiment && Object.keys(out).length && /^\W*(?:[^\s.!?]+\s+){0,2}\d[^.!?]{0,24}[.!?]/.test(raw)) return {};
  if (!names.length || (!ordered && !asked && !drive)) return null;
  return Object.fromEntries(names.map((q) => [q, out[q]!]));
}

/** The wish as the plain order that the rest of the reader knows. */
const ORDER: Partial<Record<Quantity, string>> = { speed: "the speed to", distance: "the road to", deceleration: "the brakes to", reaction: "the reaction time to" };
const UNIT: Partial<Record<Quantity, string>> = { speed: "m/s", distance: "m", deceleration: "m/s²", reaction: "seconds" };
export const orderOf = (w: Wish): string => (Object.keys(w) as Quantity[]).filter((q) => q in LIMITS && ORDER[q]).map((q) => `set ${ORDER[q]} ${Number(w[q]!.toFixed(4))} ${UNIT[q]}`).join(", ");
