// Checks the engine behind the learning pages, with the real Python worker.
// node --experimental-strip-types tests/learn.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { bracketed, code, evaluate, parse, ReadError } from "../src/learn/expr.ts";
import { checkableMotion, checkMotion, pythonForMotion, readMotion, sample } from "../src/learn/calculus.ts";
import { EQUATIONS, equationById, findEquation, pythonFor, valueOf } from "../src/learn/equations.ts";
import { diagnose, pointsFor } from "../src/learn/diagnose.ts";
import { dayOf, newSchedule, review } from "../src/learn/schedule.ts";

const listeners = {};
const self = { setImmediate, postMessage: (m) => listeners[m.id]?.(m.result) };
vm.runInContext(fs.readFileSync(new URL("../public/python-worker.js", import.meta.url), "utf8"), vm.createContext({ self, setTimeout, clearTimeout, setImmediate, console }));
let serial = 0;
const run = (source, fn, points) =>
  new Promise((done) => {
    const id = ++serial;
    listeners[id] = (result) => done(JSON.parse(JSON.stringify(result)));
    self.onmessage({ data: { id, source, fn, points } });
  });
const check = async (id, body) => {
  const equation = equationById(id);
  const source = body.includes("def ") ? body : pythonFor(equation, body);
  return diagnose(equation, source, await run(source, equation.fn, pointsFor(equation)));
};

let count = 0;
async function test(name, body) {
  try {
    await body();
    count++;
  } catch (error) {
    console.log("FAIL", name, "\n ", error.message);
    process.exitCode = 1;
  }
}

await test("Derivatives of typed motions", async () => {
  const WANT = [
    ["x = 5t + 2t^2", "5 + 4 * t", "4"],
    ["s = ut + 1/2 a t^2", "u + a * t", "a"],
    ["h(t) = 20 + 15t - 4.9t²", "15 - 9.8 * t", "-9.8"],
    ["x = A sin(w t)", "A * w * cos(w * t)", "-A * w**2 * sin(w * t)"],
    ["x = (2t+1)^3", "6 * (2 * t + 1)**2", "24 * (2 * t + 1)"],
    ["x = t/(1+t)", "1 / (1 + t)**2", "-2 / (1 + t)**3"],
    ["x = ln(t+1)", "1 / (t + 1)", "-1 / (t + 1)**2"],
    ["x = t*sin(t)", "sin(t) + t * cos(t)", "2 * cos(t) - t * sin(t)"],
  ];
  for (const [text, velocity, acceleration] of WANT) {
    const motion = readMotion(text);
    assert.equal(code(motion.velocity), velocity, text);
    assert.equal(code(motion.acceleration), acceleration, text);
  }
  // Every result is compared with the steepness of the curve, and the program with the graphs.
  for (const text of [...WANT.map(([first]) => first), "x = 4e^(-t/2) cos(3t)", "x = sqrt(t^2+1)", "x = tan(t/8)", "x = 2^t", "x = sin^2(t)", "v = 3t^2 - 12t", "a = 2 sin 2t", "x = e^-t"]) {
    const motion = readMotion(text);
    const env = Object.fromEntries(motion.letters.map((name) => [name, 1.5]));
    const check = checkMotion(motion, env, 5);
    assert.ok(check.agrees && (check.points > 0 || motion.given === "acceleration"), text);
    const track = sample(motion, env, 5, 100);
    assert.ok(pythonForMotion(motion, env, 5).includes("def position(t"), text);
    const { source, names } = checkableMotion(motion, env);
    for (const name of names) {
      const { values, error } = await run(source, name, [[1], [2.5], [5]]);
      assert.ok(values, `${text}: ${error}`);
      values.forEach((value, i) => assert.ok(Math.abs(value - track[name][[20, 50, 100][i]]) < 1e-3 * Math.max(1, Math.abs(value)), `${text}, ${name}`));
    }
  }
  for (const text of ["", "x = 3", "y = x^2", "x = 5t +", "x = t^t", "x = alert(1)", "x = t2", "t = 4t", "x = y = t", "5t = x", "x = fetch(t)", "x".repeat(200)]) assert.throws(() => readMotion(text), ReadError, text);
});

