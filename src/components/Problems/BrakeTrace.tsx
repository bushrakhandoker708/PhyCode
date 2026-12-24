import React, { useEffect, useMemo, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import { runMission } from "@/mission/run";
import { player, type Moment } from "@/labs/whatif";
import { REACTION } from "@/labs/brake";
import { demoDid } from "@/problems/demo";

/**
 * The execution microscope for the braking problem: the student's own latest_brake(v, D, a) runs again in the browser worker
 * with a line trace, on the failed test. Every line, variable and number shown here comes from that trace.
 * The function runs once, before the car moves, and returns a waiting time: the link to a moment of the drive is chosen
 * (the returned value is the moment the driver decides), and the page says so.
 */
interface State {
  line: number;
  vars: Record<string, number | string>;
}
type Traced = { states: State[]; result?: number; error?: string; cut?: boolean };

const BUTTON = `${secondaryAction} !min-h-[44px] !px-3`;
const fmt = (x: unknown) => (typeof x === "number" ? (Number.isInteger(x) ? String(x) : x.toFixed(3)) : String(x));

const BrakeTrace: React.FC<{ source: string; args: [number, number, number]; fn?: string }> = ({ source, args, fn = "latest_brake" }) => {
  const [run, setRun] = useState<Traced | null>(null);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [moment, setMoment] = useState<Moment | null>(null);
  const [v, D, a] = args;
  const key = JSON.stringify(args);

  useEffect(() => {
    let live = true;
    setRun(null);
    setAt(0);
    runMission<{ results?: { states?: State[]; result?: number; error?: string; cut?: boolean }[]; error?: string }>(source, fn, [{ args: JSON.parse(key), trace: true }]).then((r) => {
      if (!live) return;
      const first = r.results?.[0];
      setRun(first ? { states: first.states ?? [], result: typeof first.result === "number" ? first.result : undefined, error: first.error, cut: first.cut } : { states: [], error: r.error ?? "The run could not be traced." });
    });
    return () => {
      live = false;
    };
  }, [source, fn, key]);

  useEffect(() => player.subscribe(setMoment), []);

  const states = run?.states ?? [];
  const last = Math.max(0, states.length - 1);
  useEffect(() => {
    if (!playing) return;
    if (at >= last) return setPlaying(false);
    const timer = setTimeout(() => setAt((i) => Math.min(last, i + 1)), 900 / speed);
    return () => clearTimeout(timer);
  }, [playing, at, last, speed]);

  const state = states[Math.min(at, last)];
  const before = states[Math.min(at, last) - 1];
  const lines = source.replace(/\r/g, "").split("\n");
  const changed = useMemo(
    () => (state ? Object.keys(state.vars).filter((k) => !before || before.vars[k] !== state.vars[k]) : []),
    [state, before],
  );
  const stopping = (v * v) / (2 * a);
  const reaction = v * REACTION;
  const own = moment?.shown === "code";
  // The phase of the drive in the 3D player, only for the student's own run.
  const decide = run?.result;
  const phase = own && moment && decide !== undefined ? (moment.time < decide ? "waiting" : moment.time < decide + REACTION ? "reacting" : "braking") : null;
  const seekDecision = () => decide !== undefined && player.seek(Math.max(0, decide));

  if (!run) return <p className="text-lg" data-testid="trace-loading">Running your code again with a line trace…</p>;
  if (run.error && !states.length) return <p className="text-lg" data-testid="trace-error">Your code could not be traced: {run.error}</p>;

  return (
    <section className="space-y-4" aria-label="Your code, line by line" data-testid="brake-trace">
      <h3 className="text-2xl">Inside your code, line by line</h3>
      <p className="text-lg">
        Your function ran on the failed test, v = {v} m/s, D = {D} m, a = {a} m/s². Step through what it did.
      </p>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(14rem,1fr)]">
        <pre className="overflow-x-auto rounded bg-paper p-3 font-mono text-base leading-7" data-testid="trace-code">
          {lines.map((text, i) => (
            <div key={i} className={`flex gap-3 rounded px-2 ${state?.line === i + 1 ? "bg-action text-onAction" : ""}`} aria-current={state?.line === i + 1 ? "step" : undefined}>
              <span className="w-5 shrink-0 select-none text-right opacity-60">{i + 1}</span>
              <span className="whitespace-pre">{text || " "}</span>
            </div>
          ))}
        </pre>
        <div className="space-y-3">
          <dl className="space-y-1 font-mono text-lg" data-testid="trace-vars">
            {Object.entries(state?.vars ?? {}).map(([name, value]) => (
              <div key={name} className={`flex justify-between gap-4 rounded px-1 ${changed.includes(name) ? "bg-elevated" : ""}`}>
                <dt>{name}</dt>
                <dd>{fmt(value)}</dd>
              </div>
            ))}
          </dl>
          <div className="space-y-1 text-base" data-testid="trace-maths">
            <p>Braking distance v²/(2a) = {v}²/(2·{a}) = {stopping.toFixed(2)} m</p>
            <p>Distance during the {REACTION} s reaction: v·{REACTION} = {reaction.toFixed(2)} m</p>
            {decide !== undefined && <p className="font-semibold">Your function returned {fmt(decide)} s.</p>}
          </div>
        </div>
      </div>
      <p className="text-base text-muted">Step {Math.min(at, last) + 1} of {states.length}, before line {state?.line ?? "–"} runs.{run.cut ? " The trace was cut short." : ""}</p>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Trace controls">
        <button type="button" className={BUTTON} onClick={() => setAt(0)} disabled={at === 0}>⏮ Start</button>
        <button type="button" className={BUTTON} onClick={() => { setPlaying(false); setAt((i) => Math.max(0, i - 1)); }} disabled={at === 0} data-testid="trace-back">◀ Step back</button>
        <button type="button" className={`${BUTTON} !bg-action !text-onAction`} onClick={() => { demoDid("inspect"); if (at >= last) { setAt(0); setPlaying(true); } else setPlaying(!playing); }} data-testid="trace-play">{playing ? "Pause" : at >= last ? "Play again" : "Play"}</button>
        <button type="button" className={BUTTON} onClick={() => { setPlaying(false); setAt((i) => Math.min(last, i + 1)); demoDid("inspect"); }} disabled={at >= last} data-testid="trace-step">Step forward ▶</button>
        <label className="flex items-center gap-2">
          <span className="text-muted">Speed</span>
          <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="min-h-[44px] rounded bg-surface px-2" aria-label="Trace speed">
            <option value={0.5}>Slow motion</option>
            <option value={1}>Normal</option>
            <option value={3}>Fast</option>
          </select>
        </label>
      </div>
      <input type="range" min={0} max={last} value={Math.min(at, last)} onChange={(e) => { setPlaying(false); setAt(Number(e.target.value)); }} className="w-full" aria-label="Trace step" />
      <div className="rounded bg-elevated/80 p-4 text-lg" data-testid="trace-link" aria-live="polite">
        {decide === undefined ? (
          <p>Your function returned no number, so there is no decision moment to show in the replay.</p>
        ) : own ? (
          <>
            <p>
              Replay at {moment!.time.toFixed(2)} s:{" "}
              {phase === "waiting"
                ? `the car drives on, because your function said to wait ${fmt(decide)} s.`
                : phase === "reacting"
                  ? `the driver has decided (your returned ${fmt(decide)} s) and is reacting for ${REACTION} s.`
                  : "the brakes are on: v²/(2a) decides how far the car still travels."}
            </p>
            <button type="button" className={`${BUTTON} mt-2`} onClick={seekDecision} data-testid="trace-seek">Show the moment your returned value decides in the 3D replay</button>
          </>
        ) : (
          <p>Open the replay of your own run to see your returned {fmt(decide)} s as the moment the driver decides.</p>
        )}
        <p className="mt-2 text-sm text-muted">
          Your function runs once, before the car moves, and returns a waiting time. The car and the code have different clocks: linking the returned value to the moment the driver decides is our choice of picture, not something measured.
        </p>
      </div>
    </section>
  );
};

export default BrakeTrace;
