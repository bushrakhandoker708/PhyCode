import React from "react";
import type { Mood } from "@/phi/brain";

/**
 * Phi: a golden spiral around a warm core, seeds at the golden angle, and one orbit.
 * Every point is calculated. Each state moves once and then rests, so a resting page costs no drawing work.
 */
const TURN = Math.PI * (3 - Math.sqrt(5));
const PHI = (1 + Math.sqrt(5)) / 2;
const at = (n: number) => Number(n.toFixed(2));

const SEEDS = Array.from({ length: 30 }, (_, i) => {
  const r = 3.1 * Math.sqrt(i + 5);
  return { x: at(32 + r * Math.cos(i * TURN)), y: at(32 + r * Math.sin(i * TURN)), size: at(0.55 + i * 0.026) };
});
/** A true golden spiral: every quarter turn it grows by φ. */
const SPIRAL = Array.from({ length: 61 }, (_, i) => {
  const angle = (i / 60) * Math.PI * 2.55;
  const r = 2.7 * PHI ** (angle / (Math.PI / 2));
  return `${i ? "L" : "M"}${at(32 + r * Math.cos(-angle))} ${at(32 + r * Math.sin(-angle))}`;
}).join("");

const PhiAvatar: React.FC<{ mood?: Mood; className?: string }> = ({ mood = "idle", className = "h-14 w-14" }) => (
  <svg viewBox="0 0 64 64" className={`phi ${className}`} data-mood={mood} aria-hidden="true" focusable="false">
    <circle className="phi-ground" cx="32" cy="32" r="31" />
    <g className="phi-seeds">
      {SEEDS.map(({ x, y, size }) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={size} />
      ))}
    </g>
    <path className="phi-spiral" d={SPIRAL} pathLength={100} />
    <circle className="phi-halo" cx="32" cy="32" r="6.4" />
    <circle className="phi-core" cx="32" cy="32" r="3.4" />
    <g className="phi-orbit">
      <ellipse cx="32" cy="32" rx="28" ry="20.5" transform="rotate(-32 32 32)" pathLength={100} />
      <circle cx="55.7" cy="17.2" r="3" />
    </g>
    {/* Seen only while Phi explains (a note in the margin) or investigates (a measuring scale). */}
    <path className="phi-note" d="M40 45h13M40 49h9M36 37l4 8" pathLength={100} />
    <path className="phi-scale" d="M12 50h40M12 50v-5M20 50v-3M28 50v-5M36 50v-3M44 50v-5M52 50v-3" pathLength={100} />
  </svg>
);

export default PhiAvatar;
