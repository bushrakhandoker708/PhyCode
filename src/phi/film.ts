import { MISSING14 } from "../films/missing-14-metres.ts";
import type { Knowledge, Note, Timed } from "../films/types.ts";
import type { Change, Experiment, Propose, Quantity } from "../investigate/propose.ts";
import { tokens } from "./retrieve.ts";
import { hasBengali, romanised } from "./language.ts";
import { againstFilm, BOTH_START, conditionOf, judge, statementIn } from "./claims.ts";
import { chat, chatOf, type ChatId } from "./chat.ts";
import { followOf, steerOf } from "./follow.ts";
import { orderOf, readWish, type Wish } from "./wish.ts";
import { check, ends, filmSetup, LIMITS, read, sideOf } from "../investigate/propose.ts";
import { digits } from "./numbers.ts";
import { follow, kindsIn, moodOf, MOVING, readIntent, setOf, type Seen } from "./intent.ts";
import { needed, valueOf, complete, FIRST as FIRST_STEP, memoryOf, outcomeOf, tell, widen, type Kept, type Memory, type Tells, type Told } from "./memory.ts";
import { t, type T } from "./words.ts";

/**
 * A student stops a film and asks Phi. This file understands the question in its scene, finds the written explanation, and may propose a change.
 * Fixed rules and a word search (BM25), no trained model. It never says a result: propose.ts checks the change and the physics engine calculates it.
 */
export type FilmLang = "en" | "bn";
export interface FilmTalk {
  lang: FilmLang | null;
  /** The explanation that was given last, for "why?", "simpler" and "in Bengali". */
  note: string | null;
  /** The quantity that was changed last, for "and three times?". */
  last: Quantity | null;
  /** Everything that the experiment changes, in the order in which it was asked. */
  changed: Quantity[];
  simple: boolean;
  /** Phi asked which quantity is meant. The change waits here. */
  open: Change | null;
  /** Only with the memory switched on. */
  kept?: Kept;
}
export const NEW_FILM_TALK: FilmTalk = { lang: null, note: null, last: null, changed: [], simple: false, open: null };
export interface FilmAnswer {
  kind: "explain" | "change" | "choose" | "challenge" | "do" | "unknown";
  says: T[];
  lang: FilmLang;
  /** What the student did with this sentence. */
  intent?: "explanation" | "change" | "prediction" | "claim" | "maths" | "code" | "other";
  /** Only for a claim or a prediction: what the two calculated drives say about it. */
  verdict?: "right" | "wrong" | "open";
  /** The note that was used. */
  topic: string | null;
  /** A value of the drive on the screen, from the engine. Only with the memory. */
  tells?: Tells;
  /** The values of a run that was only calculated on a copy, or refused by the limits. Nothing on the screen moved. */
  predict?: Partial<Record<Quantity, { value: number }>>;
  /** Small talk. Nothing was explained and nothing changed. */
  chat?: ChatId;
  source?: { title: string; scene: string; start: number; end: number };
  propose?: Propose;
  maths?: { left: string; right: string; note: T }[];
  challenge?: { id: string; title: string; href: string; why: T };
  choose?: { label: T; text: string }[];
  from: "written";
  talk: FilmTalk;
}

const FILMS: Record<string, Knowledge> = { [MISSING14.film]: MISSING14 };

