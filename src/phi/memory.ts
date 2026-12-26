import { brakeRun } from "../labs/brake.ts";
import { ends, filmSetup, LIMITS, read, sideOf, type Change, type Experiment, type Quantity, type Setup } from "../investigate/propose.ts";
import type { Operation, Trail } from "./intent.ts";
import { t, type T } from "./words.ts";

/**
 * What Phi remembers beside a film, in one structure, and what it can say from it. Every number here comes from the braking engine
 * and from the experiment that is really on the screen. Nothing is guessed and nothing is changed: a wish still goes through check().
 */
export type Steps = Partial<Record<Quantity, Change>>[];
export interface Kept {
  /** Every wish so far, in the order in which it was said. */
  steps: Steps;
  /** What the student expected, in their own words. It stays in this conversation. */
  guess: string | null;
  /** The last answer was an explanation, a change or something else. "Shorter" means something different after each. */
  did: string | null;
  /** How many jokes were told, so the same one does not come twice in a row. */
  jokes?: number;
  /** Every value with its own history, so "put the speed back" leaves the road alone. */
  trail?: Trail;
  /** A change that was only calculated on a copy, or a size that waits for its quantity. "Yes" runs it. */
  pending?: { set: Partial<Record<Quantity, { value: number }>>; how?: { operation: Operation; value: number } } | null;
  between?: Quantity[];
  /** What the student spoke about last, also without changing it. */
  subject?: Quantity | null;
  /** What the last change moved together. "Double it" is not clear after two values. */
  together?: Quantity[];
}
export const NOTHING: Kept = { steps: [], guess: null, did: null };
export interface Memory extends Kept {
  /** The explanation that was given last. */
  concept: string | null;
  original: Record<Quantity, number>;
  current: Record<Quantity, number>;
  changed: Quantity[];
  last: Quantity | null;
  lang: "en" | "bn" | null;
  /** The second of the film at which the student stopped. */
  second: number;
  setup: Setup;
  experiment: Experiment | null;
}
export function memoryOf(talk: { note: string | null; last: Quantity | null; lang: "en" | "bn" | null; kept?: Kept } | null | undefined, experiment: Experiment | null | undefined, second: number): Memory {
  const film = experiment?.film ?? filmSetup(second, []), setup = experiment?.other ?? film, changed = experiment?.changed ?? [];
  return { ...NOTHING, ...talk?.kept, concept: talk?.note ?? null, original: read(film), current: read(setup), changed, last: talk?.last && changed.includes(talk.last) ? talk.last : changed[changed.length - 1] ?? null, lang: talk?.lang ?? null, second, setup, experiment: experiment ?? null };
}

