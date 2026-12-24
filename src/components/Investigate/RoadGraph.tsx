import React, { useEffect, useId, useRef, useState } from "react";
import { brakeRun, REACTION } from "@/labs/brake";
import { braking, type Road } from "@/investigate/stop";

export const COLOURS = { wait: "#9cc9e4", react: "#f2c84b", brake: "#ef8468" };
const m = (x: number) => `${Number(x.toFixed(1))} m`;

/**
 * The speed of the car over time, and below it the same drive on the road. A stretch has one colour in both,
 * because the area in the graph is the length on the road. What lies beyond the wall is hatched.
 */
const RoadGraph: React.FC<{ road: Road; wait: number; time?: number | null; span: number; top: number; far: number; high?: number; testId?: string; flag?: { at: number; set: (metres: number) => void } }> = ({ road, wait, time = null, span, top, far, high = 130, testId = "road-graph", flag }) => {
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(520);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setW(Math.max(240, e.contentRect.width)));
    if (box.current) watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  const id = useId().replace(/:/g, "");
  const { v, D, a } = road;
  const run = brakeRun({ ...road, wait });
  const [L, R, TOP] = [34, 8, 20];
  const x = (t: number) => L + (t / span) * (W - L - R);
  const y = (u: number) => TOP + (1 - u / top) * high;
  const on = (s: number) => L + (s / far) * (W - L - R);
  const bite = wait + REACTION;
  const stop = bite + v / a;
  const [s1, s2, s3] = [v * wait, v * bite, v * bite + braking(road)];
  const base = TOP + high;
  const ROAD_Y = base + 38;
  const H = ROAD_Y + 44;
  const parts = [
    { key: "wait", name: "waiting", shape: `M${x(0)} ${y(v)}H${x(wait)}V${base}H${x(0)}Z`, from: 0, to: s1, cx: x(wait / 2), cy: y(v / 2) },
    { key: "react", name: "reacting", shape: `M${x(wait)} ${y(v)}H${x(bite)}V${base}H${x(wait)}Z`, from: s1, to: s2, cx: x(wait + REACTION / 2), cy: y(v / 2) },
    { key: "brake", name: "braking", shape: `M${x(bite)} ${y(v)}L${x(stop)} ${base}H${x(bite)}Z`, from: s2, to: s3, cx: x(bite + v / a / 3.2), cy: y(v / 4) + 2 },
  ] as const;
  const wall = run.touch?.t;
  const now = time === null ? null : run.at(Math.min(time, run.touch?.t ?? stop));
  return (
    <div ref={box} className="relative min-w-0" data-testid={testId}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block" role="img" aria-label={`Speed over time. Waiting ${m(s1)}, reacting ${m(s2 - s1)}, braking ${m(s3 - s2)}: together ${m(s3)} of a road of ${m(D)}.`}>
        <defs><pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" x2="0" y1="0" y2="8" stroke="#04060a" strokeWidth="4" /></pattern></defs>
        <text x={L - 4} y={y(v) + 5} textAnchor="end" fontSize="16" fill="#ADA783">{v}</text>
        <text x={L} y="13" fontSize="16" fill="#ADA783">m/s</text>
        {parts.map((p) => <path key={p.key} d={p.shape} fill={COLOURS[p.key]} fillOpacity="0.55" stroke={COLOURS[p.key]} strokeWidth="2" />)}
        {wall !== undefined && (
          <g>
            <path d={`M${x(wall)} ${wall < bite ? y(v) : y(Math.max(0, v - a * (wall - bite)))}${wall < bite ? `H${x(bite)}` : ""}L${x(stop)} ${base}H${x(wall)}Z`} fill={`url(#${id})`} fillOpacity="0.75" />
            <line x1={x(wall)} x2={x(wall)} y1={TOP - 4} y2={base} stroke="#ede6cf" strokeWidth="3" />
            <text x={x(wall) + 6} y={TOP + 8} fontSize="16" fontWeight="600" fill="#ede6cf">wall</text>
          </g>
        )}
        {parts.map((p) => p.to - p.from > 0.5 && (p.key !== "brake" || x(stop) - x(bite) > 60) && x(p.key === "wait" ? wait : p.key === "react" ? REACTION : 9) - L > 30 && <text key={p.key} x={p.cx} y={p.cy + 6} textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff" stroke="#04060a" strokeWidth="3" paintOrder="stroke">{m(p.to - p.from)}</text>)}
        <line x1={L} x2={W - R} y1={base} y2={base} stroke="#ADA783" />
        {Array.from({ length: Math.floor(span) + 1 }, (_, i) => <text key={i} x={x(i)} y={base + 18} textAnchor={x(i) > W - 24 ? "end" : "middle"} fontSize="16" fill="#ADA783">{i}{i === Math.floor(span) ? " s" : ""}</text>)}
        {now && time !== null && <><line x1={x(Math.min(time, stop))} x2={x(Math.min(time, stop))} y1={TOP} y2={base} stroke="#fff" strokeDasharray="4 4" /><circle cx={x(now.t)} cy={y(now.vx)} r="5" fill="#fff" /></>}
        {parts.map((p) => <rect key={p.key} x={on(p.from)} y={ROAD_Y} width={Math.max(0, on(p.to) - on(p.from))} height="14" fill={COLOURS[p.key]} />)}
        {s3 > D && <rect x={on(D)} y={ROAD_Y} width={on(s3) - on(D)} height="14" fill={`url(#${id})`} fillOpacity="0.75" />}
        <rect x={on(D)} y={ROAD_Y - 8} width="5" height="30" fill="#ede6cf" />
        <text x={on(D)} y={ROAD_Y + 38} textAnchor="middle" fontSize="16" fill="#ede6cf">{m(D)}</text>
        {now && <path d={`M${on(now.x)} ${ROAD_Y - 2}l-7 -9h14z`} fill="#fff" />}
        <text x={L} y={ROAD_Y + 38} fontSize="16" fill="#ADA783">needs {m(s3)}</text>
      </svg>
      {flag && <input type="range" min={0} max={D} step={1} value={flag.at} onChange={(e) => flag.set(Number(e.target.value))} className="flag-range absolute" style={{ left: on(0) - 13, width: on(D) - on(0) + 26, top: ROAD_Y - 15 }} aria-label="Decision flag on the road" aria-valuetext={`Decide at ${flag.at} metres`} data-testid="stop-flag" />}
      <p className="flex flex-wrap gap-x-4 text-base text-muted" aria-hidden="true">{parts.map((p) => <span key={p.key} className="flex items-center gap-1.5"><i className="h-3 w-3" style={{ background: COLOURS[p.key] }} />{p.name}</span>)}</p>
    </div>
  );
};
export default RoadGraph;
