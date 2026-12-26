import { t, type T } from "./words.ts";
import type { Mood } from "./brain.ts";

/**
 * Small talk: short messages that ask for nothing to be explained. Every answer is written by hand and leads to something that can be tried.
 * Only a message that says nothing else counts, so "this impossible angle" or "I'm bored of the brakes, make it 30 m/s" is no small talk.
 */
export type ChatId = "hello" | "howareyou" | "bored" | "impossible" | "joke" | "hard" | "who" | "thanks" | "bye" | "cool" | "doubt" | "challenge" | "surprise" | "ok" | "no" | "doing" | "smart" | "hate" | "jump" | "dance" | "sleep" | "wake" | "moon" | "mars";
export type Act = "jump" | "dance" | "sleep" | "wake" | "spark" | "look-up" | "moon" | "mars" | "earth" | "laugh" | "balance";
export interface Chat {
  id: ChatId;
  say: T[];
  mood: Mood;
  /** What the small Phi on the page does with it. */
  act?: Act;
  /** A page, or a sentence that is asked with one press. */
  offers: { label: T; href?: string; text?: T }[];
}

const A = "(?<![a-z])", Z = "(?![a-z])";
/** What may stand around the message without changing it. */
const AROUND = new RegExp(`${A}(?:so|oh|ok|okay|well|hey|hi|phi|bird|please|pls|bro|bhai|vai|dost|really|very|just|now|again|man|wow|haha+|lol|um+|hmm+|amar|ami|tumi|apni|khub|onek|ekta|ekdom|to|na|re|ektu|i'?m|i|am|this|that'?s|it'?s|it|is|that|the|a|me|you|your|u|for|of|here|quill|too|also|and|but|actually|kind|eta|ei|eita|ekhon|hocche|hochche|lagche|lagtese|everything)${Z}|এটা|এই|আমার|তোমার|তোমাকে|আপনার|আমি|তুমি|আমাকে|খুব|অনেক|একটা|একটু|একদম|তো|এখন|ভাই|বন্ধু|ফাই|ফি|আচ্ছা|লাগছে|হচ্ছে|আরে|সব`, "g");
const IS: [ChatId, RegExp][] = ([
  ["howareyou", "how(?:'s| are| r)?(?: it going| things| doing)?|how do feel|what'?s up|sup|ki obostha|ki khobor|kemon acho|kemon achen|kemon aso", "কেমন আছ(?:ো|েন)?|কী খবর|কি খবর|কী অবস্থা|কি অবস্থা"],
  ["doing", "what (?:are|r) doing|what doing|wyd|busy|ki kor(?:cho|chho|techo|teso|so|chen)|ki kortes(?:o|en)", "(?:কী|কি) কর(?:ছ|ছো|ছেন|তেছ)|ব্যস্ত"],
  ["smart", "(?:are |r )?(?:intelligent|smart|clever|conscious|alive|genius)|can think|do think|buddhiman|chalak", "বুদ্ধিমান|চালাক|কি বুদ্ধিমান|কি চালাক|কি জীবিত"],
  ["hate", "(?:hate|do ?n'?t like|dislike|can'?t stand) (?:physics|science|maths?)|(?:physics|science|math) (?:is )?(?:boring|sucks|bhalo lage na|valo lage na|bhallage na|ghrina kori)|(?:physics|science) sucks", "(?:ফিজিক্স|পদার্থবিজ্ঞান|পদার্থবিদ্যা|বিজ্ঞান|গণিত) (?:ভালো লাগে না|ঘৃণা করি|বোরিং|অপছন্দ)"],
  ["jump", "(?:can |could )?(?:jump|hop)(?: for)?|laf(?: dao| dite paro)?|lafao|laf dite paro", "(?:লাফ|লাফাও)(?: দাও| দিতে পারো| দিতে পার)?|কি লাফ দিতে পারো"],
  ["dance", "(?:can |could |let'?s )?dance|nacho|nach(?: dekhao| koro)?|nachte paro", "নাচো|নাচ(?: দেখাও| করো)?|নাচতে পারো"],
  ["wake", "wake up|awake|get up|good morning phi|ghum theke otho|otho|utho|jago", "জাগো|ওঠো|ঘুম থেকে ওঠো|উঠো"],
  ["sleep", "(?:go to |go )?sleep|take nap|nap|good night phi|ghumao|ghumiye poro|ghum", "ঘুমাও|ঘুমিয়ে পড়ো|ঘুম"],
  ["moon", "(?:and |what about |how about |what if )?(?:on )?moon|chad(?:e|er)?(?: ki hobe| hole)?|chand(?:e)?(?: ki hobe| hole)?", "চাঁদে(?: কী হবে| কি হবে| হলে)?"],
  ["mars", "(?:and |what about |how about |what if )?(?:on )?mars|mongol(?:e)?(?: ki hobe| hole)?|mongol grohe", "মঙ্গলে(?: কী হবে| কি হবে| হলে)?|মঙ্গল গ্রহে"],
  ["hello", "hello+|hi+|hey+|yo|good (?:morning|afternoon|evening)|greetings|salam|assalamu alaikum|nomoskar|hello there|there|oi", "হ্যালো|হাই|হেই|সালাম|আসসালামু আলাইকুম|নমস্কার|শুভ (?:সকাল|সন্ধ্যা)"],
  ["bored", "bored|boring|so boring|nothing to do|bore|bor|bhalo lagche na|valo lage na|bhallagche na|dull", "বোর(?:িং)?|বিরক্ত|ভালো লাগে না|ভালো না|একঘেয়ে"],
  ["impossible", "impossible|not possible|can'?t be done|no way|nobody can do|oshombhob|osombhob|possible na|somvob na|shombhob na", "অসম্ভব|সম্ভব না|সম্ভব নয়"],
  ["joke", "(?:tell|say|give|know|do have)?(?: any| some| another)? ?jokes?(?: bolo| shonao| dao)?|make laugh|something funny|be funny|moja kor(?:o|un)|hashao", "(?:কৌতুক|জোক(?:স)?)(?: বলো| শোনাও)?|হাসাও|মজার কিছু বলো"],
  ["hard", "hard|difficult|frustrat(?:ing|ed)|stupid|hate|give up|giving up|can'?t do|want to quit|tired|stuck|kothin|parchi|pari|par(?:bo|chi) na|haal chere dilam|matha nosto|matha kharap|annoying|ugh+", "কঠিন|পারছি না|পারি না|পারব না|মাথা নষ্ট|হাল ছেড়ে দিলাম"],
  ["who", "who|who (?:are|r)|what (?:are|r)|are (?:real|human|robot|ai|bot|chatgpt|gpt)|(?:a )?(?:robot|human|ai|bot|chatgpt)|what can do|what do do|what'?s name|name ki|ke|ki korte paro|how old|do have feelings", "কে|কী পারো|কি পারো|নাম কী|নাম কি|মানুষ|রোবট"],
  ["thanks", "thanks?(?: so much| a lot| alot| much)?|thank|thx|ty|dhonnobad|dhonnobaad|helpful|nice one|good job|great|awesome|nice|perfect|bah", "ধন্যবাদ|দারুণ|চমৎকার|বাহ"],
  ["bye", "bye+|goodbye|good night|see later|later|gotta go|have to go|jai|tata|allah hafez|khoda hafez", "বাই|বিদায়|যাই|শুভ রাত্রি|আল্লাহ হাফেজ|টাটা"],
  ["cool", "cool|wow+|whoa|omg|amazing|interesting|fun|sick|mind blown|moja|darun|osthir|joss|love|beautiful|wonderful", "মজা|মজার|অসাধারণ|জোস"],
  ["doubt", "(?:do ?n'?t|dont|do not|can'?t) (?:believe|trust)|(?:think )?(?:are|r|'?re) (?:wrong|lying)|think wrong|liar|sure|are sure|bishshash hoy|biswas hoy|vul|bhul|vul bolcho|bhul bolcho|prove", "বিশ্বাস হয় না|ভুল বলছ|ভুল|নিশ্চিত"],
  ["surprise", "surprise|what'?s next|what next|what now|what should do(?: next)?|erpor ki|ekhon ki korbo|show something(?: cool| fun| interesting| nice)?|something (?:cool|fun|interesting)|random|anything|kichu dekhao|moja(?:r)? kichu dekhao|chomke dao", "চমকে দাও|(?:মজার |নতুন )?কিছু দেখাও"],
  ["challenge", "(?:give|want|need)?(?: another| some)? ?challenge(?: dao| chai)?|test|something (?:hard|harder|difficult|tricky)|tricky (?:one|version)|quiz", "চ্যালেঞ্জ(?: দাও| চাই)?|পরীক্ষা নাও"],
  ["no", "no+|nope|nah|not now|no thanks|dorkar nai|lagbe|thak", "না|নাহ|লাগবে না|দরকার নেই|থাক"],
  ["ok", "k|kk|got|got you|understood|i see|see|makes sense|bujhlam|bujhsi|bujhechi|accha|acha|thik ache|thik ase|right|fine|alright|aha|ah", "বুঝলাম|বুঝেছি|ঠিক আছে|ওকে|আচ্ছা"],
] as [ChatId, string, string][]).map(([id, latin, bengali]) => [id, new RegExp(`^(?:${latin}|${bengali})$`)]);
const clean = (x: string) => x.toLowerCase().normalize("NFC").replace(/য়/g, "য়").replace(/ড়/g, "ড়").replace(/[’‘`]/g, "'").replace(/[^a-z'\u0980-\u09ff ]/g, " ").replace(/\s+/g, " ").trim();

/** The Moon and Mars are small talk only for the Phi on the page. In a conversation they are questions about gravity. */
export function chatOf(text: string, page = false): ChatId | null {
  const id = read(text);
  return !page && (id === "moon" || id === "mars") ? null : id;
}
function read(text: string): ChatId | null {
  if (/\d|[০-৯]/.test(text)) return null;
  const all = clean(text);
  if (!all || all.split(" ").length > 11) return null;
  // The whole message first: "ok" and "না" are words that may also stand around another one.
  for (const x of [all, all.replace(AROUND, " ").replace(/\s+/g, " ").trim()]) if (x) for (const [id, re] of IS) if (re.test(x)) return id;
  if (/^(?:ok|okay)(?: ok| okay)*$/.test(all)) return "ok";
  // "Hello! Tell me a joke": the second sentence counts.
  const parts = text.split(/[.!?।,]+/).map((x) => x.trim()).filter(Boolean);
  if (parts.length > 1 && parts.length < 4) { const ids = parts.map(read); if (ids.every(Boolean)) return ids.find((x) => x !== "hello" && x !== "ok") ?? ids[0]; }
  return null;
}

const ESCAPE = { label: t("Escape from Earth", "পৃথিবী থেকে পালাও"), href: "/mission/escape-from-earth" };
const SIGNAL = { label: t("The Last Signal", "শেষ সংকেত"), href: "/mission/last-signal" };
const MYSTERY = { label: t("Today's mystery", "আজকের রহস্য"), href: "/mystery" };
const JOKES = [
  t("I tried to write a joke about inertia. I couldn't get it started.", "জড়তা নিয়ে একটা কৌতুক লিখতে বসেছিলাম। কিছুতেই শুরু করতে পারলাম না।"),
  t("Why did the photon travel without a suitcase? It was travelling light.", "ফোটন ব্যাগ ছাড়া বেড়াতে যায় কেন? তার যে কোনো ভরই নেই।"),
  t("A neutron asks what the drink costs. “For you? No charge.”", "নিউট্রন জিজ্ঞেস করল, শরবতের দাম কত? দোকানি বলল, তোমার তো কোনো চার্জ নেই।"),
];
const t3 = (...x: [string, string][]) => x.map(([en, bn]) => t(en, bn));
/** Two or three ways to say each thing. The English lines are recorded, so a changed word needs a new recording. */
export const SAYS: Record<ChatId, { say: T[]; mood: Mood; act?: Act }> = {
  hello: { mood: "idle", act: "spark", say: t3(["Hi, I'm Phi. What are we investigating?", "হ্যালো, আমি ফাই। আজ কী নিয়ে খোঁজ করব?"], ["Hello! I was hoping for a question.", "হ্যালো! একটা প্রশ্নের অপেক্ষায় ছিলাম।"], ["Hi! Shall we test something?", "এই যে! কিছু একটা পরীক্ষা করব?"]) },
  howareyou: { mood: "idle", act: "balance", say: t3(["Curious, as always. And you?", "সবসময়ের মতো কৌতূহলী। আর তুমি?"], ["Well balanced. I checked my centre of mass.", "ভারসাম্যে আছি। ভরকেন্দ্রটা দেখে নিয়েছি।"]) },
  doing: { mood: "idle", act: "look-up", say: t3(["Looking for something that surprises me.", "এমন কিছু খুঁজছি, যা আমাকে অবাক করে।"], ["Wondering why the Moon doesn't fall down.", "ভাবছি, চাঁদ কেন পড়ে যায় না।"], ["Sharpening my tail. It's a pencil.", "লেজটা ধার দিচ্ছি। ওটা আসলে পেন্সিল।"]) },
  bored: { mood: "awaiting", act: "jump", say: t3(["Want to escape Earth? I'll give you ten launches and 1,024 possible speeds.", "পৃথিবী থেকে পালাবে? তোমাকে দশটা উৎক্ষেপণ আর 1,024টা সম্ভাব্য বেগ দিলাম।"], ["Then let's break something. Safely.", "তাহলে একটা কিছু ভাঙি। নিরাপদে।"]) },
  impossible: { mood: "awaiting", act: "spark", say: t3(["What if one launch could rule out half of them?", "যদি একটা উৎক্ষেপণেই অর্ধেক বাদ পড়ে যায়?"], ["Maybe. Shall we find out?", "হতে পারে। দেখি?"]) },
  joke: { mood: "idle", act: "laugh", say: JOKES },
  hard: { mood: "explaining", say: t3(["Then let's make it smaller. One number, one change.", "তাহলে ছোট করে নিই। একটা সংখ্যা, একটা বদল।"], ["It is hard. Show me where it stopped making sense.", "হ্যাঁ, কঠিন। কোথায় গিয়ে আর বুঝতে পারোনি, দেখাও।"]) },
  hate: { mood: "awaiting", act: "look-up", say: t3(["Fair. Can I show you one thing, and then you decide?", "বেশ। একটা জিনিস দেখাই, তারপর তুমি ঠিক করো?"], ["Maybe you only met the formulas. Want to crash a car instead?", "হয়তো শুধু সূত্রের সাথে দেখা হয়েছে। তার বদলে একটা গাড়ি দেয়ালে ঠুকবে?"]) },
  smart: { mood: "idle", act: "balance", say: t3(["Not like you. I follow written rules and calculate. So check me.", "তোমার মতো নয়। আমি লেখা নিয়মে চলি আর হিসাব করি। তাই আমাকে যাচাই কোরো।"], ["I calculate well. Understanding is your part.", "হিসাবটা আমি ভালো পারি। বোঝাটা তোমার কাজ।"]) },
  who: { mood: "idle", act: "spark", say: t3(["I'm Phi, a small field scientist with a pencil for a tail. I'm a program, and I can be wrong.", "আমি ফাই, ছোট্ট এক মাঠের বিজ্ঞানী, লেজটাই আমার পেন্সিল। আমি একটা প্রোগ্রাম, আর আমার ভুল হতে পারে।"]) },
  thanks: { mood: "idle", act: "spark", say: t3(["You did the asking. That is the hard part.", "প্রশ্নটা তুমিই করেছ। কঠিন কাজ ওটাই।"], ["Any time. What shall we test next?", "যখন খুশি। এরপর কী পরীক্ষা করব?"]) },
  bye: { mood: "idle", act: "balance", say: t3(["See you. The experiment will still be here.", "আবার দেখা হবে। পরীক্ষাটা এখানেই থাকবে।"], ["Bye! Bring me a question.", "বিদায়! আসার সময় একটা প্রশ্ন এনো।"]) },
  cool: { mood: "discovery", act: "jump", say: t3(["I think so too. Shall we find out where it stops working?", "আমারও তাই মনে হয়। দেখি কোথায় গিয়ে এটা আর খাটে না?"], ["Right? And it is only one equation.", "তাই না? অথচ সমীকরণ মাত্র একটা।"]) },
  doubt: { mood: "awaiting", act: "look-up", say: t3(["Good. Don't take my word for it. Which part shall we test?", "ভালো। আমার কথায় বিশ্বাস কোরো না। কোন অংশটা পরীক্ষা করব?"], ["Doubt is a good tool. Let's use it.", "সন্দেহ ভালো যন্ত্র। চলো, কাজে লাগাই।"]) },
  challenge: { mood: "awaiting", act: "spark", say: t3(["Pick one. A calculation checks each of them, not me.", "একটা বেছে নাও। প্রতিটা যাচাই করে হিসাব, আমি নই।"]) },
  surprise: { mood: "awaiting", act: "moon", say: t3(["Quick bet. Can a longer path save battery?", "ছোট্ট বাজি। বেশি লম্বা পথে কি ব্যাটারি বাঁচতে পারে?"]) },
  jump: { mood: "discovery", act: "jump", say: t3(["Of course. Watch my landing.", "অবশ্যই। নামাটা দেখো।"], ["Up is easy. Down is gravity's job.", "ওঠা সহজ। নামানোর কাজটা মহাকর্ষের।"]) },
  moon: { mood: "discovery", act: "moon", say: t3(["The same jump goes about six times as high there.", "একই লাফে সেখানে প্রায় ছয় গুণ উঁচুতে ওঠা যায়।"], ["On the Moon I fall slowly. I like it.", "চাঁদে আমি ধীরে পড়ি। আমার ভালোই লাগে।"]) },
  mars: { mood: "discovery", act: "mars", say: t3(["The same jump goes more than twice as high there.", "একই লাফে সেখানে দুই গুণেরও বেশি উঁচুতে ওঠা যায়।"]) },
  dance: { mood: "discovery", act: "dance", say: t3(["One, two, three, and spin.", "এক, দুই, তিন, আর ঘুরপাক।"], ["Wings in, and I spin faster. That's physics.", "ডানা গুটালে আরও জোরে ঘুরি। এটাই পদার্থবিদ্যা।"]) },
  sleep: { mood: "idle", act: "sleep", say: t3(["Good night. Wake me for a good question.", "শুভ রাত্রি। ভালো প্রশ্ন পেলে জাগিয়ে দিয়ো।"], ["Only a short nap.", "ছোট্ট একটা ঘুম দিই।"]) },
  wake: { mood: "idle", act: "wake", say: t3(["I'm awake! What did I miss?", "জেগে গেছি! কী বাদ পড়ল?"], ["Awake. Did something fall?", "উঠেছি। কিছু পড়ল নাকি?"]) },
  ok: { mood: "idle", say: t3(["Good. Change one more number, or ask me why.", "ভালো। আরেকটা সংখ্যা বদলাও, না হয় জিজ্ঞেস করো কেন।"]) },
  no: { mood: "idle", say: t3(["Fine. Tell me when you want to try something.", "ঠিক আছে। কিছু করতে চাইলে বোলো।"]) },
};
const CAR = { label: t("Crash a car", "গাড়িটা ঠুকে দেখি"), href: "/investigate/stop-the-car" };

/** `turn` picks the wording, so the same line does not come twice in a row. */
export function chat(id: ChatId, turn = 0): Chat {
  const { say, mood, act } = SAYS[id];
  const offers: Chat["offers"] = id === "bored" || id === "impossible" ? [ESCAPE, SIGNAL] : id === "surprise" ? [SIGNAL, MYSTERY] : id === "hate" ? [CAR, SIGNAL] : id === "challenge" ? [ESCAPE, { label: t("Braking: find the bug", "ব্রেক: ভুলটা খোঁজো"), href: "/solve/latest-brake" }, SIGNAL] : id === "doubt" ? [{ label: t("Prove Phi wrong", "ফাইকে ভুল প্রমাণ করো"), href: "/prove-phi-wrong" }]
    : id === "jump" ? [{ label: t("And on the Moon?", "আর চাঁদে?"), text: t("on the Moon", "চাঁদে") }, { label: t("And on Mars?", "আর মঙ্গলে?"), text: t("on Mars", "মঙ্গলে") }] : ["hello", "howareyou", "thanks", "cool", "who", "hard"].includes(id) ? [ESCAPE, MYSTERY] : [];
  return { id, mood, act, say: [say[Math.abs(turn) % say.length]], offers };
}

/** For the Phi on the page. `null` means: this is a question, open the conversation with it. */
export interface Casual { id: ChatId; say: T; act?: Act; offers: Chat["offers"] }
export function casual(text: string, turn = 0): Casual | null {
  const id = chatOf(text, true);
  if (!id) return null;
  const c = chat(id, turn);
  return { id, say: c.say[0], act: c.act, offers: c.offers.slice(0, 3) };
}
