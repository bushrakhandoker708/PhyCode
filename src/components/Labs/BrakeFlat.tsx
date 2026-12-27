import React from "react";
import type { BrakeRun } from "@/labs/brake";
import type { Run } from "@/labs/physics";

const [W, H] = [1000, 420];
/** The braking test from the side, for browsers and people that do not use 3D. */
const BrakeFlat: React.FC<{ run: BrakeRun; other: Run | null; time: number; gold?: boolean; /** The second car gets a lane of its own, and both get their names. */ names?: [string, string] }> = ({ run, other, time, gold, names }) => {
  const f = run.at(time);
  const walls = [run.barrier, names && other ? (other as BrakeRun).barrier : 0];
  const far = Math.max(...walls) * 1.06;
  const back = Math.max(4.4, Math.max(...walls) * 0.06);
  const px = (x: number) => 40 + ((x + back) / (far + back)) * (W - 80);
  // On a long road the car is drawn larger than the scale. Its front stays where the front is.
  const long = Math.max(names ? 66 : 34, px(4.4) - px(0));
  const car = (x: number, colour: string, faint = false) => (
    <g opacity={faint ? 0.45 : 1} transform={`translate(${px(x)} 0)`}>
      <path d={`M${-long} 238v-22l${long * 0.2} -4 ${long * 0.17} -16h${long * 0.27}l${long * 0.18} 17 ${long * 0.18} 7v18z`} fill={colour} />
      {[-0.79, -0.19].map((at) => <circle key={at} cx={long * at} cy="240" r={Math.min(11, long * 0.1)} fill="#15160f" stroke="#ADA783" strokeWidth="2" />)}
    </g>
  );
  const mark = (x: number, name: string, y: number) =>
    x < run.barrier && (
      <g>
        <line x1={px(x)} x2={px(x)} y1={y} y2="252" stroke="#E2B943" strokeWidth="2" strokeDasharray="5 5" />
        <text x={px(x)} y={y - 8} textAnchor="middle" fill="#E2B943">{name}</text>
      </g>
    );
  const hit = run.touch && time >= run.touch.t;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`After ${time.toFixed(2)} seconds the car has driven ${f.x.toFixed(1)} of ${run.barrier} metres, at ${f.vx.toFixed(1)} metres per second.`} className="h-full w-full text-[20px] max-sm:text-[30px]" data-testid="view-2d">
      <line x1="20" x2={W - 20} y1="252" y2="252" stroke="#ADA783" strokeWidth="3" />
      {mark(run.values.v * run.wait, "Decides", 96)}
      {mark(run.values.v * run.bite, "Brakes", 142)}
      {f.x > run.values.v * run.bite && <line x1={px(run.values.v * run.bite)} x2={px(f.x)} y1="258" y2="258" stroke="#F4A684" strokeWidth="6" />}
      {other && !names && car(other.at(Math.min(time, other.length)).x, "#E2B943", true)}
      {car(f.x, gold ? "#E2B943" : "#EDE6CF")}
      <rect x={px(run.barrier)} y="190" width="16" height="62" fill={hit ? "#C2553F" : "#8d8a78"} />
      {names && <text x="24" y={H - 238 - 122} fill="#EDE6CF">{names[0]}</text>}
      {names && other && (
        <g transform="translate(0 110)">
          <line x1="20" x2={W - 20} y1="252" y2="252" stroke="#ADA783" strokeWidth="3" />
          {car(other.at(Math.min(time, other.length)).x, "#E2B943")}
          <rect x={px((other as BrakeRun).barrier)} y="190" width="16" height="62" fill={(other as BrakeRun).touch && time >= (other as BrakeRun).touch!.t ? "#C2553F" : "#8d8a78"} />
          <text x="24" y="282" fill="#E2B943">{names[1]}</text>
        </g>
      )}
      <text x={px(run.barrier)} y="292" textAnchor="end" fill="#ADA783">Barrier {run.barrier} m</text>
      <text x={px(0)} y="292" fill="#ADA783">0 m</text>
      {!names && <text x="40" y="370" fill="#EDE6CF">{hit ? `Hit at ${(run.touch!.v * 3.6).toFixed(1)} km/h` : time >= run.length ? `Stopped ${Math.max(0, -run.over).toFixed(1)} m before the barrier` : `${f.vx.toFixed(1)} m/s`}</text>}
    </svg>
  );
};
export default BrakeFlat;
