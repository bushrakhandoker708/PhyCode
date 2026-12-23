import React from "react";
import { useReducedMotion } from "framer-motion";

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/**
 * The learner's sunflower: one seed for each problem on the list, lit when that problem is solved.
 * The newest seed grows in, unless motion is reduced. It shows only what was solved, never a score.
 * With `kinds`, a seed solved with help is a ring, one solved alone is full, and one remembered later in a follow-up has a bright edge.
 */
export type SeedKind = "help" | "alone" | "kept";
const Seeds: React.FC<{ lit: boolean[]; kinds?: (SeedKind | null)[]; fresh?: number; size?: number; label?: string }> = ({ lit, kinds, fresh, size = 96, label }) => {
  const reduced = useReducedMotion();
  const count = lit.filter(Boolean).length;
  return (
    <svg viewBox="-72 -72 144 144" overflow="visible" width={size} height={size} role="img" aria-label={label ?? `${count} of ${lit.length} seeds: one for each solved problem`}>
      <circle r="47" className="fill-[rgb(60_50_20/0.5)] stroke-[#e8b923]/40" strokeWidth="1" />
      {Array.from({ length: 21 }, (_, k) => <ellipse key={k} cx="0" cy="-58" rx="7" ry="13" transform={`rotate(${k * (360 / 21)})`} className="fill-[#e8b923]/25" />)}
      {lit.map((on, i) => {
        const r = 11 * Math.sqrt(i + 0.6);
        const x = r * Math.cos(i * GOLDEN);
        const y = r * Math.sin(i * GOLDEN);
        const grow = i === fresh && !reduced;
        const kind = on ? kinds?.[i] : null;
        const look = !on ? "fill-[rgb(120_110_70/0.6)]" : kind === "help" ? "fill-[rgb(60_50_20/0.9)] stroke-[#e8b923]" : kind === "kept" ? "fill-[#e8b923] stroke-[#fff3c4]" : "fill-[#e8b923]";
        return (
          <circle key={i} cx={x} cy={y} r={on ? 6.5 : 4} strokeWidth={kind === "help" ? 2.2 : kind === "kept" ? 1.8 : 0} data-kind={kind ?? undefined} className={look} style={grow ? { transformBox: "fill-box", transformOrigin: "center", animation: "seed-settle 1.6s cubic-bezier(.2,.8,.3,1) both", filter: "drop-shadow(0 0 3px #f5d061)" } : on ? { filter: "drop-shadow(0 0 1.5px #f5d06199)" } : undefined} />
        );
      })}
      <style>{"@keyframes seed-settle { 0% { transform: translate(0, -70px) scale(2.2); opacity: 0 } 55% { transform: translate(0, 4px) scale(1.25); opacity: 1 } 75% { transform: translate(0, -2px) scale(1.4) } 100% { transform: none } }"}</style>
    </svg>
  );
};

export default Seeds;
