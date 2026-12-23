import Link from "next/link";
import dynamic from "next/dynamic";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { python } from "@codemirror/lang-python";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import DualVisualiser from "@/components/Mission/DualVisualiser";
import LaunchScene, { OUTCOME_WORDS, type Launch } from "@/components/Mission/LaunchScene";
import Mentor, { type MentorReply } from "@/components/Mission/Mentor";
import SearchLine, { round } from "@/components/Mission/SearchLine";
import PhiAvatar from "@/components/Phi/PhiAvatar";
import { usePhiContext } from "@/components/Phi/PhiProvider";
import { editorTheme } from "@/components/Workspace/Playground/editorTheme";
import { CASES, energy, escapes, escapeSpeed, flight, FN, halvings, judge, PLANETS, SAMPLE, STARTER, threshold, TRANSFER, TRANSFER_FN, TRANSFER_STARTER, type CaseResult, type Finding, type PlanetId, type Verdict } from "@/mission/escape";
import { runMission } from "@/mission/run";
import { useMission, type MissionData } from "@/mission/store";
import { MissionFeedbackForm, ReportProblem } from "@/components/Pilot/Feedback";
import { track } from "@/pilot/store";
import { useLearn } from "@/learn/store";
import { nextChallenge, practiceFor } from "@/mission/practice";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), { ssr: false, loading: () => <div className="h-64 rounded bg-surface" /> });
const EXTENSIONS = [python()];
const MISSION = "escape-from-earth";
const STAGES = ["Discover", "Understand the physics", "Discover the algorithm", "Implement", "Visualise", "Transfer"] as const;
const EARTH = PLANETS.earth;
const ANSWER = threshold(EARTH);

const addDone = (done: number[], n: number) => (done.includes(n) ? done : [...done, n]);

const Stage: React.FC<{ n: number; title: string; children: React.ReactNode }> = ({ n, title, children }) => (
  <section aria-labelledby={`stage-${n}`} className="space-y-6">
    <h2 id={`stage-${n}`} className="sr-only">
      Step {n}: {title}
    </h2>
    {children}
  </section>
);

/** The way on appears when the stage is done. Before that, one quiet line says what is left. */
const Next: React.FC<{ ready: boolean; onNext: () => void; why: string; label?: string }> = ({ ready, onNext, why, label = "Go on" }) => (
  <div className="flex flex-wrap items-center gap-4 pt-2">
    {ready ? (
      <button type="button" className={primaryAction} onClick={onNext} data-testid="next-stage">
        {label} →
      </button>
    ) : (
      <p className="text-muted" data-testid="next-why">{why}</p>
    )}
  </div>
);

