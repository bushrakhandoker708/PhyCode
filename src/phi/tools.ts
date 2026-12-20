import { CONSTANTS, EQUATIONS, equationById, valueOf, type ConceptId, type Equation } from "../learn/equations.ts";
import { bracketed, evaluate, names, parse, show, type Env, type Node } from "../learn/expr.ts";
import { t, type T } from "./words.ts";

/**
 * Phi's calculators. Each tool checks its input, uses the physics engine, and gives the working, the units and what must be true.
 * Nothing typed is ever run as code: an expression is read by our own parser, which knows numbers, + - * / ** and a few functions.
 */
export interface Worked {
  tool: ToolId;
  title: T;
  /** Left side and Python text of the equation. */
  maths?: [string, string];
  given: string[];
  steps: { text: string; value: number }[];
  result: string;
  assume: T[];
  say: T;
  concept?: ConceptId;
  place?: string;
  /** A drawing with these numbers. */
  picture?: { equation: string; values: Env };
}
export const TOOL_IDS = [
  "calculate_gravity", "calculate_escape_velocity", "simulate_projectile", "calculate_buoyancy", "simulate_orbit", "explore_phyllotaxis", "evaluate_supported_expression",
  "trace_python_expression", "compare_models", "find_counterexample", "calculate_equation", "retrieve_concept", "create_revision_card", "open_learning_resource",
] as const;
export type ToolId = (typeof TOOL_IDS)[number];
export type Result<V> = { ok: true; value: V } | { ok: false; why: T };
const no = (en: string, bn: string): { ok: false; why: T } => ({ ok: false, why: t(en, bn) });
const fits = (x: unknown, low: number, high: number): x is number => typeof x === "number" && Number.isFinite(x) && x >= low && x <= high;

export const WORLDS: Record<string, { name: T; mass: number; radius: number; words: RegExp }> = {
  earth: { name: t("the Earth", "পৃথিবী"), mass: 5.972e24, radius: 6.371e6, words: /\bearth\b|পৃথিবী/i },
  moon: { name: t("the Moon", "চাঁদ"), mass: 7.342e22, radius: 1.7374e6, words: /\bmoon\b|চাঁদ/i },
  mars: { name: t("Mars", "মঙ্গল"), mass: 6.417e23, radius: 3.3895e6, words: /\bmars\b|মঙ্গল/i },
  venus: { name: t("Venus", "শুক্র"), mass: 4.867e24, radius: 6.0518e6, words: /\bvenus\b|শুক্র গ্রহ/i },
  jupiter: { name: t("Jupiter", "বৃহস্পতি"), mass: 1.898e27, radius: 6.9911e7, words: /\bjupiter\b|বৃহস্পতি/i },
  sun: { name: t("the Sun", "সূর্য"), mass: 1.989e30, radius: 6.957e8, words: /\bsun\b|সূর্য/i },
};
const worldIn = (text: string) => Object.values(WORLDS).find(({ words }) => words.test(text));

