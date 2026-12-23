import React, { useMemo } from "react";
import { GOLDEN_ANGLE, seedAt } from "./phyllotaxis";

export const SEEDS = 420;

// Where the seed head lies in each picture: its centre, and where one radius along x, y and z lands.
// art/sunflower.py prints these numbers. The camera has no perspective, so the mapping is exact.
const HEADS = {
  wide: { width: 1600, height: 900, fit: "xMaxYMid slice", centre: [1155, 400], x: [130.3, 4.8], y: [18.3, -134.5], z: [47.9, 38.5] },
  tall: { width: 1100, height: 1320, fit: "xMidYMid slice", centre: [596.7, 620], x: [158.2, 5.8], y: [22.2, -163.4], z: [58.1, 46.7] },
} as const;

/** The head is a shallow dome with a dip in the middle. */
const rise = (r: number) => 0.34 * (1 - r * r) - 0.2 * Math.exp(-((r / 0.32) ** 2)) + 0.1;

/** The seeds as plain points over the painted head, so the rule behind them can be seen and changed. */
const SeedMath: React.FC<{ shape: keyof typeof HEADS; angle: number; count: number; className?: string }> = ({ shape, angle, count, className = "" }) => {
  const head = HEADS[shape];
  const drawing = useMemo(() => {
    const place = (x: number, y: number) => {
      const h = rise(Math.hypot(x, y));
      const at = (k: 0 | 1) => (head.centre[k] + x * head.x[k] + y * head.y[k] + h * head.z[k]).toFixed(1);
      return `${at(0)} ${at(1)}`;
    };
    const seed = (n: number) => {
      const { x, y } = seedAt(n, SEEDS, angle);
      return place(x, y);
    };
    const points = ["", "", ""];
    for (let n = 1; n <= count; n++) points[Math.min(2, Math.floor((3 * n) / SEEDS))] += `M${seed(n)}h0`;
    // Near the golden angle, every 21st seed lies on one of 21 arms.
    let arms = "";
    if (Math.abs(angle - GOLDEN_ANGLE) < 0.05 && count === SEEDS)
      for (let k = 1; k <= 21; k++) {
        arms += `M${seed(k + 21)}`;
        for (let n = k + 42; n <= SEEDS; n += 21) arms += `L${seed(n)}`;
      }
    const rim = Array.from({ length: 73 }, (_, i) => place(1.03 * Math.cos((i * Math.PI) / 36), 1.03 * Math.sin((i * Math.PI) / 36)));
    return { points, arms, rim: `M${rim.join("L")}Z` };
  }, [angle, count, head]);

  const unit = head.width === 1600 ? 1 : 1.25;
  return (
    <svg viewBox={`0 0 ${head.width} ${head.height}`} preserveAspectRatio={head.fit} className={`absolute inset-0 h-full w-full ${className}`} aria-hidden="true" data-testid="seed-math">
      <path d={drawing.rim} fill="#1B1206" fillOpacity="0.93" />
      <path d={drawing.arms} fill="none" stroke="#D2A227" strokeWidth={1.1 * unit} strokeOpacity="0.75" />
      {drawing.points.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={["#E2B943", "#F1D875", "#EFE4BF"][i]} strokeLinecap="round" strokeWidth={(4.4 + 0.9 * i) * unit} />
      ))}
    </svg>
  );
};

export default SeedMath;
