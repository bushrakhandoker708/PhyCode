/**
 * Explains why a function gives the wrong physics. Fixed rules and measured numbers, no AI.
 * A rule may only name a mistake when undoing that mistake gives the right values at every tested point.
 */
import { CONSTANTS, envOf, pythonFor, spread, valueOf, type ConceptId, type Equation } from "./equations.ts";
import { bracketed, code, evaluate, readFunction, show, variants, type Node, type ReadFunction } from "./expr.ts";
import type { PythonResult } from "./python.ts";

export type RuleId = "caret" | "order" | "degrees" | "floor" | "sign" | "swap" | "unused" | "scale" | "power" | "unknown" | "syntax" | "name" | "zero" | "missing-return" | "shape" | "refused" | "slow";

export interface Diagnosis {
  rule: RuleId;
  kind: "Python error" | "Order of operations" | "Wrong relationship" | "Units" | "Not recognised";
  title: string;
  what: string;
  concept: ConceptId;
  hints: string[];
  /** The short expression, kept on a mistake card. */
  wrote?: string;
  reads?: string;
  repaired?: string;
  /** True when undoing the mistake gave the right value at every tested point. */
  confirmed: boolean;
}
export interface Counterexample {
  point: number[];
  got: number;
  expected: number;
  /** Relative, as a fraction. Null when the expected value is 0. */
  error: number | null;
  /** Simple points where the mistake does not show. */
  hides: number[][];
}
export type Step = { text: string; value: number };
export interface Report {
  status: "agrees" | "differs" | "stopped";
  tested: number;
  diagnosis: Diagnosis | null;
  counterexample: Counterexample | null;
  steps: Step[];
  wantedSteps: Step[];
  read: ReadFunction | null;
  line: number | null;
}

/** Relative difference that counts as a mistake. Rounding inside Python is far smaller. */
export const TOLERANCE = 1e-6;

export const pointsFor = (equation: Equation, extra: number[][] = []) => [...equation.points, ...extra, ...spread(equation)];

const same = (a: number, b: number) => Math.abs(a - b) <= TOLERANCE * Math.max(Math.abs(b), 1e-9);

export const describePoint = (equation: Equation, point: number[]) =>
  equation.vars.map(({ symbol, unit }, i) => `${symbol} = ${show(point[i])}${unit === "radii" ? "" : unit === "°" ? "°" : ` ${unit}`}`).join(", ");

/** The expression gives the law at every point. */
function fits(equation: Equation, tree: Node, points: number[][]) {
  try {
    return points.every((point) => same(evaluate(tree, { ...CONSTANTS, ...envOf(equation, point) }), valueOf(equation, envOf(equation, point))));
  } catch {
    return false;
  }
}

/** The student's text with ^ read as a power, the way it is written on paper. */
function withPowers(source: string): Node | null {
  try {
    return readFunction(source.replace(/\^/g, "**")).value;
  } catch {
    return null;
  }
}

const times = (a: Node, b: Node): Node => ({ k: "bin", op: "*", a, b });

/** a / b * c, where the writer may have meant a / (b * c). */
const underneath = (node: Node): Node[] => {
  if (node.k !== "bin" || node.op !== "*") return [];
  const { a, b } = node;
  if (a.k !== "bin" || a.paren) return [];
  if (a.op === "/") return [{ ...a, b: times(a.b, b) }];
  // a / b * c * d: everything after the line goes under it.
  return underneath(a).flatMap((inner) => (inner.k === "bin" && inner.op === "/" ? [{ ...inner, b: times(inner.b, b) }] : []));
};

/** The same parts, grouped in another way. */
const grouped = (node: Node): Node[] => {
  if (node.k !== "bin") return [];
  const { a, b, op } = node;
  const sum = (n: Node) => n.k === "bin" && (n.op === "+" || n.op === "-");
  const product = (n: Node) => n.k === "bin" && (n.op === "*" || n.op === "/");
  const found: Node[] = [];
  if (sum(node) && a.k === "bin" && product(a) && !a.paren) found.push({ k: "bin", op: a.op, a: a.a, b: { k: "bin", op, a: a.b, b } });
  if (sum(node) && b.k === "bin" && product(b) && !b.paren) found.push({ k: "bin", op: b.op, a: { k: "bin", op, a, b: b.a }, b: b.b });
  if (product(node) && a.k === "bin" && sum(a) && a.paren) found.push({ k: "bin", op: a.op, a: a.a, b: { k: "bin", op, a: a.b, b } });
  // (m * v)**2, where only the last part is squared.
  if (op === "**" && a.k === "bin" && a.op === "*" && a.paren) found.push(times(a.a, { k: "bin", op: "**", a: a.b, b }));
  return found;
};
const turned = (node: Node): Node[] => (node.k === "bin" && (node.op === "+" || node.op === "-") ? [{ ...node, op: node.op === "+" ? "-" : "+" }] : []);
const unfloored = (node: Node): Node[] => (node.k === "bin" && node.op === "//" ? [{ ...node, op: "/" }] : []);
const inRadians = (node: Node): Node[] => {
  if (node.k !== "call" || !["sin", "cos", "tan"].includes(node.f)) return [];
  const inner = node.args[0];
  return inner.k === "call" && inner.f === "radians" ? [] : [{ ...node, args: [{ k: "call", f: "radians", args: [inner] }] }];
};

