import { distance, FINE, KNOWN } from "./glossary.ts";

/**
 * Which language a student writes, and what a mistyped or Romanised Bengali sentence says. Fixed word lists, no AI.
 * Anything that looks like mathematics or code is never changed.
 */
export type Tongue = "en" | "bn";
export const hasBengali = (text: string) => /[\u0980-\u09FF]/.test(text);

// Words that are Bengali written in English letters. `sure` words prove it alone, the others only together.
const SURE = "udahoron shekhabo shikhabo parthokko ekta keno kano kemne kemon kivabe kibhabe kothay kokhon bujhao bujhaw bujhaio bujhiye bujhai bujhi bujhte bujhsi bujhlam bolo bolen bolun bolbe dekhao dekhaw dao daw den koro korbo korbe hocche hochhe hoche emon eta ota amar tomar ami tumi amake jinish jinis shohoj sohoj shohoje sohoje udahoron udaharon parthokko parthokyo nouka jahaj chad chand prithibi surjo shurjo mohakorsho mohakorsh obhikorsho ghorshon ghonotto chap gorom thanda pani alo shobdo tap tapmatra ojon bhor gotibeg toron beg shokti bhashe vashe bhase dube dobe pore jay jai ektu ekta ekto aro abar bhul vul shikhte shikhbo shikhabo porikkha proshno shutro sutro bangla banglay banglate kaj nai".split(" ");
const MAYBE = "ki ta er ar na te ke mane kore theke hoy ache o ei je".split(" ");
const sure = new Set(SURE);
const maybe = new Set(MAYBE);

/** Phrases first, then single words. The result only has to be good enough to find the intent and the subject. */
const PHRASES: [RegExp, string][] = [
  [/\b(ekhono |ekhno )?bujh(i|te|si|chi|tesi)( parchi| partesi| parsi| pari)?( na| nai| ni)\b/g, " i don't understand "],
  [/\b(easy|shohoj|sohoj|shohoje|sohoje|simple)( kore| bhabe| vabe)?\b/g, " simply "],
  [/\b(amar|amr) code\b/g, " my code "],
  [/\b(porikkha nao|proshno koro|test nao|quiz nao)\b/g, " test me "],
  [/\b(ami )?(tomake )?(\w+ )?(shikhabo|shekhabo|shikhai|shekhai)\b/g, " let me teach you $3 "],
  [/\bami (tomake )?shikhabo\b/g, " let me teach you "],
  [/\b(derive|derivation)( kore)?( dekhao| dao)?\b/g, " show the derivation "],
  [/\b(keno|kano)\b/g, " why "], [/\b(kemne|kivabe|kibhabe|kemon kore)\b/g, " how "], [/\bkothay\b/g, " where "],
  [/\b(bujhao|bujhaw|bujhaio|bujhiye( bolo| dao)?|bujhai|bolo|bolen|bolun)\b/g, " explain "],
  [/\b(dekhao|dekhaw)\b/g, " show me "], [/(^|\s)r(?= ekta)/g, " "], [/\b(udahoron|udaharon)\b/g, " example "], [/\b(parthokko|parthokyo)\b/g, " difference between "],
  [/\b(bhul|vul)\b/g, " wrong "], [/\b(shutro|sutro)\b/g, " equation "], [/\baro\b/g, " more "], [/\babar\b/g, " again "],
  [/\bbangla(y|te)?\b/g, " in bengali "], [/\b(ki|mane)\b/g, " what is "],
];
const WORDS: Record<string, string> = {
  komabo: "lower", komai: "lower", komale: "lower", barabo: "raise", barai: "raise", barale: "raise", holo: "happened", hoilo: "happened", hoise: "happened", hoyeche: "happened", drut: "fast",
  nouka: "boat", jahaj: "ship", chad: "moon", chand: "moon", prithibi: "earth", surjo: "sun", shurjo: "sun", mohakorsho: "gravity", mohakorsh: "gravity", obhikorsho: "gravity", ghorshon: "friction", ghonotto: "density", chap: "pressure",
  pani: "water", alo: "light", shobdo: "sound", tap: "heat", tapmatra: "temperature", ojon: "weight", bhor: "mass", gotibeg: "velocity", beg: "velocity", toron: "acceleration", shokti: "energy", bol: "force", bhashe: "float", vashe: "float", bhase: "float",
  dube: "sink", dobe: "sink", pore: "fall", amar: "my", ami: "i", tumi: "you", eta: "this", ota: "that", na: "not", nai: "not", o: "and", ar: "and", gorom: "hot", thanda: "cold",
};
const DROP = new Set("eta ota ta ti er te ke kore jay jai ektu ekta ekto hoy hocche hochhe hoche korlo korbo kore emon ache je ei jinish jinis dao daw den koro kaj theke tomar amake".split(" "));

