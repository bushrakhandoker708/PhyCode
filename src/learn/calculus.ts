import { code, evaluate, names, parse, ReadError, walk, type Env, type Node } from "./expr.ts";

/**
 * Takes the derivative of a typed expression, rule by rule, the way it is written on paper.
 * Everything works on expression trees. Nothing that a student types is ever run as code.
 */
export interface Step {
  rule: string;
  why: string;
  of: Node;
  gives: Node;
}

export const num = (v: number): Node => ({ k: "num", v, text: String(Number(v.toPrecision(12))) });
const bin = (op: "+" | "-" | "*" | "/" | "**", a: Node, b: Node): Node => ({ k: "bin", op, a, b });
const call = (f: string, a: Node): Node => ({ k: "call", f, args: [a] });
const bare = (node: Node): Node => ({ ...node, paren: undefined }) as Node;
export const has = (node: Node, name: string) => names(node).includes(name);

/* ---------- Tidy form: a sum of terms, each a number times powers ---------- */

interface Term {
  c: number;
  f: { key: string; base: Node; power: number }[];
}
const numberOf = (node: Node): number | null => {
  const terms = split(node);
  return terms.length === 0 ? 0 : terms.length === 1 && !terms[0].f.length ? terms[0].c : null;
};
const times = (a: Term, b: Term): Term => {
  const f = a.f.map((item) => ({ ...item }));
  for (const item of b.f) {
    const same = f.find(({ key }) => key === item.key);
    if (same) same.power += item.power;
    else f.push({ ...item });
  }
  return { c: a.c * b.c, f: f.filter(({ power }) => power !== 0) };
};
const keyOf = (term: Term) => term.f.map(({ key, power }) => `${key}^${power}`).sort().join("*");
const atom = (base: Node, power = 1): Term[] => [{ c: 1, f: [{ key: code(base), base, power }] }];
const add = (terms: Term[]) => {
  const out: Term[] = [];
  for (const term of terms) {
    const same = out.find((old) => keyOf(old) === keyOf(term));
    if (same) same.c += term.c;
    else out.push({ ...term });
  }
  return out.filter(({ c }) => Math.abs(c) > 1e-14);
};
/** A power of something. A single term spreads the power over its factors, a sum stays together. */
const raise = (terms: Term[], power: number): Term[] => {
  if (!terms.length) {
    if (power > 0) return [];
    throw new ReadError("This divides by zero.");
  }
  if (terms.length === 1 && (Number.isInteger(power) || (!terms[0].f.length && terms[0].c > 0))) return [{ c: terms[0].c ** power, f: terms[0].f.map((item) => ({ ...item, power: item.power * power })) }];
  return atom(join(terms), power);
};

function split(node: Node): Term[] {
  switch (node.k) {
    case "num": return node.v === 0 ? [] : [{ c: node.v, f: [] }];
    case "name": return atom(bare(node));
    case "neg": return split(node.a).map((term) => ({ ...term, c: -term.c }));
    case "call": {
      const [inside] = node.args.map(tidy);
      const value = numberOf(inside);
      if (value !== null) {
        const known = evaluate(call(node.f, inside), {});
        if (Number.isInteger(Number(known.toPrecision(12)))) return split(num(known));
      }
      return atom(call(node.f, inside));
    }
    case "bin": {
      const a = split(node.a);
      const b = split(node.b);
      switch (node.op) {
        case "+": return add([...a, ...b]);
        case "-": return add([...a, ...b.map((term) => ({ ...term, c: -term.c }))]);
        case "*": {
          if (!a.length || !b.length) return [];
          // A number goes into a sum. Two sums stay as a product, as a student would leave them.
          const one = (terms: Term[]) => (terms.length === 1 ? terms[0] : atom(join(terms))[0]);
          if (a.length === 1 && !a[0].f.length) return b.map((term) => times(a[0], term));
          if (b.length === 1 && !b[0].f.length) return a.map((term) => times(b[0], term));
          return add([times(one(a), one(b))]);
        }
        case "/": {
          if (!b.length) throw new ReadError("This divides by zero.");
          const below = raise(b, -1)[0];
          return add(a.map((term) => times(term, below)));
        }
        case "**": {
          const power = numberOf(node.b);
          if (power !== null) return power === 0 ? [{ c: 1, f: [] }] : raise(a, power);
          return atom(bin("**", join(a), join(b)));
        }
        default: throw new ReadError(`“${node.op}” has no derivative here.`);
      }
    }
  }
}

