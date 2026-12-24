import React, { useMemo, useState } from "react";
import type { Run } from "@/labs/physics";

const [W, H, L, B] = [600, 220, 56, 30];
const KINDS = [
  { name: "Speed", unit: "m/s", of: (r: Run, t: number) => r.at(t).vx },
  { name: "Distance", unit: "m", of: (r: Run, t: number) => r.at(t).x },
  { name: "Acceleration", unit: "m/s²", of: (r: Run, t: number) => r.at(t).a },
];
/** Speed, distance or acceleration against time, from the same run as the picture. The right answer is the dashed gold line. */
const Curves: React.FC<{ run: Run; other: Run | null; time: number; /** The run is only calculated until here. */ until: number }> = ({ run, other, time, until }) => {
  const [kind, setKind] = useState(0);
  const { of, unit } = KINDS[kind];
  const far = Math.max(until, other?.length ?? 0) * 1.02;
  const { mine, theirs, low, high } = useMemo(() => {
    const trace = (r: Run, end: number) => Array.from({ length: 241 }, (_, i) => [(end * i) / 240, of(r, (end * i) / 240 - (i === 240 ? 1e-6 : 0))] as const);
    const [mine, theirs] = [trace(run, until), other ? trace(other, other.length) : []];
    const all = [...mine, ...theirs].map(([, y]) => y);
    return { mine, theirs, low: Math.min(0, ...all), high: Math.max(0.001, ...all) };
  }, [run, other, until, of]);
  const x = (t: number) => L + (t / far) * (W - L - 10);
  const y = (v: number) => 12 + ((high - v) / (high - low || 1)) * (H - B - 18);
  const line = (points: readonly (readonly [number, number])[]) => points.map(([t, v]) => `${x(t).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Graph">
        {KINDS.map((k, i) => (
          <button key={k.name} type="button" aria-pressed={i === kind} onClick={() => setKind(i)} className="min-h-[44px] rounded px-3 aria-pressed:bg-elevated aria-pressed:text-link">{k.name}</button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full text-[14px] max-sm:text-[20px]" role="img" aria-label={`${KINDS[kind].name} against time`}>
        <g className="fill-muted">
          <text x={L - 8} y={y(high) + 5} textAnchor="end">{Number(high.toFixed(1))}</text>
          {low < 0 && <text x={L - 8} y={y(low) + 5} textAnchor="end">{Number(low.toFixed(1))}</text>}
          <text x={L - 8} y={y(0) + 5} textAnchor="end">0</text>
          <text x={W - 10} y={H - 4} textAnchor="end">{far.toFixed(1)} s</text>
          <text x={L + 6} y={H - 4}>{unit} against time</text>
        </g>
        <line x1={L} x2={W - 10} y1={y(0)} y2={y(0)} className="stroke-line" />
        {theirs.length > 0 && <polyline points={line(theirs)} fill="none" stroke="#E2B943" strokeWidth="2.5" strokeDasharray="7 5" />}
        <polyline points={line(mine)} fill="none" className="stroke-ink" strokeWidth="2.5" />
        {time <= far && <line x1={x(time)} x2={x(time)} y1="8" y2={H - B} className="stroke-muted" strokeWidth="1.5" />}
      </svg>
      {other && <p className="text-sm text-muted">Full line: your code. Dashed gold line: the right answer.</p>}
    </div>
  );
};
export default Curves;
