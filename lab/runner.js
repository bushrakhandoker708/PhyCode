self.onmessage = async ({ data: { source, radius, replaySeed, probeOnly } }) => {
  try {
    if (source.length > 1800)
      throw Error("Keep the function under 1,800 characters. Remove extra lines or comments.");
    if (
      /[^\w\s+*/.()#=,:<>%-]|__|\b(import|exec|eval|open|input|globals|locals|print|class|yield|lambda)\b/.test(
        source,
      )
    )
      throw Error(
        "Use a short arithmetic function without imports, strings or external calls.",
      );
    Sk.configure({ __future__: Sk.python3, execLimit: 1800, output: () => {} });
    const m = await Sk.misceval.asyncToPromise(() =>
      Sk.importMainWithBody("<lab>", false, source, true),
    );
    const f = m.$d.gravity;
    if (!f) throw Error("Define gravity(r) and return a number.");
    function fn(r) {
      const value = Sk.misceval.callsimArray(f, [new Sk.builtin.float_(r)]);
      if (value instanceof Sk.builtin.bool || !Sk.builtin.checkNumber(value))
        throw Error("Return a number for every radius.");
      const v = Sk.ffi.remapToJs(value);
      if (!Number.isFinite(v) || Math.abs(v) > 1000)
        throw Error("Use finite acceleration with magnitude at most 1000.");
      return v;
    }
    if (probeOnly) {
      if (!(radius >= 1 && radius <= 4)) throw Error("Radius outside the lab range.");
      self.postMessage({r:radius, actual:fn(radius), expected:1/radius**2});
      return;
    }
    self.postMessage(
      experiment(
        fn,
        radius,
        forest,
        replaySeed ?? crypto.getRandomValues(new Uint32Array(1))[0],
        source,
      ),
    );
  } catch (err) {
    self.postMessage({ error: String(err).slice(0, 260) });
  }
};
