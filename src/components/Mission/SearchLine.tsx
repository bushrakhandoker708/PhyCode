import React from "react";
import { CORAL, GOLD, GREEN, INK, MUTED } from "@/components/Learn/scenes/kit";

/**
 * The algorithm's world: the range of speeds, what is already known to fail or escape, the gap still open,
 * and the speed being tested now.
 */
export interface Probe {
  v: number;
  ok: boolean;
}
const W = 960;
const H = 250;
const PAD = 50;

const SearchLine: React.FC<{ from: number; to: number; probes: Probe[]; current?: number | null; mid?: number; low?: number; high?: number; answer?: number | null; testId?: string }> = ({ from, to, probes, current, mid, low, high, answer, testId = "search-line" }) => {
  const x = (v: number) => PAD + ((Math.min(to, Math.max(from, v)) - from) / (to - from)) * (W - 2 * PAD);
  // What the tests prove: every speed up to the fastest failure fails, every speed from the slowest success escapes.
  const fails = probes.filter(({ ok }) => !ok).map(({ v }) => v);
  const wins = probes.filter(({ ok }) => ok).map(({ v }) => v);
  const knownLow = low ?? (fails.length ? Math.max(...fails) : from);
  const knownHigh = high ?? (wins.length ? Math.min(...wins) : to);
  const ticks = Array.from({ length: 6 }, (_, i) => from + ((to - from) * i) / 5);
  const width = knownHigh - knownLow;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full select-none rounded-lg bg-paper font-sans text-[20px] max-sm:text-[28px]" role="img" aria-label={`Speeds from ${from} to ${to} km/s. The answer is between ${round(knownLow)} and ${round(knownHigh)} km/s, a gap of ${round(width)} km/s.`} data-testid={testId}>
      <rect x={x(from)} y={86} width={Math.max(0, x(knownLow) - x(from))} height={44} fill={CORAL} opacity="0.35" />
      <rect x={x(knownHigh)} y={86} width={Math.max(0, x(to) - x(knownHigh))} height={44} fill={GREEN} opacity="0.35" />
      <rect x={x(knownLow)} y={80} width={Math.max(3, x(knownHigh) - x(knownLow))} height={56} fill="none" stroke={GOLD} strokeWidth="4" rx="4" data-testid="gap" />
      <line x1={x(from)} x2={x(to)} y1={108} y2={108} stroke={MUTED} strokeWidth="2" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={136} y2={146} stroke={MUTED} strokeWidth="2" />
          <text x={x(t)} y={174} textAnchor="middle" fill={MUTED}>
            {round(t)}
          </text>
        </g>
      ))}
      <text x={W - PAD} y={204} textAnchor="end" fill={MUTED}>
        km/s
      </text>
      {probes.map((probe, i) => (
        <circle key={i} cx={x(probe.v)} cy={108} r={7} fill={probe.ok ? GREEN : CORAL} stroke={INK} strokeWidth="1.5" />
      ))}
      {current != null && (
        <g data-testid="current-probe">
          <line x1={x(current)} x2={x(current)} y1={60} y2={140} stroke={INK} strokeWidth="3" />
          <text x={x(current)} y={50} textAnchor={x(current) > W - 160 ? "end" : x(current) < 160 ? "start" : "middle"} fill={INK} fontWeight="600">
            last test {round(current)}
          </text>
        </g>
      )}
      {mid != null && mid !== current && (
        <g data-testid="mid">
          <line x1={x(mid)} x2={x(mid)} y1={70} y2={146} stroke={INK} strokeWidth="2" strokeDasharray="6 5" />
          <text x={x(mid)} y={230} textAnchor="middle" fill={INK}>
            mid {round(mid)}
          </text>
        </g>
      )}
      {answer != null && (
        <g>
          <line x1={x(answer)} x2={x(answer)} y1={140} y2={226} stroke={GOLD} strokeWidth="2" strokeDasharray="5 5" />
          <text x={x(answer) + 8} y={232} fill={GOLD}>
            slowest escape {round(answer)}
          </text>
        </g>
      )}
      <text x={PAD} y={30} fill={INK}>
        <tspan fill={CORAL}>■</tspan> known to fail <tspan dx="18" fill={GREEN}>■</tspan> known to escape <tspan dx="18" fill={GOLD}>□</tspan> still open: {round(width)} km/s wide
      </text>
    </svg>
  );
};

export function round(v: number): string {
  if (!Number.isFinite(v)) return String(v);
  const digits = Math.abs(v) >= 100 ? 1 : Math.abs(v) >= 1 ? 4 : 5;
  return String(Number(v.toFixed(digits)));
}

export default SearchLine;
