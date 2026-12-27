/**
 * Numbers as people write them, in three languages, turned into digits: "twenty five", "দেড়", "eksho bish", "three quarters", "700 ms".
 * Only the number is rewritten. The words around it stay, and a word such as "one" or "char" stays a word where no number is meant.
 */
const EN: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const list = (s: string): Record<string, number> => { const out: Record<string, number> = {}; for (const row of s.split(";")) { const [n, words] = row.trim().split(":"); for (const x of words.split(",")) out[x.trim().normalize("NFC").replace(/য়/g, "য়").replace(/ড়/g, "ড়")] = Number(n); } return out; };
const BN = list("0:শূন্য,জিরো;1:এক;2:দুই,দু;3:তিন;4:চার;5:পাঁচ,পাচ;6:ছয়;7:সাত;8:আট;9:নয়;10:দশ;11:এগারো,এগার;12:বারো,বার;13:তেরো;14:চৌদ্দ;15:পনেরো,পনের;16:ষোলো,ষোল;17:সতেরো,সতের;18:আঠারো,আঠার;19:উনিশ;20:বিশ,কুড়ি;21:একুশ;22:বাইশ;23:তেইশ;24:চব্বিশ;25:পঁচিশ,পচিশ;26:ছাব্বিশ;27:সাতাশ;28:আটাশ;29:ঊনত্রিশ,উনত্রিশ;30:ত্রিশ,তিরিশ;31:একত্রিশ;32:বত্রিশ;33:তেত্রিশ;34:চৌত্রিশ;35:পঁয়ত্রিশ,পয়ত্রিশ;36:ছত্রিশ;38:আটত্রিশ;40:চল্লিশ;42:বিয়াল্লিশ;44:চুয়াল্লিশ;45:পঁয়তাল্লিশ,পয়তাল্লিশ;48:আটচল্লিশ;50:পঞ্চাশ;54:চুয়ান্ন;55:পঞ্চান্ন;60:ষাট;65:পঁয়ষট্টি;70:সত্তর;72:বাহাত্তর;75:পঁচাত্তর,পচাত্তর;80:আশি;85:পঁচাশি;90:নব্বই;95:পঁচানব্বই;100:একশো,একশ,একশত;200:দুইশো,দুশো,দুইশ,দুশ;300:তিনশো,তিনশ");
const BL = list("0:shunno,zero;1:ek,aek;2:dui;3:tin;4:char,chaar;5:pach,panch,paach;6:choy,choi,chhoy;7:shat,sat,saat;8:aat,ath;9:noy,noi;10:dosh,dos,das;11:egaro;12:baro;13:tero;14:choddo;15:ponero,poner,punero;16:sholo,solo;17:shotero,sotero;18:atharo;19:unish;20:bish,bis,kuri;22:baish;24:chobbish;25:ponchish,pochish,pochis,pachish;28:atash;30:trish,tirish,tris,tiris;35:poytrish,poitrish;40:chollish,chollis,challish;45:poytallish;50:ponchash,panchash,ponchas,pochash;60:shat,shaat,saat;70:shottor,sottor;72:bahattor;75:pochattor;80:ashi;90:nobboi;100:eksho,ekso,aksho,ekshoto;200:duisho,dusho;300:tinsho");
delete BL.sat; BL.shat = 7; BL.saat = 7; BL.shaat = 60;
/** What may stand behind a number: a unit, a factor, percent, or a verb that gives an order. */
const UNIT = String.raw`(?:m ?\/ ?s|km|kmh|kph|mph|met(?:re|er)s?|mitar|m(?![a-z'])|s(?![a-z'])|secs?|seconds?|milliseconds?|ms(?![a-z])|kilomet(?:re|er)s?|percent|per ?cent|%|times|fold|x(?![a-z])|gun|guun|point|dosh[ou]?mik|মিটার|মি|সেকেন্ড|সে(?![\u0980-\u09ff])|মিলিসেকেন্ড|কিলোমিটার|কিমি|গুণ|গুন|শতাংশ|পারসেন্ট|%|দশমিক|পয়েন্ট|kg|kilograms?|kilos?|কেজি)`;
/** In an English sentence only the long ones count: "set it to pochish meter per second". */
const BIG = Object.fromEntries(Object.entries(BL).filter(([, v]) => v >= 20));
const VERB = String.raw`(?:e|te|kor|koro|kore|korle|koira|dao|daw|din|dile|rakh|rakho|hole|hoy|chai|ta|এ(?![\u0980-\u09ff])|তে|কর|দাও|দিন|দিলে|দিয়ে|রাখ|হলে|হয়|হতো|চাই|please|instead|now|again|$|[.,!?।])`;
const QUANTITY = /(?:speed|velocity|brakes?|braking|deceleration|reaction(?: time)?|road|distance|wall|goti|gati|beg|rasta|durotto|brek|বেগ\S*|গতি\S*|স্পিড\S*|ব্রেক\S*|প্রতিক্রিয়া\S*|রিঅ্যাকশন\S*|রাস্তা\S*|দূরত্ব\S*|টাইম\S*|time|সময়\S*)(?: ?(?:ta|er|ke|টা|কে|টাকে))?$/i;
const LEAD = /(?:\b(?:to|at|is|are|was|were|be|of|by|with|for|=|about|say|like|than)|theke|থেকে|jodi|যদি|মানে)$/i;
const NOUN = /^(?:cars?|drives?|runs?|ways?|things?|parts?|numbers?|questions?|people|drivers?|times? (?:i|we|you)|more (?:question|thing|time)|of (?:them|these|those|the (?:cars?|two))|gari|gaari|গাড়ি|গাড়ি|টা গাড়ি|জন|jon|ভাগ|ধাপ|dhap|step)/i;
const n = (x: number) => String(Number(x.toFixed(4)));

