import React from "react";
import type { Mark } from "@/labs/three/escape";
import { climbOf } from "@/mission/hunt";

const EARTH = 6371;
/** One radius of the Earth on this drawing, the middle of the Earth, and the direction of the launch site. */
const [SIZE, X, Y, SITE] = [92, 270, 345, 0.25];
const spot = (km: number, turn: number): [number, number] => {
  const r = SIZE * (1 + Math.min(12, km / EARTH));
  return [X + r * Math.sin(turn - SITE), Y - r * Math.cos(turn - SITE)];
};
/** The same launches without 3D: the calculated paths, to scale with the Earth. */
const EscapeFlat: React.FC<{ marks: Mark[]; last: Mark | null }> = ({ marks, last }) => {
  const list = marks.filter((m) => m.v > 0).sort((a, b) => Number(a.v === last?.v) - Number(b.v === last?.v));
  return (
    <svg viewBox="0 0 600 480" className="h-full w-full" preserveAspectRatio="xMidYMax meet" role="img" aria-label={list.length ? list.map((m) => `${m.v.toFixed(1)} km/s ${Number.isFinite(m.top) ? `reached ${Math.round(m.top).toLocaleString("en")} km and fell back` : "escaped"}`).join(", ") : "The Earth, before the first launch"} data-testid="escape-2d">
      <circle cx={X} cy={Y} r={SIZE} fill="#24476b" />
      {/* One picture of the 3D Earth, turned so that Florida is at the launch site. The blue circle stays below it until it is here. */}
      <clipPath id="flat-earth"><circle cx={X} cy={Y} r={SIZE} /></clipPath>
      <image href="/flight/earth-globe.jpg" x={X - SIZE} y={Y - SIZE} width={2 * SIZE} height={2 * SIZE} clipPath="url(#flat-earth)" />
      <circle cx={X} cy={Y} r={SIZE} fill="none" stroke="#7fb0d8" strokeOpacity={0.7} strokeWidth={1.5} />
      <circle cx={spot(0, 0)[0]} cy={spot(0, 0)[1]} r={4} fill="#efe4bf" />
      {list.map((m) => {
        const c = climbOf(m.v);
        const now = m.v === last?.v;
        const path = Array.from({ length: 121 }, (_, i) => (i / 120) * c.landTurn * 0.9999).map((turn) => ({ turn, km: c.over(turn) }));
        // The name stands at the highest point, or where a path leaves the picture.
        const top = path.filter(({ km, turn }) => { const [x, y] = spot(km, turn); return x > 30 && x < 540 && y > 24; }).reduce((a, b) => (b.km > a.km ? b : a), { turn: 0, km: 0 });
        const [x, y] = spot(top.km, top.turn);
        return (
          <g key={m.v} stroke={now ? "#e2b943" : "#a9a680"} fill="none" strokeWidth={now ? 3 : 1.5}>
            <path d={path.map(({ km, turn }, i) => `${i ? "L" : "M"}${spot(km, turn).map((n) => n.toFixed(1)).join(" ")}`).join("")} strokeLinejoin="round" />
            {c.bound && <circle cx={spot(0, c.landTurn)[0]} cy={spot(0, c.landTurn)[1]} r={4} stroke="none" fill={now ? "#e2b943" : "#a9a680"} />}
            <text x={x} y={y - 9} fontSize={14} textAnchor="middle" stroke="none" fill="#efe4bf">{m.v.toFixed(1)}</text>
          </g>
        );
      })}
    </svg>
  );
};
export default EscapeFlat;
