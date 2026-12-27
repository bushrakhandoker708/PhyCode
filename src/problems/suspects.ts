import { parse, type Node } from "../learn/expr.ts";
import type { Meta } from "./detective.ts";
import type { Category } from "./misconceptions.ts";

/**
 * Possible causes of a wrong program, made from the equation of the problem and not from a list per problem.
 * The equation is read into sums and products. Every single change that a student could make by mistake gives one suspect: a power that is
 * off, a number that is lost, an input that is not used, a unit that is converted, brackets that are missing, and so on. Each suspect is a
 * function, so it predicts a number for every test. No AI here, and nothing about a mind: a suspect only says "a function that does this".
 */
export type Part = { k: "num"; v: number } | { k: "in"; i: number } | { k: "sum"; of: { sign: 1 | -1; n: Part }[] } | { k: "prod"; of: Factor[] } | { k: "fn"; f: string; a: Part };
interface Factor {
  n: Part;
  e: number;
}
export interface Law {
  equation: string;
  /** Names of the inputs in the equation, in the order of the arguments. */
  inputs: string[];
  /** The problem asks for -1 when there is no answer. */
  none?: boolean;
}
export const LAWS: Record<string, Law> = {
  "kinetic-energy": { equation: "0.5 * m * v ** 2", inputs: ["m", "v"] },
  "braking-distance": { equation: "v ** 2 / (2 * mu * 9.81)", inputs: ["v", "mu"] },
  "fall-time": { equation: "sqrt(2 * h / 9.81)", inputs: ["h"] },
  "latest-brake": { equation: "(D - v ** 2 / (2 * a)) / v - 0.7", inputs: ["v", "D", "a"], none: true },
  "clear-the-wall": { equation: "sqrt(9.81 * d ** 2 / (2 * cos(radians(deg)) ** 2 * (d * tan(radians(deg)) - h)))", inputs: ["d", "h", "deg"], none: true },
  "sprint-energy": { equation: "0.5 * m * (100 / t) ** 2", inputs: ["m", "t"] },
  "safe-speed": { equation: "a * (sqrt(0.7 ** 2 + 2 * D / a) - 0.7)", inputs: ["D", "a"] },
  "wet-road": { equation: "(D - v ** 2 / (2 * a * grip)) / v - 0.7", inputs: ["v", "D", "a", "grip"], none: true },
};

/** What the code itself shows, read from its text without running it. */
export interface Clues {
  /** Every number written in the code. */
  numbers: number[];
  /** Whether each argument is used after the first line. */
  uses: boolean[];
  /** A division followed by a multiplication on the same level: a / b * c. */
  divideThenTimes: boolean;
}
export interface Suspect {
  id: string;
  kind: Category;
  /** What such a function does, in one sentence. */
  does: string;
  /** What a student would say who did it on purpose. An answer to Phi's question. */
  says: string;
  /** The same cause in better words, from the list of known wrong ideas. */
  idea?: string;
  /** How ordinary this mistake is before any evidence, 1 is ordinary. */
  weight: number;
  /** The number this function gives. NaN: it gives none. */
  give: (args: number[]) => number;
  /** Two changes at once. */
  parts?: Suspect[];
}

