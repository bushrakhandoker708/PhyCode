import React, { useEffect, useMemo, useRef, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import type { Code } from "@/investigate/askCode";
import type { BrakeRun } from "@/labs/brake";
import type { Clock } from "@/labs/clock";
import { PUSH } from "@/labs/push";
import { PHASES, type Pair, type Phase, type World } from "@/labs/universe";

/**
 * The Parallel Universe Debugger: what the code decided or predicted, and the verified physics, on one clock.
 * Nothing here is drawn from a story. The strips, the numbers and every marked moment come from the two runs.
 */
const COLOURS: Record<Phase, string> = { rolls: "#9cc9e4", reacts: "#f2c84b", brakes: "#ef8468", pushes: "#ef8468", stands: "#8d8a78", hit: "#d9684a" };
const HIGH = 46;

const Strip: React.FC<{ world: World; pair: Pair; width: number; x: (t: number) => number; top: number; now: number }> = ({ world, pair, width, x, top, now }) => {
  const parts = useMemo(() => {
    const list: { phase: Phase; points: [number, number][] }[] = [];
    const steps = 240;
    for (let i = 0; i <= steps; i++) {
      const t = pair.from + ((pair.length - pair.from) * i) / steps;
      const phase = world.phase(t);
      const point: [number, number] = [t, world.run.at(t).vx];
      const last = list[list.length - 1];
      if (last?.phase === phase) last.points.push(point);
      else (last?.points.push(point), list.push({ phase, points: [point] }));
    }
    return list;
  }, [world, pair]);
  return (
    <svg width={width} height={HIGH + 4} className="block" aria-hidden="true">
      <line x1="0" x2={width} y1={HIGH + 2} y2={HIGH + 2} stroke="#ADA783" />
      {parts.map(({ phase, points }, i) => {
        const still = phase === "stands" || phase === "hit";
        const [a, b] = [points[0][0], points[points.length - 1][0]];
        return still ? <rect key={i} x={x(a)} y={HIGH - 6} width={Math.max(0, x(b) - x(a))} height="8" fill={COLOURS[phase]} fillOpacity={phase === "hit" ? 0.9 : 0.6} />
          : <path key={i} d={`M${x(a)} ${HIGH + 2}${points.map(([t, v]) => `L${x(t)} ${HIGH + 2 - (v / top) * (HIGH - 2)}`).join("")}L${x(b)} ${HIGH + 2}Z`} fill={COLOURS[phase]} fillOpacity="0.6" stroke={COLOURS[phase]} strokeWidth="1.5" />;
      })}
      {pair.moments[0] && <line x1={Math.min(width - 1, x(pair.moments[0].t))} x2={Math.min(width - 1, x(pair.moments[0].t))} y1="0" y2={HIGH + 4} stroke="#f2c84b" strokeWidth="2" strokeDasharray="5 4" />}
      <line x1={Math.min(width - 1, x(now))} x2={Math.min(width - 1, x(now))} y1="0" y2={HIGH + 4} stroke="#fff" strokeWidth="2" />
    </svg>
  );
};
interface Row {
  name: string;
  unit: string;
  of: (w: World, t: number) => number;
  places: number;
}
const ROWS: Record<Pair["kind"], Row[]> = {
  brake: [
    { name: "Speed", unit: "km/h", places: 1, of: (w, t) => w.run.at(t).vx * 3.6 },
    { name: "To the wall", unit: "m", places: 1, of: (w, t) => Math.max(0, (w.run as BrakeRun).barrier - w.run.at(t).x) },
  ],
  energy: [
    { name: "Speed", unit: "m/s", places: 1, of: (w, t) => w.run.at(t).vx },
    { name: "Pushed", unit: "m", places: 2, of: (w, t) => Math.max(0, w.run.at(t).x) },
    { name: "Energy left", unit: "kJ", places: 1, of: (w, t) => Math.max(0, w.run.result - PUSH * Math.max(0, w.run.at(t).x)) / 1000 },
  ],
};

const Universes: React.FC<{ pair: Pair; clock: Clock; names: [string, string]; code?: Code; /** Where the clock begins, in seconds. */ start?: number; /** Called before the clock is used, so that the page can put this pair back into its picture. */ ready?: () => void; children?: React.ReactNode }> = ({ pair, clock, names, code, start, ready, children }) => {
  const [time, setTime] = useState(clock.time);
  const [playing, setPlaying] = useState(clock.playing);
  const [open, setOpen] = useState<number | null>(null);
  const [width, setWidth] = useState(520);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tell = (c: Clock) => (setTime(c.time), setPlaying(c.playing));
    tell(clock);
    return clock.listen(tell);
  }, [clock]);
  useEffect(() => {
    if (start !== undefined) clock.seek(start);
  }, [clock, start]);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(Math.max(200, e.contentRect.width)));
    if (box.current) watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  useEffect(() => setOpen(null), [pair]);
  const { mine, right, moments, from, length } = pair;
  const x = (t: number) => ((Math.min(length, Math.max(from, t)) - from) / (length - from)) * width;
  const top = Math.max(mine.run.at(from).vx, right.run.at(from).vx, 0.1);
  const now = Math.max(from, Math.min(length, time));
  const chosen = open === null ? null : moments[open];
  const kinds = useMemo(() => (Object.keys(PHASES) as Phase[]).filter((k) => [mine, right].some((w) => Array.from({ length: 160 }, (_, i) => w.phase(from + ((length - from) * i) / 159)).includes(k))), [mine, right, from, length]);
  const go = (i: number) => {
    setOpen(i);
    ready?.();
    clock.seek(moments[i].t);
  };
  if (!moments.length) return <p className="text-lg" role="status" data-testid="universe-same">No divergence. Both worlds do the same at every moment.</p>;
  return (
    <section className="space-y-3" aria-label="Parallel universe debugger" data-testid="universes">
      <h3 className="text-2xl">Two universes, one clock</h3>
      <div className="flex items-center gap-3">
        <button type="button" className={`${secondaryAction} !min-h-[44px] shrink-0 !px-4`} onClick={() => {
          if (playing) return clock.pause();
          ready?.();
          clock.play(time >= length - 1e-6 ? from : Math.max(from, time));
        }} data-testid="universe-play">{playing ? "Pause" : "Play both"}</button>
        <output className="font-mono text-lg" data-testid="universe-time">{now.toFixed(2)} s</output>
      </div>
      <div ref={box} data-testid="universe-strips">
        <p className="text-base"><strong className="text-link">{names[0]}</strong> <span className="text-muted">{PHASES[mine.phase(now)]}</span></p>
        <Strip world={mine} pair={pair} width={width} x={x} top={top} now={now} />
        <p className="mt-2 text-base"><strong className="text-[#a9c96e]">{names[1]}</strong> <span className="text-muted">{PHASES[right.phase(now)]}</span></p>
        <Strip world={right} pair={pair} width={width} x={x} top={top} now={now} />
      </div>
      <input type="range" min={from} max={length} step={0.005} value={now} onChange={(e) => (setOpen(null), ready?.(), clock.seek(Number(e.target.value)))} className="mc-range !mt-1 min-h-[32px] w-full" style={{ ["--fill" as string]: `${((now - from) / (length - from)) * 100}%` }} aria-label="Time in both universes" aria-valuetext={`${now.toFixed(2)} seconds. ${names[0]}: ${PHASES[mine.phase(now)]}. ${names[1]}: ${PHASES[right.phase(now)]}.`} data-testid="universe-scrub" />
      <p className="flex flex-wrap gap-x-4 text-base text-muted" aria-hidden="true">{kinds.map((k) => <span key={k} className="flex items-center gap-1.5"><i className="h-3 w-3" style={{ background: COLOURS[k] }} />{PHASES[k]}</span>)}<span>Height: speed</span></p>
      <div className="flex flex-col gap-2" role="group" aria-label="Where they differ">
        {moments.map((m, i) => (
          <button key={m.what} type="button" aria-pressed={open === i} onClick={() => go(i)} className={`min-h-[44px] rounded border px-3 py-1.5 text-left text-lg leading-snug ${open === i ? "border-link text-link" : i ? "border-line" : "border-[#8D824F]"} hover:border-link`} data-testid={`universe-moment-${m.what}`}>
            <span className="font-mono">{m.t.toFixed(2)} s</span> {i === 0 && <strong className="text-link">First divergence. </strong>}{m.name}
          </button>
        ))}
      </div>
      {chosen && (
        <div className="space-y-3 border-l-4 border-link pl-4" role="status" data-testid="universe-detail">
          <p className="text-lg leading-snug">{chosen.text}</p>
          <dl className="grid grid-cols-2 gap-x-4 text-lg leading-snug"><div><dt className="text-base text-muted">{names[0]}</dt><dd>{chosen.mine}</dd></div><div><dt className="text-base text-muted">{names[1]}</dt><dd>{chosen.right}</dd></div></dl>
          {code?.line && (
            <>
              <pre className="overflow-x-auto rounded bg-[#17170f] py-2 font-mono text-base leading-7" data-testid="universe-code">
                {code.text.trimEnd().split("\n").map((l, i) => <span key={i} aria-current={code.line === i + 1 ? "true" : undefined} className={`block border-l-4 px-3 ${code.line === i + 1 ? "border-action bg-action/25" : "border-transparent text-muted"}`}>{code.line === i + 1 && code.to ? <>{l.slice(0, code.from)}<mark className="rounded bg-link px-0.5 text-[#17170f]">{l.slice(code.from, code.to)}</mark>{l.slice(code.to)}</> : l || " "}</span>)}
              </pre>
              <p className="text-base text-muted">{code.to ? `The marked expression computes the answer. Here it gave ${code.gave}.` : `Line ${code.line} ran last here and gave ${code.gave}. The mistake may be on a line before it.`}</p>
            </>
          )}
        </div>
      )}
      <table className="w-full text-left text-lg" data-testid="universe-numbers">
        <caption className="sr-only">Both universes at {now.toFixed(2)} seconds</caption>
        <thead><tr className="text-base text-muted"><th scope="col" className="font-normal">At {now.toFixed(2)} s</th><th scope="col" className="pl-2 text-right font-normal">{names[0]}</th><th scope="col" className="pl-2 text-right font-normal">{names[1]}</th><th scope="col" className="pl-2 text-right font-normal">Difference</th></tr></thead>
        <tbody>{ROWS[pair.kind].map((r) => {
          const [a, b] = [r.of(mine, now), r.of(right, now)].map((v) => Number(v.toFixed(r.places)));
          return <tr key={r.name} className="border-t border-line"><th scope="row" className="py-1 font-normal">{r.name}, {r.unit}</th><td className="py-1 text-right font-mono">{a.toFixed(r.places)}</td><td className="py-1 text-right font-mono">{b.toFixed(r.places)}</td><td className={`py-1 text-right font-mono ${a === b ? "text-muted" : "text-[#ff9b80]"}`}>{a === b ? "0" : `${a > b ? "+" : "−"}${Math.abs(a - b).toFixed(r.places)}`}</td></tr>;
        })}</tbody>
      </table>
      {children}
    </section>
  );
};
export default Universes;
