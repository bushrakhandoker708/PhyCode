// Local scratchpad. Never export learner code or chat messages.
const historyRuns = [],
  started = performance.now();
let replaySeed = null,
  zoomed = false,
  visibleSamples = [];
Object.assign(session, {
  escapeAttempts: 0,
  auditAttempts: 0,
  auditClues: 0,
  errors: 0,
  orbitPassed: false,
});
function exportFile(name, content, mime) {
  const a = document.createElement("a"),
    url = URL.createObjectURL(new Blob([content], { type: mime }));
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function saveReport() {
  const runs = historyRuns.map(({ code, ...result }) => result);
  exportFile(
    "orbit-session.json",
    JSON.stringify(
      {
        ...session,
        secondsSinceOpen: Math.round((performance.now() - started) / 1000),
        recentRuns: runs,
      },
      null,
      2,
    ),
    "application/json",
  );
}
$("download").onclick = saveReport;
function refresh() {
  $("learning").textContent = "Orbit comparisons opened · " + (session.comparisons||0) +
    "   /   Radius checks · " + (session.radiusChecks||0) +
    "   /   Guided practice · " + (session.practiceCorrect||0) + " correct in " + (session.practiceAttempts||0) + " attempts.";
  const flags = [
    session.orbitPassed && session.transferCorrect,
    session.escapeSolved,
    session.auditSolved,
  ];
  const count = flags.filter(Boolean).length;
  $("progress").textContent = count + " / 3 complete";
  const buttons = [...$("missions").children];
  buttons.slice(0, 3).forEach((b, i) => b.classList.toggle("done", !!flags[i]));
  $("grade").textContent =
    count === 3
      ? "All three missions complete"
      : count + " of 3 missions complete";
  const next = flags.findIndex((f) => !f);
  $("resultList").textContent = [
    "Orbit · " +
      (session.orbitPassed ? "Physics checks passed" : "No passing run yet") +
      " · " +
      session.runs +
      " completed runs",
    "Transfer · " +
      (session.transferCorrect === undefined
        ? "Pending"
        : session.transferCorrect
          ? "Correct"
          : "Review distance scaling") +
      " · " +
      (session.transferAttempts || 0) +
      " attempts",
    "Escape · " +
      (flags[1] ? "Solved" : "Pending") +
      " · " +
      session.escapeAttempts +
      " checks",
    "AI audit · " +
      (flags[2] ? "Solved" : "Pending") +
      " · " +
      session.auditAttempts +
      " verdicts · " +
      session.auditClues +
      " clues",
  ].join("\n");
  $("goal").textContent =
    next < 0
      ? "Explain why one circular launch can hide a wrong force law. Compare your first and last runs."
      : next === 0
        ? session.orbitPassed
          ? "Try the independent check with a passing function. If you edited it, rerun or replay a passing run."
          : "Run the starter, inspect the counterexample, then revise your function."
        : next === 1
          ? "Find a launch speed near zero specific energy."
          : "Use a measurement that separates the two candidates.";
  $("continue").textContent = next < 0 ? "Explore another case" : "Continue →";
  $("continue").onclick = () => {
    buttons[next < 0 ? 2 : next].click();
    if (next === 0) panel(data?.pass ? "coach" : "editor");
    if (next < 0) newCase();
  };
}
function remember(d) {
  session.orbitPassed ||= d.pass;
  session.firstPredictionCorrect = choice === 4;
  const row = {
    number: session.runs,
    code: $("code").value,
    seed: d.seed,
    radius: d.r0,
    worstRadius: d.worst.r,
    error: d.worst.error,
    passed: d.matched,
    count: d.tests.length,
    orbits: d.launches.filter((l) => l.ok).length + "/" + d.launches.length,
  };
  historyRuns.unshift(row);
  historyRuns.length = Math.min(20, historyRuns.length);
  $("runList").replaceChildren();
  for (const x of historyRuns) {
    const tr = document.createElement("tr");
    for (const v of [
      x.number,
      fmt(x.radius),
      fmt(x.error),
      x.passed + "/" + x.count,
      x.orbits,
    ]) {
      const cell = document.createElement("td");
      cell.textContent = v;
      tr.append(cell);
    }
    const cell = document.createElement("td"),
      b = document.createElement("button");
    b.textContent = "Replay";
    b.className = "tiny";
    b.onclick = () => {
      document.querySelector("[data-to=lab]").click();
      $("code").value = x.code;
      $("examples").value = "custom";
      $("radius").value = x.radius;
      replaySeed = x.seed;
      run();
    };
    cell.append(b);
    tr.append(cell);
    $("runList").append(tr);
  }
  $("repro").textContent = d.guidedFailure
    ? "The grid and random sweep missed this fault. Testing constants from your code caught it."
    : d.targeted + " source-guided radii · seed " + d.seed;
  $("lens").hidden = false;
  zoomed = false;
  setWindow();
  refresh();
}
function setWindow() {
  const i = data.tests.indexOf(data.worst);
  visibleSamples = zoomed
    ? data.tests.slice(Math.max(0, i - 16), i + 17)
    : data.tests;
  $("pick").max = visibleSamples.length - 1;
  $("pick").value = visibleSamples.indexOf(data.worst);
  $("zoom").textContent = zoomed ? "Show full range" : "Zoom to largest error";
  paintMap();
}
function paintMap() {
  const c = $("map"),
    w = c.clientWidth;
  if (!data || !w || !visibleSamples.length) return;
  c.width = w * 2;
  c.height = 308;
  const g = c.getContext("2d");
  g.scale(2, 2);
  const left = visibleSamples[0].r,
    right = visibleSamples.at(-1).r;
  const x = (t) => 12 + ((w - 24) * (t.r - left)) / (right - left || 1);
  const y = (t) => 120 - 7 * (Math.max(-12, Math.log10(t.error)) + 12);
  const t = visibleSamples[+$("pick").value];
  g.fillStyle = "#181509";
  g.fillRect(0, 0, w, 154);
  g.fillStyle = "#f8cc75";
  g.fillRect(0, 78, w, 1);
  for (const point of visibleSamples) {
    g.fillStyle = point.error > 1e-6 ? "#ff9ea6" : "#ccdbb2";
    g.fillRect(x(point) - 1.5, y(point) - 1.5, 3, 3);
  }
  g.strokeStyle = "#ffffff";
  g.beginPath();
  g.moveTo(x(t), 7);
  g.lineTo(x(t), 125);
  g.stroke();
  g.beginPath();
  g.arc(x(t), y(t), 5, 0, 7);
  g.stroke();
  g.fillStyle = "#d4cbac";
  g.font = "12px monospace";
  g.fillText("r = " + Number(left.toPrecision(9)), 8, 144);
  g.textAlign = "right";
  g.fillText(Number(right.toPrecision(9)), w - 8, 144);
  $("sampleInfo").textContent =
    "r = " +
    t.r +
    " · Yours " +
    Number(t.actual.toPrecision(10)) +
    " · Reference " +
    Number(t.expected.toPrecision(10)) +
    " · Error " +
    fmt(t.error) +
    (t.error > 1e-6 ? " · Outside tolerance" : " · Within tolerance");
}
$("pick").oninput = paintMap;
$("map").onclick = (e) => {
  const left = visibleSamples[0].r,
    right = visibleSamples.at(-1).r,
    target =
      left + ((right - left) * (e.offsetX - 12)) / (e.target.clientWidth - 24);
  $("pick").value = visibleSamples.reduce(
    (i, t, j) =>
      Math.abs(t.r - target) < Math.abs(visibleSamples[i].r - target) ? j : i,
    0,
  );
  paintMap();
};
$("zoom").onclick = () => {
  zoomed = !zoomed;
  setWindow();
};
$("launchPick").onclick = () => {
  $("radius").value = visibleSamples[+$("pick").value].r;
  run();
  $("tabs").parentElement.scrollIntoView();
};
$("csv").onclick = () =>
  exportFile(
    "measurements.csv",
    "radius,actual,expected,absolute_error\n" +
      data.tests
        .map((t) => [t.r, t.actual, t.expected, t.error].join(","))
        .join("\n"),
    "text/csv",
  );
$("fails").onchange = () => {
  if (data)
    Array.from($("rows").rows).forEach(
      (row, i) =>
        (row.hidden = $("fails").checked && data.tests[i].error <= 1e-6),
    );
};
new ResizeObserver(paintMap).observe($("map"));
newCase();
clearRun();
refresh();

const examples = {
  starter,
  narrow:
    "def gravity(r):\n    if 2.01231 < r < 2.01234:\n        return 0\n    return 1 / (r*r)",
  scale: "def gravity(r):\n    return 1.05 / (r*r)",
  reverse: "def gravity(r):\n    return -1 / (r*r)",
};
$("examples").onchange = () => {
  $("code").value = examples[$("examples").value];
  $("radius").value = 1;
  clearRun();
};
$("code").addEventListener("input", () => {
  $("examples").value = "custom";
});
$("starter").addEventListener("click", () => {
  $("examples").value = "starter";
});
