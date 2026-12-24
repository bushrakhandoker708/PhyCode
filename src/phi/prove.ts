import { PLANETS, type Planet, type PlanetId } from "../mission/escape.ts";
import type { ConceptId } from "../learn/equations.ts";
import { judge, lessonById, type Judged, type Lesson } from "./teach.ts";
import { t, type T } from "./words.ts";

/**
 * "Can you prove Phi wrong?" Phi makes a claim that is wrong on purpose, and the page says so.
 * The student gathers evidence, explains the mistake and writes a correct claim.
 * The experiments are calculated from forces, with every mass in them, so the result is not typed in anywhere.
 * The answer is read by fixed rules that quote the words they found. No language model takes part.
 */
export interface Input {
  id: string;
  name: string;
  unit: string;
  start: number;
  min: number;
  max: number;
  step: number;
  /** Names instead of numbers, by position. */
  options?: { id: string; name: string }[];
}
export interface Run {
  values: Record<string, number>;
  /** The number the claim is about. */
  result: number;
  /** What else was measured, for the reason behind the result. */
  also: { name: string; value: number; unit: string }[];
}
export interface Challenge {
  id: string;
  title: string;
  concept: ConceptId;
  claim: T;
  goal: string;
  inputs: Input[];
  /** The input the claim is about. Everything else must stay the same in a fair test. */
  vary: string;
  result: { name: string; unit: string; digits: number };
  how: string;
  measure: (values: Record<string, number>) => Omit<Run, "values">;
  lesson: Lesson;
  /** A worked answer. Shown when the student has proved it, or asks for it. */
  worked: T;
}

const WORLDS: PlanetId[] = ["earth", "moon", "mars", "jupiter"];

/** One launch straight up: does the craft get a million radii away? The pull and the energy both use the craft's own mass. */
export function getsAway(planet: Planet, mass: number, speed: number): boolean {
  const shells = 400;
  const grow = 1e6 ** (1 / shells);
  let left = 0.5 * mass * speed * speed; // MJ
  let r = planet.radius;
  for (let i = 0; i < shells; i++) {
    const next = r * grow;
    const pull = (planet.mu * mass) / (r * next); // kN, between the two shells
    left -= pull * (next - r);
    if (left < 0) return false;
    r = next;
  }
  return true;
}
/** The slowest launch that gets away, found with 40 halvings of real launches. */
export function slowestEscape(planet: Planet, mass: number): number {
  let low = 0;
  let high = 100;
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    if (getsAway(planet, mass, mid)) high = mid;
    else low = mid;
  }
  return high;
}

/** Brake with a steady force and count the metres, in steps of a millisecond. */
export function stopIn(mass: number, speed: number, force: number): number {
  const dt = 0.001;
  const a = force / mass;
  let v = speed;
  let x = 0;
  while (v > 0) {
    const used = Math.min(dt, v / a);
    x += v * used - 0.5 * a * used * used;
    v = used < dt ? 0 : v - a * used;
  }
  return x;
}