/** One run of number words. Null when they make no number together, such as "two three". */
function valueOf(words: string[], map: Record<string, number>): number | null {
  let sum = 0, part = 0, last = 1000, any = false, i = 0;
  for (; i < words.length; i++) {
    const x = words[i];
    if (x === "and") continue;
    if (/^(?:point|dosh[ou]?mik|দশমিক|পয়েন্ট)$/.test(x)) break;
    if (/^(?:hundred|sho|shoto|শো|শত)$/.test(x)) { part = (part || 1) * 100; last = 100; any = true; continue; }
    const v = map[x] ?? (/^\d+$/.test(x) ? Number(x) : NaN);
    if (!(v >= 0)) return null;
    if (any && !(v < last && (last === 100 || last >= 20 && last < 100 && v < 10))) return null;
    part += v; last = v >= 100 ? 100 : v; any = true;
  }
  sum = part;
  if (i < words.length) {
    const digits = words.slice(i + 1).map((x) => map[x] ?? (/^\d+$/.test(x) ? Number(x) : NaN));
    if (!digits.length || digits.some((d) => !(d >= 0))) return null;
    return Number(`${sum}.${digits.join("")}`);
  }
  return any ? sum : null;
}
function words(text: string, map: Record<string, number>, extra: string): string {
  const one = [...Object.keys(map), ...extra.split("|")].sort((a, b) => b.length - a.length).join("|"), bn = map === BN;
  const edge = "(?<![a-z0-9\\u0980-\\u09ff'])", end = "(?![a-z\\u0980-\\u09ff'])";
  const run = new RegExp(`${edge}(?:${one})(?:(?:[ -]| and )(?:${one}|\\d+(?=\\D|$)))*${bn ? "(?:ে|তে|টা|টি)?(?![\\u0980-\\u09ff])" : end}`, "gi");
  return text.replace(run, (all: string, at: number) => {
    const list = all.toLowerCase().replace(bn ? /(?<=[^ ]{2})(?:তে|টা|টি)$/ : /$^/, "").split(/[ -]/).filter(Boolean), last = list[list.length - 1];
    if (bn && !(last in map) && last.replace(/ে$/, "") in map) list[list.length - 1] = last.replace(/ে$/, "");
    const v = valueOf(list, map), after = text.slice(at + all.length), front = text.slice(0, at).replace(/[ ,]+$/, "");
    if (v === null || NOUN.test(after.trim())) return all;
    const unit = new RegExp(`^ ?-?${UNIT}`, "i").test(after), verb = new RegExp(`^ ?${VERB}`, "i").test(after), subject = QUANTITY.test(front), lead = LEAD.test(front);
    // "নয়" is also "not", "এক" and "one" are also articles, "char" and "sat" are other words.
    const sure = unit || (subject && (verb || !after.trim())) || (lead && verb && v > 1) || (v > 12 && (subject || lead || verb));
    return sure && !(v < 2 && !unit && !subject) ? n(v) : all;
  });
}
const FRACTION: Record<string, number> = { half: 1 / 2, third: 1 / 3, quarter: 1 / 4, fourth: 1 / 4, fifth: 1 / 5, tenth: 1 / 10 };
/**
 * How people say it without naming the quantity: "drive slower" is the speed, "react faster" is a shorter reaction time.
 * Read before anything else, because "আরও আস্তে" holds the word for "more" and would turn into the wrong direction.
 */