export function romanised(text: string): { is: boolean; english: string } {
  const small = text.toLowerCase();
  const list = small.split(/[^a-z']+/).filter(Boolean);
  const strong = list.filter((word) => sure.has(word)).length;
  const weak = list.filter((word) => maybe.has(word)).length;
  // “ki” alone is Bengali as the last word: “antiparticle ki?”
  if (!strong && weak < 2 && !/\bki\s*[?.!]*\s*$/.test(small)) return { is: false, english: text };
  let out = ` ${small} `;
  for (const [words, english] of PHRASES) out = out.replace(words, english);
  out = out.replace(/[a-z']+/g, (word) => WORDS[word] ?? (DROP.has(word) ? "" : word));
  return { is: true, english: out.replace(/\s+/g, " ").trim() };
}

const CHAT: Record<string, string> = { wat: "what", wht: "what", wut: "what", whts: "what is", wats: "what is", whats: "what is", hows: "how is", pls: "please", plz: "please", cud: "could", abt: "about", cod: "code", coed: "code", bcz: "because", teh: "the", iam: "i am", dont: "don't", cant: "can't", doesnt: "doesn't", isnt: "isn't", understnd: "understand", wrk: "work" };

/** How a word sounds, roughly: “foton” and “photon” are the same. */
const sound = (word: string) =>
  word.replace(/ph/g, "f").replace(/(sh[uoe]n|[st]ion)$/, "shn").replace(/que?$/, "k").replace(/c(?=[eiy])/g, "s").replace(/ck|[cq]/g, "k").replace(/z/g, "s").replace(/^kn/, "n").replace(/(.)\1+/g, "$1").replace(/(?!^)[aeiouy]/g, "");
let sounds: Map<string, Set<string>> | null = null;
const alike = (word: string) => {
  if (!sounds) {
    sounds = new Map();
    for (const known of Array.from(KNOWN)) sounds.set(sound(known), (sounds.get(sound(known)) ?? new Set()).add(known));
  }
  const found = sounds.get(sound(word));
  // One vowel more or less is common. Two different known words that sound alike decide nothing.
  return found?.size === 1 ? Array.from(found)[0] : undefined;
};

/** Looks like mathematics or code: it has a digit, an operator, a bracket, an underscore or back quotes. */
const EXACT = /(`[^`]*`|\S*[\d=*/^+()_[\]{}<>]\S*)/;

/** Repairs typing mistakes in plain words. `heard` lists the words of the subject that were changed, so Phi can say what it took them for. */
export function repair(text: string): { text: string; heard: string[] } {
  const heard: string[] = [];
  const fixed = text
    .split(EXACT)
    .map((part, i) =>
      i % 2
        ? part
        : part.replace(/\b(how|what|why|where)(\s+)dose\b/gi, "$1$2does").replace(/[A-Za-z']{3,}/g, (word) => {
            const small = word.toLowerCase();
            if (CHAT[small]) return CHAT[small];
            if (small.length < 4 || small.includes("'") || KNOWN.has(small) || FINE.has(small) || PLAIN.has(small) || KNOWN.has(small.replace(/s$/, ""))) return word;
            const most = small.length > 7 ? 2 : small.length > 4 ? 1 : 0;
            let best: string | undefined;
            let least = most + 1;
            let tie = false;
            KNOWN.forEach((known) => {
              if (!most || known[0] !== small[0] || Math.abs(known.length - small.length) > most) return;
              const d = distance(small, known);
              if (d < least) [best, least, tie] = [known, d, false];
              else if (d === least && d <= most) tie = true;
            });
            const found = (best && !tie ? best : undefined) ?? alike(small);
            if (!found) return word;
            if (!PLAIN.has(found)) heard.push(found);
            return found;
          })
    )
    .join("");
  return { text: fixed, heard };
}

/** Ordinary English words. They are never “repaired” into a physics word. */
const PLAIN = new Set(
  "fluid fluids string strings sand milk milky hockey bank banks spinning bounce bounces bouncing parser currently position positions protocol protocols detection escaped track tracks recursively potentially failed fork forks mechanism mechanisms bracket iteration coerce delay delays frequently feat hook hooks interaction interactions directive distinct compared thread threads relatively portion physical hack hacks heck formally formal directional fold forced reviewed reviewer preference filled filed fooled bounty integrating integrator integration lighter terminate syncing degree quirk spend spent specially relation relations ideally ideal idle weigh weighs weighted currency searched searches hypotheses constantly bracketed precedent breakouts reacting reduction dice accelerated accelerates constraint sticking reflecting malice steed conversation conversations duck lightly planet hang hand land sank sunk sing singing wing wings situation situations politics political language languages about above after again ahead alone along already also always angle another answer anything around asked asks back ball balls because been before behind being below best better between black board boat boats body bottom brakes brake bring brings broken build built bus calculate called came cannot carry catch cause causes change changes check class clear close closer cold colour come comes confused continue correct could country cover create cut dead deep derivation derivations derive derived didn't different direct does doing done down draw drop during each early earth easier easy else empty end enough equal even ever every everyone example exercise experiment explain explanation fact fall falls false fast faster father feel feels fill find fine first five float floats flow follow forget form forward found four free friend from front full game gets getting give gives glass goes going good great ground group grow half hand happen happens hard have head hear heard heavy height help here high higher hold home hour house ideas image inside into investigate isn't itself just keep keeps kind know knows large last later learn learned least leave left less lesson lets letter level lift like line lines list little lives long longer look lose lost lots loud made main make makes many mark math maths matter mean means meet meets metal middle might minute mode mother move moves much must myself name near need needs never next nice night note notes nothing number numbers object objects often once only open order other ours outside over page paper part parts pass past path people pick picture piece place places plain point points practice previous problem problems program prove proves pull pulled push pushed question questions quick quickly quite rather read ready real really reason related remember rest return right river road rock rocket room round rule said same save school sea second seconds seem seems send sentence shape ship ships short should show shows side simple simply since sink sinks site size slow slowly small solid some someone something sometimes soon space spoon stand stands start state stay stays steel step steps still stone stop stops straight strange strong student study such sure table take takes talk taught teach teacher tell tells test testing than thank thanks that their them then there these they thick thing things think this those though thought three through throw thrown time times today together told took topic topics towards train travel tree true truck try trying turn turns twice type under understand units until upon used useful uses using usually value values very video visual visualise visualize wait walk wall want wants warm watch water ways weak weaker website well went were what when where which while white whole why wide will wish with without word words work working works world worse would write writes wrong wrote year years young your yours zero".split(" ")
);
