import Link from "next/link";
import dynamic from "next/dynamic";
import React, { useMemo, useState } from "react";
import { python } from "@codemirror/lang-python";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import { editorTheme } from "@/components/Workspace/Playground/editorTheme";
import { CHALLENGE_FN, CHALLENGE_STARTER, challengeAnswer, challengePoints, fly, pathOf, practiceFrom, pythonFor, readProblem, round, type Problem } from "@/learn/projectile";
import { runPython } from "@/learn/python";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), { ssr: false, loading: () => <div className="h-48 rounded bg-surface" /> });
const EXTENSIONS = [python()];
const EXAMPLE = "A ball is projected at 30 m/s at an angle of 45°. Find its maximum height and horizontal range.";
const W = 640;
const H = 300;

function Trajectory({ speed, angle, g, height, ghost }: { speed: number; angle: number; g: number; height: number; ghost?: number }) {
  const path = pathOf(speed, angle, g, height);
  const other = ghost !== undefined && ghost !== angle ? pathOf(speed, ghost, g, height) : null;
  const all = [...path, ...(other ?? [])];
  const maxX = Math.max(1, ...all.map((p) => p.x));
  const maxY = Math.max(1, ...all.map((p) => p.y));
  const scale = Math.min((W - 40) / maxX, (H - 40) / maxY);
  const pts = (list: { x: number; y: number }[]) => list.map((p) => `${20 + p.x * scale},${H - 20 - p.y * scale}`).join(" ");
  const f = fly(speed, angle, g, height);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded bg-paper/60" role="img" aria-label={`Path of the throw: lands ${round(f.range, 1)} m away, highest point ${round(f.top, 1)} m.`}>
      <line x1={20} y1={H - 20} x2={W - 10} y2={H - 20} stroke="currentColor" strokeOpacity={0.4} />
      {other && <polyline points={pts(other)} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeDasharray="6 6" strokeWidth={2} />}
      <polyline points={pts(path)} fill="none" stroke="#E2B53E" strokeWidth={3} />
      <circle cx={20 + f.vx * f.topTime * scale} cy={H - 20 - f.top * scale} r={5} fill="#E2B53E" />
      <text x={24 + f.vx * f.topTime * scale} y={H - 28 - f.top * scale} fill="currentColor" fontSize={14}>
        {round(f.top, 1)} m
      </text>
      <text x={Math.min(W - 90, 20 + f.range * scale)} y={H - 4} fill="currentColor" fontSize={14}>
        {round(f.range, 1)} m
      </text>
    </svg>
  );
}

function Challenge({ speed, angle }: { speed: number; angle: number }) {
  const [source, setSource] = useState(CHALLENGE_STARTER);
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const check = async () => {
    setBusy(true);
    const points = challengePoints({ speed, angle });
    const run = await runPython(source, CHALLENGE_FN, points);
    setBusy(false);
    if ("error" in run) return setResult(`Python stopped: ${run.error}${run.line ? ` (line ${run.line})` : ""}`);
    const wrong = points.findIndex((p, i) => Math.abs(run.values[i] - challengeAnswer(p)) > 1e-6 * Math.max(1, challengeAnswer(p)));
    setResult(wrong < 0 ? "Right for all five throws, including straight up and flat along the ground." : `Not yet: for v = ${points[wrong][0]} m/s at ${points[wrong][1]}° your function gave ${round(run.values[wrong], 3)} m, the formula gives ${round(challengeAnswer(points[wrong]), 3)} m.`);
  };
  return (
    <div className="space-y-3">
      <p className="text-lg">
        Write <code>{CHALLENGE_FN}(v, angle)</code>: the highest point of a throw from the ground. It is checked on your problem and four others.
      </p>
      <CodeMirror value={source} onChange={setSource} theme={editorTheme} extensions={EXTENSIONS} minHeight="140px" style={{ fontSize: 17 }} aria-label="Python code for max_height" basicSetup={{ foldGutter: false, autocompletion: false }} />
      <button type="button" className={primaryAction} onClick={check} disabled={busy} data-testid="check-challenge">
        {busy ? "Running…" : "Check my function"}
      </button>
      {result && (
        <p className="text-lg" role="status" data-testid="challenge-result">
          {result}
        </p>
      )}
    </div>
  );
}