const GO_BN = "(?=(?:যেত|যায়|গেলে|যাক|যেতে|চালাও|চালাই|চালাতে|চালালে|চালাত|চলত|চলে|চললে|চলুক|চালান))", GO_BL = "(?=(?:jay|jeto|gele|jak|jete|chalao|chalai|chalale|chalato|chalan|cholto|chole|cholle|choluk)(?![a-z]))";
const PART: Record<string, number> = { "দুই": 2, "তিন": 3, "চার": 4, "পাঁচ": 5, dui: 2, tin: 3, char: 4, pach: 5, panch: 5 };
const SAID: [RegExp, string | ((all: string, ...g: string[]) => string)][] = [
  [new RegExp(`(?:(?:আরও|আরো|একটু|আরেকটু|অনেক|বেশি) )*(?:আস্তে|ধীরে) (?:আস্তে )?${GO_BN}`, "g"), "কম গতিতে "], [new RegExp(`(?:(?:আরও|আরো|একটু|আরেকটু|অনেক|বেশি) )*(?:জোরে|দ্রুত|তাড়াতাড়ি) ${GO_BN}`, "g"), "বেশি গতিতে "],
  [/(?<![a-z])(?:(?:aro|ektu|arektu|onek|beshi) )*(?:aste|asthe|dhire|slow) chala(?:o|n|i)(?![a-z])/gi, "speed komao"], [/(?<![a-z])(?:(?:aro|ektu|arektu|onek|beshi) )*(?:jore|druto|fast|taratari) chala(?:o|n|i)(?![a-z])/gi, "speed beshi koro"],
  [new RegExp(`(?<![a-z])(?:(?:aro|ektu|arektu|onek|beshi) )*(?:aste|asthe|dhire|slow) ${GO_BL}`, "gi"), "speed komiye "], [new RegExp(`(?<![a-z])(?:(?:aro|ektu|arektu|onek|beshi) )*(?:jore|druto|fast|taratari) ${GO_BL}`, "gi"), "speed bariye "],
  [/(?:(?:আরও|আরো|একটু|অনেক) )*(?:দ্রুত|তাড়াতাড়ি|আগে) (?:প্রতিক্রিয়া|রিঅ্যাক্ট|রিয়্যাক্ট|রিয়েক্ট)/g, "প্রতিক্রিয়ার সময় কম"], [/(?:(?:আরও|আরো|একটু|অনেক) )*(?:দেরিতে|দেরি করে|আস্তে|ধীরে) (?:প্রতিক্রিয়া|রিঅ্যাক্ট|রিয়্যাক্ট|রিয়েক্ট)/g, "প্রতিক্রিয়ার সময় বেশি"],
  [/(?<![a-z])(?:(?:aro|ektu|onek) )*(?:druto|taratari|fast) react(?:ion)?(?! ?time)/gi, "reaction time kom"], [/(?<![a-z])(?:(?:aro|ektu|onek) )*(?:deri te|derite|deri kore|aste) react(?:ion)?(?! ?time)/gi, "reaction time beshi"],
  [/((?<![a-z])speed (?:ta )?\d+(?:\.\d+)?(?: ?(?:m\/s|km\/h))?) er (?:jonne|jonno|khetre)(?![a-z])/gi, "$1 hole"], [/((?:গতি|বেগ|স্পিড) [\d০-৯.]+(?: ?(?:m\/s|km\/h|মি\/সে))?)(?: ?এর|র) (?:জন্য|ক্ষেত্রে)/g, "$1 হলে"],
  [/(?<![a-z])bar(?:ao|an)(?! ?na)(?![a-z])/gi, "beshi koro"],
  [/\bwhy not (?=(?:double|triple|halve|half|set|make|increase|raise|reduce|lower)\b)/gi, "what if we "],
  [/(?<![a-z])agar(?![a-z])/gi, "jodi"], [/\breact time\b/gi, "reaction time"],
  [/(দুই|তিন|চার|পাঁচ) ভাগের এক ভাগ|(?<![a-z])(dui|tin|char|pach|panch) (?:bhag|vag)er (?:ek|1) (?:bhag|vag)(?![a-z])/gi, (_, a, b) => `${n(100 / PART[a ?? b.toLowerCase()])}%`],
  [/(?:ঘণ্টায়|ঘন্টায়|(?<![a-z])ghonta(?:y|e|i)) ([\d০-৯.]+) ?(?:km|kilometers?|কিলোমিটার|কিমি)(?![a-z])/gi, "$1 km/h"],
  [/\b(speed|road|distance|brakes?|reaction time) change (?:(?:from|theke) )?([\d.]+) ?([a-z/²^2]*) (?:to|theke|->|o) (?=\d)/gi, "set the $1 to "],
];
export function digits(raw: string): string {
  let whole = raw.normalize("NFC").replace(/য়/g, "য়").replace(/ড়/g, "ড়");
  for (const [from, to] of SAID) whole = whole.replace(from, to as string);

  // "$25 \text{ m/s}$" as models and maths pages write it
  let x = whole.replace(/\\?\bt?ext ?\{ ?([^}]*)\}/g, "$1").replace(/\$/g, " ").normalize("NFC").replace(/য়/g, "য়").replace(/ড়/g, "ড়").replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6)).replace(/(\d),(?=\d{3}(?!\d))/g, "$1").replace(/(\d)½/g, "$1.5").replace(/½/g, "0.5").replace(/¾/g, "0.75").replace(/¼/g, "0.25");
  // দেড়, আড়াই, সাড়ে তিন, পৌনে দুই
  x = x.replace(/দেড়(?=\s?(?:গুণ|গুন|সেকেন্ড|মিটার|শো|শ(?![\u0980-\u09ff])))/g, "1.5").replace(/আড়াই(?=\s)/g, "2.5").replace(/(?<![a-z])(?:der|dher)(?= ?(?:gun|sec|second|metre|meter))/gi, "1.5").replace(/(?<![a-z])(?:arai|aarai)(?= ?(?:gun|sec|second|metre|meter|km))/gi, "2.5").replace(/1\.5 ?(?:শো|শ)(?![\u0980-\u09ff])/g, "150");
  x = words(x, BN, "শো|শত|দশমিক|পয়েন্ট");
  x = x.replace(/(?:সাড়ে|(?<![a-z])(?:share|sare|shaare)) (\d+)/gi, (_, a: string) => n(Number(a) + 0.5)).replace(/সাড়ে ([\u0980-\u09ff]+)/g, (all, a: string) => (BN[a] ? n(BN[a] + 0.5) : all)).replace(/(?<![a-z])(?:share|sare|shaare) ([a-z]+)/gi, (all, a: string) => (BL[a.toLowerCase()] ? n(BL[a.toLowerCase()] + 0.5) : all)).replace(/পৌনে (?:([\u0980-\u09ff]+)|(\d+))/g, (all, a?: string, b?: string) => { const v = b ? Number(b) : BN[a ?? ""]; return v ? n(v - 0.25) : all; });
  // "One and a half times", "two and a half seconds"
  x = x.replace(/\b([a-z]+|\d+) and (?:a|one) (half|quarter|third)\b/gi, (all, a: string, f: string) => { const v = /^\d+$/.test(a) ? Number(a) : EN[a.toLowerCase()]; return v === undefined ? all : n(v + FRACTION[f.toLowerCase()]); });
  // "By a third" is a part of the present value. "A third of the speed" is a factor.
  x = x.replace(/\bby (?:(?:a|one) |(two|three|four) )?(half|third|quarter|fourth|fifth|tenth)s?\b(?! (?:of a )?(?:second|metre|meter))/gi, (_, k: string | undefined, f: string) => `by ${n(100 * (k ? EN[k.toLowerCase()] : 1) * FRACTION[f.toLowerCase()])}%`);
  x = x.replace(/\b(?:(?:a|one) |(two|three|four) )(third|quarter|fourth|fifth|tenth)s?(?: of(?= (?:the|its|that|this|what|my|speed|brak|road|reaction))| as (?=\w))/gi, (_, k: string | undefined, f: string) => `${n((k ? EN[k.toLowerCase()] : 1) * FRACTION[f.toLowerCase()])} times`).replace(/(?<![\d.])([1-9]) ?\/ ?([2-9])(?= (?:of|times)\b)(?: of)?/g, (_, a: string, z: string) => `${n(Number(a) / Number(z))} times`);
  x = words(x, EN, "hundred|point");
  if (!/\b(?:the|is|of|and)\b/i.test(x) || /(?<![a-z])(?:koro|kore|dao|hobe|korle|rakho|speed ta|jodi|theke)(?![a-z])/i.test(x)) x = words(x, BL, "sho|point|doshomik|doshmik");
  else if (/ish\b|chas\b|shottor|ashi\b|nobboi|eksho|duisho/i.test(x)) x = words(x, BIG, "sho");
  x = x.replace(/\ba hundred(?= |$)/gi, "100");
  // Units that the engine does not use
  return x.replace(/(\d+(?:\.\d+)?) ?(?:ms(?![a-z\/])|milliseconds?|মিলিসেকেন্ড)/gi, (_, a: string) => `${n(Number(a) / 1000)} seconds`).replace(/(\d+(?:\.\d+)?) ?(?:km|kilomet(?:re|er)s?)(?! ?(?:\/|per|an? |proti|h\b|প্রতি|speed|e\b|beg|goti))(?![a-z])/gi, (all, a: string) => (/\b(?:road|distance|wall|rasta|durotto)\b/i.test(x) && (Number(a) < 1 || !/speed|beg\b|goti|fast|hour|ghonta/i.test(x)) ? `${n(Number(a) * 1000)} metres` : all))
    .replace(/(\d+(?:\.\d+)?) ?(?:শতাংশ|পারসেন্ট|per ?cent|percent|parcent|shotangsho)/gi, "$1%").replace(/(\d+(?:\.\d+)?) ?(?:kilomet(?:re|er)s?|km|কিলোমিটার|কিমি) ?(?:per|an|proti|প্রতি|ঘণ্টায়) ?(?:hour|h(?![a-z])|ghonta\w*|ঘণ্টা\S*)?/gi, "$1 km/h").replace(/(\d+(?:\.\d+)?) ?(?:met(?:re|er)s?|mitar|m) ?(?:proti|per|a) ?(?:second|sec|shekend)s?(?! ?(?:squared|per|proti|every|each|\/|\^|²))(?![a-z])/gi, "$1 m/s");
}