await test("Python's order of operations", () => {
  const CASES = [["1 / r*r", "(1 / r) * r"], ["1 / r^2", "(1 / r) ^ 2"], ["-r**2", "-(r ** 2)"], ["2**3**2", "2 ** (3 ** 2)"], ["a - b - c", "(a - b) - c"], ["1 / 2*r**2", "(1 / 2) * (r ** 2)"], ["a / (b*c)", "a / (b * c)"]];
  for (const [text, want] of CASES) assert.equal(bracketed(parse(text)), want);
  assert.equal(evaluate(parse("1 / r*r"), { r: 4 }), 1);
  assert.equal(evaluate(parse("-3**2"), {}), -9);
  assert.equal(evaluate(parse("2**-1"), {}), 0.5);
  const env = { r: 3, a: 5, b: 7, c: 2 };
  for (const text of ["1 / r*r", "a / (b * c)", "-(a + b)", "(a * b)**2", "a - (b - c)", "a / (b / c)", "(-a)**2"]) assert.equal(evaluate(parse(code(parse(text))), env), evaluate(parse(text), env), text);
  for (const text of ["", "1 /", "(1", "2t", "1 $ 2"]) assert.throws(() => parse(text), ReadError);
});

await test("Every equation: the stated Python agrees with the law, and the worked numbers are right", async () => {
  for (const { id, python } of EQUATIONS) assert.equal((await check(id, python)).status, "agrees", id);
  const near = (id, env, want) => assert.ok(Math.abs(valueOf(equationById(id), env) - want) <= 1e-3 * want, id);
  near("gravity", { r: 3 }, 1 / 9);
  near("orbital-speed", { M: 5.97e24, r: 6.8e6 }, 7654.6);
  near("displacement", { u: 4, a: 2, t: 3 }, 21);
  near("projectile", { v: 20, angle: 45, g: 9.8 }, 40.816);
  near("pressure", { rho: 1000, g: 9.8, h: 3 }, 29400);
  near("kinetic-energy", { m: 4, v: 6 }, 72);
});

// Correct code in many spellings. One warning here is worse than a missed mistake.
const RIGHT = {
  gravity: ["1 / r**2", "1 / (r*r)", "1 / r / r", "r**-2", "(1 / r)**2", "1/r * 1/r", "(1/r) * (1/r)", "def gravity(r):\n    square = r * r\n    return 1 / square", "def gravity(x):\n    return 1 / x**2", "def gravity(r):\n    # r^2 in a comment\n    if r > 0:\n        return 1 / r**2\n    return 0", "def gravity(r): return 1 / r**2"],
  velocity: ["a*t + u", "u - (-a) * t"],
  displacement: ["u*t + 0.5*a*t**2", "t * (u + a*t/2)", "(2*u + a*t) * t / 2"],
  "kinetic-energy": ["0.5*m*v**2", "m*v*v/2", "m * v**2 / 2"],
  "orbital-speed": ["(G*M/r)**0.5", "import math\ndef orbital_speed(M, r):\n    return math.sqrt(G * M / r)", "sqrt(G * M) / sqrt(r)"],
  projectile: ["2 * v**2 * sin(radians(angle)) * cos(radians(angle)) / g", "def throw_range(v, angle, g):\n    a = angle * pi / 180\n    return v**2 * sin(2*a) / g"],
  pressure: ["h * g * rho"],
  buoyancy: ["g * (rho * V)"],
  momentum: ["v*m"],
  "second-law": ["F * m**-1"],
};
await test("No warning on correct code", async () => {
  for (const [id, bodies] of Object.entries(RIGHT))
    for (const body of bodies) {
      const report = await check(id, body);
      assert.equal(report.status, "agrees", `${id}: ${body} gave ${report.diagnosis?.title}: ${report.diagnosis?.what}`);
    }
});

