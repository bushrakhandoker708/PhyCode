const $ = (id) => document.getElementById(id),
  fmt = (n) => Number(n.toPrecision(5)),
  ctx = $("space").getContext("2d");
let data = null,
  choice = null,
  playing = false,
  clock = 0,
  tick = 0,
  worker = null,
  timer,
  examDone = false;
const session = { runs: 0, hints: 0 };
const starter = $("code").value;
function stop() {
  playing = false;
  cancelAnimationFrame(tick);
  $("play").textContent = "Play";
}
function dispose() {
  clearTimeout(timer);
  if (worker) worker.terminate();
  worker = null;
}
function clearRun() {
  $("lens").hidden = true;
  $("repro").textContent = "";
  $("fails").checked = false;
  $("twins").hidden = true;
  resetCoach();
  lastTopic = "";
  turn++;
  stop();
  dispose();
  data = null;
  guideFlow();
  $("audit").textContent = "";
  $("summaryLink").hidden = true;
  $("traces").hidden = true;
  $("chat").replaceChildren();
  for (const id of ["exam", "jump", "play", "frame"]) $(id).disabled = true;
  for (const id of ["more", "probe", "data"]) $(id).hidden = true;
  $("frame").value = 0;
  $("rv").textContent = Number((+$("radius").value).toPrecision(10));
  $("status").textContent = "Launch preview";
  $("finding").textContent = "Compare your model";
  $("evidence").textContent =
    "Run the current function to search hundreds of distances.";
  $("diagnosis").textContent = "A clue from your tutor";
  $("hint").textContent =
    "Make a prediction and run Python. I’ll compare your prediction with what your code actually does.";
  $("run").disabled = choice === null;
  $("message").textContent =
    choice === null ? "Choose your prediction first." : "";
  draw();
}
function draw() {
  dockSky();
  const c = $("space"),
    w = c.clientWidth,
    h = c.clientHeight;
  if (!w || !h) return;
  const d = Math.min(2, devicePixelRatio);
  c.width = w * d;
  c.height = h * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  const r = +$("radius").value,
    j = +$("frame").value;
  let extent = r;
  if (data)
    for (const [x, y] of data.run.path)
      extent = Math.max(extent, Math.abs(x), Math.abs(y));
  const scale = (0.43 * Math.min(w, h)) / extent;
  ctx.translate(w / 2, h / 2);
  const circle = (x, y, R, color) => {
    ctx.beginPath();
    ctx.arc(x, y, R, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  };
  paintSky(w, h, d, scale, r);
  $("time").textContent = Math.round(j / 7.2) + "% period";
  if (!data) {
    $("metrics").textContent =
      "Launch speed " +
      fmt(1 / Math.sqrt(r)) +
      " · Tangential, in normalized units";
    return;
  }
  for (const [track, color, dash] of [
    [data.run, "#a6e06c", []],
    [data.ref, "#ffd18a", [5, 6]],
  ]) {
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    for (let k = 0; k <= j; k++) {
      const [x, y] = track.path[k];
      ctx.lineTo(x * scale, -y * scale);
    }
    ctx.stroke();
    const [x, y] = track.path[j];
    circle(x * scale, -y * scale, dash.length ? 3 : 6, color);
  }
  vectors(j, scale);
  graph(j);
  const [x, y, E, L] = data.run.path[j];
  $("metrics").textContent =
    "Radius " +
    fmt(Math.hypot(x, y)) +
    " · Position gap " +
    fmt(data.gap[j] * 100) +
    "% · Reference energy " +
    fmt(E) +
    " · Angular momentum " +
    fmt(L);
  $("status").textContent =
    j === data.run.path.length - 1
      ? data.run.end
      : playing
        ? "Tracking"
        : "Paused";
}
function animate(now) {
  if (!playing || !data) return;
  clock += (now - last) * 0.075 * Number($("speed").value);
  last = now;
  $("frame").value = Math.floor(clock);
  if (clock >= data.run.path.length - 1) stop();
  else tick = requestAnimationFrame(animate);
  draw();
}
let last = 0;
$("play").onclick = () => {
  if (playing) {
    stop();
    draw();
    return;
  }
  clock = +$("frame").value;
  if (clock >= data.run.path.length - 1) clock = 0;
  playing = true;
  last = performance.now();
  $("play").textContent = "Pause";
  tick = requestAnimationFrame(animate);
};
$("jump").onclick = () => {
  stop();
  $("frame").value = data.first;
  draw();
};
$("frame").oninput = () => {
  stop();
  draw();
};
const hints = [
  [
    "Inverse square",
    "This pattern matches the expected distance scaling.",
    "Try changing the launch radius and inspecting the position gap.",
  ],
  [
    "Inverse distance",
    "Your acceleration halves when distance doubles. Should it fall faster?",
    "Compare r raised to the first and second powers.",
  ],
  [
    "Constant acceleration",
    "Changing distance has little effect on your result.",
    "Work out your return line by hand at r = 2, one step at a time from left to right. Does the value change with r?",
  ],
  [
    "Inverse cube",
    "Your model falls off too quickly with distance.",
    "Look for an extra factor of r in the denominator.",
  ],
  [
    "Reversed direction",
    "Negative values push the probe outward in this lab.",
    "The integrator already applies the inward direction.",
  ],
  [
    "Half strength",
    "The shape fits, but the acceleration is too weak.",
    "At unit radius the expected acceleration is one. Check the coefficient.",
  ],
  [
    "Double strength",
    "The shape fits, but the acceleration is too strong.",
    "Which constant sets the value at unit radius?",
  ],
];
function report(d) {
  session.runs++;
  for (const b of document.getElementById("choices").children)
    b.disabled = true;
  data = d;
  const t = d.worst,
    pass = d.pass;
  $("traces").hidden = false;
  $("message").textContent = d.tests.length + " distances tested.";
  $("audit").textContent = [
    d.matched + " / " + d.tests.length + " numerical checks",
    d.launches.filter((l) => l.ok).length +
      " / " +
      d.launches.length +
      " orbit checks",
    d.increase ? "Increase detected" : "No sampled increase",
    d.nonPositive ? "Nonpositive acceleration found" : "Positive samples",
    d.guess.id < 0
      ? "Forest abstained"
      : "Forest agreement " +
        d.guess.votes +
        "/" +
        d.guess.total +
        " · five inputs only",
    d.fit
      ? "Fit: " + fmt(d.fit.gain) + " × r^(" + fmt(-d.fit.p) + ")"
      : "No reliable power-law fit",
  ].join("\n");
  session.lastSweep = {
    seed: d.seed,
    checked: d.tests.length,
    passed: d.matched,
    orbitChecks: d.launches,
  };

  $("finding").textContent = pass
    ? "All sampled checks passed"
    : t.error > 1e-6
      ? "Counterexample at r = " + t.r
      : "Trajectory mismatch";
  $("evidence").textContent =
    "Largest absolute error: " +
    fmt(t.error) +
    ". At r = " +
    t.r +
    ", your function gives " +
    fmt(t.actual) +
    " versus " +
    fmt(t.expected) +
    ". " +
    (d.first < 0
      ? "No gap above 1% on this launch."
      : "First gap above 1% at step " + d.first + ".");
  $("probe").hidden = t.error <= 1e-6 || t.r === d.r0;
  $("probe").textContent = "Launch at r = " + t.r + " →";
  $("probe").onclick = () => {
    $("radius").value = t.r;
    clearRun();
    run();
  };
  $("data").hidden = false;
  $("rows").innerHTML = d.tests
    .map(
      (t) =>
        "<tr>" +
        [t.r, t.actual, t.expected, t.error]
          .map(
            (v) =>
              '<td title="' + v + '">' + Number(v.toPrecision(9)) + "</td>",
          )
          .join("") +
        "</tr>",
    )
    .join("");
  const id = d.guess.id;
  const baseGuide =
    (id === 0 && !pass) || id < 0
      ? [
          "Unfamiliar pattern",
          "No reliable classification. Inspect the experiment table.",
          "Compare the output at the worst radius with the values on either side.",
        ]
      : hints[id];
  const guide = explain(d, baseGuide);
  $("diagnosis").textContent = guide[0];
  updateDuet(d);
  personalize(d, guide);
  remember(d);
  $("summaryLink").hidden = false;
  $("summaryLink").textContent = "View results and tutor hints ↓";
  $("summaryLink").onclick = () => {
    panel("coach");
    $("coach").scrollIntoView({ block: "center" });
  };
  $("exam").disabled = !pass || examDone;
  guideFlow();
  $("frame").max = d.run.path.length - 1;
  $("frame").disabled = $("play").disabled = false;
  $("jump").disabled = d.first < 0;
  $("frame").value = d.run.path.length - 1;
  if (!$("lab").hidden) panel("plot");
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    $("play").click();
}
function run() {
  clearRun();
  $("run").disabled = true;
  $("message").textContent = "Running Python…";
  $("primaryNext").disabled=true;
  const finish = (err) => {
    $("message").textContent = "Completed.";
    if (err) { session.errors++; debugTutor(err); guideFlow(); }
    dispose();
    $("run").disabled = false;
  };
  try {
    const bytes = Uint8Array.from(atob($("worker").textContent.trim()), (ch) =>
      ch.charCodeAt(0),
    );
    const url = URL.createObjectURL(
      new Blob([bytes], { type: "text/javascript" }),
    );
    worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onmessage = ({ data: d }) => {
      finish(d.error);
      if (!d.error) report(d);
      else panel("editor");
    };
    worker.onerror = (e) =>
      finish(e.message || "Worker unavailable. Open in a modern browser.");
    timer = setTimeout(
      () => finish("Time limit reached. Simplify the function."),
      5000,
    );
    worker.postMessage({
      source: $("code").value,
      radius: +$("radius").value,
      replaySeed,
    });
    replaySeed = null;
  } catch (e) {
    finish(String(e));
  }
}
$("run").onclick = run;
$("code").oninput = $("radius").oninput = clearRun;
$("starter").onclick = () => {
  $("code").value = starter;
  $("radius").value = 1;
  clearRun();
};
$("reset").onclick = () => location.reload();
for (const v of [1, 2, 4, 8]) {
  const b = document.createElement("button");
  b.textContent = v === 1 ? "Same" : "1/" + v;
  b.onclick = () => {
    choice = v;
    for (const c of $("choices").children)
      c.setAttribute("aria-pressed", String(c === b));
    clearRun();
  };
  $("choices").append(b);
}
$("exam").onclick = () => {
  stop();
  $("lab").hidden = true;
  $("test").hidden = false;
  $("missions").hidden = true;
  examDone = true;
  $("exam").disabled = true;
  $("outcome").textContent = "";
  $("save").hidden = $("back").hidden = true;
  const pool = [3, 4, 5, 6, 7].filter((f) => f !== session.distanceFactor);
  const factor = pool[Math.floor(Math.random() * pool.length)];
  $("task").textContent = "A different planet";
  $("question").textContent =
    "A probe moves from 2 to " +
    2 * factor +
    " planetary radii. What fraction of its original gravitational acceleration remains?";
  $("options").replaceChildren();
  const answers = [factor, factor ** 2, factor ** 3, 2 * factor];
  while (answers.length) {
    const v = answers.splice(Math.floor(Math.random() * answers.length), 1)[0];
    const b = document.createElement("button");
    b.textContent = "1/" + v;
    b.onclick = () => {
      $("options").replaceChildren();
      $("outcome").textContent =
        (v === factor ** 2 ? "Correct. " : "Review the distance ratio. ") +
        "Distance increased by " +
        factor +
        "×. Acceleration is 1/" +
        factor +
        "² = 1/" +
        factor ** 2 +
        " of its previous value. First prediction: " +
        (choice === 4 ? "correct" : "review needed") +
        ".";
      session.transferAttempts = (session.transferAttempts || 0) + 1;
      session.firstTransferCorrect ??= v === factor ** 2;
      Object.assign(session, {
        firstPredictionCorrect: choice === 4,
        distanceFactor: factor,
        transferCorrect: v === factor ** 2,
      });
      $("save").hidden = false;
      $("save").onclick = saveReport;
      refresh();
      $("back").hidden = false;
    };
    $("options").append(b);
  }
  $("options").firstChild.focus();
};
$("back").onclick = () => {
  $("lab").hidden = false;
  if (!session.transferCorrect) {
    examDone = false;
    $("exam").disabled = false;
    $("exam").textContent = "Retry with new distances →";
  }
  $("test").hidden = true;
  $("missions").hidden = false;
  panel("coach");
  draw();
  guideFlow();
  $("diagnosis").scrollIntoView({ block: "center" });
};
addEventListener("resize", draw);
