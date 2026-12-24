// Runs a student's search for a mission in the browser, never on the server. Built into public/mission-worker.js by lab/build.cjs,
// after Skulpt and src/mission/physics.js. Every call of escapes(v) is a real test of the physics, and it is recorded.
// With trace on, the worker also records the line and the number variables before every line of the student's function.

const MAX_STATES = 4000;

// The functions of math are already here, so "import math" and "math." are allowed and removed.
for (const [name, f] of Object.entries({ sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, atan2: Math.atan2, hypot: Math.hypot, exp: Math.exp, log: Math.log, radians: (x) => (x * Math.PI) / 180, degrees: (x) => (x * 180) / Math.PI }))
  Sk.builtins[name] = new Sk.builtin.func((...args) => {
    const value = f(...args.map((x) => Sk.ffi.remapToJs(x)));
    if (!Number.isFinite(value)) throw new Sk.builtin.ValueError("math domain error");
    return new Sk.builtin.float_(value);
  });
Sk.builtins.pi = new Sk.builtin.float_(Math.PI);

function guard(source) {
  if (source.length > 2500) throw Error("Keep the program under 2,500 characters.");
  const plain = source
    .replace(/#.*/g, "")
    .replace(/^[ \t]*(import math|from math import [\w, *]+)[ \t]*$/gm, "")
    .replace(/\bmath\.(?=[a-z])/g, "");
  // Numbers, names, lists, arithmetic, comparisons, if, while, for, def and return. No strings, imports or attributes except .append(.
  if (/[^\w\s+*/.()\[\]=,:<>%!-]|__/.test(plain) || /\.\s*(?!append\()[A-Za-z_]/.test(plain))
    throw Error("Use numbers, names, lists, + - * / // % **, comparisons, if, while, for, def and return. No text in quotes; the only dot after a name is .append(.");
  const banned = /\b(import|from|exec|eval|compile|open|input|globals|locals|vars|dir|print|class|yield|lambda|async|await|with|global|nonlocal|setattr|getattr|delattr|type|object|super|memoryview|bytes|breakpoint|help|exit|quit)\b/.exec(plain);
  if (banned) throw Error("\"" + banned[1] + "\" is not available in missions.");
  return plain;
}

function number(value, what) {
  if (value instanceof Sk.builtin.bool || !Sk.builtin.checkNumber(value)) throw Error(what + " must be a number.");
  const n = Sk.ffi.remapToJs(value);
  if (!Number.isFinite(n)) throw Error(what + " is too large or is not a number.");
  return n;
}

// The deepest frame that belongs to the student's code, with its line and its number variables.
function frameOf(susp) {
  let found = null;
  for (let c = susp; c; c = c.child) if (c.$filename === "<student>.py" && c.$tmps && c.$lineno) found = c;
  if (!found) return null;
  const vars = {};
  for (const [name, value] of Object.entries(found.$tmps)) {
    if (name.startsWith("$") || value === undefined) continue;
    if (value instanceof Sk.builtin.int_ || value instanceof Sk.builtin.float_ || (Sk.builtin.lng && value instanceof Sk.builtin.lng)) vars[name] = Sk.ffi.remapToJs(value);
    else if (value instanceof Sk.builtin.bool) vars[name] = value.v ? "True" : "False";
  }
  return { line: found.$lineno, vars };
}

// A list of points, such as [(x, y), ...], becomes an array of pairs. Anything else must be a number.
function resultOf(value) {
  if (value === Sk.builtin.none.none$) return null;
  if (value instanceof Sk.builtin.list || value instanceof Sk.builtin.tuple) {
    const items = value.v;
    if (items.length > 5000) throw Error("Return at most 5,000 points.");
    // A list of plain numbers, such as the final speeds of a row of balls.
    if (items.every((item) => !(item instanceof Sk.builtin.list || item instanceof Sk.builtin.tuple))) return items.map((item, i) => number(item, "Item " + i + " of the list"));
    return items.map((item, i) => {
      if (!(item instanceof Sk.builtin.list || item instanceof Sk.builtin.tuple) || item.v.length !== 2) throw Error("Point " + i + " must be a pair (x, y).");
      return item.v.map((part) => number(part, "Each coordinate"));
    });
  }
  return number(value, "The value your function returns");
}
const toPython = (x) => (Array.isArray(x) ? new Sk.builtin.list(x.map(toPython)) : Number.isInteger(x) ? new Sk.builtin.int_(x) : new Sk.builtin.float_(x));

// A fully immersed object stays up when the buoyant force, fluid density × g × V, is at least its weight, object density × g × V.
const G = 9.81;
const stays = (fluid, object) => fluid * G * 1 >= object * G * 1;

async function runCase(module, fn, planet, args, trace, maxCalls, object) {
  const calls = [];
  const states = [];
  let cut = false;
  if (object) Sk.builtins.floats = new Sk.builtin.func((rho) => {
    const fluid = number(rho, "The density given to floats()");
    if (calls.length >= maxCalls) throw Error("More than " + maxCalls + " tests of floats(). The search does not stop, or it tests too many fluids.");
    const ok = stays(fluid, object);
    calls.push({ v: fluid, ok, state: states.length - 1 });
    return ok ? Sk.builtin.bool.true$ : Sk.builtin.bool.false$;
  });
  if (planet) Sk.builtins.escapes = new Sk.builtin.func((v) => {
    const speed = number(v, "The speed given to escapes()");
    if (calls.length >= maxCalls) throw Error("More than " + maxCalls + " tests of escapes(). The search does not stop, or it tests too many speeds.");
    const ok = escapes(planet, speed);
    calls.push({ v: speed, ok, state: states.length - 1 });
    return ok ? Sk.builtin.bool.true$ : Sk.builtin.bool.false$;
  });
  Sk.execStart = Date.now();
  const handlers = trace
    ? {
        "Sk.debug": (susp) => {
          const frame = frameOf(susp);
          if (frame) {
            if (states.length < MAX_STATES) states.push({ ...frame, calls: calls.length });
            else cut = true;
          }
          return new Promise((resolve) => resolve(susp.resume()));
        },
      }
    : {};
  const value = await Sk.misceval.asyncToPromise(() => Sk.misceval.callsimOrSuspendArray(fn, args.map(toPython)), handlers);
  return { result: resultOf(value), calls, states, cut };
}

// Who caused an error: the student's Python (no status) or the runtime itself. A loop that never ends is the student's,
// and the diagnosis names it; only the page's own wall-clock limit in run.ts is reported as a timeout.
const statusOf = (err, text) => (err instanceof Sk.builtin.BaseException || err?.student || /time limit|TimeLimit/i.test(text) ? undefined : "internal");

self.onmessage = async ({ data: { id, source, fn, cases, maxCalls } }) => {
  const send = (result) => self.postMessage({ id, result });
  try {
    const plain = guard(source);
    const results = [];
    for (const [index, item] of cases.entries()) {
      const trace = Boolean(item.trace);
      Sk.configure({ __future__: Sk.python3, execLimit: 4000, output: () => {}, debugging: trace, breakpoints: () => true });
      // A fresh copy of the program for every case, so nothing is left over from the last one.
      const module = await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody("<student>", false, plain, true));
      const f = module.$d[fn];
      if (!(f instanceof Sk.builtin.func)) throw Object.assign(Error("Define a function called " + fn + "."), { student: true });
      const planet = item.planet ? PLANETS[item.planet] : null;
      if (!planet) delete Sk.builtins.escapes;
      if (!item.object) delete Sk.builtins.floats;
      try {
        results.push({ planet: planet?.id, args: item.args, ...(await runCase(module, f, planet, item.args, trace, maxCalls ?? 30000, item.object)) });
      } catch (err) {
        const text = String(err);
        const line = err?.traceback?.[0]?.lineno ?? Number(/on line (\d+)/.exec(text)?.[1]);
        results.push({ planet: planet?.id, args: item.args, error: text.slice(0, 260), line: line > 0 ? line : undefined, status: statusOf(err, text) });
        if (index === 0 && /time limit|TimeLimit/i.test(text)) break;
      }
    }
    send({ results });
  } catch (err) {
    const text = String(err);
    const line = err?.traceback?.[0]?.lineno ?? Number(/on line (\d+)/.exec(text)?.[1]);
    send({ error: text.slice(0, 260), line: line > 0 ? line : undefined, status: statusOf(err, text) });
  }
};