const WRONG = [
  ["gravity", "1 / r^2", "caret"], ["gravity", "1 / r*r", "order"], ["gravity", "1/r * r", "order"], ["gravity", "1 / r", "power"], ["gravity", "1 / r**3", "power"], ["gravity", "-1 / r**2", "sign"],
  ["gravity", "2 / r**2", "scale"], ["gravity", "1 / (2 * r**2)", "scale"], ["gravity", "1", "unused"], ["gravity", "1 // r**2", "floor"], ["gravity", "1 / (r - r)", "zero"], ["gravity", "1 / R**2", "name"],
  ["gravity", "1 / (r**2", "syntax"], ["gravity", "def gravity(r):\n    1 / r**2", "missing-return"], ["gravity", "def pull(r):\n    return 1 / r**2", "shape"], ["gravity", "def gravity():\n    return 1", "shape"],
  ["gravity", "1 / r**2 + r - 1", "unknown"], ["gravity", "open(r)", "refused"], ["gravity", "r**2", "power"], ["gravity", "def gravity(x):\n    return 1 / x*x", "order"],
  ["gravity", "def gravity(r):\n    return gravity(r)", "slow"],
  ["velocity", "(u + a) * t", "order"], ["velocity", "u - a * t", "swap"], ["velocity", "a * t", "unused"],
  ["displacement", "u*t - 0.5*a*t**2", "swap"], ["displacement", "u*t + 0.5*a*t^2", "caret"], ["displacement", "u*t + a*t**2", "unknown"], ["displacement", "u*t + 0.5*(a*t)**2", "order"],
  ["kinetic-energy", "1 / 2 * (m * v)**2", "order"], ["kinetic-energy", "m * v**2", "scale"], ["kinetic-energy", "0.5 * m * v", "power"], ["kinetic-energy", "500 * m * v**2", "scale"],
  ["projectile", "v**2 * sin(2 * angle) / g", "degrees"], ["projectile", "v * sin(2 * radians(angle)) / g", "power"], ["projectile", "v**2 * sin(2 * radians(angle)) * g", "power"],
  ["orbital-speed", "G * M / r", "power"], ["orbital-speed", "sqrt(G * M * r)", "power"], ["pressure", "rho * g", "unused"], ["pressure", "rho * g * h / 100", "scale"],
  ["buoyancy", "g * V", "unused"], ["momentum", "m * v**2", "power"], ["second-law", "F * m", "power"],
];
await test("Each mistake gets its own rule", async () => {
  const bad = [];
  for (const [id, body, rule] of WRONG) {
    const { diagnosis, status } = await check(id, body);
    if (diagnosis?.rule !== rule || !diagnosis.hints.length) bad.push(`${id}: ${body} gave ${diagnosis?.rule ?? status} (${diagnosis?.title}: ${diagnosis?.what})`);
  }
  assert.equal(bad.length, 0, bad.join("\n  "));
});

await test("1 / r*r at r = 4: 1 against 0.0625, 1500%", async () => {
  const { counterexample, steps, wantedSteps, diagnosis } = await check("gravity", "1 / r*r");
  assert.deepEqual([counterexample.point, counterexample.got, counterexample.expected, counterexample.error, counterexample.hides], [[4], 1, 0.0625, 15, [[1]]]);
  assert.deepEqual(steps, [{ text: "1 / 4", value: 0.25 }, { text: "0.25 * 4", value: 1 }]);
  assert.deepEqual(wantedSteps, [{ text: "4 ** 2", value: 16 }, { text: "1 / 16", value: 0.0625 }]);
  assert.deepEqual([diagnosis.reads, diagnosis.repaired, diagnosis.confirmed], ["(1 / r) * r", "1 / (r * r)", true]);
});

await test("A repair that PhyCode shows is always right", async () => {
  let shown = 0;
  for (const [id, body] of WRONG) {
    const { diagnosis } = await check(id, body);
    if (!diagnosis.repaired) continue;
    shown++;
    assert.equal((await check(id, diagnosis.repaired)).status, "agrees", `${id}: ${diagnosis.repaired}`);
  }
  assert.ok(shown > 10);
});

await test("The worker refuses code that is more than arithmetic", async () => {
  for (const body of ["r.__class__", "eval(r)", "[r][0]", "'a'", "import os", "globals()"]) assert.ok((await run(`def gravity(r):\n    return ${body}`, "gravity", [[1]])).error, body);
});

await test("Equation search", () => {
  const FOUND = [["s = ut + 1/2at^2", "displacement"], ["s=ut+½at²", "displacement"], ["u*t + a*t^2/2", "displacement"], ["F = ma", "second-law"], ["a = F/m", "second-law"], ["F=am", "second-law"], ["KE = 1/2 m v^2", "kinetic-energy"], ["E = mv²/2", "kinetic-energy"], ["p = mv", "momentum"], ["P = ρgh", "pressure"], ["F = rho g V", "buoyancy"], ["v = u + at", "velocity"], ["t = (v - u)/a", "velocity"], ["v = sqrt(GM/r)", "orbital-speed"], ["R = v^2 sin(2 radians(angle)) / g", "projectile"], ["g = 1/r^2", "gravity"]];
  for (const [text, id] of FOUND) {
    const found = findEquation(text);
    assert.equal(found.kind === "match" && found.equation.id, id, `${text} gave ${found.kind} ${found.equation?.id}`);
  }
  assert.deepEqual([findEquation("s = ut + at^2").kind, findEquation("s = ut + at^2").equation?.id], ["near", "displacement"]);
  for (const text of ["", "E = mc^2", "hello", "a = b = c", "alert(1)", "F = F", "x"]) assert.equal(findEquation(text).kind, "none", text);
});