const num = (v: number): Part => ({ k: "num", v });
const input = (i: number): Part => ({ k: "in", i });
/** a / b * c on one level becomes one product, and a power of one thing keeps its power. */
const prod = (of: Factor[]): Part => {
  const flat = of.flatMap(({ n, e }) => (n.k === "prod" && e === 1 ? n.of : [{ n, e }]));
  return flat.length === 1 && flat[0].e === 1 ? flat[0].n : { k: "prod", of: flat };
};
const flip = (n: Part): Factor[] => (n.k === "prod" ? n.of.map((f) => ({ n: f.n, e: -f.e })) : [{ n, e: -1 }]);
function read(node: Node, inputs: string[]): Part {
  switch (node.k) {
    case "num": return num(node.v);
    case "name": return node.n === "pi" ? num(Math.PI) : input(inputs.indexOf(node.n));
    case "neg": return { k: "sum", of: [{ sign: -1, n: read(node.a, inputs) }] };
    case "call": return node.f === "sqrt" ? { k: "prod", of: [{ n: read(node.args[0], inputs), e: 0.5 }] } : { k: "fn", f: node.f, a: read(node.args[0], inputs) };
    case "bin": {
      const a = read(node.a, inputs), b = read(node.b, inputs);
      if (node.op === "*") return prod([{ n: a, e: 1 }, { n: b, e: 1 }]);
      if (node.op === "/") return prod([{ n: a, e: 1 }, ...flip(b)]);
      if (node.op === "**" && b.k === "num") return { k: "prod", of: [{ n: a, e: b.v }] };
      const right = { sign: (node.op === "-" ? -1 : 1) as 1 | -1, n: b };
      return { k: "sum", of: [...(a.k === "sum" ? a.of : [{ sign: 1 as const, n: a }]), right] };
    }
  }
}
export const equation = (law: Law) => read(parse(law.equation), law.inputs);

const FN: Record<string, (x: number) => number> = { sin: Math.sin, cos: Math.cos, tan: Math.tan, abs: Math.abs, radians: (x) => (x * Math.PI) / 180 };
/** A part as a function of the arguments. */
function run(p: Part): (args: number[]) => number {
  switch (p.k) {
    case "num": return () => p.v;
    case "in": return (args) => args[p.i];
    case "fn": { const a = run(p.a), f = FN[p.f] ?? ((x) => x); return (args) => f(a(args)); }
    case "sum": { const of = p.of.map(({ sign, n }) => ({ sign, f: run(n) })); return (args) => { let s = 0; for (const { sign, f } of of) s += sign * f(args); return s; }; }
    case "prod": { const of = p.of.map(({ n, e }) => ({ e, f: run(n) })); return (args) => { let s = 1; for (const { e, f } of of) { const x = f(args); s *= e === 1 ? x : e === -1 ? 1 / x : e === 0.5 ? Math.sqrt(x) : x ** e; } return s; }; }
  }
}
const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b));
const step = (ratio: number) => [3.6, 60, 100, 1000, 3600].some((by) => near(ratio, by) || near(ratio, 1 / by));
/** Every place in the tree, with a way to put something else there. */
function places(p: Part, put: (n: Part) => Part = (n) => n): { p: Part; put: (n: Part) => Part }[] {
  const here = [{ p, put }];
  if (p.k === "fn") return [...here, ...places(p.a, (n) => put({ ...p, a: n }))];
  if (p.k === "sum") return [...here, ...p.of.flatMap((t, i) => places(t.n, (n) => put({ ...p, of: p.of.map((o, j) => (j === i ? { ...o, n } : o)) })))];
  if (p.k === "prod") return [...here, ...p.of.flatMap((t, i) => places(t.n, (n) => put({ ...p, of: p.of.map((o, j) => (j === i ? { ...o, n } : o)) })))];
  return here;
}
const everywhere = (p: Part, i: number, to: Part): Part =>
  p.k === "in" ? (p.i === i ? to : p) : p.k === "fn" ? { ...p, a: everywhere(p.a, i, to) } : p.k === "sum" ? { ...p, of: p.of.map((t) => ({ ...t, n: everywhere(t.n, i, to) })) } : p.k === "prod" ? { ...p, of: p.of.map((t) => ({ ...t, n: everywhere(t.n, i, to) })) } : p;

/** How the end of the function treats a result that makes no sense, for problems that ask for -1. */
type End = (x: number, args: number[]) => number;
// -0 comes from nothing divided by a negative height: that is below the line of flight as well.
const impossible = (x: number) => !Number.isFinite(x) || x < 0 || Object.is(x, -0);
const ends = (law: Law): End => (law.none ? (x) => (impossible(x) ? -1 : x) : (x) => x);

