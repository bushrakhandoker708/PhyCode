import { useEffect, useMemo, useState } from "react";
import Universes from "@/components/Labs/Universes";
import { askLine, type Code } from "@/investigate/askCode";
import { brakeRun, REACTION, type BrakeRun } from "@/labs/brake";
import { Clock } from "@/labs/clock";
import { brakePair } from "@/labs/universe";
import { useTime } from "./useTime";

/**
 * Counterfactual replay for the braking problem: the learner's own run beside other choices, all computed with the same
 * model the checker uses (steady speed, 0.7 s reaction, steady braking), on one shared timeline.
 * It is a numerical simulation drawn in 2D, not the 3D film; nothing here is decorative except the colours.
 */
interface Lane {
  id: string;
  name: string;
  change: string;
  run: BrakeRun;
  mine?: boolean;
  right?: boolean;
}

const kmh = (ms: number) => `${(ms * 3.6).toFixed(1)} km/h`;
const metres = (x: number) => `${Math.round(x * 10) / 10} m`;
const sec = (t: number) => `${t.toFixed(2)} s`;
const outcome = (r: BrakeRun) => (r.touch ? `Hits the barrier at ${kmh(r.touch.v)}` : -r.over < 0.05 ? "Stops exactly at the barrier" : `Stops ${metres(-r.over)} before the barrier`);