await test("Review dates follow SM-2", () => {
  const day = (text) => new Date(`${text}T12:00`);
  let card = newSchedule(day("2026-12-28"));
  assert.deepEqual([card.due, card.ease], ["2026-12-28", 2.5]);
  card = review(card, "good", day("2026-12-28"));
  assert.deepEqual([card.interval, card.due, card.ease], [1, "2026-12-29", 2.5]);
  card = review(card, "good", day("2026-12-29"));
  assert.deepEqual([card.interval, card.due], [6, "2027-01-04"]);
  card = review(card, "easy", day("2027-01-20")); // sixteen days late
  assert.deepEqual([card.interval, card.due, Number(card.ease.toFixed(2))], [15, "2027-02-04", 2.6]);
  card = review(card, "again", day("2027-02-28"));
  assert.deepEqual([card.reps, card.interval, card.due, Number(card.ease.toFixed(2))], [0, 1, "2027-03-01", 2.6]);
  for (let i = 0; i < 12; i++) card = review(card, "hard", day("2027-03-01"));
  assert.equal(card.ease, 1.3);
  assert.equal(dayOf(new Date(2028, 1, 29)), "2028-02-29");
});

await test("lesson content: every question, claim, chapter and concept points at something real", async () => {
  const { QUESTIONS, AFTER, questionById, questionsOn } = await import("../src/learn/questions.ts");
  const { CHAPTERS } = await import("../src/learn/chapters.ts");
  const { CLAIMS, claimById } = await import("../src/learn/claims.ts");
  const { CONCEPTS } = await import("../src/learn/concepts.ts");
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, QUESTIONS.length);
  for (const q of QUESTIONS) assert.ok(q.options[q.right] && new Set(q.options).size === q.options.length && q.why, q.id);
  for (const [rule, ids] of Object.entries(AFTER)) assert.ok(ids.length >= 2 && ids.every(questionById), rule);
  for (const { concept } of EQUATIONS) assert.ok(questionsOn(concept).length, concept);
  const known = new Set(CONCEPTS.map((c) => c.id));
  for (const c of CONCEPTS) assert.ok(c.needs.every((n) => known.has(n)), c.id);
  for (const { chapter, key } of CHAPTERS) {
    assert.ok(equationById(chapter.equation) && claimById(chapter.claim) && chapter.assessment.every(questionById) && chapter.predict.options[chapter.predict.right], key);
    // The test at the end must be new: not the question that follows the claim, and not one for the mistake in its own code.
    const used = new Set([claimById(chapter.claim).question]);
    const report = await check(chapter.equation, chapter.code.start);
    assert.equal(report.status, "differs", key);
    for (const id of AFTER[report.diagnosis.rule]) used.add(id);
    assert.deepEqual(chapter.assessment.filter((id) => used.has(id)), [], key);
    for (const { maths = [] } of chapter.sections) for (const { right } of maths) parse(right);
  }
  // A claim marked as true survives every slider position that we try, and a false one fails somewhere.
  for (const claim of CLAIMS) {
    let failed = false;
    let open = false;
    for (let i = 0; i < 4000; i++) {
      const values = Object.fromEntries(claim.inputs.map(({ id, min, max, step }) => [id, min + step * Math.floor(Math.random() * (Math.round((max - min) / step) + 1))]));
      const { agrees } = claim.run(values);
      failed ||= agrees === false;
      open ||= agrees === null;
      if (claim.holds === null) assert.equal(agrees, null, claim.id); // Nothing on offer may decide it.
    }
    assert.equal(failed, claim.holds === false, claim.id);
    assert.equal(open, claim.holds === null, claim.id);
  }
  const { rangeFrom, fallTime } = await import("../src/learn/claims.ts");
  assert.ok(Math.abs(rangeFrom(20, 45, 0) - 40.816) < 0.001 && Math.abs(rangeFrom(20, 39.325, 10) - 49.823) < 0.001 && Math.abs(rangeFrom(20, 45, 10) - 49.125) < 0.001);
  // Heavy drag-free limit: a very heavy ball in air falls like one without air.
  assert.ok(Math.abs(fallTime(1e7, 20, true) - fallTime(1, 20, false)) < 1e-4);
});

console.log(`${count} engine checks passed`);
process.exit();
