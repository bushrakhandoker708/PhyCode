/**
 * Reads short arithmetic expressions. One parser serves the debugger, the drawn equations and the equation search.
 * It explains code and never runs it: student code runs in Skulpt, in a worker (python.ts).
 */
export type Op = "+" | "-" | "*" | "/" | "//" | "%" | "**" | "^";
export type Node =
  | { k: "num"; v: number; text: string; paren?: boolean }
  | { k: "name"; n: string; paren?: boolean }
  | { k: "neg"; a: Node; paren?: boolean }
  | { k: "bin"; op: Op; a: Node; b: Node; paren?: boolean }
  | { k: "call"; f: string; args: Node[]; paren?: boolean };

export class ReadError extends Error {}
export type Env = Record<string, number>;

const FUNCTIONS: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  radians: (x) => (x * Math.PI) / 180,
  abs: Math.abs,
  exp: Math.exp,
  log: Math.log,
};
export const FUNCTION_NAMES = Object.keys(FUNCTIONS);

// The strength of each operator in Python. ^ is the weakest one here, and that is what surprises students.
const POWER: Record<string, number> = { "^": 1, "+": 2, "-": 2, "*": 3, "/": 3, "//": 3, "%": 3 };

type Token = { t: "num" | "name" | "op"; s: string };

/** `symbols` switches to the way people write maths: "ut" is u times t, ^ is a power, ² and ½ are allowed. */
function tokens(text: string, symbols?: string[]): Token[] {
  const out: Token[] = [];
  let rest = text;
  if (symbols) {
    rest = rest
      .replace(/½/g, "(1/2)")
      .replace(/²/g, "^2")
      .replace(/³/g, "^3")
      .replace(/√/g, "sqrt")
      .replace(/[·×⋅]/g, "*")
      .replace(/[−–]/g, "-")
      .replace(/÷/g, "/")
      .replace(/ρ/g, "rho")
      .replace(/[θα]/g, "angle")
      .replace(/π/g, "pi")
      .replace(/[₁]/g, "1")
      .replace(/[₂]/g, "2");
  }
  const words = symbols && [...symbols, ...FUNCTION_NAMES, "pi"].sort((a, b) => b.length - a.length);
  for (;;) {
    rest = rest.replace(/^\s+/, "");
    if (!rest) return out;
    const number = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(rest)?.[0];
    const operator = /^(\*\*|\/\/|[-+*/%^(),])/.exec(rest)?.[0];
    let word = /^[A-Za-z_][\w.]*/.exec(rest)?.[0];
    if (word && words) {
      const known = words.find((w) => rest.startsWith(w));
      if (!known) throw new ReadError(`I do not know “${word}”.`);
      word = known;
    }
    const s = number ?? operator ?? word;
    if (!s) throw new ReadError(`I cannot read “${rest[0]}” here.`);
    out.push({ t: number ? "num" : operator ? "op" : "name", s: word && !number ? s.replace(/^math\./, "") : s });
    rest = rest.slice(s.length);
  }
}

