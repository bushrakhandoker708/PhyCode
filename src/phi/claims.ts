import { REACTION } from "../labs/brake.ts";
import { ends, sideOf, type Experiment, type Setup, type Side } from "../investigate/propose.ts";
import { ROAD } from "../investigate/stop.ts";
import { t, type T } from "./words.ts";

/**
 * A student states something: "because the driver reacts more slowly", "the braking distance only doubles", "I think it will stop".
 * A rule finds what the sentence is about and what it says of it. The two calculated drives decide whether that is so, never the rule.
 * A wrong statement never gets a yes, and it never changes the experiment. What cannot be compared is called open.
 */
type Subject = "reactTime" | "reactRoad" | "brakeTime" | "brakeRoad" | "grip" | "total" | "speed" | "room" | "mass" | "outcome" | "squared";
type Says = { is: "same" } | { is: "more" } | { is: "less" } | { is: "times"; k: number } | { is: "stops" } | { is: "crashes" } | { is: "true" };
export interface Claim {
  about: Subject | null;
  says: Says | null;
  /** "Because ...": offered as the reason of what is on the screen. */
  cause: boolean;
  /** "It will ...", "I guess ...": said before looking. */
  guess: boolean;
  /** Only a plain sentence, such as "speed is double". It may also be a wish. */
  bare: boolean;
}
export interface Judged {
  verdict: "right" | "wrong" | "open";
  says: T[];
  /** The written explanation that belongs to it. */
  note: string | null;
}

