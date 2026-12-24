import React, { useEffect, useMemo, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import { PANEL } from "@/components/Learn/LearnFrame";
import { halvings, KIND_NAMES, PLANETS, scanCount, type CaseResult, type Finding, type State } from "@/mission/escape";
import EnergyGraph from "./EnergyGraph";
import FlightView from "@/components/Flight/FlightView";
import LaunchScene from "./LaunchScene";
import SearchLine, { round } from "./SearchLine";

/**
 * The flagship view: the same recorded run shown twice, as rockets in space and as a search over speeds,
 * with the line of code, the variables and the counts at every recorded step.
 */
const BUTTON = `${secondaryAction} !min-h-[46px] !px-4`;

const DualVisualiser: React.FC<{ source: string; run: CaseResult; answer: number; degrees?: number; findings?: Finding[] }> = ({ source, run, answer, degrees = 45, findings }) => {
  const planet = PLANETS[run.planet];
  const calls = useMemo(() => run.calls ?? [], [run.calls]);
  // Without a line trace, each simulation is one step.
  const states: State[] = useMemo(
    () => (run.states?.length ? run.states : calls.map((_, i) => ({ line: 0, vars: {}, calls: i + 1 }))),
    [run.states, calls],
  );
  const last = Math.max(0, states.length - 1);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(4);
  // Three ways to look at the same recorded step. Switching keeps the step, the playback and every view in place.
  const [mode, setMode] = useState<"cinematic" | "scientific" | "algorithmic">("algorithmic");
  const show = (m: typeof mode) => (mode === m ? "" : "hidden");
  useEffect(() => {
    setAt(0);
    setPlaying(false);
  }, [run]);
  useEffect(() => {
    if (!playing) return;
    if (at >= last) return setPlaying(false);
    const timer = setTimeout(() => setAt((i) => Math.min(last, i + 1)), 1000 / speed);
    return () => clearTimeout(timer);
  }, [playing, at, last, speed]);

  const state = states[Math.min(at, last)];
  const done = state ? state.calls : 0;
  const probes = calls.slice(0, done);
  const latest = probes[probes.length - 1];
  const num = (name: string) => (typeof state?.vars[name] === "number" ? (state.vars[name] as number) : undefined);
  const [from, to, epsilon] = run.args;
  const low = num("low");
  const high = num("high");
  const lines = source.replace(/\r/g, "").split("\n");
  const nextSim = states.findIndex((s, i) => i > at && s.calls > done);
  const scan = useMemo(() => scanCount(planet, from, to, epsilon), [planet, from, to, epsilon]);
  const ideal = halvings(from, to, epsilon);
  const finished = at >= last;
  const result = run.result;

  return (
    <section aria-label="Your run, replayed in space and as a search" className="space-y-6" data-testid="dual-visualiser">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="How to look at your run" data-testid="dual-modes">
        {([
          ["cinematic", "Cinematic", "the launch in space"],
          ["scientific", "Scientific", "graph, path and assumptions"],
          ["algorithmic", "Algorithmic", "your code and the search"],
        ] as const).map(([id, name, what]) => (
          <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => setMode(id)} className={`min-h-[44px] rounded-full border px-4 text-left ${mode === id ? "border-action bg-action text-onAction" : "border-line hover:border-action"}`}>
            <span className="font-semibold">{name}</span>
            <span className="ml-2 text-sm opacity-80 max-sm:hidden">{what}</span>
          </button>
        ))}
      </div>
      <p className="text-lg" data-testid="dual-now">
        Step {Math.min(at, last) + 1} of {states.length} · line {state?.line ?? "–"} · simulation {done}
        {latest ? ` · ${round(latest.v)} km/s ${latest.ok ? "escapes" : "does not escape"}` : ""}
        {low !== undefined && high !== undefined ? ` · gap ${round(low)} to ${round(high)}` : ""}
      </p>
      <div className="space-y-6">
        <figure className={`space-y-3 ${show("cinematic")}`}>
          <figcaption className="text-xl font-semibold">The physical world</figcaption>
          <div className="relative">
            <FlightView planet={planet} launch={latest ? { v: latest.v, degrees } : null} earlier={probes.slice(0, -1).map(({ v }) => ({ v, degrees }))} animate={!playing || speed <= 2} testId="dual-launch" />
            {!latest && (
              <p className="pointer-events-none absolute inset-x-0 top-1/3 mx-auto w-fit max-w-[90%] rounded bg-black/60 px-4 py-3 text-center text-lg text-[#efe4bf]" data-testid="dual-waiting">
                The rocket waits on the pad. Press <strong>Play</strong> below to watch your code&apos;s first simulation.
              </p>
            )}
          </div>
          <p className="text-muted">
            {latest ? `Simulation ${done}: a launch at ${round(latest.v)} km/s ${latest.ok ? "escapes" : "does not escape"}.` : "No simulation has run yet at this step."}
          </p>
        </figure>
        <figure className={`space-y-3 ${show("algorithmic")}`}>
          <figcaption className="text-xl font-semibold">The algorithm</figcaption>
          <SearchLine from={from} to={to} probes={probes} current={latest?.v ?? null} mid={num("mid")} low={low} high={high} answer={finished ? answer : null} testId="dual-search" />
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-lg sm:grid-cols-4" data-testid="dual-counts">
            <div>
              <dt className="text-muted">Simulations</dt>
              <dd className="text-3xl font-semibold">{done}</dd>
            </div>
            <div>
              <dt className="text-muted">Gap left</dt>
              <dd className="text-3xl font-semibold">{low !== undefined && high !== undefined ? round(high - low) : "–"}</dd>
            </div>
            <div>
              <dt className="text-muted">high − answer</dt>
              <dd className="text-3xl font-semibold">{high !== undefined && finished ? round(high - answer) : high !== undefined ? "hidden" : "–"}</dd>
            </div>
            <div>
              <dt className="text-muted">Step</dt>
              <dd className="text-3xl font-semibold">
                {Math.min(at, last) + 1}/{states.length}
              </dd>
            </div>
          </dl>
        </figure>
      </div>

      <div className={`grid gap-6 xl:grid-cols-2 ${show("scientific")}`}>
        {!planet.air && (
          <div>
            <h3 className="mb-2 text-xl font-semibold">The physics, as a graph</h3>
            <EnergyGraph planet={planet} probes={probes} testId="dual-graph" />
          </div>
        )}
        <div className="space-y-3">
          <h3 className="text-xl font-semibold">Every path so far</h3>
          <LaunchScene planet={planet} launch={latest ? { v: latest.v, degrees } : null} earlier={probes.slice(0, -1).map(({ v }) => ({ v, degrees }))} animate={false} testId="dual-paths" />
          <p className="text-base text-muted">Assumptions: one push at launch, then only {planet.name}&apos;s gravity. {planet.air ? "Air slows the rocket." : "No air."} No engine after launch, nothing else in space. Escape is decided by energy, not by leaving the picture.</p>
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <div className={PANEL} data-testid="dual-diagnosis" aria-live="polite">
          <h3 className="text-xl font-semibold">Phi reads this run</h3>
          {!findings ? (
            <p className="mt-2 text-muted">Run your code in step 4 to get a reading of your own run.</p>
          ) : !finished ? (
            <p className="mt-2 text-muted">Phi reads the run when the replay reaches the end, so you can watch it first.</p>
          ) : findings.length === 0 ? (
            <p className="mt-2">Every test right, within the halving budget. Nothing to fix in this run.</p>
          ) : (
            <div className="mt-2 space-y-2">
              <p className="text-sm text-muted">{KIND_NAMES[findings[0].kind]}</p>
              <p className="text-lg font-semibold">{findings[0].title}</p>
              <p>{findings[0].evidence}</p>
              <p className="text-link">{findings[0].question}</p>
              {findings.length > 1 && <p className="text-sm text-muted">And {findings.length - 1} more in step 4.</p>}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Replay controls">
        <button type="button" className={BUTTON} onClick={() => setAt(0)} disabled={at === 0}>
          ⏮ Start
        </button>
        <button type="button" className={BUTTON} onClick={() => setAt((i) => Math.max(0, i - 1))} disabled={at === 0}>
          ◀ Step back
        </button>
        <button type="button" className={`${BUTTON} !bg-action !text-onAction`} onClick={() => (finished ? (setAt(0), setPlaying(true)) : setPlaying(!playing))} data-testid="play">
          {playing ? "Pause" : finished ? "Play again" : "Play"}
        </button>
        <button type="button" className={BUTTON} onClick={() => setAt((i) => Math.min(last, i + 1))} disabled={finished} data-testid="step">
          Step forward ▶
        </button>
        <button type="button" className={BUTTON} onClick={() => nextSim >= 0 && setAt(nextSim)} disabled={nextSim < 0}>
          Next simulation
        </button>
        <button type="button" className={BUTTON} onClick={() => setAt(last)} disabled={finished}>
          End ⏭
        </button>
        <label className="flex items-center gap-2">
          <span className="text-muted">Speed</span>
          <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="min-h-[46px] rounded bg-surface px-3">
            {[1, 2, 4, 8, 16].map((s) => (
              <option key={s} value={s}>
                {s} steps a second
              </option>
            ))}
          </select>
        </label>
      </div>
      <input type="range" min={0} max={last} value={Math.min(at, last)} onChange={(e) => setAt(Number(e.target.value))} className="w-full" aria-label="Recorded step" />

      <div className={`grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(16rem,1fr)] ${show("algorithmic")}`}>
        <div className={PANEL}>
          <h3 className="mb-3 text-xl font-semibold">Your code, line by line</h3>
          <pre className="overflow-x-auto font-mono text-[15px] leading-7 sm:text-base" data-testid="dual-code">
            {lines.map((text, i) => (
              <div key={i} className={`flex gap-4 rounded px-2 ${state?.line === i + 1 ? "bg-action text-onAction" : ""}`} aria-current={state?.line === i + 1 ? "step" : undefined}>
                <span className="w-6 shrink-0 select-none text-right opacity-60">{i + 1}</span>
                <span className="whitespace-pre">{text || " "}</span>
              </div>
            ))}
          </pre>
          {!run.states?.length && <p className="mt-3 text-muted">This run has no line trace, so each step is one simulation.</p>}
          {run.cut && <p className="mt-3 text-muted">The trace stops after 4,000 steps. The counts below are still complete.</p>}
        </div>
        <div className={PANEL}>
          <h3 className="mb-3 text-xl font-semibold">Variables now</h3>
          <dl className="space-y-2 font-mono text-lg" data-testid="dual-vars">
            {Object.entries(state?.vars ?? {}).map(([name, value]) => (
              <div key={name} className="flex justify-between gap-4">
                <dt>{name}</dt>
                <dd>{typeof value === "number" ? round(value) : value}</dd>
              </div>
            ))}
            {!Object.keys(state?.vars ?? {}).length && <p className="font-sans text-muted">No number variables yet.</p>}
          </dl>
          {calls.length > 0 && (
            <div className="mt-5" data-testid="dual-iterations">
              <h4 className="mb-2 text-lg font-semibold">Each simulation your code asked for</h4>
              <div className="max-h-72 overflow-y-auto">
                <table className="w-full text-left font-mono text-sm">
                  <thead className="text-muted">
                    <tr><th className="pr-2 font-normal">#</th><th className="pr-2 font-normal">low</th><th className="pr-2 font-normal">high</th><th className="pr-2 font-normal">mid</th><th className="font-normal">result</th></tr>
                  </thead>
                  <tbody>
                    {calls.map((call, i) => {
                      const vars = run.states?.[call.state]?.vars ?? {};
                      const cell = (v: unknown) => (typeof v === "number" ? round(v) : "–");
                      const now = i === done - 1;
                      return (
                        <tr key={i} className={`cursor-pointer border-t border-line/30 ${now ? "bg-action text-onAction" : ""}`} aria-current={now ? "step" : undefined} onClick={() => { setPlaying(false); setAt(run.states?.length ? Math.max(0, states.findIndex((s) => s.calls > i)) : i); }}>
                          <td className="pr-2">{i + 1}</td>
                          <td className="pr-2">{cell(vars.low)}</td>
                          <td className="pr-2">{cell(vars.high)}</td>
                          <td className="pr-2">{round(call.v)}</td>
                          <td>{call.ok ? "escapes" : "falls back"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="mt-1 text-sm text-muted">Read from the recorded run. Click a row to jump there.</p>
            </div>
          )}
        </div>
      </div>

      <div className={`${PANEL} ${show("algorithmic")}`} data-testid="compare">
        <h3 className="text-xl font-semibold">How much work each way takes</h3>
        <p className="mt-1 text-muted">
          Same planet, same range from {from} to {to} km/s, same precision of {epsilon} km/s. Every simulation is one whole launch.
        </p>
        <div className="mt-5 space-y-4">
          {[
            ["Your code", calls.length],
            [`Halving, the least needed`, ideal],
            [`Testing every ${epsilon} km/s from ${from}`, scan.calls],
          ].map(([name, n]) => (
            <div key={name as string}>
              <div className="flex justify-between text-lg">
                <span>{name}</span>
                <span className="font-semibold">{(n as number).toLocaleString("en-GB")} simulations</span>
              </div>
              <div className="mt-1 h-4 rounded bg-paper">
                <div className="h-4 rounded bg-link" style={{ width: `${Math.max(1, (Math.log10((n as number) + 1) / Math.log10(scan.calls + 1)) * 100)}%` }} />
              </div>
            </div>
          ))}
          <p className="text-muted">The bars grow ten times for each step of length, so a short bar can still be a large number.</p>
          {result !== undefined && <p className="text-lg">Your code returned {round(result)} km/s. The slowest speed that escapes is {round(answer)} km/s.</p>}
        </div>
      </div>
    </section>
  );
};

export default DualVisualiser;