// ---------- Numbers with units ----------
type Kind = "mass" | "speed" | "length" | "angle" | "time" | "force" | "acceleration" | "volume" | "density" | "radii" | "plain";
interface Amount {
  value: number;
  kind: Kind;
  text: string;
}
const UNITS: [RegExp, Kind, number][] = [
  [/^(km\/h|kmh|kph)\b/i, "speed", 1 / 3.6], [/^km\/s\b/i, "speed", 1000], [/^(m\/s(²|\^2|\*\*2|2)|ms-2)/i, "acceleration", 1], [/^(m\/s|ms-1|metres? per second|meters? per second)(?![\w²^*])/i, "speed", 1],
  [/^(kg\/m(³|\^3|\*\*3|3))/i, "density", 1], [/^(m³|m\^3|m\*\*3|cubic met(re|er)s?)/i, "volume", 1], [/^(litres?|liters?|l)\b/i, "volume", 0.001],
  [/^(kg|kilograms?|কেজি)(?![\w])/i, "mass", 1], [/^(g|grams?)\b/i, "mass", 0.001], [/^(tonnes?|tons?)\b/i, "mass", 1000],
  [/^(km|kilomet(re|er)s?|কিমি)(?![\w/])/i, "length", 1000], [/^(cm)\b/i, "length", 0.01], [/^(m|met(re|er)s?|মিটার)(?![\w/²³^])/i, "length", 1],
  [/^(°|degrees?|deg|ডিগ্রি)/i, "angle", 1], [/^(s|sec|seconds?|সেকেন্ড)(?![\w])/i, "time", 1], [/^(min|minutes?)\b/i, "time", 60], [/^(n|newtons?|নিউটন)(?![\w])/i, "force", 1], [/^((planet|earth)('s)? )?(radii|radius)\b/i, "radii", 1],
];
/** “mass 5” and “m = 5” say what the number is, without a unit. The unit is then the usual one. */
const CALLED: [RegExp, Kind][] = [
  [/(\bmass|\bm\s*=)\D{0,6}$/i, "mass"], [/(\bspeed|\bvelocity|\bv\s*=)\D{0,6}$/i, "speed"], [/(\bacceleration|\ba\s*=)\D{0,6}$/i, "acceleration"], [/(\bforce|\bF\s*=)\D{0,6}$/, "force"],
  [/(\bheight|\bdepth|\bh\s*=)\D{0,6}$/i, "length"], [/(\btime|\bt\s*=)\D{0,6}$/i, "time"], [/(\bvolume|\bV\s*=)\D{0,6}$/, "volume"], [/\bangle\D{0,6}$/i, "angle"],
];
/** Every number with a unit. “1,500 kg” and Bengali digits are read too. */
export function amountsIn(raw: string): Amount[] {
  const text = raw.replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit))).replace(/(\d),(?=\d{3}\b)/g, "$1");
  const out: Amount[] = [];
  for (const hit of Array.from(text.matchAll(/(?<![\w.^*])-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi))) {
    const rest = text.slice(hit.index! + hit[0].length).replace(/^[\s-]+/, "");
    const unit = UNITS.find(([words]) => words.test(rest));
    const name = unit ? unit[0].exec(rest)![0] : "";
    out.push({ value: Number(hit[0]) * (unit?.[2] ?? 1), kind: unit?.[1] ?? CALLED.find(([words]) => words.test(text.slice(0, hit.index!)))?.[1] ?? "plain", text: `${hit[0]}${name ? ` ${name}` : ""}` });
  }
  return out;
}

// ---------- The equations of PhyCode ----------
const FITS: Record<string, Kind[]> = { m: ["mass"], v: ["speed"], u: ["speed"], a: ["acceleration"], t: ["time"], F: ["force"], h: ["length"], V: ["volume"], rho: ["density"], angle: ["angle"], r: ["radii"], g: ["acceleration"] };
const filled = (equation: Equation, values: Env) => `${equation.left} = ${equation.python.replace(/\b[A-Za-z]+\b/g, (name) => (name in values ? show(values[name]) : name))}`;

