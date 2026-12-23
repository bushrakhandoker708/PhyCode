import React from "react";
import type { Mark } from "@/labs/three/escape";

const RADIUS = 6371;
const EDGE = 4.6;
/** The same launches without 3D: how high each one came, to scale with the Earth. */
const EscapeFlat: React.FC<{ marks: Mark[]; last: Mark | null }> = ({ marks, last }) => {
  const y = (km: number) => 400 - (Math.min(EDGE, km / RADIUS) / EDGE) * 370;
  const size = 370 / EDGE;
  const list = marks.filter((m) => m.v > 0);
  return (
    <svg viewBox="0 0 600 480" className="h-full w-full" preserveAspectRatio="xMidYMax meet" role="img" aria-label={list.length ? list.map((m) => `${m.v.toFixed(1)} km/s ${Number.isFinite(m.top) ? `reached ${Math.round(m.top).toLocaleString("en")} km` : "escaped"}`).join(", ") : "The Earth, before the first launch"} data-testid="escape-2d">
      <circle cx={300} cy={400 + size} r={size} fill="#24476b" stroke="#7fb0d8" strokeWidth={1.5} />
      {list.map((m, i) => {
        const x = 300 + (i - (list.length - 1) / 2) * 46;
        const ground = 400 + size - Math.sqrt(Math.max(0, size * size - (x - 300) ** 2));
        const out = m.top / RADIUS > EDGE;
        const now = m.v === last?.v;
        const top = out ? 18 : Math.min(ground - 2, y(m.top));
        return (
          <g key={m.v} stroke={now ? "#e2b943" : "#a9a680"} fill={now ? "#e2b943" : "#a9a680"}>
            <line x1={x} x2={x} y1={ground} y2={top} strokeWidth={now ? 3 : 1.5} />
            {out ? <path d={`M${x - 6} 26 L${x} 12 L${x + 6} 26 Z`} stroke="none" /> : <circle cx={x} cy={top} r={4} stroke="none" />}
            <text x={x} y={Math.min(ground + 20, 460)} fontSize={14} textAnchor="middle" stroke="none" fill="#efe4bf">{m.v.toFixed(1)}</text>
          </g>
        );
      })}
    </svg>
  );
};
export default EscapeFlat;