const CONVERT: Record<string, { by: number; does: string; says: string }[]> = {
  "m/s": [{ by: 1 / 3.6, does: "divides the {} by 3.6, as if it were in km/h", says: "The {} is in km/h, so I changed it to m/s" }, { by: 3.6, does: "multiplies the {} by 3.6, which turns m/s into km/h", says: "I wanted the {} in km/h" }],
  kg: [{ by: 1 / 1000, does: "divides the {} by 1,000, as if it were in grams", says: "The {} is in grams, so I changed it to kilograms" }, { by: 1000, does: "multiplies the {} by 1,000, which turns kilograms into grams", says: "I wanted the {} in grams" }],
  m: [{ by: 1 / 100, does: "divides the {} by 100, as if it were in centimetres", says: "The {} is in centimetres, so I changed it to metres" }, { by: 1 / 1000, does: "divides the {} by 1,000", says: "I changed the {} between metres and kilometres or millimetres" }, { by: 100, does: "multiplies the {} by 100, which turns metres into centimetres", says: "I wanted the {} in centimetres" }, { by: 1000, does: "multiplies the {} by 1,000, as if it were in kilometres", says: "The {} is in kilometres, so I changed it to metres" }],
  s: [{ by: 1 / 60, does: "divides the {} by 60, which turns seconds into minutes", says: "I wanted the {} in minutes" }, { by: 60, does: "multiplies the {} by 60, as if it were in minutes", says: "The {} is in minutes, so I changed it to seconds" }, { by: 1 / 1000, does: "divides the {} by 1,000, as if it were in milliseconds", says: "The {} is in milliseconds, so I changed it to seconds" }, { by: 1000, does: "multiplies the {} by 1,000, which turns seconds into milliseconds", says: "I wanted the {} in milliseconds" }],
};
const OUT: Record<string, { by: number; name: string }[]> = {
  J: [{ by: 1 / 1000, name: "kilojoules" }, { by: 1000, name: "millijoules" }],
  m: [{ by: 1 / 1000, name: "kilometres" }, { by: 100, name: "centimetres" }, { by: 1000, name: "millimetres" }],
  s: [{ by: 1000, name: "milliseconds" }, { by: 1 / 60, name: "minutes" }],
  "m/s": [{ by: 3.6, name: "km/h" }, { by: 1 / 3.6, name: "m/s, from km/h" }],
};
/** Numbers that only a change of unit brings into a constant. */
const UNIT_STEPS = [3.6, 60, 100, 1000, 3600];
const constant = (v: number) => (v === 0.5 ? "the one half" : v === 9.81 ? "g" : v === 0.7 ? "the reaction time" : Math.abs(v - Math.PI) < 1e-9 ? "π" : `the ${Number(v.toPrecision(4))}`);
const times = (e: number) => (e === 1 ? "once" : e === 2 ? "squared" : e === 3 ? "three times" : e === 0.5 ? "under a square root" : `with the power ${Number(e.toPrecision(3))}`);