/* ---- Words and forms that the small vocabulary does not know. Each becomes one that it knows, in the same script. ---- */
const b = (list: string) => new RegExp(`(?<![a-z])(?:${list})(?![a-z])`, "gi");
/** "Two seconds", "speed to thirty", "bish metres": numbers written as words, only where a unit or "to" shows that a number is meant. */
const COUNT: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, eighty: 80, hundred: 100, ek: 1, dui: 2, tin: 3, char: 4, pach: 5, panch: 5, dosh: 10, bish: 20, tirish: 30, chollish: 40, ponchash: 50, eksho: 100, "এক": 1, "দুই": 2, "তিন": 3, "চার": 4, "পাঁচ": 5, "দশ": 10, "বিশ": 20, "কুড়ি": 20, "ত্রিশ": 30, "চল্লিশ": 40, "পঞ্চাশ": 50, "একশো": 100 };
const COUNTED = new RegExp(`(?<![a-z\\u0980-\\u09ff])(?:a (?=hundred))?(${Object.keys(COUNT).join("|")})(?![a-z\\u0980-\\u09ff])( ?(?:m\\/s²?|km\\/h|kmh|met(?:re|er)s?|seconds?|sec|kilomet(?:re|er)s?|সেকেন্ড|মিটার|কিলোমিটার))(?![a-z])`, "gi");
const WIDER: [RegExp, string][] = ([
  [/\b(?:a second and a half|one and a half seconds?)\b/gi, "1.5 seconds"], [/\bhalf (?:a |of a )?second\b|\b(?:adha|half) (?:second|sec)\b/gi, "0.5 seconds"], [/\ba quarter (?:of a )?second\b/gi, "0.25 seconds"], [/আধা? সেকেন্ড|অর্ধেক সেকেন্ড/g, "0.5 সেকেন্ড"], [/দেড় সেকেন্ড|দেড় সেকেন্ড/g, "1.5 সেকেন্ড"], [/(?<![a-z])(?:der|dher) (?:second|sec)(?![a-z])/gi, "1.5 seconds"],
  [/\b(?:film|video|original|age)(?:er| er) (?:cheye|theke) (?:ki )?(?:bhalo|valo|kharap|better|worse|nirapod|safe)\w*/gi, "is this better or worse than the film"], [/(?:ফিল্মের|ভিডিওর|আসলটার|আগেরটার) (?:চেয়ে|চেয়ে|থেকে) (?:কি )?(?:ভালো|খারাপ|নিরাপদ)/g, "is this better or worse than the film"],
  [/তাহলে|তা হলে/g, "তবে"], [b("tahole|taile|tahle"), "tobe"],
  [/\$|\\?\btext(?=\{)|(?<![a-z])ext ?(?=\{)|[{}\\\t]/g, ""], [/(\d) ?(?:\\?t)?imes (?=\d)/g, "$1 × "],
  // "The reaction (0.7 s) raised to 1 s", "from 8 to 3", "not 8 but 10": only the new number is a wish.
  [/\(\s*[\d০-৯.]+[^()\d০-৯]{0,16}\)(?=.{0,40}[\d০-৯])/g, " "], [/\bfrom -?\d+(?:\.\d+)? ?(?:m\/s²?|m\/s\^2|km\/h|m|s|seconds|metres)? to (?=-?\d)/gi, "to "], [/(\d+(?:\.\d+)?) ?(?:m\/s²?|km\/h|m|s)? theke (?=\d+(?:\.\d+)? ?(?:m\/s²?|km\/h|m|s)? (?:kor|hole|kore))/gi, ""],
  [/(?:বাড়িয়ে|কমিয়ে|নামিয়ে|অর্ধেক করে) (?=[\d০-৯.]+ ?[^\s\d০-৯]* ?(?:কর|রাখ|দি))/g, ""], [/\b(?:bariye|komiye|kombie) (?=\d+(?:\.\d+)? ?\S* ?(?:kor|rakh|di))/gi, ""],
  [/[\d০-৯.]+ ?(?:m\/s²?|মিটার\/সেকেন্ড|মিটার)? না কমিয়ে /g, ""], [/প্রতি সেকেন্ডে (?:করে )?([\d০-৯.]+) ?(?:m\/s|মিটার\/সেকেন্ড|মিটার প্রতি সেকেন্ড|মিটার)(?: ?(?:করে )?কম\S*)?/g, "ব্রেক $1 m/s²"],
  [/\b(?:slow(?:s|ing|ed)?|reduc(?:es?|ing|ed)|los(?:es?|ing)|drop(?:s|ped)?)\b(?: (?:it|the car|car|down|speed|the speed)){0,3} by (\d+(?:\.\d+)?) ?m\/s (?:every|per|each|a) second/gi, "the brake is $1 m/s²"],
  [/\breacted\b/gi, "reacts"], [/\b(?:start(?:s|ing)?|go(?:es|ing)?|drive(?:s)?) (?:at|with) (\d+(?:\.\d+)? ?(?:m\/s|km\/h))/gi, "speed is $1"],
  [/আগের(?! ?ধাপ)(?!টা(?:য়|তে)? ফির)(?!\S* .{0,10}(?:বোঝা|বুঝি|ব্যাখ্যা|বলো))[\u0980-\u09ff]*/g, "before"], [/মিলিয়ে দেখ\S*/g, "তুলনা"], [b("age chilo|ager(?! ?(?:dhap|step|ta|kotha))"), "before"], [/কতক্ষণ\S*/g, "কত সময়"], [/কঠিন লাগ\S*/g, "বুঝি না"], [/য়/g, "য়"], [/ড়/g, "ড়"],
  [/\b(?:no|without|not) (?:any |more )?(?:ice|rain|snow|water|wet)\b|\bnot (?:wet|icy|slippery)\b|\b(?:dry|clean) (?:road|again|street)?/gi, " brakes to 8 "], [/(?<![a-z])shuk(?:no|na)\w*(?: (?:rasta|road))?(?: hole)?/gi, " brakes to 8 "], [/(?:রাস্তা )?শুকনো(?: রাস্তা)?(?: হলে)?/g, " ব্রেক 8 হলে "],
  [/ঘুমিয়ে|ঘুমিয়ে|ঘুমন্ত|ঘুম ঘুম|ক্লান্ত/g, " tired "], [/(?<![a-z])(?:ghumiye|ghumay|klanto)(?![a-z])/gi, " tired "], [/ tired +(?:থাকলে|অবস্থায়)/g, " tired হলে"], [/ tired +thakle(?![a-z])/gi, " tired hole"], [/(?<![a-z])brake(?:r| er)? (?:jor|shokti|power)(?![a-z])/gi, "brake"], [/ব্রেকের (?:জোর|শক্তি|ক্ষমতা)/g, "ব্রেক"], [/(?<![a-z])komale(?![a-z])/gi, "komiye dile"], [/(?<![a-z])barale(?![a-z])/gi, "bariye dile"],
  [/সবচেয়ে বেশি|সবচেয়ে বেশি|সর্বোচ্চ/g, " maximum "], [/(?<![a-z])(?:shobcheye|sobcheye) beshi(?![a-z])/gi, "maximum"], [/\bweigh(?:s|ed|ing)?\b/gi, "mass"],
  [/(?:মিটার|মি) ?\/ ?(?:সেকেন্ড|সে) ?(?:\/ ?(?:সেকেন্ড|সে)|²|\^ ?2)/g, "m/s²"], [/(?:মিটার|মি) ?\/ ?(?:সেকেন্ড|সে)(?:ে)?/g, "m/s"], [/এম\/?এস|এম ?\/ ?সে/g, "m/s"],
  [/ব্রেকিং ?(?:রেট|পাওয়ার|ফোর্স)?(?:টা|টাকে|এর)?/g, "ব্রেক "], [/চালিয়ে দেখি|চালিয়ে দেখা যাক/g, "আবার চালাও"], [b("(?:bhenge|venge) (?:gelo|dilo|felo)\\w*"), "dhakka"], [b("(?:thama|thamte|stop korte) koto (?:e )?dure? (?:hobe|lagbe)"), "thamte koto rasta lagbe"],
  // Bengali: English words in Bengali letters, other endings, "instead of".
  [/বাড়ি(?:য়ে|য়েছি|য়ে দিলে|য়ে দিই)\S*|বাড়া(?:লাম|লে|ই|তে|নো|ব)\S*/g, "বাড়াই"], [/থেমে|স্টপ\S*/g, "থামে"], [/আগের মতো(?:ই|ন|নই)?/g, "একই"], [/বাস্তব(?: জীবন\S*)?/g, "real life"], [/(?:এই|ওই|ঐ|সেই) সংখ্যা(?:গুলো|গুলি)?\S*/g, "those numbers"], [/(?<!\S)কার(?:টা|টি|টার|ের)?(?=[\s?!.,।]|$)/g, "গাড়ি"],
  [/চেঞ্জ\S*/g, "পরিবর্তন"], [/এফেক্ট\S*|ইফেক্ট\S*/g, "প্রভাব"], [/স্লো\S*/g, "আস্তে"], [/ফাস্ট\S*/g, "দ্রুত"], [/(?:রিঅ্যাক্ট|রিএক্ট|রিয়্যাক্ট)\S*(?: কর\S*)?|রিএকশন\S*|রিঅ্যাকশান\S*/g, "প্রতিক্রিয়া"], [/ওয়াল\S*/g, "দেয়াল"], [/টাইম\S*/g, "সময়"], [/ডিস(?:ট্যান্স|ট্যান্স|টেন্স|টান্স)\S*/g, "রাস্তা"], [/ফর্মুলা\S*/g, "সূত্র"], [/লজিক\S*/g, "কারণ"], [/ব্রেকিং\S*|ব্রেইক\S*/g, "ব্রেক"], [/হাফ/g, "অর্ধেক"], [/মি ?\/ ?সে(?:কেন্ড)?\S*/g, "m/s"], [/ভেলোসিটি\S*/g, "বেগ"], [/সেফ|নিরাপদ\S*/g, "safe"], [/ধাক্কা (?:খা|লাগ|মার)\S*|বাড়ি খা\S*|ক্র্যাশ\S*|ক্রাশ\S*/g, "ধাক্কা"],
  [/প্রতি সেকেন্ডে ([\d০-৯.]+) (?:এর|er) (?:বদলে|জায়গায়|পরিবর্তে) ([\d০-৯.]+)(?: ?(?:মিটার|m)\S*)?(?: ?(?:প্রতি )?সেকেন্ড\S*)?/g, "$2 m/s²"], [/([\d০-৯.]+)(?: ?(?:m\/s²?|m|s|মিটার|সেকেন্ড|কিমি))?\S* ?(?:এর|র)? ?(?:বদলে|জায়গায়|পরিবর্তে|না (?:চালিয়ে|দিয়ে|রেখে|হয়ে))/g, " "], [/([\d০-৯.]+)(?: ?(?:m\/s²?|m|s))? ?(?:এর|থেকে) (?:চেয়ে )?(?=কম|বেশি|বাড়|আস্তে)/g, " "],
  [/(?:দেরি|অপেক্ষা) না কর\S*(?: এবং| আর)?|সাথে সাথে(?:ই)?|সঙ্গে সঙ্গে(?:ই)?|তৎক্ষণাৎ/g, " immediately "],
  // Banglish
  [b("dikhao|dekhaben|dikhan"), "dekhao"],
  [b("ager moto(?:i|n)?"), "eki"], [b("bastob(?: jibon\\w*)?"), "real life"], [b("(?:oi|ei|shei) (?:number|shongkha|songkha)(?:gula|gulo|s)?"), "those numbers"],
  [b("kom(?:ai|abo|ano|ate|alam|iye dile|e gele)"), "komale"], [b("bar(?:ai|abo|ano|ate|alam|iye dile|e gele)|barh?iye"), "barale"], [b("tham(?:lo|e|be|bo|ate|ano|bena)|theme|stop kor(?:be|lo|te)"), "thambe"], [b("dhuk(?:be|lo|e jabe)?|dhakka (?:khabe|khay|khelo|lagbe|lage|lagay|dibe)|bari khabe|crash kor(?:be|lo|e)|lege jabe"), "dhakka"], [b("nirapod|shafe|safely"), "safe"],
  [b("(?:sathe|shathe|songe|shonge) (?:sathe|shathe|songe|shonge)|deri na kor\\w*"), " immediately "], [b("ekhn|akhon|akhn|ekon|ekhono"), "ekhon"], [b("koyto|kto|koto ?to"), "koto"], [b("gotite|gotir"), "goti"], [b("distance (?:ta|er)|dis?tance"), "rasta"], [b("wall (?:ta|er|te)|wall-?e"), "wall"], [b("kmne|kamne|kemon e"), "kemne"], [b("bujh(?:te)? par(?:chi|si|lam|tesi|i) ?na(?:i)?|bujhte parlam na|matha(?:y)? (?:laglo|ghur\\w*|dhuk\\w* na)"), "bujhi na"],
  [/(\d+(?:\.\d+)?) ?(m\/s²?|m|s|km\/h)? (?:er|r) (?:bodole|jaygay|poriborte)/gi, " "], [/(\d+(?:\.\d+)?) ?(m\/s²?|km\/h|m|s)? (?:er|theke) (?:cheye )?(?=kom|beshi|bar)/gi, " "],
  // English
  [b("(?:carry|come|goes?|going) out of control"), "crash"], [b("be(?:ing)? safe|ok(?:ay)? to stop"), "safe"],
] as [RegExp, string][]).map(([re, to]) => [new RegExp(re.source.normalize("NFC").replace(/\\S\*/g, "[\\u0980-\\u09ff]*"), re.flags), to]); // Letters with a dot below have two spellings. An ending is letters only: the question mark stays.
/** "road 100 hoy, speed 30 hoy": conditions without "if". */
const HOY = /\b(speed|road|rasta|brake|reaction(?: time)?|goti|beg|distance)(?: ?ta)? (?:is |= ?)?(\d+(?:\.\d+)?) ?(m\/s²?|km\/h|m|s)? ?(?:hoy|hoi|hole|hoile|korle|kore|korlam|dile|dilam|koro)\b/gi;
export function widen(text: string): string {
  let out = text.normalize("NFC");
  for (const [from, to] of WIDER) out = out.replace(from, to);
  out = out.replace(COUNTED, (_, x: string, rest: string) => `${COUNT[x.toLowerCase()]}${rest}`);
  const said = out.match(HOY);
  if (said) out = out.replace(HOY, (_, q: string, x: string, unit = "") => `jodi ${q} ${x}${unit ? ` ${unit}` : ""} hole`);
  return out.replace(/ {2,}/g, " ").trim();
}

/** A short sentence that only makes sense with the memory becomes the sentence that says it in full. */
export function complete(text: string, m: Memory): string {
  const raw = text.toLowerCase().replace(/[’‘`]/g, "'"), count = raw.trim().split(/\s+/).length;
  const back = /\b(english|bengali|bangla)\b|ইংরেজি|বাংলা/.exec(raw);
  if (back && count < 7 && !/\d|\bwhy\b|keno|কেন/.test(raw) && /\b(?:back|again|return|switch|pls|please|reply|answer|write|speak|talk|abar|e bolo)\b|আবার|বলো|ফিরে|লেখো/.test(raw)) return /english|ইংরেজি/.test(back[0]) ? "explain in english" : "explain in bengali";
  if (count < 8 && m.did !== "change" && !/\b(?:road|distance|rasta|wall|time|metres?)\b|রাস্তা|সময়/.test(raw) && /\b(?:shorter|shorten|briefly|in short|summary|summari[sz]e|too long|choto kore|short kore|short e|songkhepe)\b|ছোট করে|সংক্ষেপে|সংক্ষিপ্ত/.test(raw)) return /[\u0980-\u09ff]/.test(raw) ? "আরও সহজ করে বলো" : /kore|songkhepe/.test(raw) ? "aro shohoj kore bolo" : "explain it simpler";
  if (/\b\d+(?:\.\d+)? ?\+ ?\d+(?:\.\d+)? ?\+ ?\d+/.test(raw)) return "where does 21 come from";
  const run = /^(.*?)\b(?:run|do|show|play|try|start)\b(?: me)? .{0,40}?\bagain,? (?:but |just |only |now |maybe )*(?:with|at|for)\b(.*)$/i.exec(text);
  if (run && /\d|\b(?:double|twice|half|faster|slower|stronger|weaker|longer|shorter)\b/i.test(run[2])) return `what if with${run[2]}`;
  const did = /\b(?:i|we)(?:'ve| have)? (?:just |now )?(?:changed|set|put|made|reduced|increased|lowered|raised) (?:the |its )?([a-z ]{3,24}?) (?:to|at) (\d+(?:\.\d+)? ?(?:m\/s²?|km\/h|metres?|m|seconds?|s)?)/i.exec(text);
  if (did) return `what if the ${did[1]} were ${did[2]}`;
  if (count < 8 && /\btoo (?:fast|quick)\b/.test(raw) && !/\bwhy\b|\bif\b/.test(raw)) return "change the speed";
  // "Do the first one again"
  if (count < 9 && m.steps[0] && /\bfirst (?:one|change|thing|try|experiment)\b|প্রথমটা|\bprothom ?ta\b/.test(raw) && /\b(?:again|repeat|redo|rerun|run|abar)\b|আবার/.test(raw)) return FIRST;
  if (count < 7 && m.experiment && /\b(?:forget|scrap|drop|remove|cancel) (?:that|it|this|the last)\b|\bnever ?mind\b|\bbad dao\b|\bback to (?:the )?(?:previous|last|one before)\b|\bager ?ta(?:te| te|y)? (?:fire|ferot|back)|আগেরটা(?:য়|তে)? ফিরে|বাদ দাও|থাক,? বাদ/.test(raw)) return "undo";
  return text;
}
export const FIRST = "\u0001first";

/* ---- Answers from the memory ---- */
const n = (x: number, places = 1) => String(Number(x.toFixed(places)));
const say = (q: Quantity, x: number) => (q === "speed" ? `${n(x)} m/s (${n(x * 3.6)} km/h)` : `${n(x, 2)} ${LIMITS[q].unit}`);
const up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const valueOf = (m: Memory, q: Quantity): T => {
  const [was, now] = [m.original[q], m.current[q]], { name } = LIMITS[q];
  return Math.abs(was - now) < 1e-6 ? t(`${up(name.en)} is ${say(q, now)}, the same as in the film.`, `${name.bn} ${say(q, now)}, ফিল্মের মতোই।`)
    : t(`${up(name.en)} is ${say(q, now)} now. In the film it is ${say(q, was)}.`, `${name.bn} এখন ${say(q, now)}। ফিল্মে ${say(q, was)}।`);
};
export const outcomeOf = (m: Memory): T[] => {
  const mine = ends(sideOf(m.setup));
  if (!m.experiment) return [t(`At this moment of the film the car ${mine.en}.`, `ফিল্মের এই মুহূর্তে গাড়ি ${mine.bn}।`)];
  const film = ends(sideOf(m.experiment.film));
  return [t(`Your car ${mine.en}. The car of the film ${film.en}.`, `তোমার গাড়ি ${mine.bn}। ফিল্মের গাড়ি ${film.bn}।`)];
};
/** The largest speed, the weakest braking or the shortest road with which the car still stops, everything else as it is on the screen. */
export function needed(m: Memory, q: "speed" | "deceleration" | "distance" | "reaction"): number | null {
  const { road: { v, D, a }, wait, reaction: r } = m.setup;
  if (q === "speed") return Math.floor(10 * a * (-r + Math.sqrt(r * r + (2 * D) / a))) / 10;
  if (q === "reaction") { const most = (D - (v * v) / (2 * a)) / v - wait; return most < -1e-9 ? null : Math.floor(100 * Math.max(0, most) + 1e-6) / 100; }
  if (q === "distance") return Math.ceil(10 * sideOf(m.setup).total - 1e-6) / 10;
  const room = D - v * (wait + r);
  return room > 0.05 ? Math.ceil((10 * v * v) / (2 * room) - 1e-6) / 10 : null;
}
/** The engine drives with the answer once more. The tests use it too. */
export const holdsWith = (m: Memory, q: "speed" | "deceleration" | "distance", x: number): boolean => {
  const { road, wait, reaction } = m.setup, drive = { ...road, wait: q === "speed" ? 0 : wait, reaction, ...(q === "speed" ? { v: x } : q === "distance" ? { D: x } : { a: x }) };
  return !brakeRun(drive).touch;
};
export type Tells = "outcome" | "value" | "amount" | "parts" | "time" | "needed" | "guess" | "predict";
export interface Told { tells: Tells; says: T[] }

/** `s` is the question in the small vocabulary, `kinds` the quantities in it. Null: the question is not about the drive on the screen. */
export function tell(text: string, s: string, kinds: Quantity[], m: Memory, assumed = false): Told | null {
  const raw = text.toLowerCase().replace(/[’‘`]/g, "'"), count = s.split(" ").length, has = (re: RegExp) => re.test(s);
  if (count > 60 || has(/\bwhy\b|\bbecause\b|\breason\b|\bexplain\b|\bequation\b|\bcode\b|\bheavy mass\b|\bgravity\b|\breal\b|\balways\b|\bevery\b/) || /কারণ|\bkaron\b/.test(raw)) return null;
  // A number that is not on the screen belongs to another drive. This answer would be about the wrong one.
  const known = [...Object.values(m.current), ...Object.values(m.original), m.current.speed * 3.6, m.original.speed * 3.6];
  if ((s.match(/\d+(?:\.\d+)?/g) ?? []).some((x) => !known.some((y) => Math.abs(y - Number(x)) < 0.06))) return null;
  const asks = /\?/.test(raw) || has(/^(?:so |and |but |ok |okay |now |then |well )*(?:does|do|did|will|would|can|could|is|are|was|what|which|how|where)\b/) || /(?:^|\s)(?:কি|কী|কত|কতটা)(?=[\s?।]|$)|\b(?:ki|koto|kototuku)\b/.test(raw);
  if (!asks) return null;
  const [mine, film] = [sideOf(m.setup), m.experiment && sideOf(m.experiment.film)];
  if (m.guess && has(/\b(?:my|i)\b.{0,16}\b(?:guess|prediction|right|correct)\b|\bamar\b.{0,12}\b(?:guess|onuman|correct)\b|আমার.{0,16}(?:অনুমান|correct)/)) return { tells: "guess", says: [t("I do not judge a sentence in your own words. Compare it with the drive:", "তোমার নিজের কথায় লেখা বাক্যের বিচার আমি করি না। গাড়ির সাথে মেলাও:"), ...outcomeOf(m)] };

  // "What is the highest speed that still stops?"
  const goal = has(/\bstop\b|\bsafe\b|\bcrash not\b|\bnot (?:\w+ )?crash\b|\bavoid\b|\bwithout crash/) , limit = has(/\bmax\w*|\bmin\w*|\bfastest\b|\bhighest\b|\bslowest\b|\bshortest\b|\bat (?:most|least)\b|\bshould\b|\bmust\b|\bneed(?:ed|s)?\b|\brequired?\b|\bhave to\b|\bexactly\b|\bso that\b|\bcan i\b|\bhow (?:fast|strong)\b/) || /যাতে|উচিত|দরকার|সর্বোচ্চ|সর্বনিম্ন|লাগবে|\bjate\b|\buchit\b|\bdorkar\b|\blagbe\b|চাই/.test(raw);
  const which = has(/\b(?:what|which|max\w*|highest|fastest)\b.{0,24}\bspeed\b|\bhow fast\b|\bhow much\b.{0,10}\b(?:speed|fast)\b|\bspeed\b.{0,8}\bhow much\b|\bfastest (?:i|we|it|you|the car)\b/) ? "speed" : has(/\b(?:what|which|how much|how strong|min\w*)\b.{0,24}\bbrake\b|\bbrake\b.{0,16}\bhow much\b/) && !has(/\broad\b|\bmetres\b|\btime\b|\bseconds\b/) ? "deceleration" : has(/\b(?:min\w*|shortest|at least)\b.{0,24}\b(?:road|metres)\b|\bhow long\b.{0,14}\broad\b/) ? "distance" : null;
  if (goal && limit && which) {
    const x = needed(m, which), D = n(m.current.distance);
    if (x === null) return { tells: "needed", says: [t("No brakes are strong enough here. The car reaches the wall before the brakes grip. Decide earlier, or drive more slowly.", "এখানে কোনো ব্রেকই যথেষ্ট নয়। ব্রেক ধরার আগেই গাড়ি দেয়ালে পৌঁছে যায়। আগে সিদ্ধান্ত নাও, অথবা আস্তে চালাও।")] };
    return { tells: "needed", says: [which === "speed" ? t(`If the driver decides at once, the car still stops within ${D} m at up to ${say("speed", x)}.`, `চালক শুরুতেই সিদ্ধান্ত নিলে ${say("speed", x)} পর্যন্ত বেগে গাড়ি ${D} m এর মধ্যে থামে।`)
      : which === "deceleration" ? t(`With everything else as it is now, the brakes need at least ${say("deceleration", x)}.`, `বাকি সব এখনকার মতো থাকলে ব্রেকের জোর লাগে অন্তত ${say("deceleration", x)}।`)
      : t(`With everything else as it is now, the car needs at least ${n(x)} m of road.`, `বাকি সব এখনকার মতো থাকলে গাড়ির লাগে অন্তত ${n(x)} m রাস্তা।`), t("Calculated with the model of the film. Try it: change that number.", "ফিল্মের মডেল দিয়ে হিসাব করা। সংখ্যাটা বদলে চালিয়ে দেখো।")] };
  }
  // "Speed 20, road 60, brakes 8, reaction 0.7: what will happen?" All of it is on the screen already.
  if (has(/\bwhat (?:happens?|will happen|is the (?:result|outcome))\b/) && (s.match(/\d/g) ?? []).length > 2 && count < 30) return { tells: "outcome", says: outcomeOf(m) };
  if (count > (assumed ? 30 : 18)) return null;
  // "How long does the driver need?"
  if (has(/\bdriver\b/) && has(/\bhow (?:much|long|many)\b/) && has(/\btime\b|\bseconds?\b|\bhow long\b/) && !has(/\bstop\b|\broad\b|\bif\b/)) return { tells: "value", says: [valueOf(m, "reaction")] };
  const compares = has(/\b(?:faster|slower|better|worse|stronger|weaker|longer|shorter|different|difference|affect|relation|mean|same)\b/);
  // "How much stronger?" right after a change
  if (m.experiment && m.last && count < 7 && has(/^(?:so |and |but |by |ok |okay |then |from )*how much(?: (?:is|did|was|does|it|that|this|more|less|stronger|weaker|faster|slower|longer|shorter|later|earlier|different|change|changed|you|have|i|if))*$/)) return { tells: "amount", says: [valueOf(m, m.last)] };
  const now = has(/\bnow\b|\bcurrent(?:ly)?\b|\bat the moment\b|\bstill\b/) || /এখন|\bekhon\b/.test(raw), what = has(/\bwhat\b|\bhow (?:much|fast|strong|long)\b|\bwhich\b/);
  const [q] = kinds;
  if (m.experiment && kinds.length === 1 && has(/\b(?:is|are|was|does|do|did|stay|stays)\b/) && has(/\bsame\b|\bchange(?:d|s)?(?: too| also| as well)?$|\bchange (?:too|also)\b/) && count < 9 && !what) return { tells: "value", says: [valueOf(m, q)] };
  // "How far from the wall?", "does it stop?"
  if (has(/\bhow (?:far|close|much|near)\b.{0,24}\bwall\b|\bwall\b.{0,20}\bhow (?:far|much)\b/) && !has(/\breaction\b|\bbrake\b/)) return { tells: "outcome", says: outcomeOf(m) };
  if (!what && !compares && !has(/\bhow\b|\bwhere\b|\bwhen\b|\btime\b/) && (assumed || !has(/\bif\b/)) && has(/\bstop\b|\bcrash\b|\bsafe\b|\bin time\b/) && (!has(/\breaction\b|\bdecide\b|\bmissing\b|\bgold\b/) || has(/\bcar stop\b/)) || (m.experiment && has(/\b(?:is|was) (?:it|that|this) (?:safer|safe|dangerous|better|worse)\b|\bwhat (?:is|was) the (?:result|outcome)\b/)) || /(?:ফলাফল|রেজাল্ট)\S* (?:কী|কি)(?=[\s?।]|$)|\bresult (?:ta )?ki\b/.test(raw)) return { tells: "outcome", says: outcomeOf(m) };
  if (kinds.length === 1 && what && (now || (m.experiment && has(/^(?:so |and |ok )*what (?:is|was) (?:the|my|its|that) (?:new |present )?(?:speed|brake|reaction(?: time)?|road)$/))) && !has(/\bstop\b|\bneed/) && count < 10) return { tells: "value", says: [valueOf(m, q)] };
  // With a changed drive, "how many metres" and "how many seconds" ask for the present drive, not for the numbers of the film.
  // "How many more metres?" asks for a difference, which is not one of these numbers.
  if (/\bmore\b/.test(s) || !m.experiment || /\d/.test(s) || has(/\bshould\b|\bmust\b/)) return null;
  const pair = (name: T, a: number, z: number, unit: string): T => t(`${name.en}: ${n(a, 2)} ${unit}, in the film ${n(z, 2)} ${unit}.`, `${name.bn}: ${n(a, 2)} ${unit}, ফিল্মে ${n(z, 2)} ${unit}।`);
  if (has(/\bhow long\b.{0,24}\b(?:stop|brake)\b|\bhow much time\b|\btime\b.{0,12}\bhow much\b|\bhow many seconds\b/) && !has(/\broad\b|\breaction\b/)) return { tells: "time", says: [pair(t("Seconds with the brakes on", "ব্রেক চলার সময়"), mine.takes, film!.takes, "s")] };
  if (has(/\bhow (?:far|many metres|much (?:\w+ )?(?:road|metres|space|room|further))\b|\bwhat (?:is|was) the (?:\w+ ){0,2}(?:brake|stop|reaction|total)(?: \w+)? road\b|\broad\b.{0,14}\bhow much\b/)) return { tells: "parts", says: [pair(t("Reacting", "প্রতিক্রিয়ায়"), mine.react, film!.react, "m"), pair(t("Braking", "ব্রেকে"), mine.brake, film!.brake, "m"), pair(t("The whole stop", "পুরো থামা"), mine.total, film!.total, "m")] };
  return null;
}