/** Parses with the rules of Python, or with the rules of written maths when `symbols` is given. */
export function parse(text: string, symbols?: string[]): Node {
  const list = tokens(text, symbols);
  let i = 0;
  const peek = () => list[i]?.s;
  const take = (s: string) => {
    if (peek() !== s) throw new ReadError(peek() ? `Expected “${s}” before “${peek()}”.` : `A “${s}” is missing.`);
    i++;
  };
  const opens = () => list[i] && (list[i].t !== "op" || list[i].s === "(");

  function atom(): Node {
    const token = list[i];
    if (!token) throw new ReadError("The expression stops too early.");
    i++;
    if (token.t === "num") return { k: "num", v: Number(token.s), text: token.s };
    if (token.s === "(") {
      const inside = climb(1);
      take(")");
      return { ...inside, paren: true };
    }
    if (token.t === "op") throw new ReadError(`“${token.s}” is in an unexpected place.`);
    if (peek() === "(" && (!symbols || FUNCTION_NAMES.includes(token.s))) {
      i++;
      const args: Node[] = [];
      while (peek() !== ")") {
        args.push(climb(1));
        if (peek() === ",") i++;
        else break;
      }
      take(")");
      return { k: "call", f: token.s, args };
    }
    return { k: "name", n: token.s };
  }
  function unary(): Node {
    if (peek() === "-") {
      i++;
      return { k: "neg", a: unary() };
    }
    if (peek() === "+") {
      i++;
      return unary();
    }
    const base = atom();
    // ** is stronger than a minus on its left, and it reads from right to left.
    if (peek() === "**" || (symbols && peek() === "^")) {
      i++;
      return { k: "bin", op: "**", a: base, b: unary() };
    }
    return base;
  }
  function climb(least: number): Node {
    let left = unary();
    for (;;) {
      const s = peek();
      const implied = Boolean(symbols) && opens();
      const strength = implied ? 3 : list[i]?.t === "op" ? POWER[s] : undefined;
      if (!strength || strength < least) return left;
      if (!implied) i++;
      left = { k: "bin", op: implied ? "*" : (s as Op), a: left, b: climb(strength + 1) };
    }
  }
  const tree = climb(1);
  if (i < list.length) throw new ReadError(`I did not expect “${peek()}” here.`);
  return tree;
}

const whole = Number.isInteger;

export function apply(op: Op, a: number, b: number): number {
  switch (op) {
    case "+": return a + b;
    case "-": return a - b;
    case "*": return a * b;
    case "**": return a ** b;
    case "/":
      if (b === 0) throw new ReadError("Division by zero");
      return a / b;
    case "//":
      if (b === 0) throw new ReadError("Division by zero");
      return Math.floor(a / b);
    case "%": return ((a % b) + b) % b;
    case "^":
      if (!whole(a) || !whole(b)) throw new ReadError("^ works only on whole numbers");
      return a ^ b;
  }
}

/** Optional `seen` receives every operation in the order in which it is done. */
export function evaluate(node: Node, env: Env, seen?: (line: { text: string; value: number }) => void): number {
  switch (node.k) {
    case "num": return node.v;
    case "name":
      if (node.n === "pi" && !("pi" in env)) return Math.PI;
      if (!(node.n in env)) throw new ReadError(`${node.n} is not defined`);
      return env[node.n];
    case "neg": return -evaluate(node.a, env, seen);
    case "call": {
      const f = FUNCTIONS[node.f];
      if (!f || node.args.length !== 1) throw new ReadError(`${node.f} is not available`);
      const x = evaluate(node.args[0], env, seen);
      const value = f(x);
      seen?.({ text: `${node.f}(${show(x)})`, value });
      return value;
    }
    case "bin": {
      const a = evaluate(node.a, env, seen);
      const b = evaluate(node.b, env, seen);
      const value = apply(node.op, a, b);
      seen?.({ text: `${b < 0 && a < 0 ? `(${show(a)})` : show(a)} ${node.op} ${b < 0 ? `(${show(b)})` : show(b)}`, value });
      return value;
    }
  }
}

/** A number a student can read: no float dust, and powers of ten only where they help. */
export function show(x: number): string {
  if (!Number.isFinite(x)) return "not a number";
  if (x === 0) return "0";
  const size = Math.abs(x);
  if (size >= 1e7 || size < 1e-4) {
    const [m, e] = x.toExponential(3).split("e");
    return `${Number(m)} × 10${Array.from(String(Number(e))).map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)] ?? "⁻").join("")}`;
  }
  return String(Number(x.toPrecision(5)));
}

/** The expression with every hidden bracket written out: how Python groups it. */
export function bracketed(node: Node, top = true): string {
  switch (node.k) {
    case "num": return node.text;
    case "name": return node.n;
    case "neg": return top ? `-${bracketed(node.a, false)}` : `(-${bracketed(node.a, false)})`;
    case "call": return `${node.f}(${node.args.map((a) => bracketed(a)).join(", ")})`;
    case "bin": {
      const text = `${bracketed(node.a, false)} ${node.op} ${bracketed(node.b, false)}`;
      return top ? text : `(${text})`;
    }
  }
}