const isCall = (node: Node) => node.k !== "name";
/** Numbers first, then letters, t after the other letters, and functions last. */
const order = (a: Term["f"][number], b: Term["f"][number]) => Number(isCall(a.base)) - Number(isCall(b.base)) || Number(a.key === "t") - Number(b.key === "t") || 0;

function termNode({ c, f }: Term): Node {
  const size = Math.abs(c);
  let [over, under] = [size, 1];
  if (!Number.isInteger(size)) for (let n = 2; n <= 12; n++) if (Math.abs(size * n - Math.round(size * n)) < 1e-11 && !/^\d+\.\d{1,2}$/.test(String(Number(size.toPrecision(12))))) { [over, under] = [Math.round(size * n), n]; break; }
  if (size === 0.5) [over, under] = [1, 2];
  if (size === 0.25) [over, under] = [1, 4];
  const powers = (list: Term["f"]) => list.sort(order).map(({ base, power }) => (power === 1 ? base : bin("**", base, num(power))));
  const up = powers(f.filter(({ power }) => power > 0));
  const down = powers(f.filter(({ power }) => power < 0).map((item) => ({ ...item, power: -item.power })));
  const product = (list: Node[]) => list.reduce((a, b) => bin("*", a, b));
  if (over !== 1 || !up.length) up.unshift(num(over));
  if (under !== 1) down.unshift(num(under));
  const top = product(up);
  return down.length ? bin("/", top, product(down)) : top;
}
function join(terms: Term[]): Node {
  if (!terms.length) return num(0);
  return terms.reduce<Node | null>((all, term) => {
    const node = termNode(term);
    if (!all) return term.c < 0 ? { k: "neg", a: node } : node;
    return bin(term.c < 0 ? "-" : "+", all, node);
  }, null)!;
}
/** The same value, written the short way. */
export const tidy = (node: Node): Node => join(split(node));

/* ---------- The rules ---------- */

const OUTER: Record<string, { rule: string; gives: (u: Node) => Node }> = {
  sin: { rule: "The derivative of sin is cos", gives: (u) => call("cos", u) },
  cos: { rule: "The derivative of cos is −sin", gives: (u) => ({ k: "neg", a: call("sin", u) }) },
  tan: { rule: "The derivative of tan is 1/cos²", gives: (u) => bin("/", num(1), bin("**", call("cos", u), num(2))) },
  exp: { rule: "The derivative of exp is exp itself", gives: (u) => call("exp", u) },
  log: { rule: "The derivative of log is 1 over the inside", gives: (u) => bin("/", num(1), u) },
  sqrt: { rule: "The derivative of a square root is 1 over twice the root", gives: (u) => bin("/", num(1), bin("*", num(2), call("sqrt", u))) },
};