const LEAD = /^(?:(?:so|now|but|and|oh|ok|okay|well|no|yes|maybe|perhaps|hmm|then) ?,? ?)*/;
const CAUSE = /^(?:is|was)? ?(?:it|that|this)?(?:'?s| is| was)? ?(?:just |only |all |probably |maybe )*(?:because|cause|cuz|due to)\b|\bthe reason is\b|^(?:কারণ|karon)(?!\S)|(?:বলে|তাই|জন্য|জন্যই|\bbole|\btai|\bjonno|\bjonne)(?: ?(?:তো|to|na|না))? ?[?।.!]*$/;
const GUESS = /\bi (?:guess|think|believe|bet|predict|expect|suppose|assume|say)\b|\bi'd (?:say|guess)\b|\bmy (?:guess|prediction)\b|\b(?:it|the car|he|she|they|this car|my car)(?:'ll| will| is going to| won'?t)\b|\bprobably\b|মনে হয়|\bmone hoy\b|আমার ধারণা/;
const TAG = /(?:,? ?(?:right|correct|true|yes|no|isn'?t it|doesn'?t it|don'?t they|innit|তাই না|ঠিক তো|tai na|thik to))? ?[?.!।]*$/;
const ASKS = /\b(?:what|why|how|which|where|when|who|show|give|make|set|change (?:the|it)|try|explain|tell|let'?s|can|could|please|keno|ki hobe|koto|kivabe|dekhao|dao|bolo)\b|কেন|কীভাবে|কিভাবে|কত|কোন|কোথা|কী হবে|কি হবে|দেখাও|দাও|বলো|বোঝাও/;

/** Joins two statements in one sentence. Every part must fit on its own before the whole gets a yes. */
const JOIN = /\b(?:because|since|so that|so|therefore|thus|hence|but|and|even though|although|though|while|which|making|(?<!same )as(?! (?:long|strong|fast|much|many|good|high|well|far|before|weak|the (?:first|second|other|film)))|after|when|if|unless|despite|due to|regardless|karon|tai|tahole|kintu|ar|jodi|jokhon|tokhon|o|ebong)\b|,|;|\.(?!\d)|।|কারণ|(?:^|\s)তাই(?=\s)|তাহলে|কিন্তু|এবং|(?:^|\s)আর(?=\s)|যদি|যদিও|যেহেতু|হলেও|(?:হওয়ার|করার|যাওয়ার|কমার|বাড়ার) (?:কারণে|ফলে)/;
/** The words of a request. Without one, a longer sentence only states something. */
const REQUEST = /^(?:please |can you |just )?(?:increase|reduce|raise|lower|decrease|cut|use|put|add|remove|keep|go|halve|double|triple|turn|take|start|compare|say)\b|\b(?:korben|bolben|simpl\w*|easier|bujh\w*|confus\w*)\b|বুঝ|সহজ|\b(?:koro|korun|dekhi|dekhao|dao|hok|want|run|new|instead|suppose|imagine|double the|halve the|slow the|speed up)\b|করো|করুন|দেখি|দেখান|হোক|চাই|পারবে|দিন/;
/** What is left of "it is only because ..." when the reason is cut off. */
const EMPTY = /^(?:(?:is|was|it|it'?s|that|that'?s|this|the reason|just|only|all|probably|maybe|right|ok|okay|yes|no|to|na|না|তো|বলে|bole|kore|করে)\s*)+$/;
/** Speaks about the film's car or the slower one: then "more" and "less" turn round, and Phi does not guess which. */
const THE_OTHER = /\bfirst\b|\boriginal\b|\bslower car\b|\bslow car\b|\bstronger brakes\b|\bprothom\b|প্রথম|ধীর গাড়ি|আস্তে গাড়ি/;
/** Which car is meant, and by that no statement about its speed. */
const THIS_ONE = /\b(?:the |this )?(?:second|faster|fast|new|quicker|other)(?: one| car)\b|\bthe car (?:with|at|going|travell?ing at) (?:the )?(?:\d+ m\/s|(?:weaker|weak) brakes|(?:slower|longer) reaction(?: time)?)|দ্বিতীয় গাড়ি\S*|দ্রুত গাড়ি\S*/g;

export interface Statement extends Claim {
  parts: { about: Subject | null; says: Says | null }[];
}
/** Null when the sentence asks for something instead of stating it. `plain` is the small vocabulary of film.ts. */
export function statementIn(text: string, plain: (x: string) => string): Statement | null {
  const raw = text.toLowerCase().normalize("NFC").replace(/[’‘`]/g, "'").trim().replace(LEAD, "").trim(), s = plain(text);
  const count = raw.split(/\s+/).length, asks = ASKS.test(raw.replace(TAG, "").replace(/\b(?:will|would|to|it|that|which|does|must) (?:make|set|show|give|change|explain)s?\b/g, " ")), mark = /\?\s*$/.test(raw);
  const cause = CAUSE.test(raw), guess = GUESS.test(raw), tag = /(?:right|correct|true|isn'?t it|doesn'?t it|don'?t they|তাই না|ঠিক তো|tai na|thik to) ?[?.!।]*$/.test(raw) && count > 3;
  const yesNo = /^(?:is|are|does|do|did|was|were)\b/.test(raw) && !/\b(?:affect|matter|depend|relate|always|every|mean|have to)\b/.test(raw);
  const so = /^\s*(?:so|then)\b/i.test(text);
  const states = /^(?:the|it|its|his|her|both|he|she|they|drivers?|brakes?|braking|reaction|speed|stopping|a|one|this car|my car|only|chalok|gari)\b/.test(raw) && (so || !mark)
    // "Brakes half as strong" and "speed double" name a wish. A statement has a verb.
    && /\b(?:is|are|was|were|does|did|has|will|[a-z]+(?:s|ed)|hold|react|need|stay|grow|get|take|double|brake)\b/.test(raw.replace(/^(?:the )?(?:brakes?|braking|speed|reaction|drivers?|road)\b/, "").replace(/\b(?:as|metres|meters|seconds|times|less|please|brakes|this)\b/g, ""));
  if (/^(?:why|what|how)\b/.test(raw) || (asks && !cause)) return null;
  // Longer sentences that ask for nothing: whatever they hold, they are no wish.
  const long = count > 7 && !mark && !REQUEST.test(raw);
  if (!(cause || guess || tag || yesNo || states || long)) return null;
  const parts = raw.replace(TAG, "").replace(/^(?:i|my) (?:guess|think|believe|bet|predict|expect|suppose|assume|say)(?: that| is)?\b|আমার মনে হয়|মনে হয়|\bamar mone hoy\b|\bmone hoy\b/, " ").split(JOIN).map((x) => (x ?? "").trim()).filter((x) => /[a-z\u0980-\u09ff]{2}/.test(x) && !EMPTY.test(x)).map((x) => part(x, plain));
  const only = parts.length === 1 ? parts[0] : null, known = parts.some((x) => x.says);
  if (!cause && !guess && !tag && !long && !known) return null;
  if ((yesNo || states) && !(cause || guess || tag || long) && /\bif\b/.test(s)) return null;
  return { about: only?.about ?? null, says: only?.says ?? null, cause, guess, bare: !(cause || guess || tag || yesNo || long), parts };
}
function part(raw: string, plain: (x: string) => string): { about: Subject | null; says: Says | null } {
  const s = plain(raw.replace(THIS_ONE, " it "));
  const about = subject(s), says = about && predicate(s, about);
  if (!about || !says) return { about, says: null };
  // Two quantities in one part, such as "the reaction time made the car speed up": which one is meant stays open.
  const named = [/\breaction\b|\bdriver\b/, /\bbrake\b|\bgrip\b/, /\bspeed\b|\bfaster\b/, /\bmass\b/].filter((re) => re.test(s)).length;
  if (THE_OTHER.test(raw) && says.is !== "same") return { about, says: null };
  return { about, says: named > 1 && about !== "squared" ? null : says };
}
function subject(s: string): Subject | null {
  const is = (re: RegExp) => re.test(s);
  if (is(/\bmass\b/)) return "mass";
  if (is(/\bsquared\b|\bspeed (?:is |are |has )?(?:count\w*|used|there|matters?|appears?)\b.*\bdouble\b|\bv\*\*2/)) return "squared";
  if (is(/\breaction (?:road|part|metres)\b|\broad\b.{0,12}\bwhile (?:the driver )?reaction\b/)) return "reactRoad";
  if (is(/\bbrake (?:road|part|metres)\b/)) return "brakeRoad";
  if (is(/\bbrake (?:[\u0980-\u09ff]+ |kor\w* )?time\b|\btime to (?:brake|stop)\b|\bstop time\b|\bbrake (?:for )?(?:a )?(?:longer|shorter|more time|more seconds|double as long)\b|\b(?:takes?|needs?) (?:\w+ ){0,2}(?:longer|more time) to (?:stop|brake)\b/)) return "brakeTime";
  if (is(/\breaction\b|\btired\b|\bdriver\b/)) return "reactTime";
  if (is(/\bbrake\b|\bgrip\b|\bwet\b/)) return "grip";
  if (is(/\bwall\b.*\b(?:further|closer)\b|\broad (?:is |was |got |becomes? )?(?:longer|shorter|more|less|the same|same)\b/)) return "room";
  if (is(/\bstop road\b|\btotal\b|\b(?:needs?|takes?|lagbe|লাগবে|লাগে)\b.*\b(?:road|metres|times|double|triple|more|longer)\b/)) return "total";
  if (is(/\bcrash\b|\bwall\b|\bstop\b/)) return "outcome";
  if (is(/\bspeed\b|\bfaster\b|\bslower\b|\bfast\b/)) return "speed";
  return null;
}
function predicate(s: string, about: Subject): Says | null {
  const is = (re: RegExp) => re.test(s), not = is(/\bnot\b|\bnever\b|\bwon't\b|\bwithout\b/);
  if (about === "squared") return not ? null : { is: "true" };
  if (about === "outcome") return is(/\b(?:closer|further|farther|late|later|sooner|earlier|before|after|more|less|longer|shorter|near|almost|how)\b|\d/) ? null : is(/\bstop\b/) ? { is: not ? "crashes" : "stops" } : is(/\bcrash\b|\bwall\b/) ? { is: not ? "stops" : "crashes" } : null;
  if (is(/\bsame\b|\bconstant\b|\bequal\b|\bunchanged\b|\bstays?\b/) || (not && is(/\bchange\b|\bmore\b|\bincrease\b|\bdifferent\b/))) return not && is(/\bsame\b/) ? null : { is: "same" };
  if (not) return null;
  const times = /(\d+(?:\.\d+)?) times\b/.exec(s);
  const k = is(/\bdouble\b/) ? 2 : is(/\btriple\b/) ? 3 : is(/\bhalf\b/) ? 0.5 : times ? Number(times[1]) : null;
  if (k) return { is: "times", k };
  // A slow driver needs more time, slow brakes hold less.
  if (about === "reactTime") return is(/\bslow\w*\b|\blater\b|\btired\b|\blonger\b|\bmore\b|\bincrease\b/) ? { is: "more" } : is(/\bfast\w*\b|\bquick\w*\b|\bsooner\b|\bearlier\b|\bless\b|\bshorter\b/) ? { is: "less" } : null;
  if (about === "grip") return is(/\bweak\w*\b|\bless\b|\bworse\b|\bbad\b|\bslow(?:er|ly)?\b|\bwet\b/) ? { is: "less" } : is(/\bstrong\w*\b|\bbetter\b|\bharder\b|\bmore\b/) ? { is: "more" } : null;
  if (is(/\bmore\b|\blonger\b|\bincrease\b|\bfurther\b|\bfaster\b|\bfast\b|\bhigher\b|\bbigger\b|\blarger\b|\bgrows?\b/)) return { is: "more" };
  if (is(/\bless\b|\bshorter\b|\bslower\b|\bsmaller\b|\bcloser\b|\blower\b/)) return { is: "less" };
  return null;
}

/** With another speed the engine lets both drivers decide at the start. That is a second change, so it is said. */
export const BOTH_START = t("Here both drivers decide at the start. Otherwise a fast car would reach the wall before anybody brakes.", "এখানে দুই চালকই শুরুতে সিদ্ধান্ত নেয়। নইলে দ্রুত গাড়িটা কেউ ব্রেক করার আগেই দেয়ালে পৌঁছে যেত।");
/** What the learner has changed, against the car of the film: the values and what follows from them. */
export function againstFilm(e: Experiment): T {
  // With several changes both cars get the learner's road. The film itself has 60 m.
  const film: Setup = { ...e.film, road: { ...e.film.road, D: ROAD.D } }, [a, b] = [sideOf(film), sideOf(e.other)];
  const all = [["speed", "speed"], ["room", "distance"], ["grip", "deceleration"], ["reactTime", "reaction"]] as const;
  const list = all.filter(([, q]) => e.changed.includes(q)).map(([id]) => NAME[id]).map(({ name, unit, of }) => t(`${lower(name.en)} from ${n(of(a), 2)} to ${n(of(b), 2)} ${unit}`, `${name.bn} ${n(of(a), 2)} থেকে ${n(of(b), 2)} ${unit}`));
  if (e.changed.includes("decision")) list.push(t(`the decision from ${n(film.wait, 2)} to ${n(e.other.wait, 2)} s`, `সিদ্ধান্ত ${n(film.wait, 2)} থেকে ${n(e.other.wait, 2)} s`));
  const start = e.changed.includes("speed") && !e.changed.includes("decision") ? t(`${BOTH_START.en} `, `${BOTH_START.bn} `) : null;
  return t(`You changed ${list.map((x) => x.en).join(", ")}. Reacting takes ${n(b.react)} m in place of ${n(a.react)} m, braking ${n(b.brake)} m in place of ${n(a.brake)} m. ${start?.en ?? ""}The car with the film's numbers ${ends(a).en}. Yours ${ends(b).en}.`,
    `তুমি বদলেছ: ${list.map((x) => x.bn).join(", ")}। প্রতিক্রিয়ায় ${n(a.react)} m এর বদলে ${n(b.react)} m লাগে, ব্রেকে ${n(a.brake)} m এর বদলে ${n(b.brake)} m। ${start?.bn ?? ""}ভিডিওর সংখ্যার গাড়িটা ${ends(a).bn}। তোমার গাড়ি ${ends(b).bn}।`);
}
const n = (x: number, d = 1) => String(Number(x.toFixed(d)));
const NAME: Record<Exclude<Subject, "outcome" | "mass" | "squared">, { name: T; unit: string; of: (s: Side) => number; note: string }> = {
  reactTime: { name: t("The reaction time", "প্রতিক্রিয়ার সময়"), unit: "s", of: (s) => s.setup.reaction, note: "driver" },
  reactRoad: { name: t("The road while reacting", "প্রতিক্রিয়ার সময়ের রাস্তা"), unit: "m", of: (s) => s.react, note: "driver" },
  brakeTime: { name: t("The time of braking", "ব্রেকের সময়"), unit: "s", of: (s) => s.takes, note: "stoptime" },
  brakeRoad: { name: t("The braking part", "ব্রেকের অংশ"), unit: "m", of: (s) => s.brake, note: "square" },
  grip: { name: t("The braking", "ব্রেকের জোর"), unit: "m/s²", of: (s) => s.setup.road.a, note: "brakes" },
  total: { name: t("The way from the decision to a stand", "সিদ্ধান্ত থেকে থামা পর্যন্ত রাস্তা"), unit: "m", of: (s) => s.react + s.brake, note: "parts" },
  speed: { name: t("The speed", "বেগ"), unit: "m/s", of: (s) => s.setup.road.v, note: "square" },
  room: { name: t("The road to the wall", "দেয়াল পর্যন্ত রাস্তা"), unit: "m", of: (s) => s.setup.road.D, note: "room" },
};
const PARTLY = t("You say several things at once. I cannot check all of them, so I say neither yes nor no. This much is certain:", "তুমি একসাথে কয়েকটা কথা বলছ। সবগুলো যাচাই করতে পারছি না, তাই হ্যাঁ বা না কোনোটাই বলছি না। এটুকু নিশ্চিত:");
const OPEN = t("I cannot check that sentence with these two drives, so I say neither yes nor no.", "এই দুটো গাড়ি দিয়ে তোমার কথাটা যাচাই করতে পারছি না, তাই হ্যাঁ বা না কোনোটাই বলছি না।");

/** "Twice the speed needs twice the road" brings its own condition. */
function own(s: string): Experiment | null {
  const m = /\bif\b.*?\bspeed\b.*?\b(double|triple|half)\b|\b(double|triple|half) (?:the |as |of )?(?:speed|fast)\b/.exec(s);
  if (!m) return null;
  const k = { double: 2, triple: 3, half: 0.5 }[m[1] ?? m[2]]!;
  const film: Setup = { road: ROAD, wait: 0, reaction: REACTION };
  return { film, other: { ...film, road: { ...ROAD, v: ROAD.v * k } }, changed: ["speed"] };
}
/** The condition is cut off before the rest is judged: "if I double the speed, the braking part doubles". */
export function conditionOf(s: string): { rest: string; experiment: Experiment } | null {
  const experiment = own(s);
  if (!experiment) return null;
  const rest = s.replace(/\bif\b.*?(?:\b(?:double|triple|half)\b(?: (?:the|as|of))?(?: (?:speed|fast))?|,)|\b(?:double|triple|half) (?:the |as |of )?(?:speed|fast)\b/, " ").replace(/\s+/g, " ").trim();
  return rest ? { rest, experiment } : null;
}

/** A verdict only when every part of the sentence can be checked. Otherwise Phi shows what the drives say, and gives neither yes nor no. */
export function judge(c: Statement, experiment: Experiment | null): Judged {
  if (c.parts.length < 2) return judgeOne(c, experiment);
  const all = c.parts.map((x) => judgeOne({ ...c, ...x, cause: false }, experiment));
  const wrong = all.find((x) => x.verdict === "wrong");
  if (wrong && all.every((x) => x.verdict !== "open")) return wrong;
  if (all.every((x) => x.verdict === "right")) return { verdict: "right", note: all[all.length - 1].note, says: all.flatMap((x) => x.says).slice(0, 2) };
  const sure = all.filter((x) => x.verdict !== "open");
  return { verdict: "open", note: null, says: sure.length ? [PARTLY, sure[0].says[0]] : [OPEN] };
}
function judgeOne(c: Claim, experiment: Experiment | null): Judged {
  if (c.about === "mass") return { verdict: "wrong", note: "mass", says: [t("The mass is a good thing to ask about, but both cars have the same mass here, and it is not in the equation.", "ভরের কথা ভাবা ভালো, কিন্তু এখানে দুটো গাড়ির ভর একই, আর সমীকরণে ভর নেই।"), TRY] };
  if (!c.about || !c.says) return { verdict: "open", note: null, says: [OPEN] };
  if (c.about === "squared") return !experiment || experiment.changed.includes("speed")
    ? { verdict: "right", note: "square", says: [t("The speed counts twice in the braking part: once for the longer time, once for the higher average speed.", "ব্রেকের অংশে বেগ দুবার গোনা হয়: একবার বেশি সময়ের জন্য, একবার বেশি গড় বেগের জন্য।")] }
    : { verdict: "wrong", note: "square", says: [t("It is true that the speed counts twice in the braking part. But both cars drive at the same speed here, so it is not the reason for this difference.", "ব্রেকের অংশে বেগ দুবার গোনা হয়, এটা সত্যি। কিন্তু এখানে দুটো গাড়ির বেগ একই, তাই এই পার্থক্যের কারণ এটা নয়।"), TRY] };
  const side: [Side, Side] | null = experiment ? [sideOf(experiment.film), sideOf(experiment.other)] : null;
  if (c.about === "outcome") {
    if (!side) return { verdict: "open", note: null, says: [t("Keep that guess. The film shows it.", "এই অনুমানটা মনে রাখো। ভিডিওতেই দেখা যাবে।")] };
    const right = (c.says.is === "stops") === !side[1].run.touch;
    return { verdict: right ? "right" : "wrong", note: null, says: [t(`With your numbers the car ${ends(side[1]).en}.`, `তোমার সংখ্যায় গাড়িটা ${ends(side[1]).bn}।`)] };
  }
  const { name, unit, of, note } = NAME[c.about];
  // Without an experiment the film's two cars are the same in everything except the moment of the decision.
  if (!side) {
    if (c.says.is === "times" || !["reactTime", "grip", "speed", "room"].includes(c.about)) return { verdict: "open", note: c.about === "brakeRoad" || c.about === "total" ? null : note, says: [OPEN] };
    const value = { reactTime: REACTION, grip: ROAD.a, speed: ROAD.v, room: ROAD.D }[c.about as "grip"];
    const right = c.says.is === "same";
    return { verdict: right ? "right" : "wrong", note: right ? note : "same", says: [t(`${name.en} is ${n(value, 2)} ${unit} for both cars of the film.`, `ভিডিওর দুটো গাড়ির জন্যই ${name.bn} ${n(value, 2)} ${unit}।`), ...(right ? [] : [TRY])] };
  }
  const [a, b] = [of(side[0]), of(side[1])], same = Math.abs(a - b) < 1e-6, k = a > 1e-9 ? b / a : NaN;
  const fits = c.says.is === "same" ? same : c.says.is === "more" ? b > a + 1e-6 : c.says.is === "less" ? b < a - 1e-6 : c.says.is === "times" ? Math.abs(k - c.says.k) < 0.02 : false;
  const fact = same ? t(`${name.en} is ${n(a, 2)} ${unit} in both drives`, `দুটোতেই ${name.bn} ${n(a, 2)} ${unit}`)
    : t(`${name.en} goes from ${n(a, 2)} to ${n(b, 2)} ${unit}${Number.isFinite(k) ? `, that is ${n(k, 2)} times` : ""}`, `${name.bn} ${n(a, 2)} থেকে ${n(b, 2)} ${unit} হয়${Number.isFinite(k) ? `, মানে ${n(k, 2)} গুণ` : ""}`);
  const why = c.about === "brakeRoad" && !experiment!.changed.includes("speed") ? "brakes" : c.about === "grip" && same && experiment!.changed.includes("speed") ? "square" : c.about === "reactTime" && same ? null : note;
  if (!fits) return { verdict: "wrong", note: why, says: [c.cause && same ? t(`That would be a good reason, but ${lower(fact.en)}. So it cannot be the cause here.`, `কারণটা ভাবার মতো, কিন্তু ${fact.bn}। তাই এখানে এটা কারণ হতে পারে না।`) : t(`${fact.en}.`, `${fact.bn}।`), TRY] };
  // A true sentence is not yet the whole reason.
  if (c.cause && c.about === "brakeTime" && experiment!.changed.includes("speed")) return { verdict: "right", note: "square", says: [t(`That is true, and it is one half of the reason. ${fact.en}. What else is higher while the car brakes?`, `কথাটা সত্যি, আর এটা কারণের অর্ধেক। ${fact.bn}। ব্রেকের সময় আর কী বেশি থাকে?`)] };
  if (c.cause && same) return { verdict: "wrong", note: why, says: [t(`${fact.en}. What is the same in both cannot make the difference.`, `${fact.bn}। যা দুটোতেই একই, তা পার্থক্য তৈরি করতে পারে না।`), TRY] };
  return { verdict: "right", note: why, says: [t(`${fact.en}.`, `${fact.bn}।`)] };
}
const lower = (x: string) => x[0].toLowerCase() + x.slice(1);
const TRY = t("Compare the two cars in the picture part by part and try once more. Or ask me why.", "ছবিতে দুটো গাড়ির প্রতিটা অংশ মিলিয়ে দেখো, তারপর আবার চেষ্টা করো। অথবা আমাকে জিজ্ঞেস করো কেন।");
