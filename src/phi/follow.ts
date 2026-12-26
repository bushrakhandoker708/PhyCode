import type { Quantity } from "../investigate/propose.ts";
import type { Memory } from "./memory.ts";

/**
 * Short messages that only make sense after what came before: "ager obosthay niye jao", "compare them", "yes", "again".
 * Each becomes the plain sentence that the film reader already knows. When two meanings are possible, Phi asks.
 */
export type Follow = { say: string } | { ask: "yes" | "more" };

const latin = (list: string) => new RegExp(`(?<![a-z])(?:${list})(?![a-z])`);
const FIRST = latin("originals?|original ta|mul|mool|asol|ashol|shuru(?:r|te|ta)?|suru(?:r|te|ta)?|prothom(?:er|e|ta)?|start(?:ing)?|beginning|very first|film(?:er)?|default|normal");
const FIRST_BN = /মূল|আসল|শুরু|প্রথম|ফিল্মের/;
const BACK = latin("go back|back|return|restore|reset|bring|take me|fire|phire|firiye|phiriye|ferot|pherot|niye (?:jao|cholo|asho|esho)|ano|undo|revert|as it was|how it was|like it was");
const BACK_BN = /ফির|ফেরত|নিয়ে (?:যাও|চলো|আসো|এসো)|আনো|আগের মতো করে? ?(?:দাও|করো|দিন)|আগের মতো করো/;
const PAST = latin("ager(?: ta| obostha\\w*| moto\\w*)?|agerta(?:y|te|r)?|previous|before|last (?:one|run|setting|change|step)|earlier");
const PAST_BN = /আগের/;
const COMPARE = latin("compare|comparison|side by side|both (?:runs|cars|drives)|tulona|pasha ?pashi|pashapashi|difference(?: ta)?|diff|versus|vs");
const COMPARE_BN = /তুলনা|পাশাপাশি|পার্থক্য|তফাত/;
const PLAIN = latin("(?:in )?(?:simpler|easier|simple|easy|plain)(?: words?| terms?| language| way)?|easily|dumb it down|like i'?m (?:five|a kid|a child)|sho?ho?j\\w*|easy(?:vabe| kore)?|bujh\\w* (?:na|nai|ni|parchi na|pari ?na)|bujhini|do ?n'?t (?:get|understand)|not get|still confused|confus\\w+|huh|mathay dhuk\\w* na");
const PLAIN_BN = /সহজ|বুঝ(?:ি|লাম|তে পার(?:ছি|ি|লাম))? ?(?:না|নি)|বুঝিনি|মাথায় ঢুক/;
const YES = /^(?:(?:oh|ok|okay|well|phi|bhai|and) )*(?:yes|yeah|yep|yup|yea|ya|sure|sure thing|of course|please do|do it|do that|go ahead|show me|show it|let'?s (?:do it|go|see)|ha|haa|haan|hae|hya|hyan|ji|dekhao|koro|kore dao|cholo|হ্যাঁ|হ্যা|হুম|জি|দেখাও|করো|চলো|করে দাও)(?: (?:please|plz|phi|bhai|dekhao|koro|do it|দেখাও|করো|প্লিজ))*$/;
const MORE = /^(?:(?:ok|okay|and|yes|oh) )*(?:more|tell me more|go on|continue|and then|then|then what|keep going|next|aro|aro bolo|ar|tarpor|tar por|tarpore|আরও|আরো|আরও বলো|তারপর|এরপর|then ki)$/;
const AGAIN = /^(?:(?:ok|okay|and|now|yes|please) )*(?:again|once more|one more time|replay|repeat(?: it| that)?|run (?:it|that|this)(?: again)?|play (?:it )?again|do (?:it|that) again|show (?:it|that|me)(?: again)?|abar|abar (?:dekhao|chalao|koro)|আবার|আবার (?:দেখাও|চালাও|করো))(?: (?:please|plz))?$/;

/** `did`: what Phi did last. `changed`: another drive is on the screen. */
export function followOf(text: string, did: string | null, changed: boolean): Follow | null {
  if (/\d|[০-৯]/.test(text)) return null;
  const x = text.toLowerCase().normalize("NFC").replace(/য়/g, "য়").replace(/ড়/g, "ড়").replace(/[’‘`]/g, "'").replace(/[^a-z'\u0980-\u09ff ]/g, " ").replace(/\s+/g, " ").trim(), count = x.split(" ").length;
  if (!x || count > 12 || /(?<![a-z])(?:english|bengali|bangla)(?![a-z])|ইংরেজি|বাংলা/.test(x)) return null;
  const has = (a: RegExp, b: RegExp) => a.test(x) || b.test(x), asks = /\b(?:why|how|what|keno|kivabe|kibhabe)\b|কেন|কীভাবে|কিভাবে/.test(x), wish = /\bif\b|jodi|যদি|\bbut\b|kintu|কিন্তু|(?<![a-z])(?:speed|brakes?|braking|reaction|road|driver|wall|goti|beg|rasta)(?![a-z])|বেগ|গতি|স্পিড|ব্রেক|প্রতিক্রিয়া|রাস্তা|চালক/.test(x);
  if (YES.test(x)) return did === "change" ? { say: changed ? "compare this with the original" : "run it again" } : did ? { ask: "yes" } : null;
  if (MORE.test(x)) return did === "explain" ? { ask: "more" } : null;
  if (AGAIN.test(x)) return { say: "show this scene again" };
  if (!asks && !wish && count < 11 && has(COMPARE, COMPARE_BN)) return { say: "compare this with the original" };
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
export type Steer = { say: string } | { tell: "outcome" } | { tell: "value"; of: Quantity };
const NAMED: Record<Quantity, string> = { speed: "speed", distance: "road", deceleration: "brake", reaction: "reaction time", decision: "decision" };
export function steerOf(raw: string, s: string, kinds: Quantity[], m: Memory): Steer | null {
  const has = (re: RegExp) => re.test(s), count = s.split(" ").length, numbers = (s.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (count > 40 || has(/\bcode\b|\bpython\b|\bcompare\b|\bgraph\b|\btriangle\b|\bexplain\b/)) return null;
  const here = [...Object.values(m.current), m.current.speed * 3.6], old = numbers.every((x) => here.some((y) => Math.abs(x - y) < 0.06));
  const moves = has(/\b(?:more|less|extra|add|increase|reduce|decrease|raise|lower|double|half|triple|twice|times|faster|slower|stronger|weaker|longer|shorter|earlier|later|wet|dry|tired|immediately)\b/), why = has(/\bwhy\b|\breason\b|\bbecause\b/);
  // The whole drive is described again: what matters is how it ends.
  if (numbers.length > 2 && old && !moves && !why && new Set(kinds).size > 1 && !has(/\bchange\b|\bmean\b|\bmaths?\b|\bcalculat\w*/)) return { tell: "outcome" };
  const alters = has(/\b(?:change|changed|changing|changes|different|other|another|new)\b/) || /পাল্টা|বদল|পরিবর্তন|অন্য (?:মান|সংখ্যা|গতি)/.test(raw), wants = has(/\b(?:want|can|could|let|if|try|again|see|test|run|please)\b/) || /(?<![a-z])(?:chai|jay|jabe|dekh\w*|kori|korle|koro)(?![a-z])|চাই|দেখ|করি|যায়|যদি/.test(raw);
  // "Is the average speed 10 m/s?" is about the triangle, no wish.
  if (has(/\baverage\b/) && kinds.includes("speed") && !has(/\bif i\b|\bset\b|\bmake\b/)) return { say: "what is the average speed" };
  const values = has(/\b(?:number|numbers|value|values|parameter|parameters|setting|settings|amount|variable|variables)\b/) || /সংখ্যা|মান(?:গুলো)?(?= |$)/.test(raw), vary = kinds.filter((q) => q !== "decision");
  if (old && alters && wants && !moves && !why && count < 26 && (vary.length || values) && !has(/\bhow (?:does|do|did|will|would|can|could|much|far|long)\b.{0,30}\bchange|\bmade of\b|\bi think\b|\bmaybe\b|\bwhat changed\b|\bdid i change\b|\bcrash\b|\bstop\b/)) return { say: new Set(vary).size === 1 ? `change the ${NAMED[vary[0]]}` : "can i change something" };
  if (numbers.length || moves || alters) return null;
  if (count < 12 && !why && kinds[0] === "deceleration" && new Set(kinds).size === 1 && has(/\bhow (?:much )?(?:strong|hard|powerful)\b|\bhow much (?:hard|strong|power|force)\b/)) return { tell: "value", of: "deceleration" };
  if (count < 14 && !why && kinds[0] === "speed" && has(/\bnow\b/) && has(/\bhow (?:much|fast)\b|\bwhat\b/) && !has(/\bstop\b|\bcrash\b|\bneed/)) return { tell: "value", of: "speed" };
  // "How does this car stop before the wall?"
  if (count < 13 && (why || has(/\bhow\b/)) && !/মুহূর্ত/.test(raw) && has(/\bcar\b/) && has(/\bstop\b|\bcrash\b/) && !has(/\bbrake\b|\breaction\b|\broad\b|\bmoment\b|\btime\b|\bmuch\b|\bfar\b|\blong\b|\bsecond\b|\bother\b|\bif\b|\bearlier\b|\bdriver\b/)) return { say: "why does the car crash" };
  return null;
}
