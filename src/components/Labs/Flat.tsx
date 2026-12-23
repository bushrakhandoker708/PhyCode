import React from "react";
import type { Look } from "@/labs/three/world";
import { niceStep } from "@/components/Learn/scenes/kit";
import { BALL, BEAT, type Run } from "@/labs/physics";
import { TASKS } from "@/labs/tasks";
import { equationById } from "@/learn/equations";
import { show } from "@/learn/expr";

const GOLD = "rgb(var(--link))";
const GREEN = "rgb(var(--accent))";
const INK = "rgb(var(--ink))";
const MUTED = "rgb(var(--muted))";
const [W, H] = [960, 460];

/** The light 2D drawing of the same run at the same moment. It shows no more than the 3D world does. */
const Flat: React.FC<{ look: Look; time: number }> = ({ look, time }) => (look.run.id === "projectile" ? <Throw look={look} time={time} /> : <Line look={look} time={time} />);

/** Motion along a line, and under it one scale with the result so far, the goal, the guess and earlier tries. */
const Line: React.FC<{ look: Look; time: number }> = ({ look, time }) => {
  const { run, goal, guess, before, within, open } = look;
  const equation = equationById(run.id)!;
  const task = TASKS[run.id];
  const now = task.gauge?.(run, time) ?? 0;
  const known = [goal ?? 0, guess ?? 0, now, ...before.map((r) => r.result), ...(open ? [run.result] : [])];
  const round = (x: number) => { const step = niceStep(Math.abs(x) * 1.15 || 1, 5); return Math.sign(x) * Math.ceil((Math.abs(x) * 1.08) / step) * step; };
  const [low, high] = [round(Math.min(0, ...known)), round(Math.max(0, ...known)) || 1];
  const step = niceStep(high - low, 6);
  const gx = (x: number) => 70 + ((x - low) / (high - low)) * (W - 140);
  const f = run.at(time);
  const two = "x2" in f;
  const from = two ? -1.42 : Math.min(0, run.at(0).x);
  const far = two ? 1.42 : Math.max(from + 10, f.x + 2, ...(open ? [run.at(run.length).x + 2] : []));
  const px = (x: number) => 70 + ((x - from) / (far - from)) * (W - 140);
  const axis = niceStep(far - from, 7);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Drawing after ${time.toFixed(2)} seconds. Position ${f.x.toFixed(2)} metres. ${equation.result} so far ${show(Number(now.toPrecision(4)))} ${equation.unit}`} className="h-full w-full text-[20px] max-sm:text-[30px]" data-testid="view-2d">
      <line x1="40" x2={W - 40} y1="170" y2="170" stroke="#ADA783" strokeWidth="3" />
      {Array.from({ length: Math.floor((far - from) / axis) + 1 }, (_, i) => Math.ceil(from / axis) * axis + i * axis).filter((x) => x <= far).map((x) => (
        <g key={x}><line x1={px(x)} x2={px(x)} y1="170" y2="182" stroke={MUTED} /><text x={px(x)} y="212" textAnchor="middle" fill={MUTED}>{Number(x.toPrecision(6))} m</text></g>
      ))}
      {two ? (
        <>
          <circle cx={px(f.x)} cy={168 - px(BALL) + px(0)} r={px(BALL) - px(0)} fill={INK} />
          <circle cx={px(f.x2)} cy={168 - px(BALL) + px(0)} r={px(BALL) - px(0)} fill="#C2553F" />
          {look.pair.map((g, i) => g !== null && <path key={i} d={`M${px((i ? f.x2 - f.x > 0 ? BALL : -BALL : f.x2 - f.x > 0 ? -BALL : BALL) + g * BEAT)} 140l-9 -${i ? 34 : 18}h18z`} fill={i ? "#C2553F" : GOLD} />)}
        </>
      ) : (
        <>
          <rect x={px(f.x) - 60} y="120" width="60" height="40" rx="5" fill={INK} />
          <circle cx={px(f.x) - 46} cy="162" r="9" fill={MUTED} /><circle cx={px(f.x) - 14} cy="162" r="9" fill={MUTED} />
        </>
      )}
      <text x="70" y="290" fill={INK}>{equation.result}, {equation.unit}</text>
      <rect x={gx(low)} y="330" width={W - 140} height="34" rx="4" fill={MUTED} opacity="0.2" />
      {goal !== null && <rect x={gx(goal - within)} y="318" width={Math.max(6, gx(goal + within) - gx(goal - within))} height="58" fill="#F4A684" />}
      <rect x={Math.min(gx(0), gx(now))} y="334" width={Math.abs(gx(now) - gx(0))} height="26" fill={GREEN} />
      {before.map((r, i) => <line key={i} x1={gx(r.result)} x2={gx(r.result)} y1="324" y2="370" stroke={GREEN} strokeWidth="3" strokeDasharray="4 5" opacity={0.9 - i * 0.25} />)}
      {guess !== null && <path d={`M${gx(guess)} 330l-11 -20h22z`} fill={GOLD} />}
      {Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => low + i * step).map((x) => <text key={x} x={gx(x)} y="408" textAnchor="middle" fill={MUTED}>{show(Number(x.toPrecision(6)))}</text>)}
    </svg>
  );
};

const Throw: React.FC<{ look: Look; time: number }> = ({ look, time }) => {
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