/** The derivative with respect to `x`, and the rules in the order in which they are used. */
export function differentiate(node: Node, x = "t"): { result: Node; steps: Step[] } {
  const steps: Step[] = [];
  const note = (rule: string, why: string, of: Node, gives: Node) => {
    const [from, to] = [tidy(of), tidy(gives)];
    if (!steps.some((step) => code(step.of) === code(from))) steps.push({ rule, why, of: from, gives: to });
    return gives;
  };
  const d = (n: Node): Node => {
    if (!has(n, x)) return num(0);
    switch (n.k) {
      case "name": return num(1);
      case "num": return num(0);
      case "neg": return { k: "neg", a: d(n.a) };
      case "call": {
        const [u] = n.args;
        const outer = OUTER[n.f];
        if (!outer) throw new ReadError(`PhyCode has no rule for ${n.f} here.`);
        const inner = d(u);
        const gives = bin("*", inner, outer.gives(u));
        return note(code(tidy(u)) === x ? outer.rule : `Chain rule: ${outer.rule.charAt(0).toLowerCase()}${outer.rule.slice(1)}`, code(tidy(u)) === x ? "This one is worth knowing by heart." : "Take the outer function first, then multiply by the derivative of the inside.", n, gives);
      }
      case "bin": {
        const { a, b, op } = n;
        if (op === "+" || op === "-") {
          const gives = bin(op, d(a), d(b));
          return gives;
        }
        if (op === "*") {
          if (!has(a, x) || !has(b, x)) {
            const [fixed, moving] = has(a, x) ? [b, a] : [a, b];
            return bin("*", fixed, d(moving));
          }
          const gives = bin("+", bin("*", d(a), b), bin("*", a, d(b)));
          return note("Product rule", "The first changes while the second waits, plus the other way round.", n, gives);
        }
        if (op === "/") {
          if (!has(b, x)) return bin("/", d(a), b);
          const gives = has(a, x)
            ? bin("/", bin("-", bin("*", d(a), b), bin("*", a, d(b))), bin("**", b, num(2)))
            : bin("/", { k: "neg", a: bin("*", a, d(b)) }, bin("**", b, num(2)));
          return note("Quotient rule", "The change of the top times the bottom, minus the top times the change of the bottom, over the bottom squared.", n, gives);
        }
        if (op === "**") {
          if (!has(b, x)) {
            const value = numberOf(b);
            const less = value === null ? bin("-", b, num(1)) : num(value - 1);
            const inner = d(a);
            const gives = bin("*", bin("*", b, less.k === "num" && less.v === 0 ? num(1) : bin("**", a, less)), inner);
            const simple = code(tidy(a)) === x;
            return note(simple ? "Power rule" : "Chain rule with a power", simple ? "The power comes to the front, and the power itself gets one smaller." : "Use the power rule on the outside, then multiply by the derivative of the inside.", n, gives);
          }
          if (!has(a, x)) return note("A number to a changing power", "It keeps its form and is multiplied by the logarithm of the number.", n, bin("*", bin("*", n, call("log", a)), d(b)));
          throw new ReadError("PhyCode has no rule for a changing number to a changing power.");
        }
        throw new ReadError(`“${op}” has no derivative here.`);
      }
    }
  };
  const result = tidy(d(node));
  // Each part of a sum is worked out alone. The first line says so, the last one puts the parts together.
  const whole = tidy(node);
  const parts = split(whole);
  if (parts.length > 1) {
    steps.unshift({ rule: "Sum rule", why: "Work on each part alone, as below, then add the results.", of: whole, gives: result });
    for (const term of parts) {
      const part = termNode(term);
      if (!has(part, x)) steps.push({ rule: "A fixed number does not change", why: `There is no ${x} in it, so its derivative is 0.`, of: part, gives: num(0) });
      else if (code(part) !== x && term.f.length && !steps.some((step) => code(step.of) === code(part))) {
        steps.push({ rule: "A fixed factor stays", why: `Only the part with ${x} changes.`, of: part, gives: tidy(d(part)) });
      }
    }
  } else if (!steps.some((step) => code(step.of) === code(whole))) {
    steps.push({ rule: has(whole, x) ? "A fixed factor stays" : "A fixed number does not change", why: has(whole, x) ? `Only the part with ${x} changes.` : `There is no ${x} in it, so nothing changes.`, of: whole, gives: result });
  }
  return { result, steps };
}

/* ---------- A typed motion ---------- */

export type Quantity = "position" | "velocity" | "acceleration";
export interface Motion {
  given: Quantity;
  letter: string;
  position: Node | null;
  velocity: Node | null;
  acceleration: Node;
  /** The steps from one to the next. */
  steps: { from: Quantity; to: Quantity; steps: Step[] }[];
  /** Letters other than t. They become sliders. */
  letters: string[];
}

const CALLS = ["sin", "cos", "tan", "exp", "log", "sqrt"];