const Choice: React.FC<{ name: string; options: [string, string][]; value?: string; onChange: (v: string) => void; legend: string }> = ({ name, options, value, onChange, legend }) => (
  <fieldset className="space-y-2">
    <legend className="mb-3 text-xl font-semibold">{legend}</legend>
    {options.map(([id, text]) => (
      <label key={id} className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded px-4 py-2 text-lg ${value === id ? "bg-action text-onAction" : "bg-paper/70"}`}>
        <input type="radio" name={name} value={id} checked={value === id} onChange={() => onChange(id)} className="h-5 w-5" />
        {text}
      </label>
    ))}
  </fieldset>
);

/* 01: play first. Launch, see what happens, then try to find the slowest escape. */
function Discover({ data, change }: { data: MissionData; change: (p: Partial<MissionData> | ((d: MissionData) => Partial<MissionData>)) => void }) {
  const [v, setV] = useState(8);
  const [degrees, setDegrees] = useState(90);
  const [launch, setLaunch] = useState<Launch | null>(null);
  const fire = () => {
    const now = { v, degrees };
    track("simulation_started", "escape");
    setLaunch(now);
    change((d) => ({ launches: [...d.launches, { ...now, outcome: flight(EARTH, v, degrees).outcome }].slice(-40) }));
  };
  const escaped = data.launches.filter(({ outcome }) => outcome === "escapes").map((l) => l.v);
  const fell = data.launches.filter(({ outcome }) => outcome !== "escapes").map((l) => l.v);
  const low = fell.length ? Math.max(...fell) : null;
  const high = escaped.length ? Math.min(...escaped) : null;
  const angles = new Set(data.launches.filter(({ outcome }) => outcome === "escapes").map(({ degrees: d }) => d)).size;
  const ready = fell.length > 0 && escaped.length > 0 && data.launches.length >= 5;
  const last = launch ? flight(EARTH, launch.v, launch.degrees).outcome : null;
  return (
    <>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,1fr)]">
      <LaunchScene planet={EARTH} launch={launch} earlier={data.launches.slice(-8, launch ? -1 : undefined)} />
      <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-6">
        <label className="min-w-[14rem] flex-1">
          <span className="flex items-baseline justify-between">
            <span className="text-lg text-muted">Launch speed</span>
            <output className="font-mono text-4xl" data-testid="launch-speed">{v.toFixed(1)} km/s</output>
          </span>
          <input id="slide-speed" type="range" min={2} max={16} step={0.1} value={v} onChange={(e) => setV(Number(e.target.value))} className="mt-1 h-11 w-full" aria-label="Launch speed in km/s" />
        </label>
        <button type="button" className={`${ready ? secondaryAction : primaryAction} min-w-[9rem] text-xl`} onClick={fire} data-testid="launch">
          Launch
        </button>
      </div>
      <p className="min-h-[2rem] text-2xl" role="status" data-testid="launch-outcome">
        {last === "escapes" ? `${launch!.v.toFixed(1)} km/s escapes Earth.` : last ? `${launch!.v.toFixed(1)} km/s ${OUTCOME_WORDS[last as keyof typeof OUTCOME_WORDS]}.` : "Still on the ground. Move the speed and launch."}
      </p>
      {escaped.length > 0 && <h3 className="text-3xl text-link">Can you find the lowest speed that escapes Earth?</h3>}
      {low !== null && high !== null && low < high && (
        <p className="text-xl" data-testid="launch-gap">
          It is between <span className="font-mono">{low.toFixed(1)}</span> and <span className="font-mono">{high.toFixed(1)} km/s</span>.
          {data.launches.length >= 6 && " Guessing takes many launches. Try the middle of the gap each time: that is binary search."}
        </p>
      )}
      </div>
      </div>
      {angles >= 2 && <p className="text-lg text-muted">Escaped at {angles} different directions: the direction does not decide it, the speed does.</p>}
      {data.launches.length > 0 && (
        <ol className="flex flex-wrap gap-2 text-base" data-testid="launch-log" aria-label="Your launches">
          {data.launches.slice(-16).map((item, i) => (
            <li key={i} className={`rounded px-2 py-0.5 font-mono ${item.outcome === "escapes" ? "bg-[#3E4A2A]" : "bg-paper/70"}`}>
              {item.v.toFixed(1)}
              <span className="sr-only">
                {" "}km/s at {item.degrees}°: {OUTCOME_WORDS[item.outcome as keyof typeof OUTCOME_WORDS]}
              </span>
            </li>
          ))}
        </ol>
      )}
      <details className="text-lg">
        <summary className="cursor-pointer text-link">More controls and what you are seeing</summary>
        <div className="mt-4 max-w-3xl space-y-4">
          <label className="block">
            <span className="text-muted">Direction above the ground: {degrees}°</span>
            <input id="slide-angle" type="range" min={10} max={90} step={5} value={degrees} onChange={(e) => setDegrees(Number(e.target.value))} className="mt-1 h-11 w-full" aria-label="Launch direction in degrees" />
          </label>
          <p>A real simulation of one push and then only gravity: no air, no engine after launch, nothing else in space. From the ground no speed gives an orbit, so every path that does not escape comes back down.</p>
          {!data.prediction && <Prediction onDone={(prediction) => change({ prediction })} />}
        </div>
      </details>
      <Next ready={ready} onNext={() => change((d) => ({ stage: 2, done: addDone(d.done, 1) }))} why="Find one speed that falls back and one that escapes (five launches)." />
    </>
  );
}

function Prediction({ onDone }: { onDone: (p: { choice: string; why: string }) => void }) {
  const [choice, setChoice] = useState<string>();
  const [why, setWhy] = useState("");
  return (
    <div className={`${PANEL} max-w-3xl space-y-5`} data-testid="prediction">
      <Choice
        name="predict"
        legend="Before you launch: what decides whether a rocket escapes Earth?"
        value={choice}
        onChange={setChoice}
        options={[
          ["speed", "Only its speed"],
          ["direction", "Its speed and the direction it points"],
          ["mass", "Its speed and its mass: heavier rockets need more"],
          ["all", "Speed, direction and mass"],
        ]}
      />
      <label className="block">
        <span className="text-lg">Why do you think so? One sentence is enough, or leave it empty.</span>
        <input value={why} onChange={(e) => setWhy(e.target.value)} maxLength={200} className="mt-2 w-full rounded bg-paper p-3 text-lg" />
      </label>
      <button type="button" className={primaryAction} disabled={!choice} onClick={() => {
          track("prediction_submitted", "escape");
          onDone({ choice: choice!, why: why.trim() });
        }}>
        Keep my prediction and start
      </button>
    </div>
  );
}

/* 02: energy, and why the mass cancels. */
function Understand({ data, change }: { data: MissionData; change: (p: Partial<MissionData> | ((d: MissionData) => Partial<MissionData>)) => void }) {
  const [v, setV] = useState(9);
  const [planet, setPlanet] = useState<PlanetId>("earth");
  const e = energy(EARTH, v);
  const kinetic = (v * v) / 2;
  const well = EARTH.mu / EARTH.radius;
  return (
    <>
      <div className="lesson grid gap-10 lg:grid-cols-2">
        <div className="space-y-5 text-xl leading-[1.75]">
          <p>A rocket that moves has kinetic energy. A rocket deep in Earth&apos;s gravity has negative potential energy: it would need energy to climb out. For a rocket of mass m at distance r from Earth&apos;s centre:</p>
          <p className="rounded bg-surface/85 p-5 text-center font-mono text-2xl sm:text-3xl">E = ½ m v² − G M m ⁄ r</p>
          <p>Far from Earth the potential energy is zero. So if E is zero or more at launch, the rocket still has energy left when gravity has done all it can. It never stops climbing.</p>
          <p className="rounded bg-surface/85 p-5 text-center font-mono text-2xl sm:text-3xl">½ m v² = G M m ⁄ R &nbsp;⇒&nbsp; v = √(2 G M ⁄ R)</p>
          <p>The mass m is on both sides, so it cancels. A heavy rocket needs more fuel to reach the speed, but the speed itself is the same.</p>
        </div>
        <div className={`${PANEL} space-y-5`}>
          <label className="block">
            <span className="text-lg text-muted">Launch speed</span>
            <output className="block text-4xl font-semibold">{v.toFixed(1)} km/s</output>
            <input type="range" min={3} max={16} step={0.1} value={v} onChange={(event) => setV(Number(event.target.value))} className="h-11 w-full" aria-label="Launch speed for the energy bars" />
          </label>
          <div className="space-y-3 text-lg" data-testid="energy-bars">
            <Bar name="Kinetic energy per kg" value={kinetic} max={130} colour="bg-link" />
            <Bar name="Energy needed to climb out per kg" value={well} max={130} colour="bg-[#F4A684]" />
            <p className={`text-xl font-semibold ${e >= 0 ? "text-accent" : ""}`}>
              Total: {e >= 0 ? "+" : "−"}
              {Math.abs(e).toFixed(1)} MJ per kg, so the rocket {e >= 0 ? "escapes" : "comes back"}.
            </p>
          </div>
          <label className="block">
            <span className="text-lg text-muted">Escape speed on another world</span>
            <select value={planet} onChange={(event) => setPlanet(event.target.value as PlanetId)} className="mt-2 min-h-[46px] w-full rounded bg-paper px-3 text-lg">
              {(["earth", "moon", "mars", "jupiter"] as PlanetId[]).map((id) => (
                <option key={id} value={id}>
                  {PLANETS[id].name}
                </option>
              ))}
            </select>
            <span className="mt-2 block text-3xl font-semibold" data-testid="planet-escape">
              {escapeSpeed(PLANETS[planet]).toFixed(2)} km/s
            </span>
          </label>
        </div>
      </div>
      <div className={`${PANEL} max-w-3xl space-y-4`}>
        <Choice
          name="mass"
          legend="A rocket twice as heavy is launched from Earth. What escape speed does it need?"
          value={data.massAnswer}
          onChange={(massAnswer) => change({ massAnswer })}
          options={[
            ["double", "About 22.4 km/s, twice as fast"],
            ["same", "The same, about 11.2 km/s"],
            ["half", "About 5.6 km/s, half as fast"],
          ]}
        />
        {data.massAnswer && (
          <p className="text-lg" data-testid="mass-feedback">
            {data.massAnswer === "same" ? "Right. The mass is in both energies, so it cancels." : "Not quite. Look at the second formula: m appears on both sides and cancels, so the speed does not depend on the rocket's mass."}
          </p>
        )}
      </div>
      <Next ready={data.massAnswer === "same"} onNext={() => change((d) => ({ stage: 3, done: addDone(d.done, 2) }))} why="Answer the question about the heavier rocket." />
    </>
  );
}

const Bar: React.FC<{ name: string; value: number; max: number; colour: string }> = ({ name, value, max, colour }) => (
  <div>
    <div className="flex justify-between">
      <span>{name}</span>
      <span className="font-semibold">{value.toFixed(1)} MJ</span>
    </div>
    <div className="mt-1 h-5 rounded bg-paper">
      <div className={`h-5 rounded ${colour}`} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </div>
  </div>
);

/* 03: one test at a time, until halving appears. */
function DiscoverAlgorithm({ data, change }: { data: MissionData; change: (p: Partial<MissionData> | ((d: MissionData) => Partial<MissionData>)) => void }) {
  const [typed, setTyped] = useState("");
  const probes = data.probes;
  const fails = probes.filter(({ ok }) => !ok).map(({ v }) => v);
  const wins = probes.filter(({ ok }) => ok).map(({ v }) => v);
  const low = Math.max(1, ...fails);
  const high = Math.min(20, ...wins);
  const gap = high - low;
  const best = halvings(1, 20, 0.1);
  const test = (v: number) => {
    if (!(v >= 1 && v <= 20)) return;
    change((d) => ({ probes: [...d.probes, { v, ok: escapes(EARTH, v) }].slice(-60) }));
    setTyped("");
  };
  return (
    <>
      <div className="max-w-4xl space-y-4 text-xl leading-[1.75]">
        <p>The simulation now gives you one tool: escapes(v). It launches one rocket at v km/s and answers True or False. You know that 1 km/s fails and 20 km/s escapes. Find the slowest speed that escapes, to within 0.1 km/s, with as few launches as you can.</p>
      </div>
      <SearchLine from={1} to={20} probes={probes} />
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          test(Number(typed));
        }}
      >
        <label className="block">
          <span className="text-lg">Speed to test, from 1 to 20 km/s</span>
          <input id="probe" value={typed} onChange={(e) => setTyped(e.target.value)} inputMode="decimal" className="mt-2 block min-h-[46px] w-48 rounded bg-paper px-3 font-mono text-xl" />
        </label>
        <button type="submit" className={primaryAction} disabled={!(Number(typed) >= 1 && Number(typed) <= 20)}>
          escapes({typed || "v"})
        </button>
        <button type="button" className={secondaryAction} onClick={() => test(Number(((low + high) / 2).toFixed(4)))} disabled={probes.length < 2}>
          Test the middle of the gap
        </button>
        <button type="button" className={secondaryAction} onClick={() => change({ probes: [] })} disabled={!probes.length}>
          Start again
        </button>
      </form>
      <p className="text-xl" data-testid="probe-status">
        {probes.length} launches so far. The answer is between {round(low)} and {round(high)} km/s{gap <= 0.1 ? `: found, within ${round(gap)} km/s.` : "."}
      </p>
      {probes.length >= 2 && (
        <div className="flex items-start gap-4 rounded-lg bg-elevated/90 p-6" data-testid="phi-question">
          <PhiAvatar className="h-14 w-14 shrink-0" />
          <div className="space-y-4">
            <p className="text-xl font-semibold">If 12 km/s escapes and 10 km/s fails, do we really need to test every speed in between?</p>
            <div className="flex flex-wrap gap-3">
              {[
                ["all", "Yes, any of them could be the answer"],
                ["middle", "No, one test in the middle rules out half"],
                ["unsure", "I am not sure"],
              ].map(([id, text]) => (
                <button key={id} type="button" className={data.phiAnswer === id ? primaryAction : secondaryAction} onClick={() => change({ phiAnswer: id })}>
                  {text}
                </button>
              ))}
            </div>
            {data.phiAnswer && (
              <p className="text-lg" data-testid="phi-answer">
                {data.phiAnswer === "middle"
                  ? "Yes. Escaping never stops once the speed is high enough: if 11 escapes, so does everything faster. So one test at 11 settles a whole half of the gap."
                  : "Try it: test 11. If it escapes, every speed above 11 escapes too, so you never need to test them. If it fails, every speed below fails. Either way half the gap is gone after one launch."}
              </p>
            )}
          </div>
        </div>
      )}
      {gap <= 0.1 && (
        <p className="text-xl">
          You needed {probes.length} launches. Halving from 1 to 20 needs {best}. Testing every 0.1 km/s from 1 up would need {Math.round((ANSWER - 1) / 0.1) + 1}. That is binary search on a range of speeds.
        </p>
      )}
      <Next ready={gap <= 0.1 && Boolean(data.phiAnswer)} onNext={() => change((d) => ({ stage: 4, done: addDone(d.done, 3) }))} why="Narrow the gap to 0.1 km/s and answer Phi's question." />
    </>
  );
}

/* 04 and 06 share the editor and the runner. */
function useRunner(fn: string, cases: typeof CASES) {
  const [running, setRunning] = useState(false);
  const [run, setRun] = useState<{ verdict: Verdict; traced?: CaseResult; source: string } | null>(null);
  const go = useCallback(
    async (source: string) => {
      setRunning(true);
      const result = await runMission(source, fn, cases);
      const verdict = judge(result, cases);
      setRun({ verdict, traced: "results" in result ? result.results[0] : undefined, source });
      setRunning(false);
      return { verdict, result };
    },
    [fn, cases],
  );
  return { running, run, go, setRun };
}

const Results: React.FC<{ verdict: Verdict; hide?: boolean }> = ({ verdict, hide }) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-[36rem] text-left text-lg" data-testid="results">
      <thead className="text-muted">
        <tr>
          <th className="py-2 pr-4 font-normal">Planet</th>
          <th className="py-2 pr-4 font-normal">low, high, epsilon</th>
          <th className="py-2 pr-4 font-normal">You returned</th>
          {!hide && <th className="py-2 pr-4 font-normal">Slowest escape</th>}
          <th className="py-2 pr-4 font-normal">Simulations</th>
          <th className="py-2 font-normal">Result</th>
        </tr>
      </thead>
      <tbody>
        {verdict.rows.map((row, i) => (
          <tr key={i} className="border-t border-line/40">
            <td className="py-2 pr-4">{row.planet}</td>
            <td className="py-2 pr-4 font-mono">{row.args.join(", ")}</td>
            <td className="py-2 pr-4 font-mono">{row.error ? "error" : row.result !== undefined ? round(row.result) : "–"}</td>
            {!hide && <td className="py-2 pr-4 font-mono">{round(row.answer)}</td>}
            <td className={`py-2 pr-4 ${row.calls > row.budget ? "font-semibold text-[#F4A684]" : ""}`}>
              {row.calls.toLocaleString("en-GB")} <span className="text-muted">(halving: {row.budget - 2})</span>
            </td>
            <td className="py-2">{row.ok ? (row.calls > row.budget ? "right, slow" : "right") : "wrong"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

function Implement({ data, change, onReplay }: { data: MissionData; change: (p: Partial<MissionData> | ((d: MissionData) => Partial<MissionData>)) => void; onReplay: (traced: CaseResult, source: string) => void }) {
  const [source, setSource] = useState(data.code ?? STARTER);
  const { running, run, go } = useRunner(FN, CASES);
  const [hint, setHint] = useState(false);
  const [smaller, setSmaller] = useState<{ v: number; ok: boolean }[] | null>(null);
  const finding: Finding | undefined = run?.verdict.findings[0];
  const passed = run?.verdict.passed;
  usePhiContext(useMemo(() => ({ code: { text: source, fn: FN } }) as never, [source]));
  const learn = useLearn();
  /** Each real mistake becomes a practice card in a new setting, reviewed on the student's own schedule. */
  const savePractice = (id: string, all = true, title = finding?.title ?? id) => {
    const cards = practiceFor(id).slice(0, all ? undefined : 1);
    learn.addCards(cards.map((card, i) => ({ id: `mission-escape:${id}:${i}`, source: "mistake" as const, href: "/mission/escape-from-earth", from: `Escape from Earth: ${title}`, front: card.front, back: card.back })));
  };
  const submit = async () => {
    change({ code: source });
    const { verdict, result } = await go(source);
    setHint(false);
    setSmaller(null);
    const calls = "results" in result ? result.results.reduce((sum, r) => sum + (r.calls?.length ?? 0), 0) : 0;
    const n = data.attempts.length + 1;
    track("code_executed", `escape-${n}`);
    if (!verdict.correct) track("incorrect_attempt", `escape-${n}`, { kind: verdict.findings[0]?.id ?? "" });
    if (verdict.findings[0] && verdict.findings[0].id !== "slow-search") {
      track("diagnosis_offered", `escape-${n}`, { kind: verdict.findings[0].id });
      savePractice(verdict.findings[0].id, false, verdict.findings[0].title);
    }
    else if (data.attempts.some((a) => !a.correct)) track("code_repaired", "escape");
    change((d) => ({ attempts: [...d.attempts, { at: new Date().toISOString(), correct: verdict.correct, efficient: verdict.efficient, calls, findings: verdict.findings.map(({ id }) => id), help: d.help }].slice(-30) }));
  };
  const explain = async (text: string): Promise<MentorReply | null> => {
    const reply = await askMentor(text, finding!, source);
    change((d) => ({ explanations: [...d.explanations, { at: new Date().toISOString(), text, action: reply?.action, mode: reply?.mode }].slice(-20) }));
    return reply;
  };
  return (
    <>
      <div className="max-w-4xl space-y-4 text-xl leading-[1.75]">
        <p>
          Write <code className="font-mono">{FN}(low, high, epsilon)</code>. You may assume low fails and high escapes. Return a speed that escapes and is at most epsilon above the slowest one that does. Use as few calls of <code className="font-mono">escapes(v)</code> as you can: each one is a whole launch.
        </p>
        <p className="text-lg text-muted">Your code runs in this browser only. It is tested on Earth, Mars, the Moon and Jupiter.</p>
      </div>
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="overflow-hidden rounded-lg">
            <CodeMirror value={source} onChange={setSource} theme={editorTheme} extensions={EXTENSIONS} minHeight="300px" style={{ fontSize: 17 }} aria-label="Python code" basicSetup={{ foldGutter: false, autocompletion: false }} />
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={primaryAction} onClick={submit} disabled={running} data-testid="run-code">
              {running ? "Running the launches…" : "Run the tests"}
            </button>
            <button type="button" className={secondaryAction} onClick={() => setSource(STARTER)}>
              Start from the beginning
            </button>
            {data.attempts.length >= 2 && !passed && (
              <button
                type="button"
                className={secondaryAction}
                onClick={() => {
                  setSource(SAMPLE);
                  change((d) => ({ sawSolution: true, help: Math.max(d.help, 3) }));
                }}
              >
                Show a worked solution
              </button>
            )}
          </div>
          {data.sawSolution && <p className="text-muted">You have seen the worked solution. Step 6 is where you show what you can do alone.</p>}
        </div>
        <div className="space-y-6">
          {run && (
            <div className={`${PANEL} space-y-4`}>
              <p className="text-2xl font-semibold" data-testid="verdict">
                {passed ? "All four planets are right, with the fewest launches." : run.verdict.correct ? "Right answers, but too many launches." : "Not yet right."}
              </p>
              <Results verdict={run.verdict} />
              {run.traced?.calls && (
                <button type="button" className={secondaryAction} onClick={() => onReplay(run.traced!, run.source)}>
                  Replay the Earth test in space and as a search
                </button>
              )}
            </div>
          )}
          {finding && (
            <Mentor
              finding={finding}
              hintShown={hint}
              onHint={() => {
                track("hint_requested", `escape-${data.attempts.length}`);
                setHint(true);
                change((d) => ({ help: Math.max(d.help, 2) }));
              }}
              onReplay={() => run?.traced && onReplay(run.traced, run.source)}
              onSmaller={async () => {
                const small = await runMission(source, FN, [{ planet: "earth", args: [10, 12, 0.5] }]);
                setSmaller("results" in small && small.results[0].calls ? small.results[0].calls : []);
              }}
              onExplain={explain}
              onSense={(choice) => {
                if (choice === "other") track("diagnosis_rejected", `escape-${finding.id}`);
                if (choice === "practice") savePractice(finding.id);
              }}
            />
          )}
          {smaller && (
            <div className={PANEL} data-testid="smaller">
              <h3 className="text-xl font-semibold">Your code on a small case: Earth, low 10, high 12, epsilon 0.5</h3>
              <SearchLine from={10} to={12} probes={smaller} answer={ANSWER} />
              <p className="text-lg">{smaller.length ? `Tests in order: ${smaller.map(({ v, ok }) => `${round(v)} ${ok ? "escapes" : "fails"}`).join(", ")}.` : "Your code ran no test on this case."} Follow them with your finger: after each test, where must the answer be?</p>
            </div>
          )}
        </div>
      </div>
      <Next ready={Boolean(run?.verdict.correct)} onNext={() => change((d) => ({ stage: 5, done: addDone(d.done, 4) }))} why="Make every planet right. A slow but correct search may go on; the replay shows why it is slow." />
    </>
  );
}

/** Sends the student's own words to the mentor. The run's facts go with them; the server picks one allowed action. */
async function askMentor(text: string, finding: Finding, source: string): Promise<MentorReply | null> {
  try {
    const response = await fetch("/api/mission-mentor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mission: MISSION, text, finding: finding.id, evidence: finding.evidence, code: source.slice(0, 1500) }),
    });
    if (!response.ok) return { action: "written", text: finding.hint, mode: "written" };
    return await response.json();
  } catch {
    return { action: "written", text: finding.hint, mode: "written" };
  }
}

function Visualise({ replay, data, change }: { replay: { run: CaseResult; source: string } | null; data: MissionData; change: (p: Partial<MissionData> | ((d: MissionData) => Partial<MissionData>)) => void }) {
  const [sample, setSample] = useState<{ run: CaseResult; source: string } | null>(null);
  const shown = replay ?? sample;
  return (
    <>
      <p className="max-w-4xl text-xl leading-[1.75]">Every launch your code asked for, replayed twice: as rockets around Earth and as the gap that your search closes. Step through it, line by line.</p>
      {shown ? (
        <DualVisualiser source={shown.source} run={shown.run} answer={ANSWER} />
      ) : (
        <div className={`${PANEL} space-y-4`}>
          <p className="text-xl">Run your code in step 4 first, then press the replay button there.</p>
          <button
            type="button"
            className={secondaryAction}
            onClick={async () => {
              const result = await runMission(SAMPLE, FN, [CASES[0]]);
              if ("results" in result) setSample({ run: result.results[0], source: SAMPLE });
            }}
          >
            Watch the worked solution instead
          </button>
        </div>
      )}
      <Next ready={Boolean(shown) || data.done.includes(5)} onNext={() => change((d) => ({ stage: 6, done: addDone(d.done, 5) }))} why="Watch a replay first." />
    </>
  );
}

/* 06: a planet with air, no formula and no Phi. */
function Transfer({ data, change }: { data: MissionData; change: (p: Partial<MissionData> | ((d: MissionData) => Partial<MissionData>)) => void }) {
  const [source, setSource] = useState(data.transferCode ?? TRANSFER_STARTER);
  const { running, run, go } = useRunner(TRANSFER_FN, TRANSFER);
  const answered = data.transfer.some(({ correct }) => correct);
  // Phi stays out of this step until it is solved.
  usePhiContext(useMemo(() => ({ question: { id: "mission-escape-transfer", exam: true, answered } }), [answered]));
  const vela = PLANETS.vela;
  const submit = async () => {
    change({ transferCode: source });
    const { verdict, result } = await go(source);
    const calls = "results" in result ? result.results.reduce((sum, r) => sum + (r.calls?.length ?? 0), 0) : 0;
    if (verdict.correct) {
      track("transfer_completed", "escape-vela");
      track("mission_completed", "escape");
    }
    change((d) => ({ transfer: [...d.transfer, { at: new Date().toISOString(), correct: verdict.correct, efficient: verdict.efficient, calls, findings: verdict.findings.map(({ id }) => id), help: 0 }].slice(-30) }));
  };
  const first = data.transfer[0];
  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="max-w-3xl space-y-4 text-xl leading-[1.75]">
          <p>
            Vela is a made-up planet with air. The formula √(2GM/R) gives {escapeSpeed(vela).toFixed(2)} km/s, but that ignores the air, which slows the rocket on its way up. Now escapes(v) runs a launch through the air in small steps of time. No short formula gives the answer.
          </p>
          <p>
            We checked that faster always helps here: in a scan of 3,500 speeds from 5 to 40 km/s the result changes from False to True exactly once. So halving still works.
          </p>
          <p className="rounded bg-elevated/90 p-4 text-lg" data-testid="phi-quiet">
            Phi is quiet in this step. This is where you show what you can do alone. You can run your code as often as you like.
          </p>
        </div>
        <LaunchScene planet={vela} launch={null} label="Vela, a planet with a layer of air." testId="vela-scene" />
      </div>
      <div className="space-y-4">
        <p className="text-xl">
          Write <code className="font-mono">{TRANSFER_FN}(low, high, epsilon)</code> from the beginning.
        </p>
        <div className="overflow-hidden rounded-lg">
          <CodeMirror value={source} onChange={setSource} theme={editorTheme} extensions={EXTENSIONS} minHeight="260px" style={{ fontSize: 17 }} aria-label="Python code for Vela" basicSetup={{ foldGutter: false, autocompletion: false }} />
        </div>
        <button type="button" className={primaryAction} onClick={submit} disabled={running} data-testid="run-transfer">
          {running ? "Running launches through the air…" : "Submit"}
        </button>
      </div>
      {run && (
        <div className={`${PANEL} space-y-4`}>
          <p className="text-2xl font-semibold" data-testid="transfer-verdict">
            {run.verdict.passed ? "Solved alone, with the fewest launches." : run.verdict.correct ? "Right answers, with more launches than halving needs." : `Not yet right: ${run.verdict.findings[0]?.title.toLowerCase() ?? "check the results"}.`}
          </p>
          <Results verdict={run.verdict} hide={!run.verdict.correct} />
          {run.verdict.correct && <p className="text-lg">With air, Vela needs {round(threshold(vela))} km/s instead of {escapeSpeed(vela).toFixed(2)} km/s.</p>}
        </div>
      )}
      <div className={`${PANEL} max-w-3xl space-y-4`}>
        <Choice
          name="monotonic"
          legend="When would this halving search give a wrong answer?"
          value={data.monotonic}
          onChange={(monotonic) => change({ monotonic })}
          options={[
            ["never", "Never: halving always works"],
            ["flip", "If some speed escapes but a faster one does not"],
            ["slow", "If each simulation takes a long time"],
          ]}
        />
        {data.monotonic && <p className="text-lg">{data.monotonic === "flip" ? "Right. Halving relies on the answer changing only once, from fail to escape. If it could change back, one test would not rule out half the gap." : "Not quite. Speed of a simulation changes the cost, not the answer. Halving needs the result to change only once as the speed grows."}</p>}
      </div>
      {first && (
        <div className={PANEL} data-testid="journal">
          <h3 className="mb-3 text-2xl font-semibold">What this mission shows about you</h3>
          <ul className="list-disc space-y-2 pl-6 text-lg">
            <li>Prediction before launching: {data.prediction ? { speed: "only speed matters", direction: "speed and direction", mass: "speed and mass", all: "speed, direction and mass" }[data.prediction.choice] : "not given"}.</li>
            <li>
              Earth search: {data.attempts.length} runs, {data.attempts.some(({ correct }) => correct) ? `first right on run ${data.attempts.findIndex(({ correct }) => correct) + 1}` : "not right yet"}. Help used: {["none", "a question from Phi", "a hint", "the worked solution"][data.help]}.
            </li>
            <li>Vela, alone: {first.correct ? "right on the first submission" : `first submission ${first.findings[0] ?? "wrong"}, ${data.transfer.some(({ correct }) => correct) ? `right on submission ${data.transfer.findIndex(({ correct }) => correct) + 1}` : "not solved yet"}`}.</li>
          </ul>
          <p className="mt-3 text-muted">Kept in this browser only, under your account or as a guest.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className={secondaryAction} onClick={() => downloadReport(data)} data-testid="download-report">
              Download my learning report
            </button>
          </div>
          {(() => {
            const next = nextChallenge(
              Array.from(new Set([...data.attempts, ...data.transfer].flatMap(({ findings }) => findings))),
              data.transfer.some(({ correct }) => correct),
              data.transfer.some(({ correct, efficient }) => correct && efficient)
            );
            const practised = Array.from(new Set(data.attempts.flatMap(({ findings }) => findings))).filter((id) => practiceFor(id).length);
            return (
              <div className="mt-5 border-t border-line pt-4" data-testid="next-challenge">
                <p className="text-lg">
                  Next for you: <Link href={next.href} className={TEXT_LINK}>{next.title}</Link>. {next.why}
                </p>
                {practised.length > 0 && (
                  <p className="mt-2 text-lg">
                    Your mistake laboratory: {practised.length} {practised.length === 1 ? "mistake has" : "mistakes have"} a practice card in a new setting. They come back on your <Link href="/review" className={TEXT_LINK}>review page</Link> tomorrow, then further apart each time you know them.
                  </p>
                )}
              </div>
            );
          })()}
        </div>
      )}
      {first && <MissionFeedbackForm mission="escape-from-earth" />}
    </>
  );
}

/** A plain text report the student keeps. It holds what this browser stored, nothing more, and it is never held back for feedback. */
function downloadReport(data: MissionData) {
  const right = data.attempts.findIndex(({ correct }) => correct);
  const vela = data.transfer.findIndex(({ correct }) => correct);
  const lines = [
    "PhyCode learning report: Escape from Earth",
    `Made on ${new Date().toISOString().slice(0, 10)} from what this browser stored.`,
    "",
    `Prediction before launching: ${data.prediction?.choice ?? "not given"}.`,
    `Test launches: ${data.launches.length}.`,
    `Earth search: ${data.attempts.length} runs, ${right >= 0 ? `right on run ${right + 1}` : "not right yet"}${right >= 0 && data.attempts[right].efficient ? ", with the fewest launches" : ""}.`,
    `Mistakes found by the checker: ${Array.from(new Set(data.attempts.flatMap(({ findings }) => findings))).join(", ") || "none"}.`,
    `Help used: ${["none", "a question from Phi", "a hint", "the worked solution"][data.help]}.`,
    `New planet with air, alone: ${vela >= 0 ? `right on submission ${vela + 1}${data.transfer[vela].efficient ? ", with the fewest launches" : ""}` : data.transfer.length ? "not solved yet" : "not tried"}.`,
    `When halving fails: ${data.monotonic === "flip" ? "answered right" : data.monotonic ? "answered wrong" : "not answered"}.`,
    "",
    "This report shows what you did, not a grade. It contains no code and no conversation.",
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "phycode-escape-from-earth-report.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function EscapeFromEarth() {
  const { data, change, reset, ready } = useMission(MISSION);
  const [replay, setReplay] = useState<{ run: CaseResult; source: string } | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const stage = data.stage;
  const go = (n: number) => {
    change({ stage: n });
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  useEffect(() => track("first_mission_started", "escape"), []);
  useEffect(() => {
    top.current?.scrollIntoView({ block: "start" });
    // Only when the stage changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);
  const goals = [
    "Launch. Find the slowest speed that escapes.",
    "Why doesn't the rocket's mass matter?",
    "Find the escape speed to 0.1 km/s in as few launches as you can.",
    "Teach your search to Python: four worlds, fewest simulations.",
    "Watch your code close the gap.",
    "A new planet with air. Alone.",
  ];
  return (
    <LearnFrame title="Escape from Earth" compact path={[{ name: "Missions", href: "/practice" }]} goal={goals[stage - 1]}>
      <div ref={top} className="scroll-mt-6" />
      <nav aria-label="Mission stages" className="mb-6">
        <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-base">
          {STAGES.map((name, i) => {
            const n = i + 1;
            const open = n === 1 || data.done.includes(n - 1) || data.done.includes(n);
            return (
              <li key={name} className="flex items-center gap-1">
                {i > 0 && <span aria-hidden="true" className="text-muted">·</span>}
                <button
                  type="button"
                  disabled={!open}
                  onClick={() => go(n)}
                  aria-current={stage === n ? "step" : undefined}
                  className={`min-h-[44px] rounded px-2 ${stage === n ? "font-semibold text-link underline decoration-action decoration-2 underline-offset-8" : open ? "hover:text-link" : "text-muted/60"}`}
                >
                  {name}
                  {data.done.includes(n) && <span className="ml-1" aria-label="done">✓</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
      {!ready ? (
        <p className="text-xl text-muted">Loading your mission…</p>
      ) : (
        <Stage n={stage} title={STAGES[stage - 1]}>
          {stage === 1 && <Discover data={data} change={change} />}
          {stage === 2 && <Understand data={data} change={change} />}
          {stage === 3 && <DiscoverAlgorithm data={data} change={change} />}
          {stage === 4 && (
            <Implement
              data={data}
              change={change}
              onReplay={(run, source) => {
                setReplay({ run, source });
                change((d) => ({ stage: 5, done: addDone(d.done, 4) }));
              }}
            />
          )}
          {stage === 5 && <Visualise replay={replay} data={data} change={change} />}
          {stage === 6 && <Transfer data={data} change={change} />}
        </Stage>
      )}
      <footer className="mt-16 flex flex-wrap items-center gap-6 border-t border-line/40 pt-6 text-lg">
        <Link href="/learn/gravitation/inverse-square" className={TEXT_LINK}>
          The chapter: the inverse square law
        </Link>
        <Link href="/experiment/gravity" className={TEXT_LINK}>
          The experiment: gravity and distance
        </Link>
        <ReportProblem className="text-muted underline" />
        <button type="button" className="ml-auto text-muted underline" onClick={() => confirm("Start the mission again? Your launches, code and results in this browser are removed.") && reset()}>
          Start the mission again
        </button>
      </footer>
    </LearnFrame>
  );
}
