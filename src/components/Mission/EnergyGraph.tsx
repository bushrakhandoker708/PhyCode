import React from "react";
import { energy, escapeSpeed, type Planet } from "@/mission/escape";

/**
 * Speed against distance for every launch the code asked for, from conservation of energy:
 * v(r)² = v₀² − 2μ/R · (1 − R/r). A launch whose curve reaches zero falls back; one that stays above zero escapes.
 * The dashed curve is the escape speed at each distance. Its numbers are the same physics as the scene and the tests
 * (for planets without air).
 */
const W = 520;
const H = 300;
const PAD = { left: 52, right: 14, top: 16, bottom: 40 };
const R_MAX = 6;

const EnergyGraph: React.FC<{ planet: Planet; probes: { v: number; ok: boolean }[]; testId?: string }> = ({ planet, probes, testId = "energy-graph" }) => {
  const escape = escapeSpeed(planet);
  const top = Math.max(escape * 1.25, ...probes.map((p) => p.v * 1.05), 1);
  const x = (r: number) => PAD.left + ((r - 1) / (R_MAX - 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => H - PAD.bottom - (v / top) * (H - PAD.top - PAD.bottom);
  const speedAt = (v0: number, r: number) => v0 * v0 - escape * escape * (1 - 1 / r);
  const curve = (v0: number) => {
    const points: string[] = [];
    for (let i = 0; i <= 120; i++) {
      const r = 1 + (i / 120) * (R_MAX - 1);
      const s = speedAt(v0, r);
      if (s < 0) {
        // The highest point: where the speed reaches zero.
        const rTop = 1 / (1 - (v0 * v0) / (escape * escape));
        points.push(`${x(rTop).toFixed(1)},${y(0).toFixed(1)}`);
        break;
      }
      points.push(`${x(r).toFixed(1)},${y(Math.sqrt(s)).toFixed(1)}`);
    }
    return points.join(" ");
  };
  const edge = Array.from({ length: 121 }, (_, i) => 1 + (i / 120) * (R_MAX - 1)).map((r) => `${x(r).toFixed(1)},${y(escape / Math.sqrt(r)).toFixed(1)}`).join(" ");
  const latest = probes[probes.length - 1];
  const ticks = [0, Math.round(top / 2), Math.round(top)].filter((v, i, all) => all.indexOf(v) === i);
  return (
    <figure className="space-y-2" data-testid={testId}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-lg bg-paper/60 font-sans text-[13px]" role="img" aria-label={`Speed against distance for ${probes.length} launches. The escape speed at the surface is ${escape.toFixed(2)} km/s.`}>
        <line x1={PAD.left} x2={W - PAD.right} y1={y(0)} y2={y(0)} stroke="currentColor" strokeOpacity="0.4" />
        <line x1={PAD.left} x2={PAD.left} y1={PAD.top} y2={y(0)} stroke="currentColor" strokeOpacity="0.4" />
        {ticks.map((v) => (
          <text key={v} x={PAD.left - 6} y={y(v) + 4} textAnchor="end" fill="currentColor" opacity="0.7">
            {v}
          </text>
        ))}
        {[1, 2, 3, 4, 5, 6].map((r) => (
          <text key={r} x={x(r)} y={H - PAD.bottom + 16} textAnchor="middle" fill="currentColor" opacity="0.7">
            {r}
          </text>
        ))}
        <text x={(W + PAD.left) / 2} y={H - 6} textAnchor="middle" fill="currentColor" opacity="0.8">
          distance from the centre (planet radii)
        </text>
        <text x={14} y={PAD.top + 4} fill="currentColor" opacity="0.8" transform={`rotate(-90 14 ${PAD.top + 4})`} textAnchor="end">
          speed (km/s)
        </text>
        <polyline points={edge} fill="none" stroke="#C8C19E" strokeDasharray="5 6" strokeWidth="1.5" />
        {probes.map((p, i) => (
          <polyline key={i} points={curve(p.v)} fill="none" stroke={p.ok ? "#B2C884" : "#F4A684"} strokeWidth={p === latest ? 3.5 : 1.5} opacity={p === latest ? 1 : 0.45} />
        ))}
      </svg>
      <figcaption className="text-sm text-muted">
        {latest ? (
          <>
            Launch {probes.length}: {latest.v.toFixed(4)} km/s, energy {energy(planet, latest.v) >= 0 ? "+" : "−"}
            {Math.abs(energy(planet, latest.v)).toFixed(3)} MJ per kg, so it {latest.ok ? "escapes" : "falls back"}. The dashed curve is the escape speed at each distance.
          </>
        ) : (
          "No launch yet. The dashed curve is the escape speed at each distance."
        )}
      </figcaption>
    </figure>
  );
};

export default EnergyGraph;
