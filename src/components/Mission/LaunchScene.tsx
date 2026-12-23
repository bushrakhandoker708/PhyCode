import React, { useEffect, useMemo, useRef, useState } from "react";
import { CORAL, GOLD, GREEN, INK, MUTED } from "@/components/Learn/scenes/kit";
import { flight, type Planet } from "@/mission/escape";

/** A launch drawn to scale: the planet, the path of the rocket, and earlier launches faded behind it. */
export interface Launch {
  v: number;
  degrees: number;
  /** A new id restarts the flight even when the speed and angle are the same as before. */
  id?: number;
}
const X0 = -1.7;
const X1 = 6.3;
const Y0 = -1.45;
const Y1 = 3.55;
const W = 960;
const H = 600;
const sx = (x: number) => ((x - X0) / (X1 - X0)) * W;
const sy = (y: number) => H - ((y - Y0) / (Y1 - Y0)) * H;
export const OUTCOME_COLOUR = { falls: CORAL, returns: GOLD, escapes: GREEN } as const;
export const OUTCOME_WORDS = { falls: "falls back", returns: "goes far, then falls back", escapes: "escapes" } as const;

const path = (points: [number, number][], upTo = points.length) =>
  points
    .slice(0, Math.max(2, upTo))
    .map(([x, y], i) => `${i ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`)
    .join("");

const LaunchScene: React.FC<{ planet: Planet; launch: Launch | null; earlier?: Launch[]; animate?: boolean; label?: string; testId?: string; onLanded?: (outcome: "falls" | "returns" | "escapes") => void }> = ({ planet, launch, earlier = [], animate = true, label, testId = "launch-scene", onLanded }) => {
  const now = useMemo(() => (launch ? flight(planet, launch.v, launch.degrees) : null), [planet, launch]);
  const ghosts = useMemo(() => earlier.slice(-8).map((item) => ({ ...item, ...flight(planet, item.v, item.degrees) })), [planet, earlier]);
  const [shown, setShown] = useState(1);
  const frame = useRef(0);
  const landRef = useRef(onLanded);
  landRef.current = onLanded;
  useEffect(() => {
    if (!now) return;
    if (!animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(1);
      landRef.current?.(now.outcome);
      return;
    }
    const start = performance.now();
    setShown(0);
    const tick = (time: number) => {
      const part = Math.min(1, (time - start) / 1600);
      setShown(part);
      if (part < 1) frame.current = requestAnimationFrame(tick);
      else landRef.current?.(now.outcome);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [now, animate]);
  const r = sx(1) - sx(0);
  const tip = now ? now.points[Math.min(now.points.length - 1, Math.floor(shown * (now.points.length - 1)))] : null;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="night w-full select-none rounded-lg bg-paper font-sans text-[21px] max-sm:text-[28px]" role="img" aria-label={label ?? (now ? (shown < 1 ? `A launch at ${launch!.v} km/s, in flight.` : `A launch at ${launch!.v} km/s ${OUTCOME_WORDS[now.outcome]}.`) : `${planet.name} before a launch.`)} data-testid={testId}>
      <defs>
        <radialGradient id="planet-light" cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor={planet.colour} stopOpacity="1" />
          <stop offset="1" stopColor="#1d2416" stopOpacity="1" />
        </radialGradient>
        <clipPath id="launch-frame">
          <rect width={W} height={H} rx="8" />
        </clipPath>
      </defs>
      <g clipPath="url(#launch-frame)">
        {Array.from({ length: 60 }, (_, i) => (
          <circle key={i} cx={(i * 397) % W} cy={(i * 211) % H} r={i % 7 === 0 ? 1.8 : 1} fill={INK} opacity={0.35} />
        ))}
        {[2, 3, 4, 5, 6].map((ring) => (
          <circle key={ring} cx={sx(0)} cy={sy(0)} r={r * ring} fill="none" stroke={MUTED} strokeOpacity="0.18" strokeDasharray="4 10" />
        ))}
        {planet.air && <circle cx={sx(0)} cy={sy(0)} r={r * 1.08} fill="#9fc0a0" opacity="0.18" />}
        <circle cx={sx(0)} cy={sy(0)} r={r} fill="url(#planet-light)" />
        <text x={sx(0)} y={sy(-0.15)} textAnchor="middle" fill={INK} opacity="0.85">
          {planet.name.replace(/^the /, "The ")}
        </text>
        {ghosts.map((ghost, i) => (
          <path key={i} d={path(ghost.points)} fill="none" stroke={OUTCOME_COLOUR[ghost.outcome]} strokeWidth="2.5" opacity="0.35" />
        ))}
        {now && (
          <>
            <path d={path(now.points, Math.ceil(shown * now.points.length))} fill="none" stroke={OUTCOME_COLOUR[now.outcome]} strokeWidth="5" strokeLinecap="round" />
            {tip && <circle cx={sx(tip[0])} cy={sy(tip[1])} r="9" fill={INK} stroke={OUTCOME_COLOUR[now.outcome]} strokeWidth="4" />}
          </>
        )}
        <circle cx={sx(0)} cy={sy(1)} r="7" fill={INK} />
        <text x={sx(0) + 14} y={sy(1) + 32} fill={MUTED}>
          launch site
        </text>
        <text x={W - 20} y={36} textAnchor="end" fill={MUTED}>
          rings every {Math.round(planet.radius).toLocaleString("en-GB")} km
        </text>
        {now && shown === 1 && (
          <text x={20} y={36} fill={OUTCOME_COLOUR[now.outcome]} fontWeight="600" data-testid="launch-outcome">
            {launch!.v} km/s: {OUTCOME_WORDS[now.outcome]}
          </text>
        )}
      </g>
    </svg>
  );
};

export default LaunchScene;
