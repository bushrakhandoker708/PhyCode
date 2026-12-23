// Dimensionless radii and time, with gravitational parameter equal to one.
const radii = [1, 1.5, 2, 3, 4];
const laws = [
  [1, 2],
  [1, 1],
  [1, 0],
  [1, 3],
  [-1, 2],
  [0.5, 2],
  [2, 2],
];
function predict(samples, forest) {
  const votes = laws.map(() => 0);
  for (let node of forest) {
    while (Array.isArray(node))
      node = node[samples[node[0]] <= node[1] ? 2 : 3];
    votes[node]++;
  }
  const best = Math.max(...votes),
    id = votes.indexOf(best);
  const [gain, power] = laws[id];
  // Tree votes alone cannot detect an unfamiliar function.
  const plausible = samples.every(
    (a, i) => Math.abs(a * radii[i] ** power - gain) <= 0.12 * Math.abs(gain),
  );
  return {
    id: plausible && best >= 0.8 * forest.length ? id : -1,
    votes: best,
    total: forest.length,
  };
}
function orbit(fn, r0, steps = 720, speed = Math.sqrt(1 / r0)) {
  let x = r0,
    y = 0,
    vx = 0,
    vy = speed;
  const dt = (2 * Math.PI * r0 ** 1.5) / steps;
  const path = [];
  let end = "One reference period";
  for (let i = 0; i <= steps; i++) {
    const r = Math.hypot(x, y);
    if (!Number.isFinite(r))
      throw Error("Trajectory is not finite. Check your return value.");
    path.push([
      x,
      y,
      (vx * vx + vy * vy) / 2 - 1 / r,
      x * vy - y * vx,
      vx,
      vy,
      r > 0.32 && r <= 5 * r0 ? fn(r) : null,
    ]);
    if (r <= 0.32) {
      end = "Surface reached";
      break;
    }
    if (r > 5 * r0) {
      end = "Outside tracking range";
      break;
    }
    if (i === steps) break;
    // Velocity Verlet with radial acceleration directed towards the centre.
    let a = fn(r) / r;
    vx -= (a * x * dt) / 2;
    vy -= (a * y * dt) / 2;
    x += vx * dt;
    y += vy * dt;
    const s = Math.hypot(x, y);
    if (s > 0.32 && s <= 5 * r0) {
      a = fn(s) / s;
      vx -= (a * x * dt) / 2;
      vy -= (a * y * dt) / 2;
    }
  }
  return { path, end };
}

// Fit acceleration = k r^(-p) using least squares in log space.
// Refuse the power-law interpretation for mixed signs or high residuals.
function fitPower(points) {
  const sign = Math.sign(points[0].actual);
  if (!sign || points.some((t) => sign * t.actual <= 0)) return null;
  const pairs = points.map((t) => [
    Math.log(t.r),
    Math.log(Math.abs(t.actual)),
  ]);
  const avg = (fn) => pairs.reduce((a, b) => a + fn(b), 0) / pairs.length;
  const x = avg((t) => t[0]),
    y = avg((t) => t[1]);
  const p = -avg(([a, b]) => (a - x) * (b - y)) / avg(([a]) => (a - x) ** 2);
  const gain = sign * Math.exp(y + p * x);
  const residual = Math.max(
    ...points.map((t) => Math.abs(t.actual / (gain * t.r ** -p) - 1)),
  );
  return Number.isFinite(residual) && residual < 1e-5
    ? { gain, p, residual }
    : null;
}

// Folds a piece of code made only of numbers, + - * / ** and brackets into one number, or gives null.
// A small parser, not eval: the source text is never run. It finds edges written as 201/100 or 20.1*0.1.
function constant(text) {
  const tokens = text.match(/\*\*|\/\/|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d+)(?:[eE][+-]?\d+)?|[-+*/()]|\S/g) || [];
  let i = 0;
  const peek = () => tokens[i];
  const atom = () => {
    const t = tokens[i++];
    if (t === "(") {
      const v = sum();
      if (tokens[i++] !== ")") throw 0;
      return v;
    }
    if (t !== undefined && /^[\d.]/.test(t)) return Number(t.replaceAll("_", ""));
    throw 0;
  };
  const unary = () => (peek() === "-" ? (i++, -unary()) : peek() === "+" ? (i++, unary()) : power());
  const power = () => {
    const base = atom();
    return peek() === "**" ? (i++, base ** unary()) : base;
  };
  const product = () => {
    let v = unary();
    while (peek() === "*" || peek() === "/" || peek() === "//") {
      const op = tokens[i++], w = unary();
      v = op === "*" ? v * w : op === "/" ? v / w : Math.floor(v / w);
    }
    return v;
  };
  const sum = () => {
    let v = product();
    while (peek() === "+" || peek() === "-") v = tokens[i++] === "+" ? v + product() : v - product();
    return v;
  };
  try {
    const v = sum();
    return i === tokens.length && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}
// Every stretch of a line made of numbers and arithmetic, with stray operators and brackets at its ends removed.
function folded(code) {
  const out = [];
  for (const line of code.split("\n"))
    for (const piece of line.match(/[\d.eE_+\-*/()\s]+/g) || []) {
      let text = piece.trim().replace(/^[*/+]+|[*/+-]+$/g, "").trim();
      for (let k = 0; k < 4 && text; k++) {
        if (/[-+*/]/.test(text.replace(/^-/, "").replace(/[eE][+-]/g, ""))) {
          const v = constant(text);
          if (v !== null) {
            out.push(v);
            break;
          }
        } else break;
        text = text.replace(/^\(/, "").replace(/\)$/, "").trim();
      }
    }
  return out;
}

