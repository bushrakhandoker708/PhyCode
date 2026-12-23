import React from "react";
import { seedAt } from "./phyllotaxis";

/** One seed for each problem, in golden-angle order. A solved problem is a ripe seed. The numbers stand beside it as text. */
const ProgressHead: React.FC<{ total: number; done: number; className?: string }> = ({ total, done, className = "h-40 w-40" }) => {
  const size = Math.min(11, 62 / Math.sqrt(total));
  return (
    <svg viewBox="-100 -100 200 200" className={className} aria-hidden="true">
      <circle r="96" fill="none" stroke="#ADA783" strokeOpacity="0.8" />
      <circle r="90" fill="none" stroke="#ADA783" strokeDasharray="1 5" />
      {Array.from({ length: total }, (_, i) => {
        const { x, y } = seedAt(i + 0.6, total);
        const ripe = i < done;
        return <circle key={i} cx={(74 * x).toFixed(1)} cy={(74 * y).toFixed(1)} r={size.toFixed(1)} fill={ripe ? "rgb(var(--action))" : "rgb(var(--elevated))"} stroke={ripe ? "rgb(var(--action-hover))" : "#ADA783"} strokeWidth="1.3" />;
      })}
    </svg>
  );
};

export default ProgressHead;