/** The way people write it: ln, e^, sin 2t, sin²(t) and x(t) are all allowed. */
const usual = (text: string) =>
  text
    .replace(/\\(cdot|times)/g, "*")
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "(($1)/($2))")
    .replace(/[{}\\]/g, (c) => (c === "{" ? "(" : c === "}" ? ")" : ""))
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/(sin|cos|tan)\s*(?:\^|\*\*)\s*(\d)\s*\(([^()]*)\)/g, "($1($3))^$2")
    .replace(/\bln\b/g, "log")
    .replace(/ω/g, "w")
    .replace(/φ/g, "p")
    .replace(/(^|[^A-Za-z])e\s*(?:\^|\*\*)\s*\(/g, "$1exp(")
    .replace(/(^|[^A-Za-z])e\s*(?:\^|\*\*)\s*(-?[\w.]+)/g, "$1exp($2)")
    .replace(/(sin|cos|tan|exp|log|sqrt)\s+([\w.]+)(?!\s*\()/g, "$1($2)")
    .replace(/(sin|cos|tan)(\d*[a-z])\b(?!\()/g, "$1($2)");

export function readMotion(text: string): Motion {
  const typed = text.trim();
  if (!typed) throw new ReadError("Type an equation first.");
  if (typed.length > 160) throw new ReadError("This is too long. Use at most 160 characters.");
  const sides = typed.split("=").map((side) => side.trim());
  if (sides.length > 2 || sides.some((side) => !side)) throw new ReadError("Write one equation with one equals sign, like x = 5t + 2t².");
  const left = sides.length === 2 ? /^([A-Za-z])\s*(\(\s*t\s*\))?$/.exec(sides[0]) : null;
  if (sides.length === 2 && !left) throw new ReadError("Write the quantity alone on the left, like x = or v(t) =.");
  const letter = left?.[1] ?? "x";
  if (letter === "t") throw new ReadError("On the left stands what you want to see, like x. Use t for time on the right.");
  const body = usual(sides[sides.length - 1]);
  const words = body.replace(/(sin|cos|tan|exp|log|sqrt|radians|pi)/g, " ").replace(/\d+\.?\d*e[+-]?\d+/gi, " ");
  const letters = Array.from(new Set(words.match(/[A-Za-z]\d?/g) ?? []));
  const node = parse(body, letters);
  walk(node, (n) => {
    if (n.k === "name" && CALLS.includes(n.n)) throw new ReadError(`Put brackets after ${n.n}, like ${n.n}(2t).`);
    if (n.k === "call" && !CALLS.includes(n.f)) throw new ReadError(`PhyCode cannot use ${n.f} here.`);
  });
  if (!letters.includes("t")) throw new ReadError("There is no t in it. Write how it changes with the time t, like x = 5t + 2t².");
  if (letters.includes("t2") || letters.includes("t3")) throw new ReadError("Write t^2 for t squared.");
  if (letters.includes("e")) throw new ReadError("Write the number e as e^(…), like e^(-t).");
  if (letters.length > 5) throw new ReadError("PhyCode reads every letter as one quantity, and it can follow at most four besides t.");
  if (letters.includes(letter)) throw new ReadError(`The letter ${letter} stands on both sides. PhyCode needs ${letter} alone on the left.`);
  const given: Quantity = letter === "v" ? "velocity" : letter === "a" ? "acceleration" : "position";
  const others = letters.filter((name) => name !== "t").sort();
  const motion: Motion = { given, letter, position: null, velocity: null, acceleration: node, steps: [], letters: others };
  if (given === "position") {
    const first = differentiate(node);
    motion.position = tidy(node);
    motion.velocity = first.result;
    motion.steps.push({ from: "position", to: "velocity", steps: first.steps });
  }
  if (given === "velocity") motion.velocity = tidy(node);
  if (given !== "acceleration") {
    const next = differentiate(motion.velocity!);
    motion.acceleration = next.result;
    motion.steps.push({ from: "velocity", to: "acceleration", steps: next.steps });
  } else motion.acceleration = tidy(node);
  return motion;
}

/** A value, or null where the expression has none, as 1/t at t = 0. */
export function valueAt(node: Node, env: Env): number | null {
  try {
    const value = evaluate(node, env);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export interface Track {
  t: number[];
  position: (number | null)[];
  velocity: (number | null)[];
  acceleration: (number | null)[];
}
/** Values for the graphs. What was not given or derived is added up from 0 in small steps (Simpson's rule). */
export function sample(motion: Motion, env: Env, until: number, count = 240): Track {
  const t = Array.from({ length: count + 1 }, (_, i) => (until * i) / count);
  const gap = until / count;
  const read = (node: Node) => t.map((at) => valueAt(node, { ...env, t: at }));
  const addUp = (list: (number | null)[], middle: (at: number) => number | null) => {
    let sum: number | null = 0;
    return list.map((value, i) => {
      if (i === 0) return list[0] === null ? (sum = null) : 0;
      const half = middle(t[i] - gap / 2);
      const before = list[i - 1];
      sum = sum === null || value === null || before === null || half === null ? null : sum + (gap * (before + 4 * half + value)) / 6;
      return sum;
    });
  };
  const acceleration = read(motion.acceleration);
  const velocity = motion.velocity ? read(motion.velocity) : addUp(acceleration, (at) => valueAt(motion.acceleration, { ...env, t: at }));
  const between = (at: number) => {
    if (motion.velocity) return valueAt(motion.velocity, { ...env, t: at });
    const i = Math.floor(at / gap);
    const [a, b, fa, fb] = [velocity[i], velocity[i + 1], acceleration[i], acceleration[i + 1]];
    return a === null || b === null || fa === null || fb === null ? null : (a + b) / 2 + (gap * (fa - fb)) / 8;
  };
  const position = motion.position ? read(motion.position) : addUp(velocity, between);
  return { t, position, velocity, acceleration };
}

/** Compares every derivative with the slope that is measured on the curve itself. */
export function checkMotion(motion: Motion, env: Env, until: number): { points: number; worst: number; agrees: boolean } {
  const pairs = [[motion.position, motion.velocity], [motion.velocity, motion.acceleration]].filter(([from]) => from) as [Node, Node][];
  let points = 0;
  let worst = 0;
  for (const [from, to] of pairs) {
    for (let i = 1; i <= 40; i++) {
      const t = (until * i) / 41;
      const h = Math.max(1e-5, until * 1e-5);
      const [a, b, c, e, slope] = [valueAt(from, { ...env, t: t - 2 * h }), valueAt(from, { ...env, t: t - h }), valueAt(from, { ...env, t: t + h }), valueAt(from, { ...env, t: t + 2 * h }), valueAt(to, { ...env, t })];
      if (a === null || b === null || c === null || e === null || slope === null) continue;
      const measured = (a - 8 * b + 8 * c - e) / (12 * h);
      const size = Math.max(1, Math.abs(slope), Math.abs(b) * 1e-5);
      points++;
      worst = Math.max(worst, Math.abs(measured - slope) / size);
    }
  }
  return { points, worst, agrees: points === 0 || worst < 1e-4 };
}

/**
 * The part of the program that the checker in the browser may run: plain functions, no loops and no printing.
 * Quantities that are added up in steps are left out, and the page says so.
 */
export function checkableMotion(motion: Motion, env: Env): { source: string; names: Quantity[] } {
  const names = (["position", "velocity", "acceleration"] as Quantity[]).filter((name) => motion[name]);
  const lines = [...motion.letters.map((name) => `${name} = ${env[name]}`), ...names.flatMap((name) => [`def ${name}(t):`, `    return ${code(motion[name]!)}`])];
  return { source: lines.join("\n"), names };
}

/** A program that prints the same numbers as the graphs. */
export function pythonForMotion(motion: Motion, env: Env, until: number): string {
  const nodes = [motion.position, motion.velocity, motion.acceleration].filter((node): node is Node => Boolean(node));
  const used = new Set<string>();
  nodes.forEach((node) => walk(node, (n) => (n.k === "call" ? used.add(n.f) : n.k === "name" && n.n === "pi" ? used.add("pi") : undefined)));
  const lines = [...(used.size ? [`from math import ${Array.from(used).sort().join(", ")}`, ""] : []), ...motion.letters.map((name) => `${name} = ${env[name]}`), ...(motion.letters.length ? [""] : [])];
  const define = (name: string, node: Node) => lines.push(`def ${name}(t):`, `    return ${code(node)}`, "");
  const sum = (name: string, from: string) => lines.push(`def ${name}(t, parts=200):`, "    # Adds up thin strips under the curve, from 0 to t.", "    strip = t / parts", `    return sum(${from}((i + 0.5) * strip) * strip for i in range(parts))`, "");
  define("acceleration", motion.acceleration);
  if (motion.velocity) define("velocity", motion.velocity);
  else sum("velocity", "acceleration");
  if (motion.position) define("position", motion.position);
  else sum("position", "velocity");
  lines.push("for i in range(6):", `    t = i * ${Number((until / 5).toPrecision(6))}`, "    print(round(t, 2), round(position(t), 3), round(velocity(t), 3), round(acceleration(t), 3))");
  return lines.join("\n");
}