/** The expression as tidy code, with only the brackets it needs. */
export function code(node: Node, outer = 0, right = false): string {
  switch (node.k) {
    case "num": return node.text;
    case "name": return node.n;
    case "call": return `${node.f}(${node.args.map((a) => code(a)).join(", ")})`;
    case "neg": return outer > 2 ? `(-${code(node.a, 4)})` : `-${code(node.a, 3)}`;
    case "bin": {
      const mine = node.op === "**" ? 5 : POWER[node.op];
      const text = node.op === "**" ? `${code(node.a, 6)}**${code(node.b, 5)}` : `${code(node.a, mine)} ${node.op} ${code(node.b, mine, true)}`;
      return mine < outer || (right && mine === outer) ? `(${text})` : text;
    }
  }
}

export const names = (node: Node): string[] => {
  const out = new Set<string>();
  walk(node, (n) => n.k === "name" && n.n !== "pi" && out.add(n.n));
  return Array.from(out);
};

export function walk(node: Node, visit: (node: Node) => void) {
  visit(node);
  if (node.k === "bin") [node.a, node.b].forEach((n) => walk(n, visit));
  if (node.k === "neg") walk(node.a, visit);
  if (node.k === "call") node.args.forEach((n) => walk(n, visit));
}

/** Every tree that differs from `node` by one use of `change`. */
export function variants(node: Node, change: (node: Node) => Node[]): Node[] {
  const here = change(node);
  if (node.k === "bin") return [...here, ...variants(node.a, change).map((a) => ({ ...node, a })), ...variants(node.b, change).map((b) => ({ ...node, b }))];
  if (node.k === "neg") return [...here, ...variants(node.a, change).map((a) => ({ ...node, a }))];
  if (node.k === "call") return [...here, ...node.args.flatMap((arg, i) => variants(arg, change).map((next) => ({ ...node, args: node.args.map((old, j) => (j === i ? next : old)) })))];
  return here;
}

export function substitute(node: Node, values: Record<string, Node>): Node {
  switch (node.k) {
    case "num": return node;
    case "name": return Object.hasOwn(values, node.n) ? { ...values[node.n], paren: true } : node;
    case "neg": return { ...node, a: substitute(node.a, values) };
    case "bin": return { ...node, a: substitute(node.a, values), b: substitute(node.b, values) };
    case "call": return { ...node, args: node.args.map((a) => substitute(a, values)) };
  }
}

export interface ReadFunction {
  name: string;
  params: string[];
  /** The return expression, with the helper variables put back in. */
  value: Node;
  /** The return expression as the student wrote it. */
  text: string;
  line: number;
}

/** Reads `def name(a, b):` with simple assignments and one return. Anything else is refused, and the caller then only tests the numbers. */
export function readFunction(source: string): ReadFunction {
  const lines = source.split("\n").map((text, i) => ({ text: text.replace(/#.*/, "").trimEnd(), line: i + 1 })).filter(({ text }) => text.trim() && !/^\s*(import|from)\b/.test(text));
  const head = /^def\s+(\w+)\s*\(([^)]*)\)\s*:\s*(.*)$/.exec(lines.shift()?.text.trim() ?? "");
  if (!head) throw new ReadError("Start with a line like def gravity(r):");
  const body = head[3] ? [{ text: head[3], line: 1 }, ...lines] : lines;
  const params = head[2].split(",").map((p) => p.split("=")[0].trim()).filter(Boolean);
  const helpers: Record<string, Node> = {};
  for (const { text, line } of body) {
    const back = /^\s*return\b\s*(.+)$/.exec(text);
    if (back) return { name: head[1], params, value: substitute(parse(back[1]), helpers), text: back[1].trim(), line };
    const set = /^\s*(\w+)\s*=\s*([^=].*)$/.exec(text);
    if (!set) throw new ReadError("I can explain assignments and one return line.");
    helpers[set[1]] = substitute(parse(set[2]), helpers);
  }
  throw new ReadError("The function has no return line.");
}