const ESCAPE: Lesson = {
  id: "escape-mass", concept: "gravitation", after: "", title: t("Mass and escape speed", "ভর ও মুক্তিবেগ"),
  says: t("", ""),
  criteria: [
    {
      id: "relationship",
      full: /\b(same|identical|equal) (escape |launch |minimum )?(speed|velocity)\b|\bno change in (the )?(speed|velocity)\b|\b(speed|velocity) ta same\b|\bbeg eki?\b|বেগ বদলায়নি|\bmass has nothing to do with\b|\b(speed|velocity)\b(?:(?!\bnot\b|n't|\bmass\b).){0,40}\b(the same|unchanged|constant)\b|\b(speed|velocity) (does(n'?t| not)|did(n'?t| not)) change\b|\bmass\b(?:(?!\bplanet\b).){0,40}\b(does(n'?t| not) (matter|change|affect)|has no effect|makes no difference|is irrelevant)\b|\b(does(n'?t| not) depend on|independent of|not affected by) (the |its |their )?((own|craft|spacecraft|rocket|ship|object)('?s)? )?mass\b|(মুক্তিবেগ|বেগ|গতি).{0,30}(একই|বদলায় না|সমান)|একই (মুক্তিবেগ|বেগ|গতি)|ভরের (উপর|ওপর) নির্ভর করে না/i,
      part: /\b(planet'?s? mass|mass of the planet|escape (speed|velocity))\b|মুক্তিবেগ/i,
      against: /\bescape (speed|velocity) (also )?(doubles|is doubled|increases|is (higher|bigger|larger))\b|\bdoubles? (the|its) escape (speed|velocity)\b|\bheav(y|ier)\b.{0,40}\bneeds? (a )?(more|higher|greater|bigger) (escape )?(speed|velocity)\b|\bmass does matter\b|\b(speed|velocity) ((is|was) not|isn'?t|wasn'?t) (the same|equal)\b|\bso (they|it) needs? to (go|be) faster\b|\b(so|means|needs?) more speed\b|\b(speed|velocity) (gets|is|becomes) (bigger|higher|larger|greater)\b|বেশি বেগ লাগে|(মুক্তিবেগ|বেগ) বাড়ে/i,
      ask: t("What happened to the escape speed when only the craft's mass changed?", "শুধু যানের ভর বদলালে মুক্তিবেগের কী হলো?"),
    },
    {
      id: "reasoning",
      full: /\b(cancel(s|led|ling)?( out)?(?! nothing)|divides? out|drops? out|drop (it|m)|goes away|disappears?|removes? the (small )?m|(more|bigger|larger|greater) inertia|inertia|(harder|twice as hard|as hard) to (move|accelerate|slow|stop|push|turn)|resists?\b.{0,30}\bmore|both sides|(on|in) both|(on|in) the left and (on |in )?the right|force (is )?(divided by|over) mass|f ?\/ ?m)\b|\b(every|each|per|one) (kilogram|kilo|kg)\b.{0,60}\bsame\b|\bsame\b.{0,60}\b(every|each|per) (kilogram|kilo|kg)\b|\b(kilogram|kilo|kg)\b.{0,60}\bsame\b.{0,20}\benergy\b|\bdoubled? the energy\b.{0,60}\b(also|already|too)\b.{0,30}\b(double|twice)\b|\b(also|already) has (double|twice) the energy\b|\bmore (joules|energy)\b.{0,80}\b(already|also) has more\b|\b(bhor|mass|m) (dui pash|duidik|kete|kata)\w*|\bdui pash(e|ei|er)?\b|\benergy\b.{0,60}\b(per kilogram|per kg|also doubles|doubles too|both double)\b|\b(kinetic energy|energy)\b.{0,50}\bdoubl\w+.{0,60}\b(energy|too|also|as well)\b|কাটা (যায়|পড়ে)|কেটে যায়|দুই (দিকে|পাশে)|নাড়ানো.{0,12}কঠিন|জড়তা/i,
      part: /\b(because|energy|pull(s|ed)? (it )?harder|more force)\b|কারণ|শক্তি/i,
      ask: t("You are right that gravity pulls the heavy craft harder. So why does it not need more speed?", "মহাকর্ষ ভারী যানকে বেশি টানে, ঠিক। তাহলে বেশি বেগ লাগে না কেন?"),
    },
    {
      id: "formula",
      full: /(√|sqrt|root)[\s(of]*2 ?[*·×]? ?g ?[*·×]? ?m ?\/ ?r|(½|1 ?\/ ?2|0\.5) ?[*·×]? ?m ?[*·×]? ?v ?(²|\^ ?2|\*\* ?2) ?= ?g ?[*·×]? ?m ?[*·×]? ?m ?\/ ?r|v ?(_?e|esc)? ?(²|\^ ?2|\*\* ?2) ?= ?2 ?[*·×]? ?g ?[*·×]? ?m ?\/ ?r/i,
      ask: t("Write it as an equation: set the kinetic energy equal to the energy needed to leave. Which letter disappears?", "সমীকরণে লেখো: গতিশক্তি = বেরিয়ে যেতে যত শক্তি লাগে। কোন অক্ষরটা কেটে যায়?"),
    },
    {
      id: "evidence",
      full: /\b\d+(\.\d+)? ?(km\/s|kmps|km per second)\b|\d+(\.\d+)? ?কিমি/i,
      part: /\b(test(ed)?|experiment|simulat\w*|launch(ed|es)?|measured?)\b|পরীক্ষা/i,
      ask: t("Which two launches show it? Give their masses and speeds.", "কোন দুটো উৎক্ষেপণে তা দেখা যায়? ভর আর বেগ লেখো।"),
    },
    {
      id: "limits",
      full: /\b(planet'?s (own )?(mass|radius)|mass (and radius )?of the (planet|earth|world)|(mass|radius|size) of the (planet|earth)|depends? (only )?on the planet|(another|different|other) planet|jupiter|the moon|mars)\b|গ্রহের (ভর|ব্যাসার্ধ)|গ্রহের (উপর|ওপর)/i,
      ask: t("Then what does the escape speed depend on?", "তাহলে মুক্তিবেগ কীসের উপর নির্ভর করে?"),
    },
    {
      id: "assumptions",
      full: /\b(no air|without air|air resistance|drag|much (lighter|smaller) than the planet|negligible|no engine|fuel)\b|বাতাস ছাড়া|বাতাস না/i,
      ask: t("What does this leave out? Think of air, and of the fuel that lifts a heavy craft.", "এখানে কী বাদ দেওয়া হয়েছে? বাতাস আর জ্বালানির কথা ভাবো।"),
    },
  ],
};

/** The same rubric as in Teach Phi, with more ways to give the reason and one more wrong number to notice. */
const widened = (id: string, reasoning: RegExp, formula: RegExp, against: RegExp): Lesson => {
  const lesson = lessonById(id)!;
  const either = (a: RegExp, b?: RegExp) => new RegExp(b ? `${a.source}|${b.source}` : a.source, "i");
  return {
    ...lesson,
    criteria: lesson.criteria.map((c) =>
      c.id === "reasoning" ? { ...c, full: either(reasoning, c.full) } : c.id === "formula" ? { ...c, full: either(formula, c.full) } : c.id === "relationship" ? { ...c, full: either(/\bmultipl\w+ (it |the \w+ )?by four\b|\bchar gun\b|\bfour times\b/i, c.full), against: either(against, c.against) } : c),
  };
};
const SQUARED = /\b(speed|velocity|v|2v\)?) ?(is|gets|are)? ?squared\b|\bsquare of (the |its )?(speed|velocity)\b|\b(speed|velocity|v)\b.{0,20}\b(multiplied by itself|times itself|times v)\b|\bmultipl\w+ by (the )?(speed|velocity|v) (two times|twice)\b|\b(\d+) ?(\*\* ?2|\^ ?2|squared|²)|\b(\d+) ?\* ?\d+ ?\/|\bv ?\* ?v\b|\bv squared\b|বেগের বর্গ|বেগ দুবার|\b(v|beg) ?er borgo\b/i;
const WRONG_TIMES = /\b(three|five|six|eight|ten) times\b|\bdouble distance\b|\b(energy|distance) (is )?(twice|double)\b|\bdistance is squared\b|দ্বিগুণ (দূরত্ব|শক্তি)/i;
const BRAKING = widened("braking-double", new RegExp(`${SQUARED.source}|\\b(double|twice|digun)\\b.{0,20}\\b(time|seconds|shomoy|as many seconds)\\b.{0,80}\\b(speed|fast|double|twice|digun|ground)\\b|\\baverage speed (also )?doubles\\b|\\bfour times (the|as much) energy\\b|শক্তি.{0,20}বর্গ`, "i"), /\bv ?(\*\* ?2|\^ ?2|²| squared|\* ?v) ?(over|\/|divided by) ?\(? ?2 ?\*? ?a\b/i, WRONG_TIMES);
const ENERGY = widened("energy-double", new RegExp(`${SQUARED.source}|\\bfour times the (distance|work|metres)\\b|\\b(metres|distance)\\b.{0,40}\\bfour times\\b.{0,60}\\bsame\\b`, "i"), /\b(half|½|0\.5|1 ?\/ ?2) ?\*? ?m ?\*? ?v ?(\*\* ?2|\^ ?2|²| squared)/i, WRONG_TIMES);

const slider = (id: string, name: string, unit: string, min: number, max: number, step: number, start: number): Input => ({ id, name, unit, min, max, step, start });

export const CHALLENGES: Challenge[] = [
  {
    id: "escape-mass", title: "A heavier spacecraft", concept: "gravitation", lesson: ESCAPE, vary: "mass",
    claim: t("Doubling a spacecraft's mass doubles its escape velocity, because gravity pulls harder on heavier objects.", "মহাকাশযানের ভর দ্বিগুণ হলে তার মুক্তিবেগও দ্বিগুণ হয়, কারণ মহাকর্ষ ভারী জিনিসকে বেশি জোরে টানে।"),
    goal: "Change the spacecraft's mass, keep the planet, and compare the escape speeds.",
    inputs: [
      slider("mass", "Mass of the spacecraft", "kg", 500, 20000, 500, 1000),
      { id: "planet", name: "Planet", unit: "", min: 0, max: WORLDS.length - 1, step: 1, start: 0, options: WORLDS.map((id) => ({ id, name: PLANETS[id].name })) },
    ],
    result: { name: "Slowest speed that escapes", unit: "km/s", digits: 2 },
    how: "Each experiment launches the craft 40 times, straight up, without air, and halves the gap until the slowest speed that gets away is found. Its mass is in both the pull and the energy.",
    measure: ({ mass, planet }) => {
      const world = PLANETS[WORLDS[planet]];
      const v = slowestEscape(world, mass);
      return { result: v, also: [{ name: "Pull at the ground", value: (mass * world.mu) / world.radius ** 2, unit: "kN" }, { name: "Energy needed", value: (0.5 * mass * v * v) / 1000, unit: "GJ" }] };
    },
    worked: t("The craft must start with as much kinetic energy as it needs to leave: ½mv² = GMm/r. The craft's mass m is on both sides, so it cancels: v = √(2GM/r). A craft twice as heavy is pulled twice as hard and needs twice the energy, but at the same speed it already carries twice the energy. M is the planet's mass, so another planet does change the answer. This leaves out air. A heavy craft does need more fuel to reach that speed.", "যানের শুরুর গতিশক্তি বেরিয়ে যাওয়ার শক্তির সমান হতে হবে: ½mv² = GMm/r। যানের ভর m দুই পাশেই আছে, তাই কেটে যায়: v = √(2GM/r)। দ্বিগুণ ভারী যানের দ্বিগুণ শক্তি লাগে, কিন্তু একই বেগে তার শক্তিও দ্বিগুণ থাকে। M হলো গ্রহের ভর, তাই গ্রহ বদলালে উত্তর বদলায়। এখানে বাতাস ধরা হয়নি। ভারী যানকে ওই বেগে তুলতে জ্বালানি বেশি লাগে।"),
  },
  {
    id: "braking-double", title: "Twice as fast, braking", concept: "acceleration", lesson: BRAKING, vary: "speed",
    claim: t("Doubling a car's speed doubles its braking distance. Twice as fast, twice as far.", "গাড়ির বেগ দ্বিগুণ হলে ব্রেক করার দূরত্বও দ্বিগুণ হয়। দ্বিগুণ জোরে, দ্বিগুণ দূরে।"),
    goal: "Change the speed, keep the brakes, and compare the distances.",
    inputs: [slider("speed", "Speed when the brakes start", "m/s", 5, 40, 1, 10), slider("brake", "Braking", "m/s²", 3, 9, 0.5, 8)],
    result: { name: "Braking distance", unit: "m", digits: 1 },
    how: "Each experiment brakes a 1,000 kg car with a steady force and adds up its movement every millisecond. The reaction time is not included.",
    measure: ({ speed, brake }) => {
      const x = stopIn(1000, speed, 1000 * brake);
      return { result: x, also: [{ name: "Time to stop", value: speed / brake, unit: "s" }] };
    },
    worked: t("Braking distance = v²/(2a). Twice the speed takes twice as long to stop, and the average speed on the way is twice as high too: 2 × 2 = 4 times the distance. This holds for the same brakes and road. The distance during the reaction time, v × t, only doubles.", "ব্রেকের দূরত্ব = v²/(2a)। দ্বিগুণ বেগে থামতে দ্বিগুণ সময় লাগে, আর গড় বেগও দ্বিগুণ: ২ × ২ = ৪ গুণ দূরত্ব। ব্রেক আর রাস্তা একই থাকলে এটা খাটে। প্রতিক্রিয়ার সময়ের দূরত্ব, v × t, শুধু দ্বিগুণ হয়।"),
  },
  {
    id: "energy-double", title: "Twice as fast, energy", concept: "energy", lesson: ENERGY, vary: "speed",
    claim: t("If a car goes twice as fast, it has twice the kinetic energy.", "গাড়ি দ্বিগুণ জোরে চললে তার গতিশক্তিও দ্বিগুণ হয়।"),
    goal: "Change the speed, keep the mass, and compare the energies.",
    inputs: [slider("speed", "Speed", "m/s", 2, 40, 1, 10), slider("mass", "Mass of the car", "kg", 500, 3000, 100, 1000)],
    result: { name: "Kinetic energy", unit: "kJ", digits: 1 },
    how: "Each experiment stops the car with a steady force of 5,000 N and counts the metres. Force times distance is the energy the car had.",
    measure: ({ speed, mass }) => {
      const x = stopIn(mass, speed, 5000);
      return { result: (5000 * x) / 1000, also: [{ name: "Metres to stop it", value: x, unit: "m" }] };
    },
    worked: t("E = ½mv². The speed is multiplied by itself, so twice the speed gives 2 × 2 = 4 times the energy, when the mass stays the same. Twice the mass only gives twice the energy.", "E = ½mv²। বেগ নিজের সঙ্গে গুণ হয়, তাই ভর একই থাকলে দ্বিগুণ বেগে ২ × ২ = ৪ গুণ শক্তি। ভর দ্বিগুণ হলে শক্তি শুধু দ্বিগুণ।"),
  },
];
export const challengeById = (id: string) => CHALLENGES.find((item) => item.id === id);

export const runOf = (challenge: Challenge, values: Record<string, number>): Run => ({ values: { ...values }, ...challenge.measure(values) });
export const same = (a: Run, b: Run, except?: string) => Object.keys(a.values).every((id) => id === except || a.values[id] === b.values[id]);

export interface Pair {
  a: Run;
  b: Run;
  /** How many times larger the input became, and the result. The claim says these are equal. */
  input: number;
  result: number;
  against: boolean;
}
/** The clearest fair test: one input changed, everything else the same. */
export function fairPair(challenge: Challenge, runs: Run[]): Pair | null {
  let best: Pair | null = null;
  for (const one of runs)
    for (const two of runs) {
      if (one.values[challenge.vary] >= two.values[challenge.vary] || !same(one, two, challenge.vary)) continue;
      const input = two.values[challenge.vary] / one.values[challenge.vary];
      const result = two.result / one.result;
      const pair = { a: one, b: two, input, result, against: Math.abs(result / input - 1) > 0.02 };
      // Doubling is what the claim is about, so an exact double is the best evidence. Otherwise the widest gap.
      const worth = (p: Pair) => (p.input === 2 ? Infinity : p.input);
      if (!best || worth(pair) > worth(best)) best = pair;
    }
  return best;
}

/** What to do next in the experiments. */
export function advice(challenge: Challenge, runs: Run[]): string {
  const varied = challenge.inputs.find(({ id }) => id === challenge.vary)!.name.toLowerCase();
  if (!runs.length) return "Run a first experiment to compare with.";
  if (fairPair(challenge, runs)) return "";
  if (runs.length === 1 || runs.every((run) => same(run, runs[0]))) return `Now change only this: ${varied}. Then run again.`;
  return runs.some((run) => run.values[challenge.vary] !== runs[0].values[challenge.vary])
    ? `You changed two things at once, so you cannot tell which one did it. Keep the rest and change only this: ${varied}.`
    : `The claim is about this: ${varied}. Change it and keep the rest.`;
}

const REPORTS = /\b(phi|you|your claim|the claim)\b.{0,25}\b(says?|said|claims?|claimed|thinks?|thought|told|is wrong|are wrong|was wrong|is false)\b|\b(it is (wrong|false|not true)|wrong to say|not true)\b|ফাই.{0,15}(বলে|বলেছ|ভুল)/i;
/** A student may repeat Phi's claim to deny it. Repeating it that way is not agreeing with it. */
function withoutReports(lesson: Lesson, text: string) {
  const against = lesson.criteria[0].against;
  if (!against) return text;
  return text.split(/(?<=[.!?;।\n])/).map((sentence) => (REPORTS.test(sentence) ? sentence.replace(against, "…") : sentence)).join("");
}

/** Numbers the student gave with the unit of the result, checked against their own runs. */
export function quoted(challenge: Challenge, runs: Run[], text: string): { text: string; found: boolean }[] {
  const unit = challenge.result.unit.replace("/", "\\/");
  const pattern = new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?) ?${unit}(?![\\w/²^])`, "g");
  return Array.from(text.matchAll(pattern)).map((match) => {
    const raw = match[1].replace(/,/g, "");
    const value = Number(raw);
    // Rounding is fine: 11.2 stands for 11.19. Half of the last digit written is allowed.
    const slack = 0.5 * 10 ** -(raw.split(".")[1]?.length ?? 0) + 1e-6;
    return { text: match[0], found: runs.some(({ result }) => Math.abs(result - value) <= slack) };
  });
}

export interface Verdict {
  proved: boolean;
  /** Too short, or nothing the rules know. Then no marks are given. */
  unread: boolean;
  pair: Pair | null;
  marks: Judged[];
  correction: Judged;
  numbers: { text: string; found: boolean }[];
  /** The one thing to do next. Null when proved. */
  next: T | null;
}
export function check(challenge: Challenge, runs: Run[], why: string, corrected: string): Verdict {
  const { lesson } = challenge;
  // Phones write a curly apostrophe.
  why = why.replace(/\u2019/g, "'");
  corrected = corrected.replace(/\u2019/g, "'");
  const pair = fairPair(challenge, runs);
  const marks = judge(lesson, withoutReports(lesson, why));
  const correction = judge(lesson, withoutReports(lesson, corrected))[0];
  const numbers = quoted(challenge, runs, why);
  const mark = (id: string) => marks.find((item) => item.id === id)!.mark;
  const askFor = (id: string) => lesson.criteria.find((item) => item.id === id)!.ask;
  const unread = why.trim().split(/\s+/).length < 3 || marks.every((item) => item.mark === "no");
  const stray = numbers.find(({ found }) => !found);
  const next = !pair?.against
    ? t("Your experiments do not show it yet. Make two runs where only one thing changes.", "তোমার পরীক্ষায় এখনও তা দেখা যায় না। দুটো পরীক্ষা করো যেখানে শুধু একটা জিনিস বদলায়।")
    : unread
      ? t("I could not read a reason in that. Say in a sentence or two what your runs show, and why.", "এতে কোনো যুক্তি খুঁজে পেলাম না। তোমার পরীক্ষায় কী দেখা গেল আর কেন, এক-দুই বাক্যে লেখো।")
      : mark("relationship") === "unclear"
        ? askFor("relationship")
        : mark("reasoning") !== "yes" && mark("formula") !== "yes"
          ? askFor("reasoning")
          : stray && !numbers.some(({ found }) => found)
            ? t(`You wrote ${stray.text}, but none of your runs gave that. Check it against your table.`, `তুমি ${stray.text} লিখেছ, কিন্তু তোমার কোনো পরীক্ষায় তা আসেনি। তালিকার সঙ্গে মিলিয়ে দেখো।`)
            : correction.mark !== "yes"
              ? t("Good reason. Now write my claim again so that it is true.", "যুক্তি ভালো। এবার আমার কথাটা এমনভাবে লেখো যেন সত্য হয়।")
              : null;
  return { proved: next === null, unread, pair, marks, correction, numbers, next };
}
