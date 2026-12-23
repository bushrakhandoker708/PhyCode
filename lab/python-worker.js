// Runs one short function at a list of inputs and sends the numbers back. Built into public/python-worker.js by lab/build.cjs.
for (const [name, f] of Object.entries({ sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, log: Math.log, radians: (x) => (x * Math.PI) / 180 }))
  Sk.builtins[name] = new Sk.builtin.func((x) => {
    const value = f(Sk.ffi.remapToJs(x));
    if (!Number.isFinite(value)) throw new Sk.builtin.ValueError("math domain error");
    return new Sk.builtin.float_(value);
  });
Sk.builtins.pi = new Sk.builtin.float_(Math.PI);
Sk.builtins.G = new Sk.builtin.float_(6.674e-11);

self.onmessage = async ({ data: { id, source, fn, points } }) => {
  const send = (result) => self.postMessage({ id, result });
  try {
    if (source.length > 1800) throw Error("Keep the function under 1,800 characters.");
    // The functions of math are already here. An import line becomes an empty line, so the line numbers stay right.
    const plain = source
      .replace(/#.*/g, "")
      .replace(/^[ \t]*(import math|from math import [\w, *]+)[ \t]*$/gm, "")
      .replace(/\bmath\.(?=[a-z])/g, "");
    if (/[^\w\s+*/.()=,:<>%^-]|__|\b(import|exec|eval|open|input|globals|locals|print|class|yield|lambda|while|for|range|list|setattr|getattr|type)\b/.test(plain))
      throw Error("Use a short function with numbers, the names of the inputs, + - * / ** and brackets.");
    Sk.configure({ __future__: Sk.python3, execLimit: 2500, output: () => {} });
    const module = await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody("<student>", false, plain, true));
    const f = module.$d[fn];
    if (!(f instanceof Sk.builtin.func)) throw Error("Define a function called " + fn + ".");
    const values = points.map((point) => {
      const value = Sk.misceval.callsimArray(f, point.map((x) => new Sk.builtin.float_(x)));
      if (value instanceof Sk.builtin.bool || !Sk.builtin.checkNumber(value)) throw Error("The function must return a number.");
      const number = Sk.ffi.remapToJs(value);
      if (!Number.isFinite(number)) throw Error("The result is too large or is not a number.");
      return number;
    });
    send({ values });
  } catch (err) {
    const text = String(err);
    const line = err?.traceback?.[0]?.lineno ?? Number(/on line (\d+)/.exec(text)?.[1]);
    send({ error: text.slice(0, 240), line: line > 0 ? line : undefined });
  }
};
