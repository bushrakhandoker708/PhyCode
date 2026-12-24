import React from "react";
import type { PushRun } from "@/labs/push";
import { PUSH } from "@/labs/push";

/** The two cars and their plates from the side, for browsers and people that do not use 3D. */
const PushFlat: React.FC<{ runs: { run: PushRun; name: string }[]; time: number; guess: number | null; ghost?: string; narrow?: boolean }> = ({ runs, time, guess, ghost, narrow }) => {
  const W = narrow ? 600 : 1000;
  const H = runs.length * 200 + 30;
  const far = Math.max(2, ...runs.map(({ run }) => run.far), (guess ?? 0) / PUSH) * 1.18;
  const back = far * 0.9;
  const px = (x: number) => 30 + ((Math.max(-back, x) + back) / (far + back)) * (W - 90);
  const every = far > 9 ? 2 : 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={runs.map(({ run, name }) => `${name}: pushed ${Math.max(0, run.at(time).x).toFixed(2)} metres`).join(". ")} className="h-full w-full text-[26px]" data-testid="view-2d">
      {runs.map(({ run, name }, i) => {
        const f = run.at(time);
        const y = 150 + i * 200;
        const x = px(f.x);
        const done = time >= 2 + run.takes;
        return (
          <g key={i}>
            <line x1="20" x2={W - 20} y1={y} y2={y} stroke="#ADA783" strokeWidth="3" />
            <rect x={px(0)} y={y + 3} width={Math.max(0, px(Math.max(0, f.x)) - px(0))} height="16" fill="#E2B943" />
            <path d={`M${x - 130} ${y - 8}v-22l26 -4 22 -16h36l22 17 24 7v18z`} fill={i ? "#b5432f" : "#7fa3b5"} />
            {[-104, -26].map((at) => <circle key={at} cx={x + at} cy={y - 8} r="11" fill="#15160f" stroke="#ADA783" strokeWidth="2" />)}
            <rect x={px(Math.max(0, f.x))} y={y - 46} width="12" height="44" fill="#c79a24" />
            {Array.from({ length: Math.floor(far / every) + 1 }, (_, k) => k * every).map((m) => <g key={m}><line x1={px(m)} x2={px(m)} y1={y + 3} y2={y + 28} stroke="#EDE6CF" strokeWidth="2" /><text x={px(m)} y={y + 54} textAnchor="middle" fill="#ADA783">{m}{m ? "" : " m"}</text></g>)}
            <text x="24" y={y - (narrow ? 112 : 74)} fill="#EDE6CF">{name}</text>
            {done && <text x={W - 24} y={y - 74} textAnchor="end" fill="#E2B943">{run.far.toFixed(2)} m = {(run.result / 1000).toFixed(1)} kJ</text>}
            {!i && guess !== null && <g><line x1={px(guess / PUSH)} x2={px(guess / PUSH)} y1={y - 60} y2={y + 30} stroke="#9CC9E4" strokeWidth="4" /><text x={px(guess / PUSH)} y={y + 90} textAnchor="middle" fill="#9CC9E4">{ghost}</text></g>}
          </g>
        );
      })}
    </svg>
  );
};
export default PushFlat;
