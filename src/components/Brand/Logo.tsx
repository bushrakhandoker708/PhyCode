import React from "react";
import { seedAt } from "./phyllotaxis";

const SEEDS = 21;

/**
 * Seeds at the golden angle inside an orbit. One colour, so it works on any ground.
 * public/icon.svg and the Gravity Lab header show the same drawing.
 */
export const OrbitMark: React.FC<{ className?: string }> = ({ className = "h-10 w-10" }) => (
  <svg viewBox="0 0 42 42" className={className} aria-hidden="true" fill="currentColor">
    {Array.from({ length: SEEDS }, (_, i) => {
      const { x, y, r } = seedAt(i + 1, SEEDS);
      return <circle key={i} cx={(21 + 10 * x).toFixed(1)} cy={(21 + 10 * y).toFixed(1)} r={(0.8 + 0.85 * r).toFixed(2)} />;
    })}
    <ellipse cx="21" cy="21" rx="19" ry="14.5" transform="rotate(-32 21 21)" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="88 17.6" strokeDashoffset="-8.8" />
    <circle cx="37.1" cy="10.9" r="2.9" />
  </svg>
);

const Logo: React.FC = () => (
  <span className="inline-flex items-center gap-2.5 font-heading text-[1.9rem] font-semibold leading-none tracking-tight text-heading">
    <OrbitMark className="h-9 w-9 text-link" />
    PhyCode
  </span>
);

export default Logo;