type Raw = Omit<Suspect, "give"> & { tree: Part; end?: End; before?: (args: number[]) => number[] };
/** Every single change to the equation. `fit` are powers that the student's own series showed. */
function changes(tree: Part, meta: Meta, clues: Clues | null, fit: { arg: number; power: number }[]): Raw[] {
  const out: Raw[] = [];
  const name = (i: number) => meta.inputs[i].name;
  const called = (p: Part): string => (p.k === "in" ? `the ${name(p.i)}` : p.k === "num" ? constant(p.v) : p.k === "fn" ? (p.a.k === "in" || p.a.k === "fn" ? `the ${{ cos: "cosine", sin: "sine", tan: "tangent" }[p.f] ?? p.f}` : "a part") : "a part of the equation");
  const add = (id: string, kind: Category, does: string, says: string, weight: number, next: Part, more: Partial<Raw> = {}) => out.push({ id, kind, does, says, weight, tree: next, ...more });
  let at = 0;
  for (const { p, put } of places(tree)) {
    const here = at++;
    if (p.k === "prod") {
      const but = (i: number, of: Factor[]) => put(prod([...p.of.slice(0, i), ...of, ...p.of.slice(i + 1)]));
      p.of.forEach(({ n, e }, i) => {
        const id = `${here}.${i}`, who = called(n), a = Math.abs(e), side = Math.sign(e);
        const powers = a === 2 ? [1, 3, 4] : a === 0.5 ? [1, 2] : a === 1 && n.k !== "num" ? [2, 0.5] : [];
        const root = n.k === "prod" || n.k === "sum";
        for (const to of powers)
          add(`${id}^${to}`, "power", a === 0.5 && to === 1 ? "leaves the square root out" : `uses ${who} ${times(to)}${a === 2 ? " instead of squared" : a === 1 ? " instead of once" : " instead of under a square root"}`, a === 0.5 && to === 1 ? "I did not take a square root" : `I use ${who} ${times(to)}`, to === 1 ? 1 : 0.3, but(i, root && to === 1 && side > 0 ? [{ n, e: 1 }] : [{ n, e: side * to }]));
        if (n.k === "in") for (const { arg, power } of fit) if (arg === n.i && Math.abs(power - e) > 1e-6 && Math.abs(power + e) > 1e-6 && !powers.some((x) => Math.abs(x - power * side) < 1e-6)) {
          add(`${id}~`, "power", `uses ${who} ${times(power * side)}`, `I use ${who} with another power`, 0.2, but(i, [{ n, e: power }]));
          // A broken power of a negative number has no value, so such code often takes the size of the number first.
          if (!Number.isInteger(power)) add(`${id}~+`, "power", `uses the size of ${who} ${times(power * side)}`, `I use ${who} with another power`, 0.2, but(i, [{ n: { k: "fn", f: "abs", a: n }, e: power }]));
        }
        // A root of another kind over a whole part, such as a cube root.
        if (n.k === "prod") for (const { arg, power } of fit) for (const f of n.of) if (f.n.k === "in" && f.n.i === arg && Math.abs(power / f.e - e) > 1e-6 && Math.abs(power / f.e + e) > 1e-6 && !powers.some((x) => Math.abs(x * side - power / f.e) < 1e-6)) add(`${id}~${arg}`, "power", `takes the power ${Number((power / f.e).toPrecision(3))} of ${who} instead of ${e}`, "I took another power or root", 0.2, but(i, [{ n, e: power / f.e }]));
        // A typical value written down in place of a part that should be worked out.
        if (n.k === "prod" || n.k === "sum") for (const x of clues?.numbers ?? []) if (x !== 1) add(`${id}:${x}`, "unused", `uses the fixed number ${x} where the inputs should decide`, `I took ${x} as a typical value`, 0.3, but(i, [{ n: num(x), e }]));
        // Lost
        if (n.k === "num") {
          const law = n.v === 9.81 || n.v === 0.7;
          add(`${id}-`, law ? "part" : "factor", `leaves ${constant(n.v)} out`, `I did not think of ${constant(n.v)}`, 1, but(i, []));
          if (a === 1) add(`${id}/`, law ? "swapped" : "factor", `has ${constant(n.v)} on the wrong side of the fraction`, `I moved ${constant(n.v)} to the other side of the fraction`, 0.6, but(i, [{ n, e: -e }]));
          // The same constant in another unit: 100 m as 0.1 km, or π as 180 degrees.
          if (n.v !== 0.5 && n.v !== 2 && !near(n.v, Math.PI)) for (const by of UNIT_STEPS) for (const f of [by, 1 / by]) if (clues?.numbers.some((x) => near(x, n.v * f) || near(x, by) || (by === 3.6 && x === 3600))) add(`${id}*${f}`, "units", `uses ${constant(n.v)} in another unit`, `I changed the unit of ${constant(n.v)}`, 0.4, but(i, [{ n: num(n.v * f), e }]));
          if (near(n.v, Math.PI)) add(`${id}*${180 / Math.PI}`, "units", "uses 180 degrees where the equation has π", "I wrote 180 because π is 180 degrees", 0.6, but(i, [{ n: num(180), e }]));
          for (const to of clues?.numbers ?? []) if (to > 0 && Math.abs(to - n.v) > 1e-9 && (n.v !== 9.81 || (to > 9 && to < 11))) for (const x of n.v === 9.81 ? [to] : [to, 1 / to]) if (Math.abs(x - n.v) > 1e-9 && Math.abs(x - 1) > 1e-9 && !step(x / n.v)) add(`${id}=${x}`, "factor", `uses ${Number(x.toPrecision(4))} where the equation has ${constant(n.v)}`, `I took ${Number(x.toPrecision(4))} on purpose`, 0.3, but(i, [{ n: num(x), e }]));
        } else if (n.k !== "in" && n.k !== "fn" && a !== 0.5) add(`${id}-`, "part", "leaves a part of the equation out", "I did not think of that part", 0.5, but(i, []));
        else if (n.k === "fn") add(`${id}-`, "part", `leaves ${who} out`, `I did not think of ${who}`, 0.5, but(i, []));
        if (n.k !== "num" && a !== 0.5) add(`${id}/`, "swapped", `${e < 0 ? "multiplies by" : "divides by"} ${who} instead of ${e < 0 ? "dividing" : "multiplying"}`, `I wanted to ${e < 0 ? "multiply by" : "divide by"} ${who}`, 0.4, but(i, [{ n, e: -e }]));
        // (a / b) ** 2 without brackets
        if (n.k === "prod" && a !== 1 && n.of.length > 1) {
          const last = n.of.length - 1;
          add(`${id}(`, "brackets", "takes the power of the last part only, because the brackets are missing", "I wanted the whole part inside the power", 0.8, but(i, n.of.map((f, j) => ({ n: f.n, e: j === last ? f.e * a : f.e }))));
          add(`${id}(1`, "brackets", "takes the power of the first part only, because the brackets are missing", "I wanted the whole part inside the power", 0.4, but(i, n.of.map((f, j) => ({ n: f.n, e: j === 0 ? f.e * a : f.e }))));
        }
        // (a - b) / c without brackets
        if (n.k === "sum" && e === 1 && p.of.length > 1) {
          const rest = p.of.filter((_, j) => j !== i);
          n.of.forEach((_, only) => add(`${id}+${only}`, "brackets", "divides or multiplies only one part of the sum, because the brackets are missing", "I wanted the whole sum to be divided or multiplied", 0.7, put({ k: "sum", of: n.of.map((t, j) => (j === only ? { ...t, n: prod([{ n: t.n, e: 1 }, ...rest]) } : t)) })));
        }
      });
      const low = p.of.map((f, i) => ({ ...f, i })).filter(({ e }) => e < 0);
      if (low.length > 1) {
        for (const { i } of low) {
          add(`${here}(${i}`, "brackets", `multiplies by ${called(p.of[i].n)} instead of dividing, because the bottom of the fraction has no brackets`, `I wanted ${called(p.of[i].n)} in the bottom of the fraction`, 0.8, but(i, [{ n: p.of[i].n, e: -p.of[i].e }]));
          if (low.length > 2) add(`${here})${i}`, "brackets", "divides by the first number only and multiplies by the rest, because the bottom of the fraction has no brackets", "I wanted all of it in the bottom of the fraction", 0.9, put(prod(p.of.map((f, j) => (f.e < 0 && j !== i ? { n: f.n, e: -f.e } : f)))));
        }
      }
      if (p.of.length > 1) {
        add(`${here}!`, "swapped", "has the fraction upside down", "I put it the other way round", 0.6, put(prod(p.of.map(({ n, e }) => ({ n, e: -e })))));
        // (v / (mu * g)) ** 2: the square belongs to one input and took the bottom of the fraction with it.
        if (p.of.some(({ e }) => e === 2) && p.of.some(({ n, e }) => e === -1 && n.k !== "num")) for (const all of [true, false]) add(`${here}²/${all ? 1 : 0}`, "power", "squares the whole fraction, not only its top", "I squared the whole fraction", 0.6, put(prod(p.of.map((f) => (f.e === -1 && (all ? f.n.k !== "num" || f.n.v > 3 : f.n.k !== "num") ? { ...f, e: -2 } : f)))));
        const two = p.of.findIndex(({ n, e }) => e === 2 && n.k === "in");
        const ins = p.of.map(({ n, e }) => n.k === "in" && e === 1);
        if (two >= 0) {
          add(`${here}²`, "power", "squares the whole product, not only one part of it", "I squared the whole line", 0.6, put(prod(p.of.map((f, j) => (f.e === 1 ? { ...f, e: 2 } : f)))));
          if (ins.some(Boolean) && p.of.some(({ n, e }) => n.k === "num" && e === 1)) add(`${here}²i`, "power", "squares the product of the inputs, not only one of them", "I squared the inputs together", 0.5, put(prod(p.of.map((f, j) => (ins[j] ? { ...f, e: 2 } : f)))));
        }
      }
    }
    if (p.k === "sum")
      p.of.forEach(({ n, sign }, i) => {
        const inside = places(n).map(({ p: q }) => q).filter((q) => q.k === "in").map((q) => name((q as { i: number }).i));
        const who = n.k === "num" ? constant(n.v) : n.k === "in" ? `the ${name(n.i)}` : `the part with the ${Array.from(new Set(inside)).join(" and the ") || "numbers"}`;
        if (p.of.length > 1) add(`${here}.${i}0`, n.k === "in" ? "unused" : "part", `does not count ${who}`, `I did not think of ${who}`, 1, put(p.of.length === 2 && p.of[1 - i].sign > 0 ? p.of[1 - i].n : { ...p, of: p.of.filter((_, j) => j !== i) }));
        add(`${here}.${i}±`, "swapped", `${sign > 0 ? "takes away" : "adds"} ${who} instead of ${sign > 0 ? "adding it" : "taking it away"}`, `I wanted to ${sign > 0 ? "take away" : "add"} ${who}`, 0.6, put({ ...p, of: p.of.map((t, j) => (j === i ? { ...t, sign: (-t.sign) as 1 | -1 } : t)) }));
        if (n.k === "num") for (const to of clues?.numbers ?? []) if (to > 0 && to !== n.v && Math.abs(to - n.v) < 2) add(`${here}.${i}=${to}`, "factor", `uses ${to} where the equation has ${constant(n.v)}`, `I took ${to} on purpose`, 0.2, put({ ...p, of: p.of.map((t, j) => (j === i ? { ...t, n: num(to) } : t)) }));
      });
    if (p.k === "fn" && (p.f === "cos" || p.f === "sin")) add(`${here}f`, "swapped", `uses the ${p.f === "cos" ? "sine" : "cosine"} instead of the ${p.f === "cos" ? "cosine" : "sine"}`, `I wanted the ${p.f === "cos" ? "sine" : "cosine"}`, 0.7, put({ ...p, f: p.f === "cos" ? "sin" : "cos" }));
  }
  // ---------- The inputs as a whole ----------
  meta.inputs.forEach(({ name: who, unit }, i) => {
    add(`in${i}-`, "unused", `does not use the ${who}`, `I left the ${who} out`, 1, everywhere(tree, i, num(1)));
    for (const x of clues?.numbers ?? []) if (x !== 1) add(`in${i}=${x}`, "unused", `uses ${x} in place of the ${who}`, `I took ${x} for the ${who}`, 0.5, everywhere(tree, i, num(x)));
    for (const c of CONVERT[unit] ?? []) add(`in${i}*${c.by}`, "units", c.does.replace("{}", who), c.says.replace("{}", who), 0.7, everywhere(tree, i, prod([{ n: input(i), e: 1 }, { n: num(c.by), e: 1 }])));
    if (unit === "°") {
      const plain = (p: Part): Part => (p.k === "fn" ? (p.f === "radians" ? p.a : { ...p, a: plain(p.a) }) : p.k === "sum" ? { ...p, of: p.of.map((t) => ({ ...t, n: plain(t.n) })) } : p.k === "prod" ? { ...p, of: p.of.map((t) => ({ ...t, n: plain(t.n) })) } : p);
      add(`in${i}°`, "units", `uses the ${who} in degrees where Python expects radians`, `I gave Python the ${who} in degrees`, 1, plain(tree));
      add(`in${i}°°`, "units", `turns the ${who} from radians into degrees`, `I turned the ${who} into degrees`, 0.4, everywhere(plain(tree), i, prod([{ n: input(i), e: 1 }, { n: num(180 / Math.PI), e: 1 }])));
    }
    meta.inputs.slice(i + 1).forEach((other, j) => add(`in${i}<>${i + 1 + j}`, "swapped", `exchanges the ${who} and the ${other.name}`, `I used the ${who} and the ${other.name} the other way round`, 0.7, tree, { before: (args) => args.map((x, k) => (k === i ? args[i + 1 + j] : k === i + 1 + j ? args[i] : x)) }));
  });
  // Three or more inputs in a rotated order.
  if (meta.inputs.length > 2) for (const by of [1, meta.inputs.length - 1]) add(`turn${by}`, "swapped", "takes the inputs in another order than the problem gives them", "I thought the inputs come in another order", 0.6, tree, { before: (args) => args.map((_, k) => args[(k + by) % args.length]) });
  return out;
}