/** Any equation that PhyCode has, when every input is given. Gravity on the ground and the density of water may be left out, and are named. */
export function calculateEquation(id: string, given: Env): Result<Worked> {
  const equation = equationById(id);
  if (!equation) return no("I do not have that equation.", "এই সূত্র আমার কাছে নেই।");
  const usual: Env = { g: 9.8, rho: 1000, ...(["velocity", "displacement"].includes(id) ? { u: 0 } : {}) };
  const values: Env = {};
  const assume: T[] = [];
  for (const v of equation.vars) {
    const x = given[v.id] ?? (v.id in usual ? usual[v.id] : undefined);
    if (x === undefined) return no(`I still need ${v.name.toLowerCase()} (${v.symbol}${v.unit ? `, in ${v.unit}` : ""}).`, `আরও দরকার: ${v.symbol}${v.unit ? ` (${v.unit})` : ""}।`);
    const signed = v.min < 0 || ["u", "a"].includes(v.id);
    if (!fits(x, signed ? -1e12 : 0, 1e31) || (v.id === "r" && x <= 0) || (v.id === "angle" && x > 90)) return no(x < 0 ? `${v.name} cannot be negative, and here it is ${show(x)}. Please check the number.` : `${v.symbol} = ${show(x)} does not fit this equation.`, `${v.symbol} = ${show(x)} এই সূত্রে খাটে না।`);
    if (given[v.id] === undefined) assume.push(v.id === "u" ? t("It starts from rest.", "শুরুতে স্থির ছিল।") : v.id === "g" ? t("g = 9.8 m/s², on the ground of the Earth.", "g = 9.8 m/s², পৃথিবীর মাটিতে।") : t("The fluid is fresh water, 1000 kg/m³.", "তরলটা মিঠা পানি, 1000 kg/m³।"));
    values[v.id] = x;
  }
  const value = valueOf(equation, values);
  if (!Number.isFinite(value)) return no("There is no result for these numbers.", "এই সংখ্যায় কোনো ফল নেই।");
  const result = `${equation.left} = ${show(value)} ${equation.unit}`;
  return {
    ok: true,
    value: {
      tool: equation.id === "projectile" ? "simulate_projectile" : equation.id === "buoyancy" ? "calculate_buoyancy" : equation.id === "gravity" ? "calculate_gravity" : "calculate_equation",
      title: t(equation.title, equation.title), maths: [equation.left, equation.python],
      given: equation.vars.map(({ id: v, symbol, unit }) => `${symbol} = ${show(values[v])}${unit ? ` ${unit}` : ""}`),
      steps: [{ text: filled(equation, values).split(" = ")[1], value }], result,
      assume: [...assume, ...equation.assumptions.slice(0, 2).map((line) => t(line, ""))],
      say: t(`${equation.result}: ${show(value)} ${equation.unit}.`, `উত্তর: ${show(value)} ${equation.unit}।`),
      concept: equation.concept, place: `equation:${equation.id}`, picture: { equation: equation.id, values },
    },
  };
}

/** Gives the numbers of a sentence to the inputs of an equation by their units. Two numbers with the same unit are only used where the equation wants two. */
function assign(equation: Equation, amounts: Amount[]): Env | null {
  const left = [...amounts];
  const values: Env = {};
  for (const { id } of equation.vars) {
    const i = left.findIndex(({ kind }) => FITS[id]?.includes(kind));
    if (i >= 0) values[id] = left.splice(i, 1)[0].value;
  }
  return left.length ? null : values; // A number that has no place means that another question was asked.
}

export function forceFor(mass: number, gain: number): Result<Worked> {
  if (!fits(mass, 0, 1e31)) return no("A mass cannot be negative. Please check the number.", "ভর ঋণাত্মক হতে পারে না। সংখ্যাটা দেখো।");
  if (!fits(gain, -1e12, 1e12)) return no("This acceleration does not fit.", "এই ত্বরণ খাটে না।");
  const value = mass * gain;
  return {
    ok: true,
    value: {
      tool: "calculate_equation", title: t("Newton's second law, for the force", "নিউটনের দ্বিতীয় সূত্র, বলের জন্য"), maths: ["F", "m * a"], given: [`m = ${show(mass)} kg`, `a = ${show(gain)} m/s²`], steps: [{ text: `${show(mass)} * ${show(gain)}`, value }], result: `F = ${show(value)} N`,
      assume: [t("This is the total force. Friction and other forces are already counted in it.", "এটা মোট বল। ঘর্ষণ ও অন্য বল এর মধ্যেই ধরা।")], say: t(`The total force is ${show(value)} N.`, `মোট বল ${show(value)} N।`), concept: "newton", place: "equation:second-law", picture: { equation: "second-law", values: { F: value, m: mass } },
    },
  };
}