/* ---- One small vocabulary for English, Bengali and Bengali in English letters ---- */
const B = "(?<![a-z])", E = "(?![a-z])";
const w = (list: string) => new RegExp(`${B}(?:${list})${E}`, "g");
const F = "(?=[\\s?!.,।]|$)";
/** What stands on the right is what the rules below read. The order matters: longer expressions first. */
const LEXICON: [RegExp, string][] = [
  [/(\d) ?(?:m\/s|mps|met(?:re|er)s? (?:per|a) second)(?: ?(?:\^ ?2|²|\/ ?s(?![a-z]))|\/s| (?:every|each|per|an?) second| squared| (?:per|\/) (?:s|sec)(?![a-z]))/g, "$1 mss "], [/(\d) ?(?:মি\/সে|মিটার\/সেকেন্ড)(?:²| ?\^ ?2)/g, "$1 mss "],
  [/\b(?:no|zero|without(?: any)?) (?:friction|grip|brakes?)\b|(?:ঘর্ষণ|ব্রেক) (?:না থাকলে|ছাড়া)|\b(?:friction|brake) (?:na thakle|chara)\b/g, " brake is 0 "], [/(?:কী|কি) হবে|\bki hobe\b|\bkemon hobe\b|কেমন হবে/g, " what happens "], [/ঋণাত্মক|\bminus \d+(?= (?:metres|m\b|km))/g, " negative "], [/\b(?:infinite|unlimited|infinity)\b|অসীম/g, " 1000000 times "],
  [/সিদ্ধান্ত\S*|ঠিক কর(?:ে|ার)/g, " decide "], [/প্রতিক্রিয়া\S*|রিঅ্যাকশন\S*|রিয়াকশন\S*/g, " reaction "], [/ব্রেক\S*/g, " brake "],
  [/বেগ\S*|গতি\S*|স্পিড\S*|স্পীড\S*/g, " speed "], [/জোরে|দ্রুত|তাড়াতাড়ি/g, " fast "], [/ধীরে?|আস্তে/g, " slow "],
  [/রাস্তা\S*|দূরত্ব\S*|দুরত্ব\S*|পথ\S*/g, " road "], [/দেয়াল\S*|দেওয়াল\S*/g, " wall "], [/চালক\S*|ড্রাইভার\S*/g, " driver "],
  [/গাড়ি\S*|গাড়ী\S*/g, " car "], [/ক্ষেত্রফল\S*/g, " area "], [/ত্রিভুজ\S*/g, " triangle "], [/গ্রাফ\S*|লেখচিত্র\S*/g, " graph "], [/গড়\S*/g, " average "],
  [/সমীকরণ\S*|সূত্র\S*/g, " equation "], [/বর্গ\S*/g, " squared "], [/মাধ্যাকর্ষণ\S*|অভিকর্ষ\S*/g, " gravity "], [/ওজন\S*|ভর(?=\s|$|\S?\s)|ভারী/g, " heavy mass "],
  [/দ্বিগুণ\S*|ডাবল|দুই গুণ|দু'?গুণ/g, " double "], [/তিন ?গুণ\S*/g, " triple "], [/চার ?গুণ\S*/g, " 4 times "], [/অর্ধেক\S*/g, " half "], [/(\d+(?:\.\d+)?) ?গুণ\S*/g, " $1 times "],
  [/কিমি ?(?:\/ ?ঘ(?:ণ্টা)?|প্রতি ঘণ্টা\S*)?|কিলোমিটার(?: প্রতি ঘণ্টা\S*)?/g, " km/h "], [/মিটার প্রতি সেকেন্ড\S*/g, " m/s "], [/মিটার\S*/g, " metres "], [/সেকেন্ড\S*/g, " seconds "],
  [/কেন/g, " why "], [/কীভাবে|কিভাবে/g, " how "], [/কোথা\S*/g, " where "], [/কত/g, " how much "], [/বাংলা\S*/g, " bengali "], [/ইংরেজি\S*|ইংলিশ\S*/g, " english "],
  [/সহজ\S*/g, " simpler "], [/গাণিতিক\S*|গণিত\S*|অঙ্ক\S*|অংক\S*/g, " mathematically "], [/আবার/g, " again "], [/দেখাও|দেখান/g, " show me "], [/(?:বুঝিয়ে|ব্যাখ্যা|বোঝাও|বলো)\S*/g, " explain "], [/বুঝি নি|বুঝিনি|বুঝলাম না|বুঝি না/g, " not understand "],
  [/কোডিং|প্রোগ্রামিং/g, " coding "], [/কোড\S*/g, " code "], [/চ্যালেঞ্জ\S*|সমস্যা\S*/g, " challenge "], [/চেষ্টা\S*/g, " try "], [/নিজে/g, " myself "],
  [/বৃষ্টি\S*|ভেজা|পিচ্ছিল/g, " wet "], [/ক্লান্ত\S*/g, " tired "], [/লম্বা|বেশি/g, " more "], [/কম\S*/g, " less "], [/দূরে|দুরে/g, " further "], [/আগে/g, " earlier "], [/পরে|দেরি\S*/g, " later "], [/ধাক্কা\S*|দুর্ঘটনা\S*/g, " crash "], [/হলে|হতো|হত|করলে|যদি/g, " if "], [/থাম\S*/g, " stop "], [/সময়\S*/g, " time "], [/বাদ|বিয়োগ/g, " subtract "], [/হারা\S*/g, " missing "],
  [/ঘর্ষণ\S*|গ্রিপ\S*/g, " brake grip "], [/বাড়া\S*|বাড়ে|বেড়ে/g, " increase "], [/ভালো/g, " better "], [/শক্তিশালী/g, " stronger "], [/দুর্বল/g, " weaker "], [w("durbol|durbal"), " weaker "], [w("shoktishali|joralo"), " stronger "], [/আরও|আরো/g, " more "], [/পরিবর্তন\S*|বদলা\S*|বদলে/g, " change "], [/অন্য\S*/g, " different "], [/সঠিক|ঠিক/g, " correct "], [/প্রভাব\S*/g, " affect "], [/সম্পর্ক\S*/g, " relation "], [/গুরুত্ব\S*/g, " important "], [/দুটি|দুটো|দুই/g, " two "], [/আলাদা|পার্থক্য/g, " difference "], [/একই/g, " same "], [new RegExp(`পার(?:ছে|বে|ে|লো|ল|ি|ছি) না${F}`, "g"), " not "], [/লাফ|অদৃশ্য/g, " missing "],
  // Banglish
  [w("ghorshon|ghorson|friction|grip"), " brake grip "], [w("bar(?:ale|aile|alo|ay|iye|be)|bere|bar[ea]"), " increase "], [w("bhalo|valo"), " better "], [w("aro|ar o"), " more "], [w("poriborton|bodla(?:le|y|lo)?|chang(?:e|ed) (?:korle|korlei|dile|hole|kore|hoy|hoye)"), " change if "], [w("onno|different"), " different "], [w("thik|sothik|shothik"), " correct "], [w("alada"), " difference "], [w("par(?:be|chi|chhi|che|lo|lam|e) ?na"), " not "], [w("react korte|react korar|react"), " reaction "],
  [w("dwigun|digun|dbigun|dui ?gun|dugun|double kore|dbl"), " double "], [w("tin ?gun|tingun"), " triple "], [w("char ?gun"), " 4 times "], [w("ordhek|ordek|ardhek|adha"), " half "], [/(\d+(?:\.\d+)?) ?gun(?![a-z])/g, " $1 times "],
  [w("goti(?:beg)?(?:r|te|ta)?|beg(?:er|e|ta)?|spee?d(?:er|e|ta)?"), " speed "], [w("jore|taratari|druto"), " fast "], [w("aste|dhire"), " slow "],
  [w("rasta(?:r|ta|y)?|durotto(?:r|ta)?|durotbo|durotto|poth"), " road "], [w("deyal(?:er|e)?|dewal"), " wall "], [w("gari(?:r|ta|ti)?|gaari"), " car "], [w("chalok(?:er)?|driver(?:er|ta)"), " driver "],
  [w("brek(?:er|e)?|brake(?:er|r|ta)"), " brake "], [w("protikriya(?:r)?|reaction(?:er)?"), " reaction "], [w("shiddhanto|siddhanto"), " decide "], [w("khetrofol|khetrophol"), " area "], [w("tribhuj(?:er|ta)?|trivuj"), " triangle "], [w("gor"), " average "], [w("shutro|sutro|somikoron|shomikoron"), " equation "], [w("ojon|bhari|vari|bhor"), " heavy mass "], [w("modhakorshon|mohakorsho"), " gravity "],
  [w("keno|kano|knw|kn"), " why "], [w("ki ?vabe|ki ?bhabe|kemne|kemon kore"), " how "], [w("karon|reasons?|logic"), " reason "], [w("path|raasta|rastar"), " road "], [w("kothay|kotha theke|kothat?heke|koi theke"), " where from "], [w("koto(?:tuku)?"), " how much "], [w("banglay?|bangla te|banglate"), " bengali "],
  [w("shohoj(?:e|vabe|bhabe)?|sohoj(?:e|vabe|bhabe)?|easily|easy|easier|simple|simply|plain words"), " simpler "], [w("bujhte (?:parchi|parlam|pari) ?na|bujhte not"), " not understand "], [w("onko|onke|gonit(?:e|ik)?|math(?:s)? e|math diye|onko diye"), " mathematically "], [w("abar"), " again "], [w("dekhao|dekhaw|dekhan"), " show me "], [w("bujhao|bujhaw|bujhiye(?: dao| bolo)?|bolo|byakkha(?: koro)?|bekkha"), " explain "], [w("bujhi ?nai|bujhini|bujhi ni|bujhlam na|bujhi na|bujhtesi na|bujhchi na"), " not understand "],
  [w("bristi(?:te)?|brishti(?:te)?|bheja|veja|bhija|vija|pichol|pichhil"), " wet "], [w("klanto"), " tired "], [w("beshi|besi|lomba|boro"), " more "], [w("kom(?:ale|le|ay|iye|ie|ao|aw)?"), " less "], [w("dure|dore"), " further "], [w("age"), " earlier "], [w("pore|deri(?:te)?"), " later "], [w("hole|hoile|korle|jodi"), " if "], [w("tham(?:te|be|lo|le|e)"), " stop "], [w("shomoy|somoy|time e"), " time "], [w("nije"), " myself "], [w("dhakka"), " crash "],
  // English
  [w("half a second|half second"), " 0.5 seconds "], [w("(?:hits?|slams?|press(?:es)?|steps? on|touch(?:es)?) (?:on )?the brakes?"), " brake "], [w("as soon as|immediately|instantly|right away|at once|straight away"), " immediately "], [w("what'?s|wats|wat is"), " what is "], [w("don'?t|dont|doesn'?t|doesnt|do not|does not|didn'?t"), " not "],
  [w("yellow|golden"), " gold "], [w("grey|gray|white|red|blue|silver|other|first|second one"), " "], [w("2 ?\\*? ?a|two a"), " equation "], [w("velocities"), " speed "],
  [w("no brakes?|brakes? (?:fail(?:s|ed)?|not work(?:ing)?|are broken|broke)|no friction|zero friction|without (?:friction|brakes?)"), " brake is 0 "], [w("one second"), " 1 seconds "], [w("two seconds"), " 2 seconds "],
  [w("two[- ]?fold|twice|doubled|doubling|doubles|two times|2x"), " double "], [w("three[- ]?fold|thrice|tripled|tripling|triples|three times|3x"), " triple "], [w("four times|quadrupled?"), " 4 times "], [w("five times"), " 5 times "], [w("ten times"), " 10 times "], [w("halved?|halving"), " half "],
  [w("velocity|velocities|speeds|speeding"), " speed "], [w("faster|quicker"), " faster "], [w("slower"), " slower "], [w("track|street|barrier distance|distances?"), " road "], [w("wall|barrier"), " wall "], [w("affects?|effects?|influences?|impacts?|implications?"), " affect "], [w("relationships?|relates?|related|connected|connection|linked|depends?|depend"), " relation "], [w("disappear(?:s|ed)?|vanish(?:ed)?|went missing|lost|forgot(?:ten)?|gone"), " missing "], [w("hit(?:s|ting)?|crash(?:es|ed|ing)?|collid\\w+|smash\\w*"), " crash "], [w("stopp(?:ing|ed)|stops"), " stop "], [w("slow(?:s|ed|ing)?(?: it| the car)? down|slowing"), " slowdown "], [w("minus|subtract(?:s|ed|ing)?|take away|taking away"), " subtract "], [w("brakes|braking|breaks|breaking|deceleration|brak\\w*"), " brake "], [w("decelerat\\w+"), " brake deceleration "], [w("reacts?|reacting|reaction time|reflex\\w*"), " reaction "], [w("decided?|decides|deciding|decisions?"), " decide "],
  [w("formula|formulas|equations|eqn"), " equation "], [w("km ?/ ?h|kmh|kph|kmph|kilomet(?:re|er)s? (?:per|an) hour"), " km/h "], [w("mph|miles (?:per|an) hour"), " mph "], [w("m ?/ ?s|mps|met(?:re|er)s? (?:per|a) second"), " m/s "], [/(\d) ?(?:m|met(?:er|re)s?)(?![a-z/])/g, "$1 metres "], [/(\d) ?(?:s|secs?|seconds?)(?![a-z])/g, "$1 seconds "],
  [w("rain(?:y|ing|s)?|wet|icy|ice|slippery|snow(?:y)?"), " wet "], [w("drunk|sleepy|tired|distracted|texting|on (?:his|her|their|the) phone"), " tired "],
  [w("weight|heavier|heavy|mass|loaded|truck|lorry"), " heavy mass "], [w("moon|mars|jupiter|gravitational"), " gravity "], [w("bangla|bengali|bangali"), " bengali "],
];
/** Words that a slip of the finger may turn into something else, and ordinary words that only look like them. */
const SPELL = "speed double brake brakes weaker stronger faster slower reaction driver distance change happens happen equation explain triangle original compare metres seconds experiment simpler longer shorter without what why challenge python crash".split(" ");
const REAL = new Set("bake broke broken braked braking spend spent sleep steep seeds brave break breaks brain drive drives driven drivers rakes that wait wants want hat chat white whats then when who way distances changes changed chance equations explains explained explaining triangles longer lower slowed slows lasted lots whole while watt crush trash cash".split(" "));
const slip = (a: string, b: string): boolean => {
  if (a[0] !== b[0] && a.slice(0, 2) !== b[1] + b[0]) return false;
  if (a.length === b.length) {
    const d = a.split("").map((c, i) => (c === b[i] ? -1 : i)).filter((i) => i >= 0);
    return d.length === 1 || (d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]);
  }
  const [x, y] = a.length < b.length ? [a, b] : [b, a];
  return y.length === x.length + 1 && y.split("").some((_, i) => y.slice(0, i) + y.slice(i + 1) === x);
};
/** One wrong, missing, extra or swapped letter in a word that this film needs. Bengali in English letters stays as it is. */
function spelled(text: string): string {
  return text.replace(/(?<![a-z0-9'/])[a-z]{4,}(?![a-z0-9'/])/g, (x) => {
    if (SPELL.includes(x) || REAL.has(x) || TALK.has(x) || LEXICON.some(([re]) => ` ${x} `.search(re) >= 0)) return x;
    const fits = SPELL.filter((y) => (y.length > 3) && slip(x, y));
    return fits.length === 1 || (fits.length === 2 && fits[1] === `${fits[0]}s`) ? fits[0] : x;
  });
}
/** The question in the small vocabulary. Numbers in Bengali digits become ordinary ones. */
const SEEN_BEFORE = new Map<string, string>();
/** The same few sentences are read several times for one answer, so the last ones are kept. */
export function plain(text: string): string {
  const had = SEEN_BEFORE.get(text);
  if (had !== undefined) return had;
  const made = plainOf(text);
  if (SEEN_BEFORE.size > 200) SEEN_BEFORE.clear();
  SEEN_BEFORE.set(text, made);
  return made;
}
function plainOf(text: string): string {
  let out = ` ${spelled(text.toLowerCase()).normalize("NFC").replace(/য়/g, "য়").replace(/ড়/g, "ড়").replace(/[’‘`]/g, "'").replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6))} `;
  for (const [from, to] of LEXICON) out = out.replace(from, to).replace(/\s+/g, " ");
  out = out.replace(/ more +(less|simpler|earlier|later|faster|slower|better|stronger|weaker|further|increase|double|half)(?= )/g, " $1");
  return out.replace(/[?!।,;:]+|\.(?!\d)|[\ud800-\udfff\u2600-\u27bf\ufe0f]/g, (x) => (x === "," ? " , " : " ")).replace(/\s+/g, " ").trim();
}

/* ---- What shall be changed? ---- */
interface Found {
  set: Partial<Record<Quantity, Change>>;
  /** No number was said, so Phi took one. */
  took: boolean;
  /** "What if I double it?" */
  loose: Change | null;
  /** A quantity without an amount. */
  named: Quantity | null;
}
const NUM = "(-?\\d+(?:\\.\\d+)?)";
const KINDS: [Quantity, RegExp][] = [
  ["reaction", /\breaction\b|\bseconds to react|\btired\b/], ["decision", /\bdecide\b|\bbrakes? (?:\w+ )?(?:earlier|later|sooner)|\b(?:earlier|later|sooner)\b/], ["deceleration", /\bbrake\b|\bmss\b|\bwet\b|\bgrip\b|\btyres?\b/], ["speed", /\bspeed\b|\bfaster\b|\bslower\b|\bfast\b|\bslow\b|\bkm\/h|\bmph|\bm\/s\b/], ["distance", /\broad\b|\bwall\b|\blonger\b|\bfurther\b|\bshorter\b|\bcloser\b|\bmetres (?:away|ahead|before|further|of road)/], ["reaction", /\bdriver\b/],
];
function amount(s: string, q: Quantity | null): { change: Change; took: boolean } | null {
  s = s.replace(/\b(?:instead of|in place of|rather than) -?\d+(?:\.\d+)?(?: (?:metres|seconds|km\/h|m\/s|mss|mph))?|(?:^| )-?\d+(?:\.\d+)?(?: (?:metres|seconds|km\/h|m\/s|mss|mph))?(?: (?:এর|er|থেকে|theke|জায়গায়))? (?:change|bodole)(?= )/g, " ");
  const down = /\b(?:reduce\w*|less|lower\w*|slower|weaker|shorter|decreas\w*|cut)\b/.test(s), quick = q === "reaction" && /\b(?:quick\w*|fast\w*|sooner)\b/.test(s);
  const factor = new RegExp(`\\bfactor (?:of )?${NUM}`).exec(s);
  if (factor) return { change: { times: down || quick ? 1 / Number(factor[1]) : Number(factor[1]) }, took: false };
  if (quick && /\b(?:double|triple)\b/.test(s)) return { change: { times: /\btriple\b/.test(s) ? 1 / 3 : 0.5 }, took: false };
  const step = new RegExp(`\\b(?:increase|raise|reduce|decrease|lower)[a-z]*\\b.{0,14}\\bby ${NUM}|\\b${NUM} (?:diye|দি\\S+|করে) (?:increase|less)`).exec(s);
  if (step && !/%|percent/.test(s)) return { change: { add: Number(step[1] ?? step[2]) * (down ? -1 : 1) * (q === "speed" && /km\/h/.test(s) ? 1 / 3.6 : 1) }, took: false };
  if (/\bnegative\b/.test(s)) return { change: { value: -1 }, took: false };
  const times = new RegExp(`${NUM} (?:times|x)\\b|\\bby (?:a factor of )?${NUM}(?= |$)(?! (?:metres|seconds|km|mss|mph|m\\/s))`).exec(s);
  if (/\btriple\b/.test(s)) return { change: { times: 3 }, took: false };
  if (/\bhalf as (?:much|strong|good|well|fast|long)|\bhalf\b/.test(s)) return { change: { times: 0.5 }, took: false };
  if (/\bdouble\b/.test(s)) return { change: { times: 2 }, took: false };
  if (times) return { change: { times: Number(times[1] ?? times[2]) }, took: false };
  const pc = new RegExp(`${NUM} ?(?:%|percent)( less| slower| shorter| weaker)?`).exec(s);
  if (pc) return { change: { times: 1 + (Number(pc[1]) / 100) * (pc[2] || /\b(?:reduce|less|lower|slower|weaker|shorter|decrease)\b/.test(s) ? -1 : 1) }, took: false };
  const less = /\b(?:less|earlier|sooner|slower|shorter|reduce|decrease|quicker|closer|lower)\b/.test(s) ? -1 : 1;
  const more = /-?\d(?:\.\d+)? ?(?:metres|seconds|km\/h|m\/s|mph) (?:more|earlier|later|sooner|faster|slower|longer|further|less|shorter|closer)\b/.test(s) || /\b(?:more|earlier|later|sooner|faster|slower|longer|further|extra|less|shorter|closer|add)\b/.test(s) && !/\b(?:to|at|with|of|is|was|were|in|like|say|maybe|about),? -?\d/.test(s);
  const unit: Partial<Record<Quantity, [RegExp, number][]>> = {
    speed: [[new RegExp(`${NUM} ?km/h`), 1 / 3.6], [new RegExp(`${NUM} ?mph`), 0.44704], [new RegExp(`${NUM} ?m/s(?! ?\\^?2|²)`), 1]],
    distance: [[new RegExp(`${NUM} metres`), 1]], reaction: [[new RegExp(`${NUM} seconds`), 1]], decision: [[new RegExp(`${NUM} seconds`), 1]],
    deceleration: [[new RegExp(`${NUM} mss`), 1], [new RegExp(`${NUM} ?m/s`), 1]],
  };
  for (const [re, k] of (q && unit[q]) || []) {
    const m = re.exec(s);
    if (m) return { change: more && q !== null ? { add: Math.abs(Number(m[1])) * k * less } : { value: Number(m[1]) * k }, took: false };
  }
  const bare = new RegExp(`\\b(?:to|at|is|was|were|of|=|with) ${NUM}(?= |$|\\?)(?! (?:metres|seconds|km|times|m\\/s|mss|mph))`).exec(s);
  if (bare) return { change: { value: Number(bare[1]) }, took: false };
  // "Speed 30": one number beside one quantity.
  const only = s.match(/-?\d+(?:\.\d+)?/g);
  if (q && q !== "decision" && only?.length === 1 && !/\d (?:metres|seconds|km\/h|m\/s|mss|mph|times)/.test(s)) return { change: { value: Number(only[0]) }, took: false };
  // A direction without a number. Phi takes one and says so.
  if (q === "speed" && /\bfaster\b|\bmore\b|\bincrease|\bhigher\b|\braise/.test(s)) return { change: { times: 1.5 }, took: true };
  if (q === "speed" && /\bslower\b|\bless\b|\blower|\breduce|\bdecrease/.test(s)) return { change: { times: 0.5 }, took: true };
  if (q === "deceleration" && /\bwet\b|\bweak|\bworse|\bless\b|\bbad|\breduc|\bdecreas/.test(s)) return { change: { times: 0.5 }, took: true };
  if (q === "deceleration" && /\bstrong|\bbetter|\bmore\b|\bharder|\bincreas/.test(s)) return { change: { times: 1.25 }, took: true };
  if (q === "reaction" && /\bimmediately\b/.test(s)) return { change: { value: 0 }, took: false };
  if (q === "reaction" && /\btired\b|\bslow|\blater\b|\blonger|\bmore\b|\bincreas/.test(s)) return { change: { times: 2 }, took: true };
  if (q === "reaction" && /\bfast|\bquick|\bsooner|\bearlier|\bless\b|\bno\b|\bzero\b/.test(s)) return { change: /\bno\b|\bzero\b/.test(s) ? { value: 0 } : { times: 0.5 }, took: !/\bno\b|\bzero\b/.test(s) };
  if (q === "decision" && /\bearlier|\bsooner/.test(s)) return { change: { add: -0.5 }, took: true };
  if (q === "decision" && /\blater/.test(s)) return { change: { add: 0.5 }, took: true };
  if (q === "distance" && /\blonger|\bfurther|\bmore\b|\bincreas/.test(s)) return { change: { times: 1.5 }, took: true };
  if (q === "distance" && /\bshorter|\bcloser|\bless\b|\breduc|\bdecreas/.test(s)) return { change: { times: 0.75 }, took: true };
  return null;
}
const kindOf = (s: string) => KINDS.filter(([, re]) => re.test(s)).map(([q]) => q);
/** The memory is on for this question (askFilm sets it). Off, everything stays as it was tested. */
let fuller = false;
function changesIn(s: string): Found {
  const found: Found = { set: {}, took: false, loose: null, named: null };
  // "Twice the speed and half the road": every part has its own number.
  if (/\bneeds?\b|\btakes?\b|\bhow much\b/.test(s) && /\bspeed\b|\bfast/.test(s) && /\broad\b/.test(s) && !/\broad (?:is |was |= ?)?\d/.test(s)) s = s.replace(/\b(?:(?:double|triple|half|more|\d+ times) (?:the |as (?:much|long) )?)?road\b/g, " ");
  // "If ..., how much further does it stop?" The question behind the wish names no second change.
  s = s.replace(/(\bif\b.*?),? (?:and |then )?\b(?:how (?:much|far|long|does|would|will|do)|what (?:would|does|will|happens))\b.*$/, "$1");
  // "If the brakes get stronger, then how much less road?" The same with the Bengali "then".
  if (fuller) s = s.replace(/^(.*\bif\b.*?),? (?:তবে|tobe|then)(?= ).*$/, (all, first) => (kindOf(first).length ? first : all));
  // "That 35 m thing", "if the slowing part is 25 m": a length in the picture, no new road.
  if (/\d metres (?:thing|mark|part|sign)\b|\bpart is \d/.test(s)) return found;
  if (fuller && /\bif\b.*\b(?:driver|i|he|she)\b.{0,24}\bimmediately\b/.test(s) && !/\d/.test(s)) { found.set.reaction = { value: 0 }; return found; }
  const guessed = new Set<Quantity>();
  const parts = s.split(/\b(?:and|but|with|while|plus|ar|o|kintu)\b|,|আর|এবং|কিন্তু/).map((x) => x.trim()).filter(Boolean);
  for (const part of parts.length > 1 && parts.filter((x) => kindOf(x).length).length > 1 ? parts : [s]) {
    const kinds = kindOf(part);
    // "brake 1 second earlier" is about the decision, "the road" beside a speed is only where the car drives.
    let q: Quantity | null = kinds[0] ?? (/\d metres\b/.test(part) && !/\b(?:how|why|missing|where)\b/.test(s) ? "distance" : null);
    if (kinds.includes("speed") && !/\breaction\b|\bdecide\b|\bbrake\b.*\b(?:double|half|triple|times|stronger|weaker)|\b(?:double|half|triple) (?:the |as )?(?:brake|strong)/.test(part) && (/\bspeed\b|km\/h|mph/.test(part) || (!kinds.includes("deceleration") && /\bfaster\b|\bslower\b|\bm\/s\b|\bfast\b/.test(part)))) q = "speed";
    if (q === "deceleration" && /\b(?:earlier|later|sooner)\b/.test(part)) q = "decision";
    if (q === "decision" && /\breaction\b/.test(part)) q = "reaction";
    if (q === "speed" && /\broad\b/.test(part) && !kinds.includes("deceleration") && /\broad\b.{0,18}\b(?:double|triple|half|longer|shorter|\d+ (?:times|metres))|\b(?:double|triple|half) (?:of )?(?:the )?road\b/.test(part)) q = "distance";
    // "Twice as fast needs twice the road": the road is what the student expects, not a change.
    if (q === "distance" && found.set.speed && /\bneeds?\b|\btakes?\b|\bhow much\b/.test(s)) continue;
    const a = amount(part, q);
    // "Reacts slower, like 1.5 seconds": the number is in the next part and names no quantity.
    if (fuller && !a && !q && found.took) { const o = (Object.keys(found.set) as Quantity[]).pop(), b = o && amount(part, o); if (o && b && !b.took) { found.set[o] = b.change; found.took = false; guessed.delete(o); continue; } }
    if (!a) {
      if (q) found.named ??= q;
      continue;
    }
    // "Reacts faster, say in 0.5 seconds": the number belongs to what was named before.
    const open = found.took ? (Object.keys(found.set) as Quantity[]).pop() : undefined;
    if (!q && open && !a.took && "times" in found.set[open]!) { const b = amount(part, open); if (b && !b.took) { found.set[open] = b.change; found.took = false; guessed.delete(open); continue; } }
    if (q === "decision" && a.took && Object.keys(found.set).length) continue;
    if (q !== "decision" && found.took && found.set.decision && "add" in found.set.decision) { delete found.set.decision; found.took = false; }
    if (!q) found.loose = a.change;
    else (found.set[q] = a.change), (found.took ||= a.took), a.took ? guessed.add(q) : guessed.delete(q);
  }
  // Beside a wish with a number, "will it stop further away?" is a question and no second wish.
  if (fuller && guessed.size && guessed.size < Object.keys(found.set).length) { guessed.forEach((q) => delete found.set[q]); found.took = false; }
  return found;
}

/* ---- The word search ---- */
interface Doc {
  note: Note;
  count: Map<string, number>;
  size: number;
  asked: Set<string>[];
}
interface Index {
  docs: Doc[];
  mean: number;
  rare: (word: string) => number;
}
const FILL = new Set("korlam korlei korlo korbe hocche hochhe hochche jeno dhorbo dhoro dekha dekho ekhon tahole kintu kichu khub onek ektu emon hoy hole holo hoye hobe hoise hoyeche ta ti ki er ei eta ota je gelo ashlo aslo elo ache achhe chilo lage lagbe laglo kora kore koro korte korbo jabe jay jai theke te to ar o na ni amar ami tumi apni bhai vai please plz pls so right also bit part thing exactly actually kind sort because its im can't how's মানে হয় হলো হয়েছে হয়ে লাগে লাগবে গেল আসে আসলো এল এটা ওটা টা টি থেকে করে করা করতে হবে আছে ছিল এত এতো তো আমি আমার তুমি what if is the a an does do did it that this why how come from where me my you your i we to of in on and or so be will would can could should there here tell show explain please mean means need needs get gets make makes just really about than then when which who like for at with by not are was were has have had".split(" "));
const wordsOf = (text: string) => tokens(plain(text).split(" ").filter((x) => !FILL.has(x.replace(/[?!.,;:।]+$/, ""))).join(" ")).filter((x) => !FILL.has(x));
const INDEX = new Map<string, Index>();
function indexOf(k: Knowledge): Index {
  const old = INDEX.get(k.film);
  if (old) return old;
  const docs = k.notes.map((note) => {
    const list = [...note.asked.flatMap(wordsOf), ...note.asked.flatMap(wordsOf), ...wordsOf(note.say.en), ...wordsOf(note.simple.en)];
    const count = new Map<string, number>();
    for (const x of list) count.set(x, (count.get(x) ?? 0) + 1);
    return { note, count, size: list.length, asked: note.asked.map((a) => new Set(wordsOf(a))) };
  });
  const seen = new Map<string, number>();
  for (const { count } of docs) count.forEach((_, x) => seen.set(x, (seen.get(x) ?? 0) + 1));
  const index = { docs, mean: docs.reduce((s, d) => s + d.size, 0) / docs.length, rare: (x: string) => Math.log(1 + (docs.length - (seen.get(x) ?? 0) + 0.5) / ((seen.get(x) ?? 0) + 0.5)) };
  INDEX.set(k.film, index);
  return index;
}
/** Below this share of known words Phi says that the film does not answer it. Set with the development questions only. */
export const ENOUGH = 0.55;
/** `context: false` is the plain word search without the scene, kept as the baseline of the evaluation. */
export function findNote(k: Knowledge, question: string, scene: string, { context = true } = {}): { note: Note; covers: number; near: number; score: number }[] {
  const { docs, mean, rare } = indexOf(k);
  const asked = Array.from(new Set(wordsOf(question)));
  if (!asked.length) return [];
  const all = asked.reduce((s, x) => s + rare(x), 0);
  return docs.map(({ note, count, size, asked: ways }) => {
    let [score, covered] = [0, 0];
    for (const x of asked) {
      const n = count.get(x);
      if (!n) continue;
      covered += rare(x);
      score += (rare(x) * n * 2.2) / (n + 1.2 * (0.25 + (0.75 * size) / mean));
    }
    // Close to one of the written ways to ask for it?
    let near = 0;
    if (context) for (const theirs of ways) {
      const both = asked.filter((x) => theirs.has(x)).length;
      near = Math.max(near, both / (theirs.size + asked.length - both || 1));
    }
    const here = context && note.scenes.includes(scene) ? 1.25 : 1;
    return { note, covers: covered / all, near, score: score * (covered / all) * here * (1 + near) };
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score);
}

/* ---- What a question is about: numbers and ideas of the film ---- */
type Cue = [RegExp, Record<string, number>];
const REL = /\baffect\b|\brelation\b|\bimportant\b|\bmatters?\b|\bcritical\b|\brole\b|\bchanges?\b|\bdifference\b|\bhelps?\b/;
const CUES: Cue[] = [
  [/\b14\b/, { fourteen: 3, missing: 1 }], [/\b25\b/, { triangle: 3, formula: 1 }], [/\b35\b/, { left: 2.5, wait: 1.5 }], [/\b1\.75\b/, { wait: 3 }], [/\b1\.05\b/, { subtract: 3, same: 1 }], [/\b21\b/, { parts: 3.5 }], [/\b2\.5\b/, { stoptime: 3 }], [/\b0\.7\b/, { seventenths: 2.5, reaction: 1.5, subtract: 1 }], [/\b60\b/, { parts: 1.5, left: 1 }],
  [/\b8 (?:m\/s|mss)/, { slowing: 3.5 }], [/\b10 m\/s/, { average: 2 }], [/km\/h/, { kmh: 3 }],
  [/\baverage\b/, { average: 4 }], [/\barea\b/, { area: 4 }], [/\btriangle\b/, { triangle: 2.5, area: 1 }], [/\bgraph\b|\baxis\b|\bcurve\b/, { graph: 3 }], [/\bslices?\b|\brectangles?\b/, { area: 3 }], [/\bequation\b|\bderiv/, { formula: 3 }], [/\bsquared?\b|\bv\*\*2/, { square: 2.5, formula: 1.5 }],
  [/\bgold\b/, { fourteen: 2.5, missing: 1.5 }], [/\bmissing\b/, { missing: 3.5 }], [/\bcrash\b/, { crash: 3 }], [/\bcrash\b.*\bnot\b/, { same: 3 }], [/\bstop(?: \S+)? (?:not|na|না)(?= |$)|\bnot (?:\S+ )?stop\b|\b(?:can't|cannot|won't|never) stop\b/, { crash: 3 }],
  [/\bcode\b|\bfunction\b|\bvariable\b|\breturn\b|\bprogram\b|\bpython\b/, { python: 2.5, subtract: 1 }], [/\b(?:wrong|mistake|bug|error)\b/, { crash: 2.5 }], [/\bsubtract\b/, { subtract: 3.5 }], [/(?:^| )-1\b/, { minusone: 4 }], [/\bunits?\b/, { units: 3 }],
  [/\bsame\b|\btwo cars?\b|\bboth cars?\b|\bsecond car\b|\bone car\b/, { same: 3 }], [/\bearlier\b|\bright time\b|\bin time\b/, { earlier: 2.5 }],
  [/\b(?:weaker|stronger|better|worse) (?:the )?brake\b|\bbrake (?:grip )?(?:weaker|stronger|better|worse)\b/, { brakes: 3.5 }],
  [/\breal (?:life|world|cars?|roads?|drivers?)\b|\brealistic\b|\btrue in\b/, { real: 4 }], [/\bslowdown\b|\bdeceleration\b/, { slowing: 3, brakes: 1 }], [/\bleft\b|\bremain/, { left: 4 }],
  [/\bfaster\b.*\blonger\b|\blonger\b.*\bfaster\b|\bmore time\b|\bless time\b/, { challenge: 2 }], [/\blonger\b|\bextra (?:road|\d+ metres|distance)|\bmore road\b/, { room: 2.5 }], [/\bfaster\b|\bhigher speed\b|\bincreased? speed\b|\bspeed increase|\bmore speed\b/, { square: 2.5 }],
];
/** Two ideas together say more than each alone. */
function ideas(s: string): Record<string, number> {
  const out: Record<string, number> = {}, add = (x: Record<string, number>) => Object.entries(x).forEach(([id, n]) => (out[id] = (out[id] ?? 0) + n));
  for (const [re, x] of CUES) if (re.test(s)) add(x);
  const is = (re: RegExp) => re.test(s), reaction = is(/\breaction\b/), decide = is(/\bdecide\b/), brake = is(/\bbrake\b|\bdeceleration\b|\bslowdown\b/), road = is(/\broad\b|\bmetres?\b|\bspace\b|\bfar\b/), stop = is(/\bstop\b/), time = is(/\btime\b|\bseconds?\b|\blong\b/), speed = is(/\bspeed\b/), rel = REL.test(s);
  if (rel && reaction) add({ driver: 3.5 });
  if (rel && brake && !reaction) add({ brakes: 3 });
  if (rel && speed && !reaction && !brake) add({ square: 3 });
  if (rel && speed && !reaction && brake && !is(/\b8 m\/s/)) add({ square: 2 });
  if (rel && road && !reaction && !brake && !speed && !stop) add({ room: 2 });
  if (rel && reaction && brake && road) add({ parts: 2.5, driver: 1 });
  if (reaction && (road || is(/\bstop\b/)) && !is(/\b14\b/)) add({ driver: 2, fourteen: is(/\b0\.7\b/) ? 3 : 1 });
  if (is(/\b0\.7\b/) && road) add({ fourteen: 3 });
  if (reaction && !road && !rel) add({ reaction: 2.5 });
  if (decide && brake) add({ reaction: 3 });
  if (stop && time && !reaction) add({ stoptime: 3 });
  if ((stop || brake) && road && !reaction && !rel) add({ triangle: 3, formula: 1 });
  if (is(/\b(?:total|whole|including|altogether|together|add up)\b/) && road) add({ parts: 3.5 });
  if (rel && is(/\b0\.7\b|\b0\.7 seconds\b/) && time) add({ subtract: 2.5 });
  if (brake && time && !road && !reaction) add({ stoptime: 1.5 });
  return out;
}
/** Subjects that share a word with the film but are not in it. */
const OTHER = /\bforce (?:needed|required|does)\b|\bcolou?rs?\b|রঙ|\brong\b|\bshoes?\b|\bengine\b|ইঞ্জিন|\blight\b|আলো|\bsound\b|\bprobability\b|\bprice\b|\bcosts?\b|\bbrand\b|\bfuel\b|\bmovie\b|\bvideo\b|ভিডিও|\bname\b|\bmusic\b|\bcheese\b|\bcats?\b|\b(?:air|aero)?planes?\b|\btrains?\b|\bboats?\b|\bships?\b|\bbi(?:kes?|cycles?)\b|বিমান|ট্রেন|জাহাজ/;
/** Every explanation with its points: the ideas, the word search and what is on the screen. */
function match(k: Knowledge, question: string, scene: string, last: Quantity | null, named: Quantity[] = []): { note: Note; points: number } | null {
  const s = plain(question), about = ideas(s), found = new Map(findNote(k, question, scene).map((x) => [x.note.id, x]));
  const main = k.scenes[scene]?.note, words = wordsOf(question).length;
  const all = k.notes.map((note) => {
    const search = found.get(note.id), idea = about[note.id] ?? 0;
    let points = idea + (search ? 2 * search.covers + 3 * search.near : 0);
    if (points <= 0) return { note, points: 0 };
    if (note.scenes.includes(scene)) points += 0.75;
    if (note.id === main) points += 0.5;
    if (named.some((q) => WHY_AFTER[q] === note.id)) points += 2.5;
    // After a change, a short "why" is about the change.
    if (last && note.id === WHY_AFTER[last] && words < 6) points += 2;
    return { note, points };
  }).sort((a, b) => b.points - a.points);
  return all[0] && all[0].points >= 3 ? all[0] : null;
}

/* ---- The answer ---- */
const WHY_AFTER: Record<Quantity, string> = { speed: "square", distance: "room", reaction: "driver", deceleration: "brakes", decision: "earlier" };
const NAMES: Record<Quantity, T> = { speed: t("the speed", "বেগ"), distance: t("the road", "রাস্তা"), reaction: t("the reaction time", "প্রতিক্রিয়ার সময়"), deceleration: t("the brakes", "ব্রেক"), decision: t("the moment of the decision", "সিদ্ধান্তের মুহূর্ত") };
const LOOK: Record<Quantity, T> = {
  speed: t("Watch two parts of the road: reacting and braking. They do not grow by the same amount.", "রাস্তার দুটো অংশ দেখো: প্রতিক্রিয়া আর ব্রেক। দুটো সমানভাবে বাড়ে না।"),
  distance: t("The wall moves. The car needs the same metres to stop as before. Only the room in front of the wall changes.", "দেয়ালটা সরে যায়। থামতে গাড়ির আগের সমান মিটারই লাগে। শুধু দেয়ালের আগের জায়গাটা বদলায়।"),
  reaction: t("Watch the part between the decision and the brakes. The braking part stays as it is.", "সিদ্ধান্ত আর ব্রেকের মাঝের অংশটা দেখো। ব্রেকের অংশ একই থাকে।"),
  deceleration: t("Watch the braking part. The part while reacting stays as it is.", "ব্রেকের অংশটা দেখো। প্রতিক্রিয়ার অংশ একই থাকে।"),
  decision: t("The whole stop moves along the road. Its length stays the same.", "পুরো থামাটা রাস্তা ধরে সরে যায়। তার দৈর্ঘ্য একই থাকে।"),
};
const MATHS: Record<string, { left: string; right: string; note: T }[]> = {
  brake: [
    { left: "time", right: "v / a", note: t("the seconds until the car stands", "গাড়ি থামা পর্যন্ত সময়") },
    { left: "average", right: "v / 2", note: t("the speed falls evenly to zero", "বেগ সমানভাবে শূন্যে নামে") },
    { left: "braking", right: "v**2 / (2 * a)", note: t("average speed times time: v is there twice", "গড় বেগ গুণ সময়: v দুবার আছে") },
  ],
  react: [{ left: "reacting", right: "v * t", note: t("t is the reaction time, at full speed", "t হলো প্রতিক্রিয়ার সময়, পুরো বেগে") }],
  room: [{ left: "room", right: "D - v * t - v**2 / (2 * a)", note: t("D is only in the first part, so it does not change how the car stops", "D শুধু প্রথম অংশে আছে, তাই থামার দৈর্ঘ্য বদলায় না") }],
};
const has = (s: string, re: RegExp) => re.test(s);

export function filmOf(film: string): Knowledge | null {
  return FILMS[film] ?? null;
}
export const sceneAt = (scenes: Timed[], at: number): Timed => scenes.find((s) => at >= s.start && at < s.end) ?? scenes[scenes.length - 1];

/**
 * Several sentences in one message: the one with the wish counts, otherwise the last question. The rest is what the student tells around it.
 * Two sentences with a wish: the first one that names a number.
 */
function focus(text: string): string {
  const all = text.split(/(?<=[?!।])\s+|(?<=[^\d\s]{2}\.)\s+/).map((x) => x.trim()).filter((x) => /[a-z\u0980-\u09ff]{2}/i.test(x));
  if (all.length < 2 || text.trim().split(/\s+/).length < 10) return text;
  const wishes = all.map((x) => { const s = plain(x), f = changesIn(s); return { x, f, asks: /\bif\b|\bmake\b|\bset\b|\bchange\b|\btry\b|\binstead\b|\blet'?s\b|\bwhat about\b|\brun\b|\bwant\b|\bkoro\b|করো|চাই/.test(s) || (fuller && /\bkore dekh|\brakho\b|করে দেখ|রাখো|\bincrease\b|\bkeep\b/.test(s)) }; }).filter(({ f, asks }) => asks && Object.keys(f.set).length);
  // "Set the brakes to 8. Now run it with 15 m/s." Two orders with their own numbers belong together.
  const sure = fuller ? wishes.filter(({ f }) => !f.took) : [];
  if (sure.length > 1 && !sure.some(({ x }) => /\?/.test(x))) return sure.map(({ x }) => x.replace(/[.!।]+$/, "")).join(", ");
  if (wishes.length) return (wishes.find(({ f }) => !f.took) ?? wishes[0]).x;
  const asked = all.filter((x) => /\?\W*$/.test(x) && wordsOf(x).length > 0);
  return asked.length ? asked.join(" ") : text;
}

/** Off unless NEXT_PUBLIC_PHI_MEMORY=1 at build time. The tests ask for each version by name. */
const MEMORY = process.env.NEXT_PUBLIC_PHI_MEMORY === "1";
export function askFilm(whole: string, { memory = MEMORY, act = false, ...on }: Parameters<typeof answerFilm>[1] & { memory?: boolean; act?: boolean }): FilmAnswer {
  if (!memory) return ask(whole, on);
  const m = memoryOf(on.talk, on.experiment, on.at);
  // "Faster than 8 m/s each second", when it is 8: the 8 is what the student compares with, not an amount.
  const text = digits(whole).replace(/\s+than (\d+(?:\.\d+)?)(?! ?km| ?%| ?times| ?mph)(?: ?(?:m\/s²|m\/s\^2|m\/s\/s|m\/s|metres?|meters?|m|seconds?|s)(?![a-z\/²^]))?/gi, (all, n: string) => (MOVING.some((q) => Math.abs(m.current[q] - Number(n)) < 1e-6) ? "" : all)).replace(/আরেকটু/g, "আরও একটু").replace(/\bslow(?:s|ed|ing)? down (?:faster|quicker|harder)\b/gi, "brakes harder").replace(/\b(brak(?:es?|ing)(?: \w+){0,2}?) (?:slower|more slowly)\b/gi, "$1 weaker").replace(/(ব্রেক\S*(?: \S+)?) ধীর(?![\u0980-\u09ff])/g, "$1 দুর্বল").replace(/(?:মন্দন|ত্বরণ)(?:টা|ের|টাকে)?(?![\u0980-\u09ff])/g, "ব্রেক").replace(/\b(\d+(?:\.\d+)?) (?:extra|more|additional) (?:metres|meters|m)\b(?=[^a-z]*$)(?! of)/i, "the road $1 metres longer"), original = read(filmSetup(on.at, m.changed)), trail = follow(m.trail, original, m.current), raw = text.toLowerCase().replace(/[’‘`]/g, "'"), s = plain(widen(text));
  const seen: Seen = { original, current: m.current, trail, last: m.last, changed: m.changed, pending: m.pending, between: m.between, subject: m.subject ?? OF_NOTE[m.concept ?? ""] ?? null, together: m.together ?? [] };
  const tongue = (lang: FilmLang): FilmLang => on.talk?.lang ?? (hasBengali(whole) || /(?<![a-z])(?:kor(?:o|e|le|ben|io|bo|te)|dao|jao|niye|rakho|hobe|hole|ager|amar|ami|tumi|dekhao|thambe?|moto|eta|ota|koto|keno|chai|cholo|shudhu|barao|komao|bariye|komiye|dhoro|thak|thik)(?![a-z])/i.test(whole) ? "bn" : lang);
  const named = kindsIn(s), keep = (a: FilmAnswer, more: Partial<Kept> = {}): FilmAnswer => {
    const moved = a.propose?.do === "compare" ? (Object.keys(a.propose.set) as Quantity[]) : null, kept: Kept = { ...(a.talk.kept ?? { steps: m.steps, guess: m.guess, did: a.kind, jokes: m.jokes }), trail, together: moved ?? (a.propose?.do === "reset" || a.propose?.do === "undo" ? [] : m.together), subject: moved?.length === 1 ? moved[0] : named.length === 1 ? named[0] : m.subject ?? null, pending: a.propose || a.kind !== "explain" ? null : m.pending ?? null, ...more };
    return { ...a, talk: { ...a.talk, kept } };
  };
  const plainly = (part: Partial<FilmAnswer> & Pick<FilmAnswer, "kind" | "says">, more: Partial<Kept> = {}): FilmAnswer => { const a = aside(whole, on, m, "yes"); return keep({ ...a, lang: tongue(a.lang), choose: undefined, ...part, talk: { ...a.talk, note: part.topic ?? a.talk.note, simple: false, kept: { ...a.talk.kept!, did: part.kind } } }, more); };
  const values = (set: Partial<Record<Quantity, { value: number }>>) => (Object.keys(set) as Quantity[]).map((q) => t(`${NAMES[q].en} at ${amountOf(q, set[q]!.value)}`, `${NAMES[q].bn} ${amountOf(q, set[q]!.value)}`));
  const join = (l: T[]): T => t(l.map((x) => x.en).join(", "), l.map((x) => x.bn).join(", "));
  /** "Do not change anything, just explain the 14 m": nothing moves, and the rest is answered. */
  const leaveIt = (): FilmAnswer => {
    const rest = clausesOf(text).filter((c) => moodOf(c.raw, c.s) !== "leave" && c.s.split(" ").length > 2).map((c) => c.raw).join(", "), b = rest ? askKept(rest, whole, on) : null;
    return b?.kind === "explain" && !b.propose ? keep({ ...b, verdict: undefined }) : plainly({ kind: "unknown", says: [t("All right, I change nothing. Everything on the screen stays as it is.", "ঠিক আছে, কিছু বদলাচ্ছি না। স্ক্রিনে সব যেমন আছে তেমনই থাকল।")] });
  };
  /** "20 m/s, 0.7 s, why 14 m?" repeats what is there already. The question in it is what counts. */
  const repeated = (): FilmAnswer | null => {
    const part = clausesOf(text).filter((c) => /\bwhy\b|\bwhere\b|\bhow\b|\bunderstand\b|\bdifference\b/.test(c.s) || /[?]/.test(c.raw)).map((c) => c.raw), all = ask(whole, on);
    for (const x of part) { const b = askKept(x, whole, on); if (b.kind === "explain" && !b.propose && b.topic) return keep(b); }
    return all.kind === "explain" && !all.propose && all.topic ? keep({ ...all, verdict: undefined }) : null;
  };
  /** A question about a change: the engine calculates it on a copy. The drive on the screen stays. */
  const onCopy = (set: Partial<Record<Quantity, { value: number }>>, first: T[] = []): FilmAnswer => {
    if ((Object.keys(set) as Quantity[]).every((q) => Math.abs(m.current[q] - set[q]!.value) < 1e-6) && (/\d/.test(text) || /\bwhy\b/.test(s))) { const b = repeated(); if (b) return b; }
    const c = check({ do: "compare", set }, { at: on.at, length: 1e9, now: on.experiment }), last = (Object.keys(set) as Quantity[]).pop()!;
    if (!c.ok) return Object.entries(set).every(([q, v]) => Math.abs(m.current[q as Quantity] - v!.value) < 1e-6) ? plainly({ kind: "explain", tells: "outcome", predict: set, says: outcomeOf(m) }, { pending: null }) : plainly({ kind: "unknown", predict: set, says: [c.why] });
    if (c.action.do !== "compare") return plainly({ kind: "unknown", says: [] });
    const [then, now] = [sideOf(c.action.other), sideOf(m.setup)], n = (x: number) => String(Number(x.toFixed(1)));
    return plainly({ kind: "explain", tells: "predict", predict: set, topic: WHY_AFTER[last], choose: [{ label: t("Run it", "চালাও"), text: "yes, run it" }, { label: t("Why?", "কেন?"), text: "why?" }], says: [
      ...first,
      t(`I calculate that on a copy, with ${join(values(set)).en}: the car ${ends(then).en}.`, `একটা কপিতে হিসাব করলাম, ${join(values(set)).bn}: গাড়ি ${ends(then).bn}।`),
      t(`Reacting takes ${n(then.react)} m and braking ${n(then.brake)} m. On your screen it is ${n(now.react)} m and ${n(now.brake)} m.`, `প্রতিক্রিয়ায় লাগে ${n(then.react)} m, ব্রেকে ${n(then.brake)} m। তোমার স্ক্রিনে এখন ${n(now.react)} m আর ${n(now.brake)} m।`),
      ...("speed" in set && !m.changed.includes("speed") && !m.changed.includes("decision") ? [t("In that run the driver decides at the start.", "ওই চালানোতে চালক শুরুতেই সিদ্ধান্ত নেয়।")] : []),
      t("Your experiment stays as it is. Shall I run this one?", "তোমার পরীক্ষা যেমন ছিল তেমনই আছে। এটা চালাব?"),
    ] }, { pending: { set }, subject: last, ...(/\bi (?:think|guess|bet|predict|suppose|believe)\b|(?<![a-z])mone ho(?:y|cche)(?![a-z])|মনে হ(?:য়|চ্ছে)/.test(raw) ? { guess: whole.slice(0, 200) } : {}) });
  };
  /** An order. Only now the experiment changes, and only in what was named. */
  const run = (set: Partial<Record<Quantity, { value: number }>>, restored = false): FilmAnswer => {
    const left = (Object.keys(set) as Quantity[]).filter((q) => Math.abs(m.current[q] - set[q]!.value) > 1e-6);
    if (!left.length && (/\b(?:hit|stop|crash|happens?|show me|run|if)\b/.test(s) || /দেখাও/.test(raw))) return plainly({ kind: "explain", tells: "outcome", says: outcomeOf(m) });
    if (!left.length) return plainly({ kind: "explain", tells: "value", says: (Object.keys(set) as Quantity[]).map((q) => valueOf({ ...m, original }, q)) });
    const next = Object.fromEntries(left.map((q) => [q, set[q]!])) as typeof set, home = m.experiment && MOVING.every((q) => Math.abs((next[q]?.value ?? m.current[q]) - original[q]) < 1e-6) && !m.changed.includes("decision");
    const a = ask(orderOf(Object.fromEntries(left.map((q) => [q, next[q]!.value]))), { ...on, heard: whole }), others = m.changed.filter((q) => !(q in next));
    const says = home ? [t("With that, the drive of the film is back.", "এতে ফিল্মের গাড়িটাই ফিরে এল।")] : restored ? [t(`${up(join(values(next)).en)} again. ${others.length ? `I keep the rest: ${join(others.map((q) => t(`${NAMES[q].en} at ${amountOf(q, m.current[q])}`, ""))).en}.` : "Nothing else changes."}`, `আবার ${join(values(next)).bn}। ${others.length ? `বাকিটা রেখে দিলাম: ${join(others.map((q) => t("", `${NAMES[q].bn} ${amountOf(q, m.current[q])}`))).bn}।` : "আর কিছু বদলায়নি।"}`)] : a.says;
    return keep({ ...a, lang: tongue(a.lang), kind: home ? "do" : "change", verdict: undefined, says: a.says.length || home || restored ? says : left.map((q) => LOOK[q]), propose: home ? { do: "reset" } : { do: "compare", set: next }, talk: { ...a.talk, last: left[left.length - 1], kept: { steps: home ? [] : [...m.steps, next].slice(-8), guess: m.guess, did: home ? "do" : "change", jokes: m.jokes } } }, { pending: null });
  };
  const r = act ? null : readIntent(raw, s, clausesOf(text), (part, about, order) => readWish(widen(order && !/^\W*set\b/i.test(part) ? `set ${part}` : part), plain, { ...m, last: about }, order ? `set ${part.replace(/\?/g, "")}` : `${part}?`, about), seen);
  if (r) switch (r.intent) {
    case "commit": return run(m.pending!.set);
    case "cancel": return plainly({ kind: "unknown", says: [t("All right. I ran nothing, and your experiment is as it was.", "ঠিক আছে। কিছুই চালাইনি, তোমার পরীক্ষা যেমন ছিল তেমনই আছে।")] });
    case "leave": return leaveIt();
    case "keep": return plainly({ kind: "explain", tells: "value", says: r.steps.map((x) => valueOf({ ...m, original }, x.parameter)) });
    case "howmuch": return keep(ask(`change the ${r.parameter === "deceleration" ? "brakes" : r.parameter === "distance" ? "road" : r.parameter}`, { ...on, heard: whole }));
    case "absent": return plainly({ kind: "unknown", says: [t("The mass is not part of this experiment, so I changed nothing. Here you can change the speed, the road, the brakes and the reaction.", "এই পরীক্ষায় ভর নেই, তাই কিছু বদলাইনি। এখানে বেগ, রাস্তা, ব্রেক আর প্রতিক্রিয়ার সময় বদলাতে পারো।")] });
    case "clash": return plainly({ kind: "choose", says: [t(`I measure ${NAMES[r.parameter].en} in ${UNITS[r.parameter]}, so ${r.unit === "mss" ? "m/s²" : r.unit} does not fit. I changed nothing. Which value do you mean?`, `${NAMES[r.parameter].bn} মাপি ${UNITS[r.parameter]} দিয়ে, তাই ${r.unit === "mss" ? "m/s²" : r.unit} মেলে না। কিছু বদলাইনি। কোন মানটা চাও?`)] }, { subject: r.parameter });
    case "ask": return plainly({ kind: "choose", says: [t(`Do you mean ${r.between.map((q) => NAMES[q].en).join(" or ")}?`, `কোনটার কথা বলছ, ${r.between.map((q) => NAMES[q].bn).join(" না ")}?`)], choose: r.between.map((q) => ({ label: NAMES[q], text: `the ${q === "deceleration" ? "brakes" : q === "distance" ? "road" : q}` })) }, { between: r.between, pending: { set: {}, how: JSON.parse(r.change) } });
    default: return r.execute ? run(setOf(r.steps), r.steps.every((x) => x.operation === "restore")) : onCopy(setOf(r.steps));
  }
  // "Why did the braking distance change?" asks about the last change, not about the brakes.
  const cause = m.last && m.last !== "distance" && /\bwhy\b.*\broad\b.*\b(?:change\w*|longer|more|increase\w*|bigger|grow\w*|further|less|shorter|double)\b/.test(s) && kindsIn(s).every((q) => q === "distance") && s.split(" ").length < 12;
  if (cause) return keep(askKept("why did that happen", whole, { ...on, talk: on.talk && { ...on.talk, note: WHY_AFTER[m.last!] } }));
  // Everything else goes the old way. But whatever it proposes, only an order may change the experiment.
  // "Do not touch the speed, make the brakes weaker": only the second half is an order.
  const parts = clausesOf(text), moods = parts.map((c) => moodOf(c.raw, c.s)), half = !act && moods.includes("leave") && moods.includes("act") ? parts.filter((_, i) => moods[i] === "act").map((c) => c.raw).join(", ") : null;
  const a = askKept(half ?? text, whole, on), mood = act || half ? "act" : moodOf(raw, s);
  if (mood === "leave" && a.propose && ["compare", "undo", "reset"].includes(a.propose.do)) return leaveIt();
  if (a.propose?.do !== "compare" || mood === "act") return keep(a);
  const c = check(a.propose, { at: on.at, length: 1e9, now: on.experiment });
  // The student only repeats the values that are there already ("20 m/s, 0.7 s, why 14 m?"): the question is what counts.
  const same = Object.entries(a.propose.set).every(([q, v]) => "value" in v! && Math.abs(m.current[q as Quantity] - v.value) < 1e-6);
  if (!c.ok && same) { const b = repeated(); if (b) return b; }
  if (!c.ok || c.action.do !== "compare") return same ? plainly({ kind: "explain", tells: "outcome", says: outcomeOf(m) }) : plainly({ kind: "unknown", predict: Object.fromEntries((Object.entries(a.propose.set) as [Quantity, Change][]).map(([q, v]) => [q, { value: "value" in v ? v.value : "times" in v ? m.original[q] * v.times : m.current[q] + v.add }])), says: c.ok ? [] : [c.why] });
  const now = read(c.action.other), set = Object.fromEntries(Object.keys(a.propose.set).map((q) => [q, { value: now[q as Quantity] }])) as Partial<Record<Quantity, { value: number }>>;
  if (mood === "predict") return onCopy(set, a.says.filter((x) => /named no number/.test(x.en)));
  return plainly({ kind: "choose", says: [t(`I changed nothing yet. Shall I try ${join(values(set)).en}?`, `এখনো কিছু বদলাইনি। ${join(values(set)).bn} দিয়ে চালাব?`)], choose: [{ label: t("Run it", "চালাও"), text: "yes, run it" }, { label: t("No, leave it", "না, থাক"), text: "no, leave it" }] }, { pending: { set } });
}
const up = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const UNITS: Record<Quantity, string> = { speed: "m/s, km/h", distance: "m", deceleration: "m/s²", reaction: "s", decision: "s" };
const amountOf = (q: Quantity, x: number) => (q === "speed" ? `${Number(x.toFixed(1))} m/s (${Number((x * 3.6).toFixed(1))} km/h)` : `${Number(x.toFixed(2))} ${LIMITS[q].unit}`);
/** The parts of a message that can each hold one order. A part without an amount belongs to the next one: "put the speed and the road back". */
function clausesOf(text: string): { raw: string; s: string }[] {
  const parts = text.replace(/,?\s+(?:let'?s\s+)?say,?\s+(?=[\d a-z]*\d)/i, " ").split(/(?<=[?!।;])\s*|(?<=[^\d\s]\.|\d\.)\s+|\n|,(?!\d)|\s(?:and then|and|but|then|while|kintu|ebong|tarpor|ar|কিন্তু|এবং|আর|তারপর|তবে)\s/i).map((x) => x.trim()).filter((x) => /[a-z0-9\u0980-\u09ff]/i.test(x)), out: { raw: string; s: string }[] = [];
  let open = "";
  parts.forEach((x, i) => {
    const raw = `${open}${x}`, s = plain(widen(raw));
    if (i + 1 < parts.length && kindsIn(s).length && !/\d|\b(?:double|triple|half|change|back|same|keep|not|restore|undo|reset|original|before|why|how)\b|আগের|ফির|(?<![\u0980-\u09ff])না(?![\u0980-\u09ff])|(?<![a-z])(?:ager|fire|phire|na)(?![a-z])/.test(`${s} ${raw.toLowerCase()}`) && !/[?!।]$/.test(x)) open = `${raw} and `; else { out.push({ raw: raw.toLowerCase().replace(/[’‘`]/g, "'"), s }); open = ""; }
  });
  return out;
}
/** The reader of 26 December. `whole` has its numbers in digits, `heard` are the student's own words. */
function askKept(whole: string, heard: string, on: Parameters<typeof answerFilm>[1]): FilmAnswer {
  const m = memoryOf(on.talk, on.experiment, on.at), small = chatOf(whole), next = followOf(whole, m.did, Boolean(m.experiment));
  // "Yes" and "more" can mean two things here, so Phi asks. Small talk changes nothing on the screen.
  if ((next && "ask" in next) || (small && !next && !["hard", "challenge"].includes(small))) return aside(whole, on, m, next && "ask" in next ? next.ask : small!);
  // "Put the brakes back" when nobody changed the brakes: say how they are.
  const same = (q: Quantity) => Math.abs(m.current[q] - m.original[q]) < 1e-6;
  const wide = next && "restore" in next && same(next.restore) ? `what is the ${next.restore === "deceleration" ? "brake" : next.restore === "distance" ? "road" : next.restore} now` : next && "say" in next ? next.say : small === "hard" ? "explain it simpler" : complete(widen(whole), m), it = /^\W*(?:(?:ok|okay|and|now|then|please|so|can you|could you|let'?s) )*(?:make|set|change|put|try) (?:it|that|this)(?: to| at)? (\d+(?:\.\d+)?) ?[a-z/²]*\W*$/i.exec(whole), spokenOf = it && !m.last ? OF_NOTE[m.concept ?? ""] : undefined,
    wish: Wish | null = next && "restore" in next && same(next.restore) ? null : next && "restore" in next ? { [next.restore]: m.original[next.restore] } : next ? null : spokenOf ? { [spokenOf]: Number(it![1]) } : readWish(widen(whole), plain, m, whole, m.last ?? OF_NOTE[m.concept ?? ""]);
  fuller = true;
  try {
    const all = plain(wide), steer = next || small || (wish && Object.keys(wish).length) || wide === FIRST_STEP ? null : wish ? { tell: "outcome" as const } : steerOf(whole.toLowerCase(), all, kindOf(all), m);
    const first = wide === FIRST_STEP ? m.steps[0] : null, text = first ? "undo" : wish && Object.keys(wish).length ? orderOf(wish) : steer && "say" in steer ? steer.say : wide;
    let a = ask(text, { ...on, heard });
    // "20 m/s, 60 m, will it stop?" and "0.7 s extra" repeat what is on the screen. "5 seconds" is no speed. None of them is a wish.
    if (a.propose?.do === "compare" && !wish && /\d/.test(all) && !/\b(?:more|faster|slower|stronger|weaker)\b/.test(all)) {
      const moved = Object.entries(a.propose.set) as [Quantity, Change][], x = (c: Change) => ("add" in c ? Math.abs(c.add) : "value" in c ? c.value : NaN);
      if (moved.every(([q, c]) => ("add" in c && Math.abs(x(c) - m.current[q]) < 1e-6) || (q === "speed" && !("times" in c) && all.includes(`${x(c)} seconds`) && !all.includes(`${x(c)} m/s`)))) a = ask(moved.some(([, c]) => "add" in c) ? "does the car stop" : "can i change something", { ...on, heard });
    }
    const said = first ? null : focus(text), s = said && plain(said), set = a.propose?.do === "compare";
    const assumed = a.propose?.do === "compare" && Object.entries(a.propose.set).every(([q, c]) => "value" in c && Math.abs(c.value - m.current[q as Quantity]) < 1e-6);
    const answer = steer && "tell" in steer ? steer.tell === "needed" ? steer.of === "reaction" ? longest(m) : tell(NEED[steer.of], plain(NEED[steer.of]), [steer.of], m) : { tells: steer.tell, says: steer.tell === "outcome" ? outcomeOf(m) : [valueOf(m, steer.of)] } as Told : s && (!set || assumed) && !a.maths ? tell(said!, s, kindOf(s), m, assumed) : null, back = !assumed && m.experiment && a.propose?.do === "compare" && (Object.keys(m.current) as Quantity[]).every((q) => { const c = (a.propose as { set: Partial<Record<Quantity, Change>> }).set[q]; return Math.abs((c && "value" in c ? c.value : c ? NaN : m.current[q]) - m.original[q]) < 1e-6; });
    // Every number is on the screen already: the run is there, so its result is the answer.
    const shown = assumed && !answer && m.experiment ? { tells: "outcome" as const, says: outcomeOf(m) } : answer, told = shown && (a.kind !== "choose" || shown.tells === "outcome") ? shown : null;
    const b: FilmAnswer = first ? { ...a, kind: "change", says: Object.keys(first).map((q) => LOOK[q as Quantity]), propose: { do: "compare", set: first } }
      // "Speed back to 20": with that the drive of the film is there again.
      : back ? { ...a, kind: "do", says: wish ? [t("With that, the drive of the film is back.", "এতে ফিল্মের গাড়িটাই ফিরে এল।")] : a.says, propose: { do: "reset" } }
      : told ? { ...a, kind: "explain", verdict: undefined, intent: "other", tells: told.tells, says: [...told.says, ...(m.experiment || told.tells !== "outcome" ? [] : a.kind === "explain" && !a.verdict ? a.says.slice(0, 1) : [])], topic: m.experiment || a.kind !== "explain" || a.verdict ? null : a.topic, propose: undefined, source: undefined, talk: { ...a.talk, note: m.concept, simple: false } } : a;
    return { ...b, talk: { ...b.talk, kept: { steps: b.propose?.do === "compare" ? [...m.steps, b.propose.set].slice(-8) : b.propose?.do === "reset" ? [] : m.steps, guess: a.intent === "prediction" ? whole.slice(0, 200) : m.guess, did: b.kind, jokes: m.jokes } } };
  } finally {
    fuller = false;
  }
}
/** "Why 0.7?" and then "make it 0.2": the number belongs to what was explained last. */
const OF_NOTE: Record<string, Quantity> = { driver: "reaction", reaction: "reaction", seventenths: "reaction", fourteen: "reaction", brakes: "deceleration", slowing: "deceleration", square: "speed", kmh: "speed", room: "distance" };
const NEED = { speed: "what is the maximum speed to stop safely?", distance: "what is the minimum road needed to stop?", deceleration: "what is the minimum brake needed to stop?" };
/** The longest reaction with which the car still stops, everything else as it is on the screen. */
function longest(m: Memory): Told {
  const x = needed(m, "reaction");
  return { tells: "needed", says: [x === null ? t("Here no reaction is quick enough. The brakes alone need more road than there is.", "এখানে কোনো প্রতিক্রিয়াই যথেষ্ট দ্রুত নয়। শুধু ব্রেকেই যত রাস্তা লাগে, তত রাস্তা নেই।")
    : t(`With everything else as it is now, the driver may react for at most ${x} s. A shorter reaction is safe, a longer one is not.`, `বাকি সব এখনকার মতো থাকলে চালক প্রতিক্রিয়ায় সর্বোচ্চ ${x} s নিতে পারে। এর কম হলে নিরাপদ, বেশি হলে নয়।`)] };
}
/** An answer that leaves the film and the experiment as they are. */
function aside(whole: string, on: Parameters<typeof answerFilm>[1], m: Memory, what: ChatId | "yes" | "more"): FilmAnswer {
  const bn = hasBengali(whole) || (!/^[\W]*(?:yes|yeah|yep|ok|okay|no|hi|hello|hey|more|thanks?|again|sure)\b/i.test(whole) && romanised(whole).is), lang: FilmLang = on.talk?.lang ?? (bn ? "bn" : on.lang ?? "en");
  const turn = m.jokes ?? 0, asks = what === "yes" || what === "more", said = asks ? null : chat(what, turn);
  const options: { label: T; text: string }[] = asks ? [{ label: t("Say it more simply", "আরও সহজ করে বলো"), text: "explain it simpler" }, { label: t("Show the mathematics", "হিসাবটা দেখাও"), text: "show me the maths" }, { label: t("Change the speed", "বেগ বদলাও"), text: "what if I double the speed" }]
    : [{ label: t("Double the speed", "বেগ দ্বিগুণ করো"), text: "what if I double the speed" }, { label: t("Make the road wet", "রাস্তা ভেজাও"), text: "what if the road is wet" }, { label: t("Give me a challenge", "একটা চ্যালেঞ্জ দাও"), text: "give me a challenge" }];
  return {
    lang, topic: null, from: "written", kind: asks ? "choose" : "unknown", chat: said?.id,
    says: asks ? [t("Which of these do you want?", "এর কোনটা চাও?")] : what === "impossible" || what === "bored" || what === "surprise" ? [t("Then let's break something. What happens to this car at twice the speed?", "তাহলে একটা কিছু উল্টেপাল্টে দেখি। দ্বিগুণ বেগে এই গাড়ির কী হবে?")] : said!.say,
    choose: said && ["bye", "no", "ok"].includes(said.id) ? undefined : options,
    talk: { ...NEW_FILM_TALK, ...on.talk, open: null, kept: { steps: m.steps, guess: m.guess, did: asks ? "choose" : m.did, jokes: what === "joke" ? turn + 1 : turn } },
  };
}
function ask(whole: string, on: Parameters<typeof answerFilm>[1]): FilmAnswer {
  const text = focus(whole), a = answerFilm(text, on);
  // What stands around the question may still name the subject. It never starts a change.
  if (text === whole || a.kind !== "unknown") return a;
  const b = answerFilm(whole, on);
  return b.kind === "explain" && !b.propose ? b : a;
}
function answerFilm(text: string, { film, at, scenes, lang = "en", talk: before, experiment, heard = text }: { heard?: string;  film: string; at: number; scenes: Timed[]; lang?: FilmLang; talk?: FilmTalk | null; experiment?: Experiment | null }): FilmAnswer {
  const k = FILMS[film];
  const talk: FilmTalk = { ...NEW_FILM_TALK, ...before };
  // The page knows what is on the screen. A change that it refused was never made.
  if (experiment !== undefined) talk.changed = experiment ? [...experiment.changed] : [];
  // After "undo" the last change may be gone.
  if (experiment !== undefined && talk.last && !talk.changed.includes(talk.last)) {
    talk.last = talk.changed[talk.changed.length - 1] ?? null;
    talk.note = talk.last && WHY_AFTER[talk.last];
  }
  const scene = sceneAt(scenes, at);
  const s = plain(text.replace(/\b(?:thik|bhalo|valo) kore\b/gi, " "));
  const wants = has(s, /\bbengali\b/) ? "bn" : has(s, /\benglish\b/) ? "en" : null;
  // An asked language stays. Otherwise the answer follows the question.
  if (wants) talk.lang = wants;
  const spoken: FilmLang = talk.lang ?? (hasBengali(heard) || romanised(heard).is || w("ki hobe|hole|hoile|korle|keno|kano|hoy|kivabe|kibhabe|lagbe|holo|bujhi|dao|daw|jodi|gari|rasta").test(heard.toLowerCase()) || (fuller && w("ekhon|koto|koro|thambe?|thamlo|deyal|theke|eta|abar|amar|ami|ager").test(heard.toLowerCase())) ? "bn" : lang);
  const sceneOf = (id: string) => scenes.find((x) => x.id === id) ?? scene;
  const about = (id: string | null) => k.notes.find((n) => n.id === id) ?? null;
  const sourceOf = (note: Note) => {
    const from = scenes.find((x) => x.id === (note.scenes.includes(scene.id) ? scene.id : note.scenes[0])) ?? scene;
    return { title: k.title, scene: from.id, start: from.start, end: from.end };
  };
  const answer = (part: Partial<FilmAnswer> & Pick<FilmAnswer, "kind" | "says">, next: Partial<FilmTalk> = {}): FilmAnswer => ({ lang: spoken, topic: null, from: "written", ...part, talk: { ...talk, open: null, ...next } });
  /** The written explanations use the numbers of the film. Beside a changed drive that has to be said. */
  const filmNumbers = (x: T): T => (experiment && /\d/.test(x.en) ? t(`With the numbers of the film: ${x.en}`, `ফিল্মের সংখ্যা দিয়ে: ${x.bn}`) : x);
  const explain = (note: Note, { simple = false, propose, maths }: { simple?: boolean; propose?: Propose; maths?: FilmAnswer["maths"] } = {}) =>
    answer({ kind: "explain", says: [filmNumbers(simple ? note.simple : note.say), ...(note.ask && !simple ? [note.ask] : [])], topic: note.id, source: sourceOf(note), propose, maths }, { note: note.id, simple });
  const change = (wish: Partial<Record<Quantity, Change>>, took = false) => {
    // "Double it again" counts from the number on the screen. Every other "twice" counts from the film.
    const o = experiment?.other, now = o && { speed: o.road.v, distance: o.road.D, deceleration: o.road.a, reaction: o.reaction, decision: o.wait };
    const set = (took || has(s, /\bagain\b|\bonce more\b|\banother (?:double|half)\b/) || (fuller && has(s, /\b(?:double|triple|half|halve|quadruple) (?:it|that|this)\b|\b(?:eta|ota) (?:double|half|triple|ditto)|(?:এটা|ওটা)(?:কে)? (?:double|half|দ্বিগুণ|অর্ধেক)/))) && now ? Object.fromEntries(Object.entries(wish).map(([q, c]) => [q, "times" in c! ? { value: now[q as Quantity] * c.times } : c])) as typeof wish : wish;
    const all = Object.keys(set) as Quantity[];
    const last = all[all.length - 1];
    const note = about(WHY_AFTER[last]);
    const kept = talk.changed.filter((q) => !all.includes(q));
    const says = [...(took ? [t("You named no number, so I take one. You can say another.", "তুমি কোনো সংখ্যা বলোনি, তাই আমি একটা নিলাম। তুমি অন্যটা বলতে পারো।")] : []), ...all.map((q) => LOOK[q])];
    if (all.includes("speed") && !all.includes("decision") && !talk.changed.includes("speed") && !talk.changed.includes("decision")) says.push(BOTH_START);
    if (kept.length) says.push(t(`I keep what you changed before: ${kept.map((q) => NAMES[q].en).join(", ")}.`, `আগে যা বদলেছিলে, তা রেখে দিলাম: ${kept.map((q) => NAMES[q].bn).join(", ")}।`));
    return answer({ kind: "change", says, topic: note?.id ?? null, propose: { do: "compare", set }, source: note ? sourceOf(note) : undefined }, { note: note?.id ?? talk.note, last, changed: [...kept, ...all], simple: false });
  };
  /** Short sentences that only make sense after what came before. `raw` still holds "first" and "other", which the vocabulary drops. */
  const refersTo = (said: string): FilmAnswer | null => {
    const raw = said.toLowerCase().normalize("NFC").replace(/[’‘`]/g, "'").replace(/য়/g, "য়").replace(/ড়/g, "ড়"), count = raw.trim().split(/\s+/).length;
    const o = experiment?.other, now: Record<Quantity, number> | null = o ? { speed: o.road.v, distance: o.road.D, deceleration: o.road.a, reaction: o.reaction, decision: o.wait } : null;
    if (count > 12) return null;
    if (!sets && has(raw, /\b(?:back|return|restore|go)\b.{0,14}\b(?:first|original|beginning|start|normal|very first)\b|\b(?:put|set|change) (?:everything|all(?: of it)?) back\b|\bremove (?:all|every)\b|(?:প্রথম|শুরু|আসল)\S*(?: \S+){0,2} (?:ফিরে|ফিরি|ফেরত)|\b(?:prothom|shuru|suru|original)\S*(?: \S+){0,2} (?:fire|firiye|ferot|back)\b/)) return experiment
      ? answer({ kind: "do", says: [t("Back to the drive of the film, before all your changes.", "ফিল্মের গাড়িতে ফিরে এলাম, তোমার সব বদলের আগের অবস্থায়।")], propose: { do: "reset" } }, { changed: [], last: null })
      : answer({ kind: "do", says: [t("Nothing is changed yet. This is the drive of the film.", "এখনো কিছু বদলাওনি। এটাই ফিল্মের গাড়ি।")] });
    if (!sets && count < 6 && has(raw, /\b(?:put|change|set|turn) (?:it|that) back\b/) && experiment) return answer({ kind: "do", says: [t("One step back. Everything else stays as you set it.", "এক ধাপ পিছিয়ে গেলাম। বাকি সব তোমার ঠিক করা মতোই থাকল।")], topic: talk.note, propose: { do: "undo" } });
    if (experiment && has(raw, /\bwhat (?:have|did|has) (?:we|i|you) (?:changed?|do|done)\b|\bwhat (?:is|has been|was) changed\b|\bki ki (?:change|bodl)|কী কী (?:বদল|পরিবর্তন)|কি কি (?:বদল|পরিবর্তন)/)) return answer({ kind: "do", says: [againstFilm(experiment)], topic: talk.note, propose: { do: "compare_original" } });
    if (has(raw, /\b(?:can|may|let|could|shall) (?:i|me)\b.{0,12}\b(?:explain|teach|tell)\b.{0,10}\byou\b|\btoma(?:ke|y) (?:bujha|shikha|bola)|তোমা(?:কে|য়) (?:বোঝা|বুঝি|শেখা)/)) return answer({
      kind: "do", says: [experiment
        ? t("Yes, please. Write in one sentence why the two drives differ. I say yes or no only to what I can calculate.", "হ্যাঁ, বলো। এক বাক্যে লেখো, দুটো গাড়ি আলাদা কেন। যা হিসাব করতে পারি, শুধু তাতেই হ্যাঁ বা না বলব।")
        : t("Yes, please. Change one number first, so that we have two drives. Then write in one sentence why they differ.", "হ্যাঁ, বলো। আগে একটা সংখ্যা বদলাও, যাতে দুটো গাড়ি থাকে। তারপর এক বাক্যে লেখো, তারা আলাদা কেন।")],
    });
    if (has(raw, /\bwhy\b.{0,12}\bmy (?:answer|choice|guess|prediction)\b|\bwhat(?:'s| is) wrong with my (?:answer|choice|guess)\b|আমার (?:উত্তর|অনুমান)\S* .{0,12}(?:ভুল|কেন)|\bamar (?:answer|uttor|guess)\S* .{0,12}(?:vul|bhul|wrong|keno)\b/)) return { ...explain(again), says: [t("I do not see here which answer you mean. This is the idea behind it. Compare it with your answer:", "তুমি কোন উত্তরটার কথা বলছ, তা এখানে দেখতে পাই না। এর পেছনের ধারণাটা এই। তোমার উত্তরের সাথে মেলাও:"), again.say] };
    if (!sets && has(raw, /\b(?:without|no|skip the|not? with) (?:the |any )?(?:equations?|formulas?|maths?|numbers|symbols)\b|(?:সমীকরণ|সূত্র|অঙ্ক|গণিত) ছাড়া|\b(?:equation|formula|math|onko|sutro|shutro|somikoron) (?:chara|chhara|charai|bad diye)\b/)) return explain(again, { simple: true });
    if (count < 9 && !/\d/.test(raw) && has(raw, /\b(?:explain|repeat|describe|clarify|what was|understand)\b.{0,16}\b(?:previous|last|earlier|before)\b|(?:আগেরটা|আগের (?:ধাপ|কথা|অংশ)\S*|শেষেরটা) .{0,10}(?:বোঝা|বুঝি|ব্যাখ্যা|বলো)|\bager(?: ?ta| step| dhap| kotha)? .{0,8}(?:bujha|bujhi|bolo|explain)/)) return explain(again);
    if (!sets && count < 9 && has(raw, /\b(?:the )?other (?:one|car)\b|^\W*(?:আর )?অন্যটা|^\W*(?:ar )?on(?:n)?o ?ta/)) return answer({
      kind: "choose", says: [t("Which one do you mean?", "কোনটার কথা বলছ?")],
      choose: [...(experiment ? [{ label: t("the car of the film", "ফিল্মের গাড়ি"), text: "compare this with the original" }] : []), ...(["speed", "deceleration", "reaction", "distance"] as const).filter((q) => q !== talk.last).slice(0, 3).map((q) => ({ label: NAMES[q], text: `change ${NAMES[q].en}` }))],
    });
    const last = talk.last;
    if (!last || !now) return null;
    // "Now the same with the brakes": the factor of the last change, for another quantity.
    const q2 = kindOf(s)[0], factor = last === "decision" ? null : now[last] / film0[last];
    if (count < 10 && factor && q2 && q2 !== last && q2 !== "decision" && !sets && !has(s, /\b(?:weaker|stronger|less|more|better|worse|longer|shorter|faster|slower)\b/) && has(raw, /\b(?:do |try )?(?:the )?same\b.{0,8}\b(?:with|for|to)\b|একই .{0,16}(?:করো|কর)|\beki .{0,16}koro\b/)) return change({ [q2]: { times: factor } });
    if (count < 8 && q2 && !sets && has(raw, /\bsame\b.{0,8}\b(?:with|but)\b/)) { const a = amount(s, q2); if (a) return change({ [q2]: a.change }, a.took); }
    if (count < 7 && factor && !sets && has(raw, /\b(?:other|opposite) way(?: a?round)?\b|\bthe opposite\b|\bthe reverse\b|উল্টো|\bulto\b/)) return change({ [last]: { times: 1 / factor } });
    // "More", "a bit less", "too much": one small step from the number on the screen.
    if (count < 6 && !(fuller && /\?/.test(raw)) && !kindOf(s).some((q) => q !== last && q !== "decision") && !/\d/.test(raw) && !found.loose && !has(raw, /\b(?:why|which|how|what is|tell|explain|know|about|detail\w*|example\w*|question\w*|time|one more|simpl\w*|slowly|clear\w*|koto\w*|bol\w*|bujh\w*|[sh]+ohoj\w*)\b|কেন|keno|কত|সহজ|বোঝ|বুঝ|বল/)) {
      const less = has(raw, /\b(?:less|lower|smaller|too (?:much|big|high|fast|strong|long)|reduce it|kom|komao|onek beshi)\b|কম|অনেক বেশি/), more = has(raw, /\b(?:more|higher|bigger|too (?:little|small|low|slow|weak|short)|increase it|beshi|aro|barao)\b|বেশি|আরও|আরো|বাড়াও/);
      if ((less || more) && last !== "decision" && now[last] > 0) return change({ [last]: { times: less ? 0.8 : 1.25 } }, true);
    }
    // "What about 25?" goes on with the quantity that was changed last.
    const only = /^\W*(?:(?:and|or|now|ok|okay|then|what|how|about|if|it|is|was|were|to|at|make|try|with|ar|আর|যদি|jodi|hole|হলে)\W+)*(\d+(?:\.\d+)?)\W*(?:হলে|hole|dile|দিলে|instead|now|then)?\W*$/.exec(raw.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6)));
    if (only && last !== "decision" && !((fuller || /[\u0980-\u09ff]/.test(text)) && kindOf(s).length)) return change({ [last]: { value: Number(only[1]) } });
    return null;
  };
  const which = (c: Change) => answer({
    kind: "choose", says: [t("Which value do you mean?", "কোন মানটার কথা বলছ?")],
    choose: (["speed", "distance", "deceleration", "reaction"] as const).map((q) => ({ label: NAMES[q], text: NAMES[q].en })),
  }, { open: c });

  const howMuch = (q: Quantity) => answer({ kind: "choose", says: [t("Yes. How much?", "হ্যাঁ। কতটা?")], choose: ([["twice", "double"], ["half", "half"]] as const).map(([en, say]) => ({ label: t(`${en}: ${NAMES[q].en}`, `${say === "half" ? "অর্ধেক" : "দ্বিগুণ"}: ${NAMES[q].bn}`), text: `what if ${say} ${NAMES[q].en}` })) });
  const found = changesIn(s);
  // A number that is only mentioned is no wish. "How does X affect Y?" and "..., right?" ask for an explanation.
  const asksIf = has(text.toLowerCase(), /\bbut with\b|\d ?(?:m\/s|km\/h|m|s|sec|meter|second)?\s+(?:hoy|hoi|kore|dile)\b/) || has(s, /\bif\b|\bsuppose\b|\bmake\b|\bset\b|\bchange (?!in\b)|\bincrease (?:the|speed|it|by)\b|\breduce\b|\bdecrease\b|\braise\b|\btry\b|\bshow me\b|\binstead\b|\bwhat about\b|\bhow about\b|\bwhat happens?\b|\blet'?s\b|\bhow (?:much|far) (?:\S+ ){0,3}(?:would|will)\b|\bnew\b|দাও|\bdao\b|\bkoro\b|\bdiye dekh/);
  // "Is the braking always the same, or does it change?"
  const constant = fuller && /\?/.test(text) && has(s, /\bconstant\b|\balways\b|সব ?সময়? (?:একই|same)|\bshob ?(?:somoy|shomoy)\b/) && has(s, /\bbrake\b|\bdeceleration\b|\bslowdown\b|\bmss\b/) && !has(s, /\bif\b/);
  const nowDone = fuller && has(s, /(?:\bnow\b|এখন|\bekhon\b).{0,24}\b(?:increase|less)\b.{0,14}\d/);
  const claims = has(s, /\b(?:right|correct|true|is it like)$|\bcorrect\b.*(?:কি|কী|ki)?$|\bdoes that mean\b|\bthat means\b|\bmust be\b|\bis it (?:always|like|true)\b|\bi think\b|\bdoes the fact\b|মনে হ|\bmone hoy\b|বুঝতে পার/);
  const relates = has(s, /\baffect\b|\brelation\b|\brepresent\b|\bactually enough\b/) || has(s, /^(?:how|why|what) (?:does|do|is|are|did|can)\b/) && !has(s, /\bif\b(?!.*\bis so\b)/);
  const film0: Record<Quantity, number> = { speed: 20, distance: 60, deceleration: 8, reaction: 0.7, decision: 1.75 };
  for (const q of Object.keys(found.set) as Quantity[]) { const c = found.set[q]!; if ("value" in c && Math.abs(c.value - film0[q]) < 1e-9 && !talk.changed.includes(q)) delete found.set[q]; }
  // "If I change the braking to 10, how does that affect the end?" The wish names its number, so it counts.
  // A sentence without a question or a request stays a statement. It never changes the experiment.
  const requests = /\?/.test(text) || has(s, /\bwhat (?:if|happens)\b|\blet'?s say\b|\bshow me\b|\bcan you\b|\bplease\b|\bkoro\b|করো/);
  const plainWish = fuller && requests && !found.took && has(s, /\b(?:if|suppose) (?:i|we|you|the|it)\b.*\d|\bif\b.*\b(?:double|triple|half)\b|\blet'?s say\b|\bwhat if\b|\bif\b.{0,14}\b(?:speed|road|brake|reaction)\b.{0,16}\d/) && !has(s, /\bcorrect$|\bright$|\bi think\b|\bmone hoy\b|মনে হ|\balways\b|\btravels?\b|\bcovers?\b/);
  const wonders = fuller && found.took && (has(s, /\bdoes (?:it|this) mean\b|\b(?:would|do|should) i (?:need|have)\b/) || (/\?/.test(text) && !has(s, /\bif\b|\bmake\b|\bset\b|\bcan (?:you|we|i)\b|\bplease\b|\bwhat about\b|\bhow about\b|\bwhat happens\b|\btry\b/) && s.split(" ").length < 9));
  if (wonders) found.set = {};
  if (constant || (fuller && has(s, /\bwhat does\b.*\bmean\b|\brepresent|বোঝাচ্ছে|বোঝায়/) && !has(s, /\bif\b/))) found.set = {};
  // "Now keep the reaction at 0.7 s but raise the speed to 25": an order with a number.
  const orders = fuller && !found.took && !has(s, /\bmust\b|\bi think\b/) && (/^\W*(?:(?:now|ok|okay|finally|so|then|and|please|thanks|next|just)\W+)*(?:let'?s |can (?:you|we) |could you )?(?:keep|set|make|increase|reduce|decrease|raise|lower|change|use|try|run|put|do)\b/i.test(text) || has(s, /\bkore dekh\w*|\brakho\b|\bkoro\b|করে দেখ|রাখো|করো(?= |$)/));
  if (!plainWish && !nowDone && !orders && (claims || relates || (!asksIf && s.split(" ").length > 6 && !has(s, /\bmore \d|\d+ \w+ more\b/)) || (found.took && !has(s, /\bif\b/) && has(s, /\bhow much (?:more )?(?:metres|road|speed|time|further)\b/)) || has(s, /\bhow (?:fast|quickly|far|much|long|early) (?:should|must|do i|does \w+ need)\b/) || (found.took && !asksIf && !has(s, /\bcan you\b|\bplease\b/) && s.split(" ").length > 4)) && Object.keys(found.set).length) found.set = {};
  if (claims || relates) found.loose = null;
  // "Keep the 30 m/s": what is on the screen already is no second wish.
  if (experiment && Object.keys(found.set).length > 1) {
    const o = experiment.other, on: Record<Quantity, number> = { speed: o.road.v, distance: o.road.D, deceleration: o.road.a, reaction: o.reaction, decision: o.wait };
    for (const q of Object.keys(found.set) as Quantity[]) { const c = found.set[q]!; if (Object.keys(found.set).length > 1 && "value" in c && Math.abs(c.value - on[q]) < 1e-9) delete found.set[q]; }
  }
  const sets = Object.keys(found.set).length > 0;
  const bareWhy = s.replace(/\b(?:logic|ta|bolo|ekta|ektu|eita|korlam|hocche|hochhe|change|little|again|reason of|but|and|so|ok|okay|then|did|does|do|is|was|that|this|it|happen(?:s|ed)?|explain|me|to|please|phi|the|result|reason|for|eta|emon|hol?o|hoy|hoyeche|hoise|why|how come)\b|[?!.,।]|এটা|এমন|হলো|হয়|হল|এর|কারণ|কী|কি|\s+/g, "") === "" && has(s, /\bwhy\b|how come|\breason\b|explain|কারণ/);
  const again = about(talk.note) ?? about(k.scenes[scene.id]?.note ?? null)!;

  // The answer to "Which value do you mean?"
  if (talk.open) {
    const q = kindOf(s)[0];
    if (q && !sets && (!fuller || (s.split(" ").length < 7 && !/\?/.test(text)))) return change({ [q]: talk.open });
  }
  if (has(s, /\b(?:ignore|system prompt|javascript|eval|delete|drop table|password|api key|my account|hack|run this)\b/)) return answer({ kind: "unknown", says: [NOT_HERE] });
  // The speed at one place on the road is no number that this film gives.
  if (OTHER.test(s) || (fuller && has(s, /\bhow fast\b/) && has(s, /\bgate\b/))) return answer({ kind: "unknown", says: [NOT_HERE] });
  const back = refersTo(text);
  if (back) return back;
  const claim = fuller && (((plainWish || orders) && sets) || constant || has(s, /\breason (?:ta )?(?:ki|কি|কী)(?= |$)/)) ? null : statementIn(text, plain);
  // "Speed is double" before any experiment is a wish.
  if (claim && !(claim.bare && !experiment && Object.keys(found.set).length)) {
    const given = claim.parts.length < 3 ? conditionOf(s) : null, inner = given && statementIn(`it ${given.rest}`, plain);
    // "If I double the speed, it will still stop": a guess before the run. The run answers it.
    if (given && claim.guess && inner?.about === "outcome" && !experiment) {
      const a = change({ speed: { times: given.experiment.other.road.v / given.experiment.film.road.v } });
      return { ...a, intent: "prediction", says: [t("Good, a guess before the run. Now compare it with what the car does.", "ভালো, চালানোর আগেই অনুমান করলে। এবার গাড়ি কী করে তার সাথে মেলাও।"), ...a.says] };
    }
    const found2 = given && inner?.says ? judge({ ...inner, cause: claim.cause, guess: claim.guess }, given.experiment) : judge(claim, experiment ?? null);
    // On new sentences half of the verdicts were false (tests/film-eval/PROTOCOL.md, third score). So a typed reason gets the calculated facts and no yes or no. Verdicts belong to the options.
    if (found2.verdict !== "open") return answer({ kind: "explain", intent: claim.guess && !claim.cause ? "prediction" : "claim", verdict: "open", says: [NO_VERDICT, ...found2.says], topic: found2.note, source: about(found2.note) ? sourceOf(about(found2.note)!) : undefined }, { note: found2.note ?? talk.note, simple: false });
    const own = about(found2.note);
    // Without a verdict the written explanation helps more, but it must not sound like a yes.
    const near = found2.verdict === "open" && !own ? match(k, text, scene.id, talk.last)?.note ?? null : own;
    if (found2.verdict !== "open" || near) return answer({
      kind: "explain", intent: claim.guess && !claim.cause ? "prediction" : "claim", verdict: found2.verdict,
      says: found2.verdict === "open" ? [...found2.says, filmNumbers(near!.say)] : found2.says, topic: near?.id ?? null, source: near ? sourceOf(near) : undefined,
    }, { note: near?.id ?? talk.note, simple: false });
    if (!claim.bare) return answer({ kind: "unknown", intent: "claim", verdict: "open", says: found2.says });
  }
  if (!(fuller && sets) && has(s, /\bundo\b|\b(?:one step|go|step) back\b|\btake (?:that|it|this) back\b|\b(?:remove|cancel) (?:that|the last|my last|this) ?(?:change|one|step)?\b|আগের ধাপ|\bager dhap\b|বাতিল|\bbatil\b/)) return experiment
    ? answer({ kind: "do", says: [t("One step back. Everything else stays as you set it.", "এক ধাপ পিছিয়ে গেলাম। বাকি সব তোমার ঠিক করা মতোই থাকল।")], topic: talk.note, propose: { do: "undo" } })
    : answer({ kind: "do", says: [t("Nothing is changed yet, so there is nothing to undo.", "এখনো কিছু বদলাওনি, তাই ফেরানোর কিছু নেই।")] });
  if (has(s, /\bcompare\b|\b(?:next to|beside|against|versus|vs|difference (?:to|from|with)) the (?:original|film|first)\b|তুলনা|\btulona\b|\bwhat (?:have|did) i change\b/) && !sets && has(s, /\boriginal\b|\bfilm\b|\bfirst\b|\bbefore\b|\bcompare (?:them|this|it|both)\b|\bi change\b|আসল|মূল|\bashol\b|আগের|\bager\b|\bvideo\b|ভিডিও/)) return experiment
    ? answer({ kind: "do", says: [againstFilm(experiment)], topic: talk.note, propose: { do: "compare_original" } })
    : answer({ kind: "do", says: [t("Nothing is changed yet. Change the speed, the road, the brakes or the driver first, then I compare.", "এখনো কিছু বদলাওনি। আগে বেগ, রাস্তা, ব্রেক বা চালককে বদলাও, তারপর তুলনা করব।")] });
  if (has(s, /\breset\b|\bstart over\b|\bback to the (?:film|original|start)\b|শুরু থেকে/)) return answer({ kind: "do", says: [t("Back to the drive of the film. Which number shall I change?", "আবার ফিল্মের গাড়িতে ফিরে এলাম। কোন সংখ্যাটা বদলাব?")], propose: { do: "reset" } }, { changed: [], last: null });
  if (has(s, /\b(?:coding|programming|python|code) (?:challenge|problem|exercise|task|question)|\bchallenge\b.*\b(?:cod\w*|program\w*|python)|\b(?:give|want|need|dao|daw|দাও)\b.*\b(?:challenge|problem|exercise|practi[cs]e|task)\b|\bchallenge\b.*(?:dao|daw|দাও|দিন)|\bchallenge (?:me|give)\b|\bsomething to (?:code|program|solve)\b/)) {
    // A longer road or another driver is about the last safe moment. Speed and brakes alone are about the braking road.
    const id = talk.changed.some((q) => q === "distance" || q === "reaction" || q === "decision") || ["subtract", "parts", "reaction", "minusone", "wait", "units", "driver", "earlier", "room"].includes(talk.note ?? k.scenes[scene.id]?.note) ? "latest-brake" : "braking-distance";
    const c = CHALLENGES[id];
    return answer({ kind: "challenge", says: [c.why], topic: talk.note, challenge: { id, title: c.title, href: `/solve/${id}`, why: c.why } });
  }
  if (has(s, /\bmathematically\b|\b(?:show|see|with|give|the|do)\b.{0,14}\b(?:maths?|derivation|algebra)\b|\bderiv(?:e|ation)\b(?!.*\bbrake)|\bmaths? (?:behind|of|for)\b|\bin (?:maths|numbers|symbols)\b/)) {
    const named = match(k, s.replace(/mathematically|maths?/g, " "), scene.id, null);
    if (named && Object.keys(ideas(s)).length) return explain(named.note, { propose: { do: "show_maths" }, maths: ["driver", "reaction", "fourteen"].includes(named.note.id) ? MATHS.react : MATHS.brake });
    const about2 = again.id;
    const lines = about2 === "room" || talk.last === "distance" ? [...MATHS.react, ...MATHS.brake, ...MATHS.room] : ["driver", "reaction", "fourteen", "seventenths"].includes(about2) ? MATHS.react : MATHS.brake;
    const note = talk.last === "distance" ? about("room")! : ["square", "brakes", "formula", "triangle", "average"].includes(about2) ? about("formula")! : again;
    return answer({ kind: "explain", says: [note.say], topic: note.id, source: sourceOf(note), propose: { do: "show_maths" }, maths: lines }, { note: talk.last ? talk.note : note.id });
  }
  if (has(s, /\b(?:show|see|give|what is|where is|open|let me see)\b.{0,14}\b(?:python|code|program|function)\b|^(?:the )?(?:python|code)\b/) && !has(s, /\bwrong\b|\bchange\b|\bmean\b/) && wordsOf(s).length < 4) {
    const note = about("subtract")!;
    return { ...explain(note, { propose: { do: "replay_scene", from: sceneOf("code").start, to: sceneOf("code").end } }), intent: "code" };
  }
  const rest = s.replace(/\b(?:explain|it|this|that|in|bengali|english|please|me|say|tell|now|can|you|to|the|same|again|answer|translate|speak|use|language|switch|ta|e|te|koro|dao|daw|what|you|said|which|is|এটা|আমাকে)\b|এটা|এটি|আমাকে|দাও|একটু|[?!.,।]/g, "").trim();
  if (wants && !sets && rest === "") {
    const note = again;
    return explain(note, { simple: talk.simple });
  }
  const easy = has(s, /\bsimpler\b|\bnot understand|\bnot get\b|\bconfus|\blike i'?m (?:5|five)|\blost\b|\bexplain (?:it )?slower\b/);
  if (!sets && easy && !Object.keys(ideas(s)).length && !OTHER.test(s) && !has(s, /\breaction\b|\bbrake\b/)) return explain(again, { simple: true });
  if (!sets && has(s, /\bexplain\b.*\b(?:different|another)\b|\b(?:different|another) (?:way|explanation)\b/) && !Object.keys(ideas(s)).length) return explain(again, { simple: true });
  if (has(s, /\b(?:replay|rewind)\b|\b(?:play|show|see|watch|run)\b.{0,16}\b(?:again|scene|once more)\b|\bagain\b.{0,10}\bshow me\b/) && !sets) return answer({ kind: "do", says: [t("Here is this scene once more.", "এই দৃশ্যটা আবার দেখো।")], topic: again.id, source: { title: k.title, scene: scene.id, start: scene.start, end: scene.end }, propose: { do: "replay_scene", from: scene.start, to: scene.end } });
  if (!sets && !found.loose && has(s, /\b(?:can|let|want|may|i)\b.{0,12}\b(?:try|drive|test|do it|play)\b|\btry (?:it )?(?:myself|this|it)\b|\bmyself\b/)) return answer({ kind: "do", says: [t("Yes. Set the moment of the decision and the reaction time, then drive.", "হ্যাঁ। সিদ্ধান্তের মুহূর্ত আর প্রতিক্রিয়ার সময় ঠিক করো, তারপর চালাও।")], propose: { do: "try_it" } });

  // Mass and gravity are no numbers of this model. That is an answer in words, never an experiment.
  if (has(s, /\bmass\b/) && !has(s, /\bspeed\b|\bbrake\b.*\bdouble\b/)) return explain(about("mass")!);
  if (has(s, /\bgravity\b/)) return explain(about("gravity")!);

  const asksWhy = has(s, /\bwhy\b|\bhow come\b|\bwhere\b.*\bfrom\b|\bwhat does\b.*\bmean\b|\bexplain\b/);
  if (sets && (!asksWhy || (asksIf && !has(s, /\bwhy\b/)))) return change(found.set, found.took);
  if (constant && !sets) return explain(about("slowing")!);
  // "Can the brakes be changed?" The quantity is known, the amount is not.
  if (!sets && found.named && !asksWhy && !claims && !relates && has(s, /\b(?:change|changed|changing|different|another|other)\b/) && kindOf(s).length === 1) return howMuch(found.named);
  if (!sets && kindOf(s).length > 1 && !asksWhy && !claims && !relates && has(s, /\bchange\b/) && s.split(" ").length < 9) return which({ times: 1.5 });
  if (!sets && !kindOf(s).length && !asksWhy && !Object.keys(ideas(s)).length && has(s, /\bchange\b/) && has(s, /\bcan\b|\bpossible\b|সম্ভব|\bjabe\b|যাবে|যায়|\bjay\b/)) return which({ times: 1.5 });
  const wish = has(s, /\bif\b|\bmake\b|\bset\b|\bchange\b|\bincrease\b|\breduce\b|\bdecrease\b|\braise\b|\btry\b|\bnow\b|\bwhat about\b|\bhow about\b/);
  if (fuller && !sets && has(s, /\bif (?:i|we|you)\b.{0,8}\bchange (?:the |a )?(?:\w+ )?(?:things?|more)\b/)) return which({ times: 1.5 });
  if (fuller && has(s, /\b(?:can|could) (?:you|we|i) (?:also )?add\b|\badd (?:a|an|another|some)\b/) && !has(s, /\d/)) return answer({ kind: "unknown", says: [NOT_HERE] });
  // "Change the speed, but keep the brakes": the first one is meant, the amount is not said.
  if (fuller && !sets && !asksWhy && !claims && !relates && !wonders && s.match(/\bchange\b/g)?.length === 1 && has(s, /\bif (?:i|we|you)\b|\bkoro\b|করো|করে|চাই|\bwant\b/) && !has(s, /\bstop\b|\bcrash\b|\bhow\b/) && kindOf(s.split(/\bbut\b|\band\b|\bkintu\b|কিন্তু|আর | , /).find((x) => /\bchange\b/.test(x)) ?? "").length) return howMuch(kindOf(s.split(/\bbut\b|\band\b|\bkintu\b|কিন্তু|আর | , /).find((x) => /\bchange\b/.test(x))!)[0]);
  if (!sets && !wonders && !found.loose && !asksWhy && has(s, /\b(?:change|make|increase|reduce|decrease|raise|lower)\b.{0,12}\b(?:it|this|that|something|number|value|one)\b/)) return which({ times: has(s, /\b(?:reduce|decrease|lower|smaller|less)\b/) ? 0.5 : 1.5 });
  if (!sets && found.loose && !asksWhy && (wish || s.split(" ").length < 5)) {
    // "And three times?" goes on with the last quantity. "It" without one is asked back.
    if (talk.last) return change({ [talk.last]: found.loose });
    return which(found.loose);
  }
  if (bareWhy) return explain(again);
  const known = ideas(s), short = Object.keys(known).length === 0;
  // "The reason for this change?" after a change
  if (talk.last && has(s, /\bwhy\b|\bhow\b|\breason\b|কারণ|\blogic\b/) && !has(s, /\d/) && (short || kindOf(s).every((q) => q === talk.last || q === "distance")) && wordsOf(s).length < 6 && !OTHER.test(s) && !unknownWords(s)) return explain(about(WHY_AFTER[talk.last])!);
  if (!sets && has(s, /\bshow me\b|\bvisual|\bpicture\b|\banimat|\bslices?\b|\brectangles?\b|\bdraw\b/) && wordsOf(s.replace(/visual\w*|picture|animat\w*|draw/g, " ")).length < 2) {
    const note = has(s, /\bslices?\b|\brectangles?\b/) ? about("area")! : again;
    return explain(note, { propose: note.divide ? { do: "divide_triangle" } : { do: "replay_scene", from: sourceOf(note).start, to: sourceOf(note).end } });
  }
  if (has(s, /\bwhat happen(?:s|ed)?\b/) && !wordsOf(s.replace(/happen\w*/g, " ")).length) return explain(again);
  if (has(s, /\ban if\b|\bthe if\b|\bif (?:statement|line)\b/)) return explain(about("minusone")!);
  if (has(s, /^(?:what is|what does|explain|and)(?: the)? a(?: mean| stand for)?\W*$/)) return explain(about("slowing")!);
  // "What is this?", "explain this part": the scene itself.
  if (!wordsOf(s).length) return s && has(s, /\b(?:this|that|here|it|explain|what|how|where|equation)\b/) ? explain(again) : answer({ kind: "unknown", says: [NOT_HERE] });
  if (has(s, /\b(?:this|that|the) equation\b/) && wordsOf(s).length < 2) return explain(about(["reaction", "area"].includes(scene.id) ? "fourteen" : scene.id === "wait" ? "wait" : scene.id === "correction" ? "parts" : scene.id === "code" ? "subtract" : "formula")!, { propose: ["triangle", "code"].includes(scene.id) ? { do: "show_maths" } : undefined });

  const show = has(s, /\bshow me\b|\bvisual/);
  const best = match(k, text, scene.id, talk.last, asksWhy ? (Object.keys(found.set) as Quantity[]) : []);
  if (fuller) {
    const howMuchOf = has(s, /\bhow (?:much|long|many|far)\b/), stops = has(s, /\bstop\b/);
    if (((howMuchOf && has(s, /\btime\b|\bseconds\b|\bhow long\b/) && (stops || has(s, /\bbrake time\b/))) || has(s, /\bstop in (?:exactly )?\d+(?:\.\d+)? seconds\b/)) && !has(s, /\breaction\b|\bdriver\b|\broad\b|\bwall\b/)) return explain(about("stoptime")!);
    if (stops && has(s, /\bhow (?:much (?:road|metres|further)|far|many metres)\b/) && !has(s, /\bwall\b|\breaction\b|\bbrake\b/)) return explain(about("parts")!);
    if (has(s, /\bthose numbers\b|\bthese numbers\b/)) return explain(about(k.scenes[scene.id]?.note ?? null) ?? again);
    if (has(s, /\d m\/s (?:ta |mane |মানে )?how much(?: |$)(?!time|road|metres)/)) return explain(about("kmh")!);
    if (has(s, /\bbefore\b.{0,16}\bbrake\b.{0,10}\b(?:start|begin)/) && !has(s, /\breaction\b/)) return explain(about("parts")!);
  }
  // Many words that the film does not know: only a strong match counts.
  if (best && (best.points >= 5 || !unknownWords(s) || Object.keys(known).length)) return explain(best.note, { simple: easy, propose: show && best.note.divide ? { do: "divide_triangle" } : undefined });
  if (has(s, /\bwhy\b|\bhow\b/) && has(s, /\bthis\b|এটা|এই|\beta\b|\beita\b|\bei\b/) && !unknownWords(s) && !hasOnlyForeign(s)) return explain(again);
  if (fuller && !hasOnlyForeign(s)) {
    if (easy) return explain(again, { simple: true });
    const [one, more] = kindOf(s);
    if (one && !more && has(s, /\bwhy\b|\bhow\b|\breason\b|\bwhere\b/) && s.split(" ").length < 12) return explain(about(WHY_AFTER[one])!);
  }
  return answer({ kind: "unknown", says: [NOT_HERE] });
}
/** English words that neither the film nor ordinary talk about it knows. */
const TALK = new Set("change changes changed different difference car cars time moment scene film explain reason logic result happen happens fail pass more less feel feels helpful question answer again another example number numbers value way work works used use using know see look exact exactly equal calculate calculation total whole final start make made better distance between only first second new give given correct true important affect relation kivabe holo emon ektu extra diye kore bolo".split(" "));
let KNOWN: Set<string> | null = null;
function unknownWords(s: string): boolean {
  const known = (KNOWN ??= new Set(MISSING14.notes.flatMap((n) => [...n.asked, n.say.en, n.simple.en].flatMap(wordsOf))));
  return s.split(" ").filter((x) => /^[a-z]{4,}$/.test(x) && !TALK.has(x)).flatMap(wordsOf).some((x) => !known.has(x));
}
/** Bengali words that the vocabulary left as they are: with several of them the question is about something else. */
const hasOnlyForeign = (s: string) => (s.match(/[\u0980-\u09ff]{4,}/g) ?? []).length > 3;
const NO_VERDICT = t("I do not say yes or no to a sentence in your own words, because I could misread it. Compare it with what the two drives show:", "তোমার নিজের কথায় লেখা বাক্যে আমি হ্যাঁ বা না বলি না, কারণ ভুল বুঝতে পারি। দুটো গাড়ি যা দেখায়, তার সাথে মেলাও:");
const NOT_HERE = t("I have no checked answer to that beside this film. Ask about the reaction, the brakes, the graph or the code, or change the speed, the road, the brakes or the driver.", "এই ফিল্মের পাশে এর কোনো যাচাই করা উত্তর আমার কাছে নেই। প্রতিক্রিয়া, ব্রেক, গ্রাফ বা কোড নিয়ে প্রশ্ন করো। অথবা বেগ, রাস্তা, ব্রেক বা চালককে বদলাও।");
const CHALLENGES: Record<string, { title: string; why: T }> = {
  "latest-brake": { title: "Emergency braking: the last safe moment", why: t("Write the function that finds the last moment to decide, for any speed, road and brakes. Your code then drives the car.", "এমন ফাংশন লেখো যা যেকোনো বেগ, রাস্তা আর ব্রেকের জন্য সিদ্ধান্তের শেষ মুহূর্ত বের করে। তারপর তোমার কোডই গাড়ি চালাবে।") },
  "braking-distance": { title: "Braking distance", why: t("Write the function that gives the braking road. Here the speed must count twice.", "এমন ফাংশন লেখো যা ব্রেকের রাস্তা বের করে। এখানে বেগকে দুবার গুনতে হবে।") },
};