// Exercise thresholds and intervals without evaluating source text. Plain numbers and folded arithmetic both count.
function thresholds(source) {
  const code = source.replace(/#[^\n]*/g, "");
  const tokens = code.match(/(?:\d[\d_]*(?:\.[\d_]*)?|\.\d+)(?:[eE][+-]?\d+)?/g) || [];
  const edges = [
    ...new Set([
      1,
      4,
      ...tokens.map((t) => Number(t.replaceAll("_", ""))),
      ...folded(code),
    ].filter((r) => r >= 1 && r <= 4)),
  ].sort((a, b) => a - b);
  const points = new Set();
  for (let i = 0; i < edges.length; i++) {
    const r = edges[i];
    points.add(r);
    if (i > 0) {
      const left = edges[i - 1],
        delta = Math.min(1e-7, (r - left) / 4);
      points.add((left + r) / 2);
      points.add(left + delta);
      points.add(r - delta);
    }
  }
  return [...points];
}
// Closed-form reference for tangential circular launches, independent of Verlet.
function circleReference(r, steps = 720) {
  const v = 1 / Math.sqrt(r);
  return {
    path: Array.from({ length: steps + 1 }, (_, i) => {
      const theta = (2 * Math.PI * i) / steps,
        c = Math.cos(theta),
        s = Math.sin(theta);
      return [r * c, r * s, -0.5 / r, Math.sqrt(r), -v * s, v * c, 1 / (r * r)];
    }),
    end: "One reference period",
  };
}
function experiment(fn, r0, forest, seed = 123, source = "") {
  const samples = new Map();
  const sample = (r) => {
    if (!samples.has(r)) {
      const actual = fn(r),
        expected = 1 / r ** 2;
      samples.set(r, {
        r,
        actual,
        expected,
        error: Math.abs(actual - expected),
      });
    }
    return samples.get(r);
  };
  let state = seed >>> 0;
  // Stratified jitter complements the deterministic maximum spacing of 1/128.
  for (let i = 0; i <= 384; i++) {
    sample(1 + i / 128);
    if (i < 384) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      sample(1 + (i + state / 4294967296) / 128);
    }
  }
  sample(r0);
  const blindWorst = Math.max(...Array.from(samples.values(), (t) => t.error));
  const targeted = thresholds(source);
  for (const r of targeted) sample(r);
  const guidedFailure =
    blindWorst <= 1e-6 && targeted.some((r) => sample(r).error > 1e-6);
  const sorted = () => Array.from(samples.values()).sort((a, b) => a.r - b.r);
  let points = sorted();
  // Refine the largest change in signed error, including narrow boundaries.
  for (let depth = 0; depth < 7; depth++) {
    const intervals = points
      .slice(1)
      .map((t, i) => {
        const u = points[i];
        return {
          r: (u.r + t.r) / 2,
          score: Math.abs(t.actual - t.expected - (u.actual - u.expected)),
        };
      })
      .filter((t) => t.score > 1e-7)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
    if (!intervals.length) break;
    intervals.forEach((t) => sample(t.r));
    points = sorted();
  }
  const tests = points,
    worst = tests.reduce((a, b) => (b.error > a.error ? b : a));
  const increase = tests.some(
    (t, i) => i > 0 && t.actual > tests[i - 1].actual + 2e-6,
  );
  const nonPositive = tests.some((t) => t.actual <= 0);
  const guess = predict(
    radii.map((r) => sample(r).actual),
    forest,
  );
  const fit = fitPower(tests);
  function launch(r) {
    const run = orbit(fn, r),
      ref = circleReference(r);
    const gap = run.path.map(
      ([x, y], i) => Math.hypot(x - ref.path[i][0], y - ref.path[i][1]) / r,
    );
    const first = gap.findIndex((v) => v > 0.01);
    return {
      run,
      ref,
      gap,
      first,
      r0: r,
      peak: Math.max(...gap),
      ok:
        first < 0 &&
        run.path.length === 721 &&
        run.end === "One reference period",
    };
  }
  const current = launch(r0);
  const tracks = [
    current,
    ...[1, 2, 3.375].filter((r) => r !== r0).map(launch),
  ];
  const launches = tracks.map(({ r0, ok, first, peak }) => ({ r0, ok, first, peak }));
  const matched = tests.filter((t) => t.error <= 1e-6).length;
  const pass = matched === tests.length && launches.every((l) => l.ok);
  return {
    ...current,
    twins: [1, 2].map(radius => {
      const t = tracks.find(v => v.r0 === radius);
      return {radius, first:t.first, ok:t.ok, end:t.run.end,
        xy:t.run.path.map(([x,y]) => [x/radius,y/radius]), gap:t.gap};
    }),
    guidedFailure,
    targeted: targeted.length,
    tests,
    worst,
    guess,
    fit,
    increase,
    nonPositive,
    launches,
    matched,
    pass,
    seed,
  };
}
function escapeState(r, v) {
  const energy = (v * v) / 2 - 1 / r;
  return {
    energy,
    critical: Math.sqrt(2 / r),
    kind:
      Math.abs(energy) < 1e-9 ? "Threshold" : energy > 0 ? "Escapes" : "Bound",
  };
}
if (typeof module !== "undefined")
  module.exports = {
    orbit,
    experiment,
    predict,
    laws,
    radii,
    escapeState,
    fitPower,
    thresholds,
    circleReference,
  };