// ---------- Planets ----------
export function escapeVelocity({ mass, radius }: { mass: number; radius: number }, name: T = t("this planet", "এই গ্রহ")): Result<Worked> {
  if (!fits(mass, 1, 1e33) || !fits(radius, 1, 1e13)) return no("Give a mass in kilograms and a radius in metres.", "ভর দাও কিলোগ্রামে, ব্যাসার্ধ মিটারে।");
  const value = Math.sqrt((2 * CONSTANTS.G * mass) / radius);
  if (value > 2.998e8) return no("This would be faster than light. Newton's equation is not enough there.", "এটা আলোর চেয়ে দ্রুত হয়ে যায়। এখানে নিউটনের সূত্র যথেষ্ট নয়।");
  return {
    ok: true,
    value: {
      tool: "calculate_escape_velocity", title: t("Escape velocity", "মুক্তিবেগ"), maths: ["v", "sqrt(2 * G * M / r)"], given: [`M = ${show(mass)} kg`, `r = ${show(radius)} m`],
      steps: [{ text: "2 * G * M / r", value: value ** 2 }, { text: "sqrt(2 * G * M / r)", value }], result: `v = ${show(value)} m/s, about ${(value / 1000).toFixed(1)} km/s`,
      assume: [t("No air.", "বাতাস নেই।"), t("You start at the surface and do not push any more afterwards.", "পৃষ্ঠ থেকে শুরু, পরে আর কোনো ধাক্কা নেই।")],
      say: t(`To leave ${name.en} for good you need about ${(value / 1000).toFixed(1)} km/s. Your own mass does not matter.`, `${name.bn} ছেড়ে চিরতরে যেতে লাগে প্রায় ${(value / 1000).toFixed(1)} km/s। তোমার নিজের ভরে কিছু যায় আসে না।`),
    },
  };
}
export function orbit({ mass, radius }: { mass: number; radius: number }): Result<Worked> {
  if (!fits(mass, 1, 1e33) || !fits(radius, 1, 1e14)) return no("Give a mass in kilograms and a distance from the centre in metres.", "ভর দাও কিলোগ্রামে, কেন্দ্র থেকে দূরত্ব মিটারে।");
  const value = Math.sqrt((CONSTANTS.G * mass) / radius);
  const hours = (2 * Math.PI * radius) / value / 3600;
  return {
    ok: true,
    value: {
      tool: "simulate_orbit", title: t("A circular orbit", "বৃত্তাকার কক্ষপথ"), maths: ["v", "sqrt(G * M / r)"], given: [`M = ${show(mass)} kg`, `r = ${show(radius)} m from the centre`],
      steps: [{ text: "G * M / r", value: value ** 2 }, { text: "sqrt(G * M / r)", value }], result: `v = ${show(value)} m/s, once round in ${hours < 48 ? `${hours.toFixed(1)} hours` : `${(hours / 24).toFixed(1)} days`}`,
      assume: [t("The orbit is a circle.", "কক্ষপথটা বৃত্ত।"), t("No air and no other planets.", "বাতাস বা অন্য গ্রহ নেই।")],
      say: t(`It moves at ${show(value)} m/s and needs ${hours < 48 ? `${hours.toFixed(1)} hours` : `${(hours / 24).toFixed(1)} days`} for one round.`, `বেগ ${show(value)} m/s, একবার ঘুরতে লাগে ${hours < 48 ? `${hours.toFixed(1)} ঘণ্টা` : `${(hours / 24).toFixed(1)} দিন`}।`),
      concept: "orbits", place: "equation:orbital-speed", picture: { equation: "orbital-speed", values: { M: mass, r: radius } },
    },
  };
}
export function surfaceWeight(world: (typeof WORLDS)[string], mass: number): Result<Worked> {
  if (!fits(mass, 0, 1e9)) return no("Give a mass in kilograms.", "ভর দাও কিলোগ্রামে।");
  const g = (CONSTANTS.G * world.mass) / world.radius ** 2;
  return {
    ok: true,
    value: {
      tool: "calculate_gravity", title: t("Weight", "ওজন"), maths: ["W", "m * G * M / r**2"], given: [`m = ${show(mass)} kg`, `M = ${show(world.mass)} kg`, `r = ${show(world.radius)} m`], steps: [{ text: "G * M / r**2", value: g }, { text: "m * g", value: mass * g }], result: `W = ${show(mass * g)} N`,
      assume: [t("You stand on the surface.", "তুমি পৃষ্ঠে দাঁড়িয়ে আছো।")], say: t(`On ${world.name.en} gravity is ${show(Number(g.toPrecision(3)))} m/s². A mass of ${show(mass)} kg weighs ${show(Number((mass * g).toPrecision(3)))} N there.`, `${world.name.bn} এ অভিকর্ষজ ত্বরণ ${show(Number(g.toPrecision(3)))} m/s²। সেখানে ${show(mass)} kg এর ওজন ${show(Number((mass * g).toPrecision(3)))} N।`), concept: "gravitation",
    },
  };
}

