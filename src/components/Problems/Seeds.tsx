import React from "react";
import { useReducedMotion } from "framer-motion";

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/**
 * The learner's sunflower: one seed for each problem on the list, lit when that problem is solved.
 * The newest seed grows in, unless motion is reduced. It shows only what was solved, never a score.
 */
const Seeds: React.FC<{ lit: boolean[]; fresh?: number; size?: number; label?: string }> = ({ lit, fresh, size = 96, label }) => {
  const reduced = useReducedMotion();
  const count = lit.filter(Boolean).length;
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} role="img" aria-label={label ?? `${count} of ${lit.length} seeds: one for each solved problem`}>
      <circle r="47" className="fill-[rgb(60_50_20/0.5)]" />
      {lit.map((on, i) => {
        const r = 11 * Math.sqrt(i + 0.6);
        const x = r * Math.cos(i * GOLDEN);
        const y = r * Math.sin(i * GOLDEN);
        const grow = i === fresh && !reduced;
        return (
          <circle key={i} cx={x} cy={y} r={on ? 6.5 : 4} className={on ? "fill-[#e8b923]" : "fill-[rgb(120_110_70/0.6)]"} style={grow ? { transformOrigin: `${x}px ${y}px`, animation: "seed-grow 1.2s ease-out" } : undefined} />
        );
      })}
      <style>{"@keyframes seed-grow { 0% { transform: scale(0); opacity: 0 } 60% { transform: scale(1.6); opacity: 1 } 100% { transform: scale(1) } }"}</style>
    </svg>
  );
};

export default Seeds;