/** The equation without any change. */
export const reference = (law: Law) => {
  const f = run(equation(law)), end = ends(law);
  return (args: number[]) => end(f(args), args);
};
/** Everything one change can do, and with `two` everything two changes can do together. */
export function suspects(law: Law, meta: Meta, clues: Clues | null, fit: { arg: number; power: number }[] = []): Suspect[] {
  const tree = equation(law), normal = ends(law);
  const make = ({ tree: t, end = normal, before, ...rest }: Raw): Suspect => {
    const f = run(t);
    return { ...rest, give: before ? (args) => end(f(before(args)), args) : (args) => end(f(args), args) };
  };
  const whole: Raw[] = [];
  const out = meta.output;
  for (const { by, name } of OUT[out.unit] ?? []) whole.push({ id: `out*${by}`, kind: "units", does: `gives the ${out.name} in ${name} instead of ${out.unit}`, says: `My function returns the ${out.name} in ${name}`, weight: 0.8, tree, end: (x, args) => { const y = normal(x, args); return law.none && y === -1 ? -1 : y * by; } });
  // A number in the code that multiplies or divides everything.
  for (const x of clues?.numbers ?? []) if (x !== 1 && !step(x)) for (const by of [x, 1 / x]) whole.push({ id: `extra${by}`, kind: "factor", does: `${by === x ? "multiplies" : "divides"} the answer by ${x}, which the equation does not do`, says: `I ${by === x ? "multiplied" : "divided"} by ${x} on purpose`, weight: 0.4, tree, end: (y, args) => { const z = normal(y, args); return law.none && z === -1 ? -1 : z * by; } });
  if (law.none) {
    const bad = impossible;
    whole.push(
      { id: "end-", kind: "special", does: "gives a number, or stops, when there is no answer", says: "I did not think of the case without an answer", weight: 1, tree, end: (x) => x },
      { id: "end0", kind: "special", does: "gives 0 when there is no answer", says: "I return 0 when it is impossible", weight: 0.8, tree, end: (x) => (bad(x) ? 0 : x) },
      { id: "endx", kind: "special", does: "gives nothing when there is no answer", says: "I return nothing when it is impossible", weight: 0.8, tree, end: (x) => (bad(x) ? NaN : x) },
      { id: "endabs", kind: "special", does: "turns a negative result into a positive one", says: "I made the result positive", weight: 0.4, tree, end: (x) => Math.abs(x) },
      { id: "end=", kind: "special", does: "treats an answer of exactly 0 as impossible", says: "I think that 0 is impossible too", weight: 0.4, tree, end: (x) => (bad(x) || Math.abs(x) < 1e-9 ? -1 : x) },
    );
  }
  meta.inputs.forEach(({ name }, i) => {
    whole.push(
      { id: `neg${i}0`, kind: "special", does: `gives 0 when the ${name} is negative`, says: `I return 0 for a negative ${name}`, weight: 0.4, tree, end: (x, args) => (args[i] < 0 ? 0 : normal(x, args)) },
      { id: `neg${i}1`, kind: "special", does: `gives -1 when the ${name} is negative`, says: `I return -1 for a negative ${name}`, weight: 0.4, tree, end: (x, args) => (args[i] < 0 ? -1 : normal(x, args)) },
      { id: `neg${i}-`, kind: "special", does: `gives a negative answer when the ${name} is negative`, says: `I think a negative ${name} gives a negative answer`, weight: 0.4, tree, end: (x, args) => (args[i] < 0 ? -normal(x, args) : normal(x, args)) },
      { id: `zero${i}`, kind: "special", does: `treats a ${name} of 0 as impossible`, says: `I return -1 when the ${name} is 0`, weight: 0.4, tree, end: (x, args) => (args[i] === 0 ? -1 : normal(x, args)) },
    );
  });
  return [...whole, ...changes(tree, meta, clues, fit)].map(make);
}
/** Two changes at once: the second is made in the equation that the first one left behind. `keep` says which first changes are worth it. */
export function pairs(law: Law, meta: Meta, clues: Clues | null, fits: (give: Suspect["give"]) => boolean): Suspect[] {
  const tree = equation(law), normal = ends(law), found: Suspect[] = [];
  const first = changes(tree, meta, clues, []);
  const tails: { id: string; does: string; says: string; end: End }[] = law.none ? [{ id: "end-", does: "gives a number, or stops, when there is no answer", says: "I did not think of the case without an answer", end: (x) => x }, { id: "end0", does: "gives 0 when there is no answer", says: "I return 0 when it is impossible", end: (x) => (impossible(x) ? 0 : x) }] : [];
  const strip = ({ id, kind, does, says, weight }: Raw): Omit<Suspect, "give"> => ({ id, kind, does, says, weight });
  const take = (a: Omit<Suspect, "give">, b: Omit<Suspect, "give">, give: Suspect["give"]) => {
    if (fits(give)) found.push({ id: `${a.id}&${b.id}`, kind: a.kind, does: `${a.does}, and ${b.does}`, says: `${a.says}. ${b.says}`, weight: a.weight * b.weight * 0.1, give, parts: [{ ...a, give }, { ...b, give }] });
  };
  for (const a of first) {
    const f = run(a.tree), pre = a.before ?? ((x: number[]) => x);
    for (const t of tails) take(strip(a), { id: t.id, kind: "special", does: t.does, says: t.says, weight: 1 }, (args) => t.end(f(pre(args)), args));
    for (const { by, name } of OUT[meta.output.unit] ?? []) take(strip(a), { id: `out*${by}`, kind: "units", does: `gives the ${meta.output.name} in ${name}`, says: `My function returns ${name}`, weight: 0.8 }, (args) => { const y = normal(f(pre(args)), args); return law.none && y === -1 ? -1 : y * by; });
    if (a.before) continue;
    for (const b of changes(a.tree, meta, clues, [])) {
      const g = run(b.tree), then = b.before;
      take(strip(a), strip(b), then ? (args) => normal(g(then(args)), args) : (args) => normal(g(args), args));
    }
  }
  return found;
}