// ---------- Sunflower ----------
export function phyllotaxis({ seeds, angle }: { seeds: number; angle: number }): Result<{ x: number; y: number }[]> {
  if (!Number.isInteger(seeds) || !fits(seeds, 1, 2000) || !fits(angle, 0, 360)) return no("Use 1 to 2000 seeds and an angle from 0 to 360 degrees.", "১ থেকে ২০০০ বীজ আর ০ থেকে ৩৬০ ডিগ্রি কোণ দাও।");
  return { ok: true, value: Array.from({ length: seeds }, (_, i) => ({ x: Math.sqrt(i) * Math.cos((i * angle * Math.PI) / 180), y: Math.sqrt(i) * Math.sin((i * angle * Math.PI) / 180) })) };
}

// ---------- Python expressions ----------
const read = (text: string): Node | null => {
  try {
    return parse(text.trim());
  } catch {
    return null;
  }
};
/** The first piece of a sentence that is a calculation, such as 1 / r*r or 2**10. */
export function expressionIn(raw: string): { text: string; node: Node } | null {
  // A unit such as m/s^2 behind a number is not a calculation.
  const text = raw.replace(/`/g, " ").replace(/[−–]/g, "-").replace(/(\d)(\s*)([A-Za-z][^\s,;?]*(?:\s?[*\/^]\s?[a-z]\w*(?:\^|\*\*)?\d?)*)/g, (all, digit: string, _gap: string, rest: string) => {
    const unit = UNITS.find(([words]) => words.test(rest));
    const name = unit ? unit[0].exec(rest)![0] : "";
    return name.length > 1 && /[a-z]/i.test(name) ? `${digit} , ${rest.slice(name.length)}` : all;
  });
  const number = String.raw`(?:\d+(?:\.\d+)?|\.\d+)`;
  const piece = String.raw`(?:\(*\s*(?:${number}|[A-Za-z])\s*\)*)`;
  const hit = new RegExp(String.raw`(?<![\w.=])${piece}(?:\s*(?:\*\*|\/\/|[-+*/%^])\s*${piece})+(?![\w.]|\s*=)`).exec(text);
  if (!hit) return null;
  const node = read(hit[0]);
  // “10 - 15” may be a range and “m/s” is a unit, so at least one number is needed.
  return node && /\d/.test(hit[0]) && !/^\s*\d+\s*-\s*\d+\s*$/.test(hit[0]) ? { text: hit[0].trim(), node } : null;
}

export function traceExpression(text: string): Result<Worked & { always?: number }> {
  if (text.length > 120) return no("That line is too long for me.", "লাইনটা আমার জন্য বেশি লম্বা।");
  const node = read(text);
  if (!node) return no("I cannot read that line.", "লাইনটা পড়তে পারছি না।");
  const free = names(node).filter((name) => name !== "pi");
  if (free.length > 1) return no("I can follow a line with one letter in it.", "আমি এমন লাইন দেখাতে পারি যাতে একটা অক্ষর আছে।");
  const run = (x: number) => {
    const steps: { text: string; value: number }[] = [];
    const value = evaluate(node, { ...CONSTANTS, ...(free[0] ? { [free[0]]: x } : {}) }, (line) => steps.push(line));
    return { steps, value };
  };
  try {
    const grouped = bracketed(node);
    const tried = free.length ? [2, 3, 5].map((x) => ({ x, ...run(x) })) : [{ x: 0, ...run(0) }];
    const [first] = tried;
    const always = free.length && tried.every(({ value }) => Math.abs(value - first.value) < 1e-9) ? first.value : undefined;
    const at = free.length ? ` ${free[0]} = ${first.x}` : "";
    const left = grouped.includes("(") && grouped.replace(/\s/g, "") !== text.replace(/\s/g, "");
    return {
      ok: true,
      value: {
        tool: free.length ? "trace_python_expression" : "evaluate_supported_expression", title: t("How Python calculates it", "পাইথন যেভাবে হিসাব করে"), given: free.length ? tried.map(({ x, value }) => `${free[0]} = ${x}: ${show(value)}`) : [],
        steps: first.steps, result: free.length ? (always !== undefined ? `${show(always)}, whatever ${free[0]} is (except where it divides by zero)` : `At${at}: ${show(first.value)}`) : `${text} = ${show(first.value)}`,
        assume: [], always, concept: "expressions",
        say:
          always !== undefined
            ? t(`Python works from left to right, so it reads the line as ${grouped}. The division is undone again: the result is ${show(always)} for every ${free[0]} that is not zero.`, `পাইথন বাঁ থেকে ডানে যায়, তাই লাইনটা পড়ে ${grouped}। ভাগটা আবার গুণে কেটে যায়: ${free[0]} শূন্য না হলে ফল সব সময় ${show(always)}।`)
            : free.length
              ? t(`Python reads this as ${grouped}. At${at} it gives ${show(first.value)}.`, `পাইথন এটা পড়ে ${grouped}।${at} হলে ফল ${show(first.value)}।`)
              : Math.abs(Number(show(first.value)) - first.value) > 0 && Math.abs(first.value - Number(first.value.toPrecision(12))) > 0 && Math.abs(first.value - Number(first.value.toPrecision(12))) < 1e-12
                ? t(`On paper it is ${show(first.value)}. Python prints ${first.value}: it stores numbers in binary and rounds the last digits.`, `কাগজে ${show(first.value)}। পাইথন ছাপে ${first.value}: সে সংখ্যা বাইনারিতে রাখে, তাই শেষের অঙ্কে একটু গরমিল হয়।`)
                : t(`Python gives ${show(first.value)}.${left ? ` It reads the line as ${grouped}.` : ""}`, `পাইথন দেয় ${show(first.value)}।${left ? ` লাইনটা সে পড়ে ${grouped}।` : ""}`),
      },
    };
  } catch (error) {
    if (/zero/i.test((error as Error).message)) return no("Python stops here, because you cannot divide by zero: ZeroDivisionError.", "পাইথন এখানে থেমে যায়, কারণ শূন্য দিয়ে ভাগ করা যায় না: ZeroDivisionError।");
    return no("Python cannot calculate that.", "পাইথন এটা হিসাব করতে পারে না।");
  }
}

/** Two models of the same thing, side by side, and the first place where they disagree. */
export function compareModels(a: string, b: string, at: number[] = [1, 2, 3, 4]): Result<{ rows: [number, number, number][]; differ: number | null; name: string }> {
  const [left, right] = [read(a), read(b)];
  if (!left || !right) return no("I cannot read one of the two models.", "দুই মডেলের একটা পড়তে পারছি না।");
  const free = Array.from(new Set([...names(left), ...names(right)].filter((name) => name !== "pi")));
  if (free.length !== 1 || at.length > 50) return no("Both models need the same single letter.", "দুই মডেলে একই একটা অক্ষর থাকতে হবে।");
  try {
    const rows = at.map((x): [number, number, number] => [x, evaluate(left, { [free[0]]: x }), evaluate(right, { [free[0]]: x })]);
    return { ok: true, value: { rows, differ: rows.find(([, p, q]) => Math.abs(p - q) > 1e-9 * Math.max(1, Math.abs(p)))?.[0] ?? null, name: free[0] } };
  } catch {
    return no("One of them has no value there.", "একটার ওখানে কোনো মান নেই।");
  }
}
export const findCounterexample = (claim: string, truth: string) => compareModels(claim, truth, [1, 2, 4, 0.5, 3, 10]);

// ---------- From a sentence to a tool ----------
/** Finds the tool and its input. Returns null when the sentence asks for no calculation that Phi can do. */
export function calculate(text: string, concept?: string): Result<Worked> | null {
  const small = text.toLowerCase();
  const amounts = amountsIn(text);
  const world = worldIn(text);
  const measured = amounts.filter(({ kind }) => kind !== "plain");
  if (/\bescape (velocity|speed)\b|মুক্তিবেগ/.test(small) && world && !/\bwhy\b|কেন/.test(small)) return escapeVelocity(world, world.name);
  if (world && /\b(weigh|weight)\b|ওজন/.test(small)) {
    const mass = amounts.find(({ kind }) => kind === "mass");
    if (mass) return surfaceWeight(world, mass.value);
  }
  if (world && /\bgravity on\b|\bgravity (is|of)\b.{0,12}\bon\b/.test(small) && !/\bwhy\b/.test(small)) return surfaceWeight(world, 1);
  if (/\b(orbit\w*|satellite)\b|কক্ষপথ|উপগ্রহ/.test(small) && measured.length === 1 && measured[0].kind === "length") {
    const planet = world ?? WORLDS.earth;
    const above = /\b(above|height|altitude|up)\b|উপরে|ওপরে|উচ্চতা/.test(small) || measured[0].value < planet.radius;
    return orbit({ mass: planet.mass, radius: measured[0].value + (above ? planet.radius : 0) });
  }
  if (!measured.length) return null;
  const only = (kind: Kind) => (measured.filter((amount) => amount.kind === kind).length === 1 ? measured.find((amount) => amount.kind === kind)!.value : undefined);
  const [pushed, gained] = [only("mass"), only("acceleration")];
  // Newton's second law the other way round.
  if (measured.length === 2 && pushed !== undefined && gained !== undefined && /\b(force|push|pull|newtons?)\b|বল/.test(small)) return forceFor(pushed, gained);
  const wants = [
    ...EQUATIONS.filter((e) => e.concept === concept),
    ...(/\b(how fast|speed|velocity)\b|বেগ|গতি/.test(small) ? EQUATIONS.filter(({ id }) => id === "velocity") : []),
    ...(/\b(how far|distance|displacement)\b|কত দূর/.test(small) ? EQUATIONS.filter(({ id }) => id === "displacement") : []),
    ...(/\b(far|range|land|fly|throw|thrown)\b|কত দূর/.test(small) ? EQUATIONS.filter(({ id }) => id === "projectile") : []),
  ].filter((e, i, all) => all.indexOf(e) === i);
  for (const equation of wants.sort((a, b) => Number(b.id === "projectile") - Number(a.id === "projectile"))) {
    const values = assign(equation, measured);
    if (values && (Object.keys(values).length === equation.vars.length || equation.vars.every(({ id }) => id in values || id === "g" || id === "rho" || (id === "u" && measured.length > 1)))) return calculateEquation(equation.id, values);
  }
  return null;
}
