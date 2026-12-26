import type { Quantity } from "../investigate/propose.ts";
import type { Memory } from "./memory.ts";

/**
 * Short messages that only make sense after what came before: "ager obosthay niye jao", "compare them", "yes", "again".
 * Each becomes the plain sentence that the film reader already knows. When two meanings are possible, Phi asks.
 */
export type Follow = { say: string } | { restore: Quantity } | { ask: "yes" | "more" };

const latin = (list: string) => new RegExp(`(?<![a-z])(?:${list})(?![a-z])`);
const FIRST = latin("originals?|original ta|mul|mool|asol|ashol|shuru(?:r|te|ta)?|suru(?:r|te|ta)?|prothom(?:er|e|ta)?|start(?:ing)?|beginning|very first|film(?:er)?|default|normal|reset|everything|shob(?: ?kichu)?|sob(?: ?kichu)?");
const FIRST_BN = /মূল|আসল|শুরু|প্রথম|ফিল্মের|সব ?কিছু|সবকিছু|সবটা/;
const BACK = latin("go back|back|return|restore|reset|bring|take me|fire|phire|firiye|phiriye|ferot|pherot|niye (?:jao|cholo|asho|esho)|ano|undo|revert|as it was|how it was|like it was|as before|like before|ek dhap (?:pechone|pichone|piche)|(?:pechone|pichone|piche) jao|moto kore? ?(?:dao|daw|koro)|moto koro");
const BACK_BN = /ফির|পেছনে|পিছনে|পিছিয়ে|ফেরত|নিয়ে (?:যাও|চলো|আসো|এসো)|আনো|আগের মতো করে? ?(?:দাও|করো|দিন)|আগের মতো করো/;
const PAST = latin("ager(?: ta| obostha\\w*| moto\\w*)?|agerta(?:y|te|r)?|previous|before|last (?:one|run|setting|change|step)|earlier");
const PAST_BN = /আগের/;
const COMPARE = latin("compare|comparison|side by side|both (?:runs|cars|drives)|tulona|pasha ?pashi|pashapashi|difference(?: ta)?|diff|versus|vs");
const COMPARE_BN = /তুলনা|পাশাপাশি|পার্থক্য|তফাত/;
const PLAIN = latin("(?:in )?(?:simpler|easier|simple|easy|plain)(?: words?| terms?| language| way)?|easily|dumb it down|like i'?m (?:five|six|ten|a kid|a child|stupid|dumb)|sho?ho?j\\w*|easy(?:vabe| kore)?|bujh\\w* (?:na|nai|ni|parchi na|pari ?na)|bujhini|do ?n'?t (?:get|understand)|not get|still confused|confus\\w+|huh|mathay dhuk\\w* na");
const PLAIN_BN = /সহজ|বুঝ(?:ি|লাম|তে পার(?:ছি|ি|লাম))? ?(?:না|নি)|বুঝিনি|মাথায় ঢুক/;
const PART: Partial<Record<Quantity, RegExp>> & Record<string, RegExp> = { speed: /(?<![a-z])(?:speed|goti|beg)(?![a-z])|বেগ|গতি|স্পিড/, deceleration: /(?<![a-z])(?:brakes?|braking)(?![a-z])|ব্রেক/, reaction: /(?<![a-z])(?:reaction|driver)(?![a-z])|প্রতিক্রিয়া|চালক|ড্রাইভার|রিঅ্যাকশন/, distance: /(?<![a-z])(?:road|wall|rasta|distance)(?![a-z])|রাস্তা|দেয়াল|দূরত্ব/ };
const YES = /^(?:(?:oh|ok|okay|well|phi|bhai|and) )*(?:yes|yeah|yep|yup|yea|ya|sure|sure thing|of course|please do|do it|do that|go ahead|show me|show it|let'?s (?:do it|go|see)|ha|haa|haan|hae|hya|hyan|ji|dekhao|koro|kore dao|cholo|হ্যাঁ|হ্যা|হুম|জি|দেখাও|করো|চলো|করে দাও)(?: (?:please|plz|phi|bhai|dekhao|koro|do it|দেখাও|করো|প্লিজ))*$/;
const MORE = /^(?:(?:ok|okay|and|yes|oh) )*(?:more|tell me more|go on|continue|and then|then|then what|keep going|next|aro|aro bolo|ar|tarpor|tar por|tarpore|আরও|আরো|আরও বলো|তারপর|এরপর|then ki)$/;
const AGAIN = /^(?:(?:ok|okay|and|now|yes|please) )*(?:again|once more|one more time|replay|repeat(?: it| that)?|run (?:it|that|this)(?: again)?|play (?:it )?again|do (?:it|that) again|show (?:it|that|me)(?: again)?|abar|abar (?:dekhao|chalao|koro)|আবার|আবার (?:দেখাও|চালাও|করো))(?: (?:please|plz))?$/;

/** `did`: what Phi did last. `changed`: another drive is on the screen. */
export function followOf(text: string, did: string | null, changed: boolean): Follow | null {
  if (/\d|[০-৯]/.test(text)) return null;
  const x = text.toLowerCase().normalize("NFC").replace(/য়/g, "য়").replace(/ড়/g, "ড়").replace(/[’‘`]/g, "'").replace(/[^a-z'\u0980-\u09ff ]/g, " ").replace(/\s+/g, " ").trim(), count = x.split(" ").length;
  if (!x || count > 12 || /(?<![a-z])(?:english|bengali|bangla)(?![a-z])|ইংরেজি|বাংলা/.test(x)) return null;
  const has = (a: RegExp, b: RegExp) => a.test(x) || b.test(x), asks = /\b(?:why|how|what|keno|kivabe|kibhabe)\b|কেন|কীভাবে|কিভাবে/.test(x), wish = /\bif\b|jodi|যদি|\bbut\b|kintu|কিন্তু|(?<![a-z])(?:speed|brakes?|braking|reaction|road|driver|wall|goti|beg|rasta)(?![a-z])|বেগ|গতি|স্পিড|ব্রেক|প্রতিক্রিয়া|রাস্তা|চালক/.test(x);
  if (changed && /^(?:(?:and|so|ok|okay|ar|আর) )*(?:now|ebar|ekhon|এবার|এখন)$/.test(x)) return { say: "does the car stop now" };
  // "And if he isn't?" takes the last change away again.
  if (changed && count < 7 && /^(?:(?:hmm|and|but|ok|okay|ar|আর|কিন্তু|kintu) )*(?:if (?:he|she|it|they|the driver|the road)(?: is|'s| was| does| are)?(?: ?n'?t| not)|if not|without (?:it|that)|na hole|না হলে|তা না হলে)$/.test(x)) return { say: "undo" };
  if (changed && count < 7 && /^(?:what'?s|what (?:is|has|have|did)|kiki|ki ki|কী কী) .*\b(?:changed|different)\b/.test(x)) return { say: "compare this with the original" };
  if (YES.test(x)) return did === "change" ? { say: changed ? "compare this with the original" : "run it again" } : did ? { ask: "yes" } : null;
  if (MORE.test(x)) return did === "explain" || did === "do" ? { ask: "more" } : null;
  if (AGAIN.test(x)) return { say: "show this scene again" };
  if (!asks && !wish && count < 11 && has(COMPARE, COMPARE_BN)) return { say: "compare this with the original" };
  // "Slower" about the telling, not about the car
  if (!wish && /(?<![a-z])(?:slow|aste|dhire|asthe) (?:kore|kore kore)? ?(?:dekha\w*|bol\w*|bujha\w*|bishoy)|(?:আস্তে|ধীরে)(?: আস্তে| ধীরে)?(?: করে)? (?:দেখাও|বলো|বোঝাও|বুঝাও|বলবে|দেখান|বলুন)|\b(?:show|say|explain|tell)\b.{0,12}\b(?:slowly|slower)\b|\bslow down (?:please|a bit)\b/.test(x)) return { say: "explain it simpler" };
  // "Put the speed back as it was": one number of the film again, the rest stays.
  const parts = (Object.keys(PART) as Quantity[]).filter((q) => PART[q]!.test(x));
  if (changed && !asks && parts.length === 1 && !/\bif\b|jodi|যদি/.test(x) && has(BACK, BACK_BN) && (has(PAST, PAST_BN) || has(FIRST, FIRST_BN) || /\b(?:back|was|before|restore|reset)\b|ফির|ferot|fire/.test(x))) return { restore: parts[0] };
  // "What did I change?" with the verb of the student
  if (changed && count < 6 && /^(?:(?:ami|amra|আমি|আমরা) )?(?:ki|কী|কি)(?: ki| কী| কি)? (?:bodla\w*|change \w+|বদল\S*|পাল্ট\S*|পরিবর্তন \S+)$/.test(x)) return { say: "compare this with the original" };
  if (!asks && !wish && has(BACK, BACK_BN)) {
    if (has(FIRST, FIRST_BN)) return { say: "go back to the original" };
    if (has(PAST, PAST_BN) || count < 5) return { say: "undo" };
  }
  if (!wish && count < 11 && !/\bback\b/.test(x) && has(PLAIN, PLAIN_BN) && !/(?<![a-z])(?:triangle|area|graph|code|formula|tribhuj)(?![a-z])|ত্রিভুজ|ক্ষেত্রফল|গ্রাফ|কোড|সূত্র/.test(x)) return { say: "explain it simpler" };
  return null;
}

/**
 * Longer messages without a new number. `s` is the message in the small vocabulary of film.ts.
 * "I want to change the reaction and look again" names no amount, so Phi asks. Numbers that are on the screen already are no wish.
 */
const why0 = (s: string) => /\bwhy\b|\breason\b/.test(s);
export type Steer = { say: string } | { tell: "outcome" } | { tell: "value"; of: Quantity } | { tell: "needed"; of: "speed" | "distance" | "deceleration" | "reaction" };
const NAMED: Record<Quantity, string> = { speed: "speed", distance: "road", deceleration: "brake", reaction: "reaction time", decision: "decision" };
export function steerOf(raw: string, s: string, kinds: Quantity[], m: Memory): Steer | null {
  const has = (re: RegExp) => re.test(s), count = s.split(" ").length, numbers = (s.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (count > 40 || has(/\bcode\b|\bpython\b|\bcompare\b|\bgraph\b|\btriangle\b|\bexplain\b/)) return null;
  // "Show me both side by side"
  if (!numbers.length && m.experiment && count < 26 && (has(/\bside by side\b|\bcomparison\b/) || /পাশাপাশি|pashapashi/.test(raw)) && !has(/\bwhy\b|\bif\b/)) return { say: "compare this with the original" };
  // "Do it again but faster"
  const redo = /\bagain\b,? (?:but |only |just )?(?:a bit |a little |much |make it |with )?(faster|slower)\b/.exec(s) ?? /\b(faster|slower)\b.{0,10}\bagain\b/.exec(s);
  if (redo && !numbers.length && !has(/\bbrake\b|\breaction\b/) && count < 14) return { say: `make the car ${redo[1]}` };
  // "Why does it stop so quick?", "how did you get the time it takes to stop?", "20 m/s over 60 m, how long to stop?"
  if (count < 9 && has(/\bwhy\b/) && has(/\bstop\b/) && has(/\bquick(?:ly)?\b|\bfast\b|\bsoon\b|\bsudden\w*/)) return { say: "how do the brakes slow the car down" };
  if (count < 26 && !why0(s) && has(/\bhow\b/) && has(/\btime\b|\bhow long\b/) && has(/\bstop\b|\bthama\b/) && !has(/\bif\b|\bset\b|\bchange\b|\bmore\b|\bless\b/) && numbers.every((x) => [...Object.values(m.current)].some((y) => Math.abs(x - y) < 0.06)) && (numbers.length > 0 || has(/\bhow (?:do|did|does|can)? ?(?:you|i|we) (?:get|got|calculate|find)\b/))) return { say: "how long does the car need to stop" };
  // Lengths of the picture: "something about 14 m"
  if (count < 7 && numbers.length === 1 && [14, 21, 25].includes(numbers[0]) && !has(/\broad\b|\bwall\b|\bset\b|\bmake\b|\bif\b|\bspeed\b|\bbrake\b|\btry\b|\bwhat about\b|\bnow\b/) && (/\b\d+ metres\b/.test(s))) return { say: `why ${numbers[0]} metres` };
  const here = [...Object.values(m.current), m.current.speed * 3.6], old = numbers.every((x) => here.some((y) => Math.abs(x - y) < 0.06));
  const moves = has(/\b(?:more|less|extra|add|increase|reduce|decrease|raise|lower|double|half|triple|twice|times|faster|slower|stronger|weaker|longer|shorter|earlier|later|wet|dry|tired|immediately)\b/), why = has(/\bwhy\b|\breason\b|\bbecause\b/);
  // The whole drive is described again: what matters is how it ends.
  if (numbers.length > 2 && old && !moves && !why && new Set(kinds).size > 1 && !has(/\bchange\b|\bmean\b|\bmaths?\b|\bcalculat\w*/)) return { tell: "outcome" };
  const alters = has(/\b(?:change|changed|changing|changes|different|other|another|new)\b/) || /পাল্টা|বদল|পরিবর্তন|অন্য (?:মান|সংখ্যা|গতি)/.test(raw), wants = has(/\b(?:want|can|could|let|if|try|again|see|test|run|please)\b/) || /(?<![a-z])(?:chai|jay|jabe|dekh\w*|kori|korle|koro)(?![a-z])|চাই|দেখ|করি|যায়|যদি/.test(raw);
  // "Is the average speed 10 m/s?" is about the triangle, no wish.
  if (has(/\baverage\b/) && kinds.includes("speed") && !has(/\bif i\b|\bset\b|\bmake\b/)) return { say: "what is the average speed" };
  // "What is the longest reaction with which it still stops?" People also call it the minimum.
  if (kinds.includes("reaction") && has(/\b(?:what|how much|how long)\b/) && has(/\bminimum\b|\bmaximum\b|\blongest\b|\bshortest\b|\bat most\b/) && has(/\bstop\b|\bsafe\b/)) return { tell: "needed", of: "reaction" };
  const values = has(/\b(?:number|numbers|value|values|parameter|parameters|setting|settings|amount|variable|variables)\b/) || /সংখ্যা|মান(?:গুলো)?(?= |$)/.test(raw), vary = kinds.filter((q) => q !== "decision");
  if (old && alters && wants && !moves && !why && count < 26 && (vary.length || values) && !has(/\bhow (?:does|do|did|will|would|can|could|much|far|long)\b.{0,30}\bchange|\bmade of\b|\bi think\b|\bmaybe\b|\bwhat changed\b|\bdid i change\b|\bcrash\b|\bstop\b/)) return { say: new Set(vary).size === 1 ? `change the ${NAMED[vary[0]]}` : "can i change something" };
  if (/\bimpact\b/.test(raw) && has(/\bhow (?:fast|hard)\b/) || has(/\bhow (?:fast|hard)\b.{0,24}\b(?:hit|crash)\b/) && !why && !moves && !alters && old && count < 12) return { tell: "outcome" };
  // "How much is the minimum?" goes on with what was changed last.
  if (m.last && m.last !== "decision" && m.last !== "reaction" && !kinds.length && !numbers.length && count < 8 && has(/\bhow much\b|\bwhat\b/) && has(/\bminimum\b|\bmaximum\b|\bat least\b|\bat most\b/)) return { tell: "needed", of: m.last };
  if (numbers.length || moves || alters) return null;
  if (count < 12 && !why && kinds[0] === "deceleration" && new Set(kinds).size === 1 && has(/\bhow (?:much )?(?:strong|hard|powerful)\b|\bhow much (?:hard|strong|power|force)\b/)) return { tell: "value", of: "deceleration" };
  if (count < 14 && !why && kinds[0] === "speed" && has(/\bnow\b/) && has(/\bhow (?:much|fast)\b|\bwhat\b/) && !has(/\bstop\b|\bcrash\b|\bneed/)) return { tell: "value", of: "speed" };
  // "How does this car stop before the wall?"
  if (count < 13 && (why || has(/\bhow\b/)) && !/মুহূর্ত/.test(raw) && has(/\bcar\b/) && has(/\bstop\b|\bcrash\b/) && !has(/\bbrake\b|\breaction\b|\broad\b|\bmoment\b|\btime\b|\bmuch\b|\bfar\b|\blong\b|\bsecond\b|\bother\b|\bif\b|\bearlier\b|\bdriver\b/)) return { say: "why does the car crash" };
  return null;
}