/** How the value follows one input: the p in value ~ x**p. Null when it is not a power. */
function powerOf(f: (point: number[]) => number, equation: Equation, at: number): number | null {
  const base = equation.vars.map(({ start, max }) => start || max);
  const { min, max } = equation.vars[at];
  const low = Math.max(min, max / 50);
  const xs = [0, 0.3, 0.6, 1].map((part) => low * (max / low) ** part);
  try {
    const ys = xs.map((x) => f(base.map((value, i) => (i === at ? x : value))));
    if (ys.some((y) => !Number.isFinite(y) || y === 0 || Math.sign(y) !== Math.sign(ys[0]))) return null;
    const slope = (i: number) => Math.log(ys[i] / ys[0]) / Math.log(xs[i] / xs[0]);
    return [1, 2, 3].every((i) => Math.abs(slope(i) - slope(1)) < 1e-6) ? Number(slope(1).toFixed(4)) : null;
  } catch {
    return null;
  }
}

const follows = (p: number, symbol: string) =>
  ({
    "0": `does not change with ${symbol}`,
    "1": `doubles when ${symbol} doubles`,
    "2": `becomes 4 times as large when ${symbol} doubles`,
    "-1": `halves when ${symbol} doubles`,
    "-2": `falls to a quarter when ${symbol} doubles`,
  })[String(p)] ?? `is multiplied by ${show(2 ** p)} when ${symbol} doubles`;

function fromError(equation: Equation, source: string, error: string, line: number | null): Diagnosis {
  const base = { confirmed: false, wrote: source.split("\n")[(line ?? 1) - 1]?.trim() };
  const call = pythonFor(equation).split("\n")[0];
  if (/\^/.test(source) && /TypeError|unsupported operand/.test(error)) {
    const meant = withPowers(source);
    const confirmed = Boolean(meant && fits(equation, meant, pointsFor(equation)));
    return {
      ...base, confirmed, rule: "caret", kind: "Order of operations", concept: "expressions", title: "In Python, ^ is not a power",
      what: "Python writes powers with two stars: r**2. The sign ^ compares the bits of two whole numbers (XOR). It is also the last thing Python does, after the division. With a decimal number Python stops.",
      hints: ["Look at the sign you used for the power.", "On paper you write r². In Python, r ** 2 means r multiplied by itself.", "Replace ^ with **."],
      repaired: confirmed && meant ? code(meant) : undefined,
    };
  }
  if (/ZeroDivision/.test(error))
    return {
      ...base, rule: "zero", kind: "Python error", concept: "expressions", title: "Your code divides by zero",
      what: "The lower part of a fraction became 0 at a tested input. No number can be the answer, so Python stops.",
      hints: ["Which part of your line is under the division sign?", "Put the tested input into that part by hand.", "Look for an input that can be 0, or a subtraction that cancels to 0."],
    };
  if (/NameError/.test(error)) {
    const name = /'(\w+)'/.exec(error)?.[1];
    return {
      ...base, rule: "name", kind: "Python error", concept: "functions", title: name ? `Python does not know “${name}”` : "Python does not know a name",
      what: `Your function receives ${equation.vars.map(({ id }) => id).join(", ")}. Capital and small letters are different names.`,
      hints: ["Compare the names in your line with the names in the first line.", `The first line should be ${call}`],
    };
  }
  if (/must return a number/.test(error))
    return {
      ...base, rule: "missing-return", kind: "Python error", concept: "functions", title: "Your function gives nothing back",
      what: "Python calculated the value and then threw it away. The word return hands it to whoever called the function.",
      hints: ["Does your last line start with return?", "Write return before the expression."],
    };
  if (/Define a function|argument/.test(error))
    return {
      ...base, rule: "shape", kind: "Python error", concept: "functions", title: "The first line has another name or other inputs",
      what: `PhyCode calls your function by name. It expects: ${call}`, hints: [`Start with ${call}`],
    };
  if (/time ?limit|Recursion/i.test(error))
    return {
      ...base, rule: "slow", kind: "Python error", concept: "functions", title: "Your code did not finish",
      what: "It ran for too long, so PhyCode stopped it. A loop may never end.", hints: ["These equations need no loop. One return line is enough."],
    };
  if (/Syntax|Indent|bad input|EOF|Parse/i.test(error))
    return {
      ...base, rule: "syntax", kind: "Python error", concept: "expressions", title: "Python cannot read this code",
      what: "A sign, a bracket or a space is missing, or in the wrong place.",
      hints: ["Count the brackets: each ( needs a ).", "Python needs * between two things that are multiplied: 2*t, not 2t.", "The line under def starts with four spaces."],
    };
  return {
    ...base, rule: "refused", kind: "Python error", concept: "functions", title: "PhyCode did not run this code", what: error.replace(/^Error: /, ""),
    hints: ["Use numbers, the names of the inputs, + - * / ** and brackets.", "You can also use sqrt, sin, cos, tan, radians, abs and pi."],
  };
}