function Practice({ speed, angle }: { speed: number; angle: number }) {
  const [seed, setSeed] = useState(1);
  const q = useMemo(() => practiceFrom({ speed, angle }, seed), [speed, angle, seed]);
  const [answer, setAnswer] = useState("");
  const [verdict, setVerdict] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <p className="text-lg" data-testid="practice-question">{q.text}</p>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const n = Number(answer.replace(",", "."));
          if (!Number.isFinite(n)) return setVerdict("Type a number of metres.");
          setVerdict(Math.abs(n - q.answer) <= 0.01 * q.answer + 0.05 ? `Right: ${round(q.answer, 1)} m.` : `Not yet. Check that sin uses 2θ, or split the speed into vx and vy first.`);
        }}
      >
        <label className="text-lg">
          Your answer, in metres
          <input value={answer} onChange={(e) => setAnswer(e.target.value)} inputMode="decimal" className="mt-1 block w-40 rounded border border-line bg-paper p-2 text-lg" data-testid="practice-answer" />
        </label>
        <button type="submit" className={secondaryAction}>Check</button>
        <button
          type="button"
          className="min-h-[44px] text-link underline"
          onClick={() => {
            setSeed(seed + 1);
            setAnswer("");
            setVerdict(null);
          }}
        >
          Another question
        </button>
      </form>
      {verdict && <p className="text-lg" role="status" data-testid="practice-verdict">{verdict}</p>}
    </div>
  );
}

