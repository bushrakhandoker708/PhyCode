import type { ConceptId } from "../learn/equations.ts";
import type { RuleId } from "../learn/diagnose.ts";

/** Every sentence Phi can say by itself exists in both languages. The Bengali was not checked by a teacher, and the settings page says so. */
export interface T {
  en: string;
  bn: string;
}
export type Lang = "en" | "bn" | "both";
export const t = (en: string, bn: string): T => ({ en, bn });
/** Text from the lessons that has no translation. It is shown in English and marked. */
export const onlyEnglish = (en: string): T => ({ en, bn: "" });

/** An everyday picture for each idea, and the words that lead to it. */
export const IDEAS: Record<ConceptId, { words: RegExp; name: T; simple: T }> = {
  expressions: {
    words: /\b(precedence|order of operations?|brackets?|parenthes[ei]s|python expressions?|operators?)\b|\bgroup\w*\b.{0,30}\b(times|\*|first|together)\b|\b(\w) ?(\*|times) ?\2\b.{0,30}\b(first|together|group\w*)\b|বন্ধনী|ক্রম/,
    name: t("the order in which Python calculates", "পাইথন কোন ক্রমে হিসাব করে"),
    simple: t("Python works like a careful cook with one recipe line. It does powers first, then * and / from left to right, then + and −. Brackets say: do this part first.", "পাইথন আগে ঘাত (**), তারপর বাঁ থেকে ডানে * আর /, শেষে + আর − করে। বন্ধনী মানে: এই অংশটা আগে করো।"),
  },
  functions: {
    words: /\b(functions?|return|def|arguments?|parameters?)\b|ফাংশন/,
    name: t("Python functions", "পাইথন ফাংশন"),
    simple: t("A function is a machine. You put numbers in, it works, and the word return hands the result back to you.", "ফাংশন একটা যন্ত্রের মতো। তুমি সংখ্যা দাও, সে কাজ করে, আর return ফলটা তোমাকে ফেরত দেয়।"),
  },
  vectors: {
    words: /\b(vectors?|directions?|components?)\b|ভেক্টর|দিক/,
    name: t("vectors", "ভেক্টর"),
    simple: t("“Walk 5 steps” is not enough to find the treasure. “5 steps north” is. A vector is a size with a direction.", "“৫ কদম হাঁটো” বললে গুপ্তধন পাওয়া যায় না, “উত্তরে ৫ কদম” বললে যায়। ভেক্টর মানে মানের সঙ্গে দিক।"),
  },
  trigonometry: {
    words: /\b(trigonometry|sine?|cosine?|radians?|degrees?)\b|ত্রিকোণমিতি|রেডিয়ান|ডিগ্রি/,
    name: t("angles", "কোণ"),
    simple: t("Sine and cosine split a slanted push into two straight parts: how much goes up, and how much goes sideways.", "সাইন আর কোসাইন একটা হেলানো ধাক্কাকে দুই ভাগ করে: কতটা উপরে, আর কতটা পাশে।"),
  },
  evidence: {
    words: /\b(evidence|prove|proof|hypothes[ie]s|counterexamples?)\b|প্রমাণ/,
    name: t("testing a claim", "দাবি পরীক্ষা করা"),
    simple: t("Many agreeing tests make an idea stronger, but never certain. One good test that disagrees is enough to show that “always” is wrong.", "অনেক পরীক্ষায় মিললে ধারণাটা শক্ত হয়, কিন্তু নিশ্চিত হয় না। একটা সঠিক উল্টো উদাহরণই দেখায় যে “সবসময়” কথাটা ভুল।"),
  },
  velocity: {
    words: /\b(velocity|velocities)\b|বেগ|গতিবেগ/,
    name: t("velocity", "বেগ"),
    simple: t("Velocity says how fast and which way. Going there and back at 3 m/s gives a mean velocity of zero, because you end where you began.", "বেগ বলে কত দ্রুত আর কোন দিকে। গিয়ে আবার ফিরে এলে গড় বেগ শূন্য, কারণ তুমি শুরুর জায়গাতেই আছো।"),
  },
  acceleration: {
    words: /\b(accelerat\w*|suvat|kinematics|speeds? up|brak(e|es|ing))\b|ত্বরণ/,
    name: t("acceleration", "ত্বরণ"),
    simple: t("Acceleration is how much the velocity changes each second. At 2 m/s², you gain 2 m/s with every second that passes.", "প্রতি সেকেন্ডে বেগ কতটা বদলায়, সেটাই ত্বরণ। ২ m/s² মানে প্রতি সেকেন্ডে বেগ ২ m/s বাড়ে।"),
  },
  newton: {
    words: /\b(newton'?s?|second law|f ?= ?ma|forces?|mass and acceleration)\b|নিউটন|বল(ের)?(?=\s|$)/,
    name: t("Newton's second law", "নিউটনের দ্বিতীয় সূত্র"),
    simple: t("Push an empty shopping trolley and a full one equally hard. The empty one speeds up more. Acceleration is force shared out over mass.", "খালি আর ভরা ট্রলিকে সমান জোরে ঠেলো। খালিটা বেশি ত্বরণ পায়। ত্বরণ = বল ÷ ভর।"),
  },
  gravitation: {
    words: /\b(gravity|gravitation\w*|inverse[- ]square|pull of|planets?)\b|মহাকর্ষ|অভিকর্ষ|মাধ্যাকর্ষণ/,
    name: t("gravity and distance", "মহাকর্ষ ও দূরত্ব"),
    simple: t("Think of spray paint. Twice as far from the wall, the same paint covers four times the area, so each spot gets a quarter. Gravity thins out in the same way.", "রঙের স্প্রে ভাবো। দেয়াল থেকে দ্বিগুণ দূরে গেলে একই রঙ চার গুণ জায়গায় ছড়ায়, তাই প্রতি জায়গায় চার ভাগের এক ভাগ পড়ে। মহাকর্ষও এভাবেই কমে।"),
  },
  orbits: {
    words: /\b(orbit\w*|satellites?|space station)\b|কক্ষপথ|উপগ্রহ/,
    name: t("orbits", "কক্ষপথ"),
    simple: t("A satellite falls all the time. It also moves sideways so fast that the ground curves away under it, so it never lands.", "উপগ্রহ সবসময়ই পড়ছে। কিন্তু পাশের দিকে এত দ্রুত চলে যে পৃথিবীর মাটি বেঁকে সরে যায়, তাই সে কখনো মাটিতে পড়ে না।"),
  },
  projectiles: {
    words: /\b(projectiles?|thrown?|launch(ed)? angle|trajector\w*|parabola|45)\b|নিক্ষেপ|প্রাস|প্রক্ষেপ/,
    name: t("throws", "নিক্ষিপ্ত বস্তু"),
    simple: t("A thrown ball does two things at once: it glides sideways at a steady speed, and it goes up and falls as if it were thrown straight up.", "ছোড়া বল একসঙ্গে দুটো কাজ করে: পাশের দিকে সমান বেগে যায়, আর একই সময়ে উপরে উঠে আবার পড়ে।"),
  },
  energy: {
    words: /\b(kinetic energy|energy|joules?)\b|গতিশক্তি|শক্তি/,
    name: t("kinetic energy", "গতিশক্তি"),
    simple: t("Energy of motion grows with the square of the speed. A car at double speed carries four times the energy, so it needs about four times the braking distance.", "গতিশক্তি বেগের বর্গের সঙ্গে বাড়ে। বেগ দ্বিগুণ হলে শক্তি চার গুণ, তাই থামতেও প্রায় চার গুণ দূরত্ব লাগে।"),
  },
  momentum: {
    words: /\b(momentum|collisions?)\b|ভরবেগ|সংঘর্ষ/,
    name: t("momentum", "ভরবেগ"),
    simple: t("Momentum says how hard something is to stop: mass times velocity. A slow truck and a fast ball can be equally hard to stop.", "কোনো কিছু থামানো কত কঠিন, সেটাই ভরবেগ: ভর × বেগ। ধীর ট্রাক আর দ্রুত বল থামানো সমান কঠিন হতে পারে।"),
  },
  density: {
    words: /\b(density|densities|dense)\b|ঘনত্ব/,
    name: t("density", "ঘনত্ব"),
    simple: t("Density says how tightly stuff is packed. Cut a block of wood in two: each half has half the mass and half the volume, so the density stays the same.", "ঘনত্ব বলে জিনিস কতটা ঠাসা। কাঠের টুকরো দুই ভাগ করলে ভরও অর্ধেক, আয়তনও অর্ধেক, তাই ঘনত্ব একই থাকে।"),
  },
  pressure: {
    words: /\b(pressures?|hydrostatic|depth)\b|চাপ|গভীরতা/,
    name: t("pressure under water", "পানির নিচের চাপ"),
    simple: t("The water above you has weight, and you carry it. Twice as deep means twice as much water above you. The width of the pool does not matter.", "তোমার উপরের পানির ওজন আছে, তুমি সেটা বইছো। দ্বিগুণ গভীরে দ্বিগুণ পানি। পুকুর কত চওড়া, তাতে কিছু যায় আসে না।"),
  },
  buoyancy: {
    words: /\b(buoyan\w*|floats?|floating|sinks?|sinking|archimedes|upthrust)\b|প্লবতা|ভাসে|ভাসা|ডোবে|ডুবে|আর্কিমিডিস/,
    name: t("floating and sinking", "ভাসা ও ডোবা"),
    simple: t("Put your hand in a full bowl and the water has to move aside. It pushes back with the weight of the water you moved. If that is more than your weight, you float.", "ভরা পাত্রে হাত দিলে পানি সরে যায়, আর সরানো পানির ওজনের সমান জোরে উপরে ঠেলে। সেই ঠেলা তোমার ওজনের বেশি হলে তুমি ভাসবে।"),
  },
};

/** Subjects that PhyCode has no checked material for. A wrong guess is worse than “I do not know”. */
export const OUTSIDE = /\b(quantum|relativity|relativistic|black holes?|entropy|thermodynamic\w*|electric\w*|magnet\w*|nuclear|photosynthesis|chemistry|chemical|biology|dna|dark matter|dark energy|string theory|semiconductors?|capital of|president|weather|football|recipe|medical|doctor|lottery|bitcoin|optics|refraction|superconduct\w*|viscosity|turbulen\w*|surface tension)\b|কোয়ান্টাম|আপেক্ষিকতা|বিদ্যুৎ|চুম্বক|রসায়ন|জীববিজ্ঞান/i;

export const RULES: Record<RuleId, { see: T; what: T; ask: T; cause: RegExp; right: T }> = {
  order: {
    see: t("Python did your steps in another order than the equation.", "পাইথন তোমার ধাপগুলো সূত্রের চেয়ে অন্য ক্রমে করেছে।"),
    what: t("* and / are equally strong, and Python goes from left to right. Only the first thing after / is divided. The rest multiplies.", "* আর / সমান জোরের, আর পাইথন বাঁ থেকে ডানে যায়। / এর পরের প্রথম জিনিসটাই শুধু ভাগ হয়, বাকিটা গুণ হয়।"),
    ask: t("Which part of your line undoes the division?", "তোমার লাইনের কোন অংশটা ভাগটাকে বাতিল করে দিচ্ছে?"),
    cause: /(\*\s*\(?\s*[a-z])|multipl|bracket|parenthes|left to right|order|last r|second r|গুণ|বন্ধনী|ক্রম|বাঁ/i,
    right: t("Yes. That part is multiplied after the division, so it has to go under the line, inside brackets.", "ঠিক। ওই অংশটা ভাগের পরে গুণ হচ্ছে। ওটাকে বন্ধনী দিয়ে ভাগের নিচে আনতে হবে।"),
  },
  caret: {
    see: t("Python stopped, or gave a strange number, at the sign ^.", "পাইথন ^ চিহ্নে এসে থেমে গেছে বা অদ্ভুত সংখ্যা দিয়েছে।"),
    what: t("In Python ^ is not a power. It compares bits. A power is written with two stars: r**2.", "পাইথনে ^ মানে ঘাত নয়, এটা বিট তুলনা করে। ঘাত লিখতে দুটো তারা লাগে: r**2।"),
    ask: t("Which sign in your line did you mean as a power?", "তোমার লাইনের কোন চিহ্নটা তুমি ঘাত হিসেবে লিখেছ?"),
    cause: /\^|caret|power|\*\*|two stars|ঘাত|তারা/i,
    right: t("Yes. Write ** there.", "ঠিক। ওখানে ** লেখো।"),
  },
  degrees: {
    see: t("Your angle reached sin in degrees.", "তোমার কোণটা sin এর কাছে ডিগ্রিতে পৌঁছেছে।"),
    what: t("Python's sin and cos read every number as radians. 45 is then about 7 full turns, not 45°.", "পাইথনের sin আর cos সব সংখ্যাকে রেডিয়ান ধরে। তখন 45 মানে 45° নয়, প্রায় ৭ পাক।"),
    ask: t("What unit does sin expect?", "sin কোন এককে কোণ চায়?"),
    cause: /radian|রেডিয়ান/i,
    right: t("Yes. Put radians( ) round the angle.", "ঠিক। কোণের চারপাশে radians( ) দাও।"),
  },
  floor: {
    see: t("The decimals are gone from your result.", "তোমার ফলের দশমিক অংশ হারিয়ে গেছে।"),
    what: t("The sign // divides and then rounds down to a whole number.", "// ভাগ করে তারপর নিচের পূর্ণসংখ্যায় নামিয়ে দেয়।"),
    ask: t("Which sign throws the decimals away?", "কোন চিহ্নটা দশমিক ফেলে দেয়?"),
    cause: /\/\/|two slash|double slash|floor|round|স্ল্যাশ/i,
    right: t("Yes. One slash keeps them.", "ঠিক। একটা / দিলে দশমিক থাকে।"),
  },
  swap: {
    see: t("One part is added where it should be taken away, or the other way round.", "একটা অংশ বিয়োগের জায়গায় যোগ হয়েছে, বা উল্টোটা।"),
    what: t("The numbers fit when one + and one − change places.", "একটা + আর একটা − বদলালেই সংখ্যাগুলো মিলে যায়।"),
    ask: t("Which part should make the result larger?", "কোন অংশটা ফল বাড়ানোর কথা?"),
    cause: /plus|minus|sign|add|subtract|[+−-]|যোগ|বিয়োগ|চিহ্ন/i,
    right: t("Yes. Check that sign against the equation.", "ঠিক। চিহ্নটা সূত্রের সঙ্গে মিলিয়ে দেখো।"),
  },
  sign: {
    see: t("The size is right, but the direction is wrong.", "মান ঠিক আছে, কিন্তু দিক উল্টো।"),
    what: t("Every value has the opposite sign. One minus turns it round.", "সব মানের চিহ্ন উল্টো। একটা বিয়োগ চিহ্ন দিকটা ঘুরিয়ে দেয়।"),
    ask: t("Where does the minus come from?", "বিয়োগ চিহ্নটা কোথা থেকে এল?"),
    cause: /minus|negative|sign|direction|-|বিয়োগ|ঋণাত্মক|দিক/i,
    right: t("Yes. Remove it, and the direction fits.", "ঠিক। ওটা সরালে দিক ঠিক হবে।"),
  },
  scale: {
    see: t("Every answer is wrong by the same factor.", "সব উত্তর একই গুণে ভুল।"),
    what: t("The relationship is right already. One plain number is missing or extra, often from a unit.", "সম্পর্কটা ঠিকই আছে। একটা সাধারণ সংখ্যা কম বা বেশি, অনেক সময় এককের কারণে।"),
    ask: t("Which plain number would repair all answers at once?", "কোন একটা সংখ্যা দিয়ে সব উত্তর একসঙ্গে ঠিক হবে?"),
    cause: /half|1 ?\/ ?2|0\.5|factor|unit|100|1000|অর্ধেক|একক/i,
    right: t("Good thought. Put it in and run the same tests again.", "ভালো চিন্তা। ওটা বসিয়ে একই পরীক্ষা আবার চালাও।"),
  },
  unused: {
    see: t("Your result never changes with one of the inputs.", "একটা ইনপুট বদলালেও তোমার ফল বদলায় না।"),
    what: t("Either that input is missing from your return line, or it cancels itself out.", "হয় ইনপুটটা return লাইনে নেই, না হয় সেটা নিজেই কাটা পড়ছে।"),
    ask: t("Is that input in your return line, and does anything cancel it?", "ইনপুটটা কি return লাইনে আছে? কিছু কি সেটাকে কেটে দিচ্ছে?"),
    cause: /cancel|missing|not used|no r|forgot|constant|কাটা|নেই|বাদ/i,
    right: t("Yes. Now make the result depend on it, as the equation does.", "ঠিক। এখন সূত্রের মতো ফলটাকে ওটার উপর নির্ভর করাও।"),
  },
  power: {
    see: t("Your result follows an input in the wrong way.", "তোমার ফল একটা ইনপুটের সঙ্গে ভুলভাবে বদলায়।"),
    what: t("The power of one input differs from the equation. It looks right at 1, because 1 to any power is 1.", "একটা ইনপুটের ঘাত সূত্রের সঙ্গে মেলে না। 1 বসালে ঠিক মনে হয়, কারণ 1 এর যেকোনো ঘাত 1।"),
    ask: t("When that input doubles, what should happen to the result?", "ইনপুটটা দ্বিগুণ হলে ফলের কী হওয়ার কথা?"),
    cause: /quarter|square|four|4|half|power|root|\*\*|বর্গ|চার|অর্ধেক|ঘাত/i,
    right: t("Now compare that with what your line does, and change the power.", "এখন তোমার লাইন কী করে তার সঙ্গে মিলাও, তারপর ঘাত বদলাও।"),
  },
  unknown: {
    see: t("Your numbers do not match the equation, and no rule of mine explains why.", "তোমার সংখ্যা সূত্রের সঙ্গে মেলে না, আর কারণটা আমার কোনো নিয়মে ধরা পড়ছে না।"),
    what: t("I will not guess. The test shows the first input where your code and the equation part.", "আমি আন্দাজ করব না। পরীক্ষাটা দেখায় কোন ইনপুটে প্রথম অমিল হয়।"),
    ask: t("Put that input into your line by hand. At which step does your number leave the equation?", "ইনপুটটা হাতে বসিয়ে দেখো। কোন ধাপে তোমার সংখ্যা আলাদা হয়ে যায়?"),
    cause: /$^/,
    right: t("", ""),
  },
  syntax: {
    see: t("Python cannot read this line yet.", "পাইথন এই লাইনটা পড়তে পারছে না।"),
    what: t("A sign, a bracket or a space is missing, or in the wrong place.", "কোনো চিহ্ন, বন্ধনী বা ফাঁকা জায়গা নেই, বা ভুল জায়গায় আছে।"),
    ask: t("Does every ( have its )? Is there a * between things that are multiplied?", "প্রতিটা ( এর কি ) আছে? গুণের জায়গায় কি * আছে?"),
    cause: /bracket|\*|space|colon|indent|বন্ধনী|ফাঁকা/i,
    right: t("Good place to look. Repair it and test again.", "ঠিক জায়গায় তাকিয়েছ। ঠিক করে আবার পরীক্ষা করো।"),
  },
  name: {
    see: t("Python met a name that it does not know.", "পাইথন একটা অচেনা নাম পেয়েছে।"),
    what: t("Names must be spelled exactly as in the first line. R and r are different.", "নাম প্রথম লাইনের মতো হুবহু লিখতে হয়। R আর r আলাদা।"),
    ask: t("Which name in your line is not in the first line?", "তোমার লাইনের কোন নামটা প্রথম লাইনে নেই?"),
    cause: /capital|spell|name|letter|নাম|বানান|অক্ষর/i,
    right: t("Yes. Make the two names the same.", "ঠিক। দুটো নাম এক করে দাও।"),
  },
  zero: {
    see: t("Your code divided by zero at one of the tests.", "একটা পরীক্ষায় তোমার কোড শূন্য দিয়ে ভাগ করেছে।"),
    what: t("The part under the division became 0. No number can be the answer.", "ভাগের নিচের অংশ 0 হয়ে গেছে। এর কোনো উত্তর হয় না।"),
    ask: t("Which part is under the division, and when is it 0?", "ভাগের নিচে কোন অংশ আছে, আর সেটা কখন 0 হয়?"),
    cause: /0|zero|minus|-|শূন্য/i,
    right: t("Yes. Compare that part with the equation.", "ঠিক। ওই অংশটা সূত্রের সঙ্গে মেলাও।"),
  },
  "missing-return": {
    see: t("Your function calculated something and then threw it away.", "তোমার ফাংশন হিসাব করে ফলটা ফেলে দিয়েছে।"),
    what: t("Without the word return, a function gives back nothing.", "return না লিখলে ফাংশন কিছুই ফেরত দেয় না।"),
    ask: t("Which word hands the value back?", "কোন শব্দটা মান ফেরত দেয়?"),
    cause: /return/i,
    right: t("Yes. Write it in front of your expression.", "ঠিক। তোমার রাশির আগে ওটা লেখো।"),
  },
  shape: {
    see: t("The first line of your function is not the one I can call.", "ফাংশনের প্রথম লাইনটা এমন নয় যে আমি ডাকতে পারি।"),
    what: t("The name and the inputs must be the ones shown on the page.", "নাম আর ইনপুট পাতায় যেমন দেখানো আছে তেমন হতে হবে।"),
    ask: t("Compare your first line with the one on the page. What differs?", "তোমার প্রথম লাইন পাতার লাইনের সঙ্গে মেলাও। কী আলাদা?"),
    cause: /name|input|order|নাম|ইনপুট/i,
    right: t("Yes. Use the line from the page.", "ঠিক। পাতার লাইনটা ব্যবহার করো।"),
  },
  refused: {
    see: t("This code uses something that the test area does not run.", "এই কোডে এমন কিছু আছে যা এখানে চালানো হয় না।"),
    what: t("Use numbers, your inputs, + - * / **, brackets, and sqrt, sin, cos, tan, radians, abs or pi.", "সংখ্যা, ইনপুট, + - * / **, বন্ধনী আর sqrt, sin, cos, tan, radians, abs বা pi ব্যবহার করো।"),
    ask: t("Can you write the same idea as one return line?", "একই কথা কি একটা return লাইনে লিখতে পারো?"),
    cause: /yes|return|হ্যাঁ/i,
    right: t("Good. Try it.", "ভালো। চেষ্টা করো।"),
  },
  slow: {
    see: t("Your code did not finish.", "তোমার কোড শেষ হয়নি।"),
    what: t("It ran for too long and was stopped. A loop may never end.", "অনেকক্ষণ চলায় থামানো হয়েছে। হয়তো কোনো লুপ শেষ হয় না।"),
    ask: t("Do you need a loop here at all?", "এখানে কি আদৌ লুপ দরকার?"),
    cause: /no|loop|না|লুপ/i,
    right: t("Right. One return line is enough.", "ঠিক। একটা return লাইনই যথেষ্ট।"),
  },
};
