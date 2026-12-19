const assert = require("node:assert/strict");
const { experiment, orbit, laws } = require("../lab/physics.js");
const forest = require("../lab/forest.json");
const check = (fn, r = 1) => experiment(fn, r, forest);
const hidden = check((r) => 1 / r);
assert.equal(hidden.first, -1);
assert.equal(hidden.worst.r, 2);
assert.equal(hidden.worst.error, 0.25);
assert(check((r) => 1 / r, 2).first > 0);
for (const r of [1, 2, 3, 4]) {
  const o = check((x) => 1 / x ** 2, r);
  assert.equal(o.worst.error, 0);
  assert.equal(o.first, -1);
  assert.equal(o.run.path.length, 721);
  for (const [x, y, e, l] of o.run.path) {
    assert(Math.abs(Math.hypot(x, y) - r) < 0.0002);
    assert(Math.abs(e + 1 / (2 * r)) < 1e-7);
    assert(Math.abs(l - Math.sqrt(r)) < 1e-10);
  }
}
let n = 0;
for (const [i, [k, p]] of laws.entries()) {
  for (const f of [0.97, 0.99, 1.01, 1.03]) {
    assert.equal(check((r) => (k * f) / r ** p).guess.id, i);
    n++;
  }
}
for (const fn of [(r) => r + 4, (r) => 0]) {
  assert.equal(check(fn).guess.id, -1);
  n++;
}
console.log(
  n,
  "synthetic pattern checks passed, plus reference orbits and counterexample tests",
);
const { escapeState } = require("../lab/physics.js");
for (let seed = 0; seed < 30; seed++) {
  const broken = experiment(
    (r) => (r >= 2.01 && r <= 2.11 ? 0 : 1 / r ** 2),
    1,
    forest,
    seed,
  );
  assert.equal(broken.guess.votes, 21);
  assert(!broken.pass && broken.increase && broken.nonPositive);
  assert(broken.worst.r >= 2.01 && broken.worst.r <= 2.11);
  assert.equal(broken.fit, null);
  const correct = experiment((r) => 1 / (r * r), 1 + seed / 10, forest, seed);
  assert(correct.pass);
}
assert(Math.abs(check((r) => 1.05 / r ** 2).fit.gain - 1.05) < 1e-8);
assert(Math.abs(check((r) => 1 / r ** 1.5).fit.p - 1.5) < 1e-8);
assert.equal(escapeState(2, 1).kind, "Threshold");
assert.equal(escapeState(2, 0.9).kind, "Bound");
assert.equal(escapeState(2, 1.1).kind, "Escapes");
console.log(
  "30 paired sweep regressions, two fitted laws and three escape cases passed",
);
const { circleReference } = require("../lab/physics.js");
const narrow = (x) => (x > 2.01231 && x < 2.01234 ? 0 : 1 / (x * x));
const source =
  "def gravity(r):\n    return 1/r**2 if r <= 2.01231 or r >= 2.01234 else 0";
let misses = 0;
for (let seed = 0; seed < 100; seed++) {
  const blind = experiment(narrow, 1, forest, seed);
  const guided = experiment(narrow, 1, forest, seed, source);
  if (blind.pass) misses++;
  assert(!guided.pass && guided.worst.r > 2.01231 && guided.worst.r < 2.01234);
  const radius = 1.1 + seed * 0.025;
  const f = (x) => (x === radius ? 0 : 1 / x ** 2);
  assert(
    !experiment(f, 1, forest, seed, "if r == " + radius + ": return 0").pass,
  );
}
console.log(
  "Hidden interval misses in 100 seeded sweeps:",
  misses,
  "without literals; 0 with literal probes. 100 equality faults caught.",
);
for (const r of [1, 1.25, 2, 3.375, 4]) {
  const exact = circleReference(r);
  assert(Math.abs(exact.path[180][1] - r) < 1e-12);
  const gaps = [180, 360, 720, 1440].map((n) => {
    const [x, y] = orbit((t) => 1 / t ** 2, r, n).path.at(-1);
    return Math.hypot(x - r, y) / r;
  });
  for (let i = 1; i < 4; i++)
    assert(gaps[i - 1] / gaps[i] > 3.9 && gaps[i - 1] / gaps[i] < 4.1);
  assert(gaps[2] < 0.0002);
}
console.log(
  "Verlet step-halving convergence against the analytical orbit passed at five radii.",
);
// Elliptical orbits against Kepler's equation, solved independently of the integrator.
for (const speed of [0.85, 1.1, 1.2, 1.3]) {
  const errors = [720, 1440, 2880].map((steps) => {
    const run = orbit((r) => 1 / r ** 2, 1, steps, speed);
    assert.equal(run.path.length, steps + 1);
    const a = 1 / (2 - speed ** 2), e = Math.abs(speed ** 2 - 1), side = speed > 1 ? 1 : -1;
    const M = (2 * Math.PI) / a ** 1.5 + (side > 0 ? 0 : Math.PI);
    let E = M;
    for (let i = 0; i < 60; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const [x, y] = run.path.at(-1);
    return Math.hypot(x - side * a * (Math.cos(E) - e), y - side * a * Math.sqrt(1 - e * e) * Math.sin(E));
  });
  assert(errors[0] < 3e-4 && errors[0] / errors[1] > 3.9 && errors[1] / errors[2] > 3.9);
}
console.log("Four elliptical orbits match Kepler's equation, with second-order convergence.");