export default function Counterfactual({ v, D, a, got, want, start, source }: { v: number; D: number; a: number; got: number; want: number; /** Where the clock begins, in seconds: Phi's "rewind" opens it at the last safe decision. */ start?: number; /** The program of this run, so that its line can be marked. */ source?: string }) {
  const lanes = useMemo<Lane[]>(() => {
    const list: Lane[] = [{ id: "mine", name: "Your code", change: `decides at ${sec(got)}`, run: brakeRun({ v, D, a, wait: got }), mine: true }];
    if (got - 0.5 >= 0) list.push({ id: "earlier", name: "Decide 0.5 s earlier", change: `decides at ${sec(got - 0.5)}`, run: brakeRun({ v, D, a, wait: got - 0.5 }) });
    if (D * 2 <= 1000) list.push({ id: "room", name: "Twice the room", change: `barrier at ${metres(D * 2)}`, run: brakeRun({ v, D: D * 2, a, wait: got }) });
    list.push({ id: "slower", name: "20% slower", change: `${kmh(v * 0.8)} instead of ${kmh(v)}`, run: brakeRun({ v: v * 0.8, D, a, wait: got }) });
    if (a * 1.5 <= 12) list.push({ id: "grip", name: "A grippier road", change: `brakes at ${(a * 1.5).toFixed(1)} m/s² instead of ${a}`, run: brakeRun({ v, D, a: a * 1.5, wait: got }) });
    if (want >= 0) list.push({ id: "right", name: "The correct algorithm", change: `decides at ${sec(want)}`, run: brakeRun({ v, D, a, wait: want }), right: true });
    return list;
  }, [v, D, a, got, want]);

  const end = Math.max(...lanes.map((l) => l.run.length));
  const far = Math.max(D * 1.08, ...lanes.map((l) => Math.min(l.run.stop, l.run.barrier) + 2), ...lanes.map((l) => l.run.barrier + 2));
  const pair = useMemo(() => (got >= 0 ? brakePair({ v, D, a }, got, want) : null), [v, D, a, got, want]);
  const [clock] = useState(() => new Clock());
  const t = useTime(clock);
  const [playing, setPlaying] = useState(false);
  const [code, setCode] = useState<Code>();
  useEffect(() => clock.listen((c) => setPlaying(c.playing)), [clock]);
  useEffect(() => {
    clock.set(end);
    clock.seek(start ?? 0);
    return () => clock.stop();
  }, [clock, end, start]);
  useEffect(() => {
    if (!source || !pair) return;
    let live = true;
    void askLine("latest-brake", source, "latest_brake", [v, D, a], got, sec(got)).then((c) => live && setCode(c));
    return () => void (live = false);
  }, [source, pair, v, D, a, got]);

  const mine = lanes[0].run;
  const events: [number, string][] = [
    [0, "Simulation begins"],
    ...(want >= 0 ? ([[want, "Last safe decision (the correct answer)"]] as [number, string][]) : []),
    [got, "Your code's decision"],
    [mine.bite, `Braking begins, ${REACTION} s later`],
    mine.touch ? [mine.touch.t, `Your car hits the barrier at ${kmh(mine.touch.v)}`] : [mine.bite + v / a, "Your car stops"],
  ];
  events.sort((x, y) => x[0] - y[0]);
  const here = mine.at(t);
  const phase = t < got ? "driving: your code has not decided yet" : t < mine.bite ? "decided; the driver is reacting" : mine.touch && t >= mine.touch.t ? "hit the barrier" : here.vx > 0 ? "braking" : "stopped";
  const W = 640;
  const X = (x: number) => 20 + (x / far) * (W - 40);

  return (
    <div className="space-y-3 rounded border border-white/15 p-3" data-testid="counterfactual">
      <p className="text-sm font-semibold uppercase tracking-wider text-link">Counterfactual replay · the same model as the checker</p>
      {pair && pair.moments.length > 0 && <Universes pair={pair} clock={clock} names={["Your code", "The reference"]} code={code} />}
      <p className="text-lg">What would have happened with a different decision? Every lane below runs on the same clock. Drag the time or press play.</p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="min-h-[44px] rounded border border-action px-4 font-semibold"
          onClick={() => {
            if (playing) clock.pause();
            else clock.play(t >= end ? 0 : t);
          }}
          data-testid="counterfactual-play"
        >
          {playing ? "Pause" : "Play"}
        </button>
        <label className="flex flex-1 items-center gap-2 text-base">
          <span className="w-20 tabular-nums" data-testid="counterfactual-time">
            {sec(t)}
          </span>
          <input
            type="range"
            min={0}
            max={end}
            step={0.01}
            value={t}
            onChange={(e) => {
              clock.seek(Number(e.target.value));
            }}
            className="flex-1 accent-[#d8b04a]"
            aria-label="Time in the simulation"
            data-testid="counterfactual-scrub"
          />
        </label>
      </div>
      <div className="space-y-1" role="img" aria-label="Each choice as a car on its own lane, at the same moment">
        {lanes.map((l) => {
          const s = l.run.at(t);
          const crashed = l.run.touch && t >= l.run.touch.t;
          const colour = crashed ? "#c9573a" : l.mine ? "#f2c84b" : l.right ? "#9fd28a" : "#d9cfae";
          const bite = Math.min(Number(l.run.values.v) * l.run.bite, far);
          return (
            <div key={l.id} data-testid={`counterfactual-lane-${l.id}`}>
              <p className={`text-base ${l.mine ? "font-semibold text-link" : l.right ? "text-[#9fd28a]" : ""}`}>
                {l.name} <span className="text-muted">· {l.change}</span>
              </p>
              <svg viewBox={`0 0 ${W} 28`} className="w-full" aria-hidden="true">
                <line x1={X(0)} x2={X(far)} y1={22} y2={22} stroke="#e8dcb5" strokeOpacity={0.25} />
                <line x1={X(bite)} x2={X(bite)} y1={8} y2={28} stroke="#e8dcb5" strokeDasharray="2 3" strokeOpacity={0.6} />
                <rect x={X(l.run.barrier)} y={4} width={6} height={24} fill="#c9573a" />
                <rect x={X(s.x) - 26} y={10} width={26} height={12} rx={3} fill={colour} />
              </svg>
            </div>
          );
        })}
        <p className="text-sm text-muted">Red bar: the barrier. Dotted line: where the brakes start working.</p>
      </div>
      <ul className="grid gap-1 text-base sm:grid-cols-2" data-testid="counterfactual-outcomes">
        {lanes.map((l) => (
          <li key={l.id}>
            <strong>{l.name}:</strong> {outcome(l.run)}.
          </li>
        ))}
      </ul>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-link">Timeline of your run</p>
          <ol className="text-base">
            {events.map(([when, what]) => (
              <li key={what}>
                <button type="button" className={`min-h-[36px] text-left underline-offset-4 hover:underline ${Math.abs(when - t) < 0.03 ? "font-semibold text-link" : ""}`} onClick={() => clock.seek(Math.min(when, end))}>
                  <span className="tabular-nums">{sec(when)}</span> {what}
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div data-testid="counterfactual-variables">
          <p className="text-sm font-semibold uppercase tracking-wider text-link">Your car at {sec(t)}</p>
          <p className="text-base">
            <code>latest_brake({v}, {D}, {a})</code> returned <code>{got.toFixed(3)}</code>
          </p>
          <ul className="text-base">
            <li>Now: {phase}</li>
            <li>Speed: {kmh(here.vx)}</li>
            <li>Distance to the barrier: {metres(Math.max(0, D - here.x))}</li>
          </ul>
        </div>
      </div>
      <p className="text-base text-muted">The lanes are computed, not animated by hand: position from steady speed, the 0.7 s reaction and steady braking, the assumptions of this problem. What a real car does in a crash is not modelled here.</p>
    </div>
  );
}
