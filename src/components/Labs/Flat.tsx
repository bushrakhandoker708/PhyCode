import React from "react";
import type { Look } from "@/labs/three/world";
import { niceStep } from "@/components/Learn/scenes/kit";
import type { Run } from "@/labs/physics";

const GOLD = "rgb(var(--link))";
const GREEN = "rgb(var(--accent))";
const INK = "rgb(var(--ink))";
const MUTED = "rgb(var(--muted))";
const [W, H] = [960, 460];

/** The light 2D drawing of the same run at the same moment. It shows no more than the 3D world does. */
const Flat: React.FC<{ look: Look; time: number }> = ({ look, time }) => {
  const { run, goal, guess, before, within, open } = look;
  const known = [goal ?? 0, guess ?? 0, ...before.map((r) => Math.abs(r.at(r.length).x))];
  const f = run.at(time);
  const wide = Math.max(10, ...known, ...(open ? [run.at(run.length).x] : []), f.x) * 1.12;
  const high = Math.max(wide * 0.3, ...before.map((r) => r.at(r.marks[0]?.t ?? 0).y), run.at(Math.min(time, run.marks[0]?.t ?? 0)).y) * 1.12;
  const scale = Math.min((W - 130) / wide, (H - 110) / high);
  const px = (x: number) => 70 + x * scale;
  const py = (y: number) => H - 70 - y * scale;
  const path = (r: Run, until: number) => Array.from({ length: 61 }, (_, i) => r.at((until * i) / 60)).map(({ x, y }, i) => `${i ? "L" : "M"}${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join("");
  const step = niceStep(wide, 8);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Drawing of the run after ${time.toFixed(1)} seconds, ${f.x.toFixed(1)} metres along and ${f.y.toFixed(1)} metres high`} className="h-full w-full text-[20px] max-sm:text-[30px]" data-testid="view-2d">
      {Array.from({ length: Math.floor(wide / step) + 1 }, (_, i) => i * step).map((m) => (
        <g key={m}>
          <line x1={px(m)} x2={px(m)} y1="30" y2={H - 62} stroke={MUTED} opacity="0.16" />
          <text x={px(m)} y={H - 34} textAnchor="middle" fill={MUTED}>{Number(m.toPrecision(6))} m</text>
        </g>
      ))}
      <line x1="20" x2={W - 20} y1={py(0)} y2={py(0)} stroke="#ADA783" strokeWidth="3" />
      {goal !== null && <line x1={px(goal - within)} x2={px(goal + within)} y1={py(0)} y2={py(0)} stroke="#F4A684" strokeWidth="12" />}
      {guess !== null && <path d={`M${px(guess)} ${py(0)}v-54l30 11l-30 11`} fill={GOLD} stroke={GOLD} strokeWidth="3" />}
      {before.map((r, i) => <path key={i} d={path(r, r.length)} fill="none" stroke={GREEN} strokeWidth="2" strokeDasharray="3 8" opacity={0.7 - i * 0.2} />)}
      {time > 0 && <path d={path(run, time)} fill="none" stroke={GREEN} strokeWidth="4" />}
      {run.id === "projectile" && <line x1={px(0)} y1={py(0)} x2={px(0) + 56 * Math.cos((run.values.angle * Math.PI) / 180)} y2={py(0) - 56 * Math.sin((run.values.angle * Math.PI) / 180)} stroke="#ADA783" strokeWidth="18" strokeLinecap="round" />}
      <circle cx={px(f.x)} cy={py(f.y)} r="11" fill={INK} stroke="#1E1E10" strokeWidth="3" />
    </svg>
  );
};
export default Flat;