/** A student's own projectile problem becomes an experiment, the equations with their numbers, the Python, a coding challenge and practice. */
export default function YourProblem() {
  const [text, setText] = useState(EXAMPLE);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [angle, setAngle] = useState<number | null>(null);
  const ready = problem && problem.speed !== undefined && problem.angle !== undefined && problem.missing.length === 0;
  const theta = angle ?? problem?.angle ?? 45;
  const f = ready ? fly(problem.speed!, theta, problem.g, problem.height) : null;
  const original = ready ? fly(problem.speed!, problem.angle!, problem.g, problem.height) : null;
  return (
    <LearnFrame title="Bring your own problem" lead="Type a projectile problem from your homework or textbook. PhyCode turns it into an experiment you can change, with the equations, the Python and a challenge." path={[{ name: "Laboratory", href: "/experiment" }]}>
      <form
        className="max-w-3xl space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setProblem(readProblem(text));
          setAngle(null);
        }}
      >
        <label htmlFor="problem" className="block text-lg font-semibold">Your problem</label>
        <textarea id="problem" value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={600} className="w-full rounded border border-line bg-paper p-3 text-lg" data-testid="problem-text" />
        <div className="flex flex-wrap gap-3">
          <button type="submit" className={primaryAction} data-testid="read-problem">Turn it into an experiment</button>
          <button type="button" className="min-h-[44px] text-link underline" onClick={() => setText("A stone is thrown horizontally at 12 m/s from a cliff 45 m high. How long is it in the air and how far from the cliff does it land? Take g = 10.")}>
            Try another example
          </button>
        </div>
        <p className="text-muted">Projectile motion only for now. Your words are read by fixed rules in this browser and are not sent anywhere.</p>
      </form>

      {problem && (
        <div className="mt-10 space-y-8" data-testid="problem-result">
          {problem.outside && <p className={`${PANEL} text-lg`} role="note">{problem.outside}</p>}
          <section className={PANEL}>
            <h2 className="text-3xl">What PhyCode read</h2>
            {problem.read.length ? (
              <table className="mt-3 w-full text-left text-lg">
                <thead>
                  <tr className="text-muted"><th className="py-1 pr-4 font-normal">Quantity</th><th className="py-1 pr-4 font-normal">Value</th><th className="py-1 font-normal">From your words</th></tr>
                </thead>
                <tbody>
                  {problem.read.map((r) => (
                    <tr key={r.name} className="border-t border-line"><td className="py-1 pr-4">{r.name}</td><td className="py-1 pr-4 font-mono">{r.value}</td><td className="py-1">&ldquo;{r.from}&rdquo;</td></tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="mt-2 text-lg">No numbers PhyCode could use.</p>
            )}
            {problem.missing.length > 0 && (
              <div className="mt-4" data-testid="missing">
                <p className="text-lg font-semibold">Still needed:</p>
                <ul className="list-disc pl-6 text-lg">{problem.missing.map((m) => <li key={m}>{m}</li>)}</ul>
              </div>
            )}
            <p className="mt-4 text-lg font-semibold">Assumed:</p>
            <ul className="list-disc pl-6 text-lg">{problem.assumptions.map((m) => <li key={m}>{m}</li>)}</ul>
          </section>

          {ready && f && original && (
            <>
              <section className={PANEL}>
                <h2 className="text-3xl">The experiment</h2>
                <Trajectory speed={problem.speed!} angle={theta} g={problem.g} height={problem.height} ghost={problem.angle} />
                <label className="mt-4 block text-lg">
                  Launch angle: <span className="font-mono">{theta}°</span>
                  <input type="range" min={0} max={90} step={1} value={theta} onChange={(e) => setAngle(Number(e.target.value))} className="mt-2 block w-full" aria-label="Launch angle in degrees" data-testid="angle" />
                </label>
                <p className="mt-2 text-lg" data-testid="answers">
                  Highest point {round(f.top, 2)} m, in the air {round(f.time, 2)} s, lands {round(f.range, 2)} m away.
                  {theta !== problem.angle && ` Your problem's ${problem.angle}° gives ${round(original.range, 2)} m (dashed).`}
                </p>
                {problem.height === 0 && <p className="mt-2 text-muted">Try 30° and 60°: on flat ground they land at the same place, and 45° goes furthest.</p>}
              </section>
              <section className={PANEL}>
                <h2 className="text-3xl">The equations, with your numbers</h2>
                <ul className="mt-3 space-y-2 font-mono text-lg">
                  <li>vx = v cos θ = {round(problem.speed!, 2)} × cos {problem.angle}° = {round(original.vx, 2)} m/s</li>
                  <li>vy = v sin θ = {round(problem.speed!, 2)} × sin {problem.angle}° = {round(original.vy, 2)} m/s</li>
                  {problem.asks.includes("height") && <li>H = h₀ + vy² / 2g = {problem.height} + {round(original.vy, 2)}² / (2 × {problem.g}) = {round(original.top, 2)} m</li>}
                  {problem.asks.includes("time") || problem.asks.includes("range") || problem.height > 0 ? <li>t = (vy + √(vy² + 2g h₀)) / g = {round(original.time, 2)} s</li> : null}
                  {problem.asks.includes("range") && <li>R = vx × t = {round(original.vx, 2)} × {round(original.time, 2)} = {round(original.range, 2)} m</li>}
                </ul>
                <p className="mt-3 text-muted">Two motions at once: steady along the ground, and up and down under gravity. They share only the time.</p>
              </section>
              <section className={PANEL}>
                <h2 className="text-3xl">The same thing in Python</h2>
                <pre className="mt-3 overflow-x-auto rounded bg-paper p-4 text-base"><code>{pythonFor({ speed: problem.speed!, angle: problem.angle!, g: problem.g, height: problem.height })}</code></pre>
              </section>
              <section className={PANEL}>
                <h2 className="text-3xl">Your coding challenge</h2>
                <Challenge speed={problem.speed!} angle={problem.angle!} />
              </section>
              <section className={PANEL}>
                <h2 className="text-3xl">Practise without help</h2>
                <Practice speed={problem.speed!} angle={problem.angle!} />
              </section>
              <p className="text-lg">
                More on throws: <Link href="/experiment/projectile" className={TEXT_LINK}>the range experiment</Link>.
              </p>
            </>
          )}
        </div>
      )}
    </LearnFrame>
  );
}