function findRule(equation: Equation, read: ReadFunction | null, source: string, values: number[], points: number[][]): Diagnosis {
  const tree = read?.value;
  const common = { wrote: read?.text, reads: tree && bracketed(tree), concept: equation.concept, confirmed: true };
  if (/\^/.test(source.replace(/#.*/g, ""))) return { ...fromError(equation, source, "TypeError", read?.line ?? null), wrote: common.wrote, reads: common.reads };

  const repair = (change: (node: Node) => Node[]) => {
    const fixed = tree && variants(tree, change).find((next) => fits(equation, next, points));
    return fixed && code(fixed);
  };
  let repaired = repair(underneath);
  if (repaired)
    return {
      ...common, repaired, rule: "order", kind: "Order of operations", concept: "expressions", title: "Python divided before you wanted it to",
      what: "Division and multiplication are equally strong. Python does them from left to right, so only the first thing after / goes under the line.",
      hints: ["Find the first operation that Python does in your line.", "Work it out by hand with a small number, one step at a time from the left.", "Which part should be under the fraction line? Put brackets round all of it."],
    };
  repaired = repair(grouped);
  if (repaired)
    return {
      ...common, repaired, rule: "order", kind: "Order of operations", concept: "expressions", title: "The parts are grouped in the wrong way",
      what: "Python does brackets first, then powers, then * and /, then + and -. Your line groups the parts in another way than the equation.",
      hints: ["Read the line aloud in the order in which Python works.", "Compare the group in your brackets with the group in the equation.", "Move or remove one pair of brackets."],
    };
  repaired = repair(inRadians);
  if (repaired)
    return {
      ...common, repaired, rule: "degrees", kind: "Units", concept: "trigonometry", title: "Python reads your angle in radians",
      what: "You gave sin a number of degrees. Python's sin expects radians: a half turn is π, not 180. So 45 was read as 45 radians, which is about 7 full turns.",
      hints: ["What unit does the angle have when it reaches sin?", "radians(180) is 3.14159…", "Put radians( ) round the angle."],
    };
  repaired = repair(unfloored);
  if (repaired)
    return {
      ...common, repaired, rule: "floor", kind: "Order of operations", concept: "expressions", title: "// throws the decimals away",
      what: "In Python, / divides. The sign // divides and then rounds down to a whole number. Physics needs the decimals.",
      hints: ["Look at the division sign.", "Compare 7 / 2 with 7 // 2.", "Use one slash."],
    };
  repaired = repair(turned);
  if (repaired)
    return {
      ...common, repaired, rule: "swap", kind: "Wrong relationship", title: "A plus and a minus are exchanged",
      what: "One part is added where it should be taken away, or the other way round.",
      hints: ["Which parts make the result larger?", "Compare each + and - with the equation."],
    };

  // From here the rules look at the measured values, so they also work for code that the reader cannot follow.
  const law = (point: number[]) => valueOf(equation, envOf(equation, point));
  const ratios = points.map((point, i) => [values[i], law(point)]).filter(([, right]) => Math.abs(right) > 1e-12).map(([mine, right]) => mine / right);
  if (ratios.length > 5 && ratios[0] !== 0 && ratios.every((ratio) => same(ratio, ratios[0]))) {
    const k = ratios[0];
    if (same(k, -1))
      return {
        ...common, rule: "sign", kind: "Wrong relationship", title: "The size is right, the direction is wrong",
        what: "Every value has the opposite sign. A minus turns the result round.",
        hints: ["Where does the minus come from?", "Which direction counts as positive here?", "Remove the minus."],
      };
    const units = [1000, 0.001, 100, 0.01].some((x) => same(k, x));
    return {
      ...common, rule: "scale", kind: units ? "Units" : "Wrong relationship", title: `Every answer is ${show(k)} times the right one`,
      what: units
        ? "The shape is right, and the size is wrong by the same factor everywhere. A factor like this often comes from units, such as grams in place of kilograms."
        : "The shape is right, and the size is wrong by the same factor everywhere. A constant is missing, or there is one too many.",
      hints: ["The relationship between the quantities is already right.", `Which number would multiply your result by ${show(1 / k)}?`, units ? "Check that each quantity is in the unit shown beside it." : "Compare the plain numbers in your line with the equation."],
    };
  }
  if (tree)
    for (const [i, { symbol, id, name }] of Array.from(equation.vars.entries())) {
      const mine = powerOf((point) => evaluate(tree, { ...CONSTANTS, ...envOf(equation, point) }), equation, i);
      const right = powerOf(law, equation, i);
      if (mine === null || mine === right) continue;
      if (mine === 0)
        return {
          ...common, confirmed: false, rule: "unused", kind: "Wrong relationship", title: `Your result does not change with ${symbol}`,
          what: `Your function gives the same value for every ${name.toLowerCase()}. In the equation, ${symbol} matters.`,
          hints: [`Is ${id} in your return line?`, "If it is there, does it cancel out?", `What should happen to the result when ${symbol} doubles?`],
        };
      if (right !== null)
        return {
          ...common, confirmed: false, rule: "power", kind: "Wrong relationship", title: `Your result follows ${symbol} in the wrong way`,
          what: `Your result ${follows(mine, symbol)}. In the equation it ${follows(right, symbol)}.`,
          hints: [`Double ${symbol}. By what factor does your result change?`, "By what factor should it change?", `Look at the power of ${symbol} in your line.`],
        };
    }
  return {
    ...common, confirmed: false, rule: "unknown", kind: "Not recognised", title: "Your numbers do not match the equation",
    what: "No rule in PhyCode recognises this mistake, so it will not guess. The test below shows where your code and the equation part.",
    hints: ["Put the tested input into your line by hand.", "Do the same with the equation, and find the first step that differs.", "Change one thing at a time, then test again."],
  };
}

function stepsOf(tree: Node, env: Record<string, number>): Step[] {
  const steps: Step[] = [];
  try {
    evaluate(tree, env, (step) => steps.push(step));
  } catch {
    return [];
  }
  return steps;
}

/** Puts the measured values and the text of the code together. `result` comes from real Python, at pointsFor(equation, extra). */
export function diagnose(equation: Equation, source: string, result: PythonResult, extra: number[][] = []): Report {
  const points = pointsFor(equation, extra);
  let read: ReadFunction | null = null;
  try {
    read = readFunction(source);
    // The function may name its inputs differently. Give them the names of the equation.
    if (read.params.length === equation.vars.length && read.params.some((p, i) => p !== equation.vars[i].id))
      read = { ...read, value: readFunction(`def f():\n    return ${code(read.value)}`.replace(/\b[A-Za-z_]\w*\b/g, (word) => equation.vars[read!.params.indexOf(word)]?.id ?? word)).value };
  } catch {
    read = null; // The code may use an if or a loop. Its numbers can still be tested.
  }
  const none = { counterexample: null, steps: [], wantedSteps: [], read, tested: 0 };
  if ("error" in result) {
    const line = result.line ?? read?.line ?? null;
    const diagnosis = fromError(equation, source, result.error, line);
    if (read) Object.assign(diagnosis, { wrote: read.text, reads: bracketed(read.value) });
    return { status: "stopped", ...none, diagnosis, line };
  }
  const { values } = result;
  const expected = points.map((point) => valueOf(equation, envOf(equation, point)));
  const wrong = points.map((_, i) => i).filter((i) => !same(values[i], expected[i]));
  if (!wrong.length) return { status: "agrees", ...none, diagnosis: null, line: null, tested: points.length };

  const first = wrong[0];
  const env = { ...CONSTANTS, ...envOf(equation, points[first]) };
  let steps = read ? stepsOf(read.value, env) : [];
  // The steps must end at the value that Python gave. If they do not, the reader misunderstood the code and stays silent.
  if (steps.length && !same(Math.abs(steps[steps.length - 1].value), Math.abs(values[first]))) steps = [];
  return {
    status: "differs", tested: points.length, read, line: read?.line ?? null, steps,
    wantedSteps: stepsOf(readFunction(pythonFor(equation)).value, env),
    diagnosis: findRule(equation, read, source, values, points),
    counterexample: {
      point: points[first], got: values[first], expected: expected[first],
      error: expected[first] === 0 ? null : Math.abs(values[first] - expected[first]) / Math.abs(expected[first]),
      hides: equation.points.slice(0, first).filter((_, i) => !wrong.includes(i)),
    },
  };
}
