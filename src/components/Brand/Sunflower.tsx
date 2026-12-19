import React, { useId, useMemo } from "react";

export const GOLDEN_ANGLE = 137.5;
const SEEDS = 420;
const HEAD = 88; // radius of the seed head, in drawing units
const rad = (degrees: number) => (degrees * Math.PI) / 180;
const n1 = (value: number) => value.toFixed(1);

/** A fixed sequence, so the server and the browser draw the same flower. */
function sequence(seed: number) {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

/** Vogel's model of a sunflower head: seed n sits at n turns of `angle`, at a distance that grows with the root of n. */
export const seedAt = (n: number, angle: number) => {
  const r = HEAD * Math.sqrt(n / SEEDS);
  return { x: r * Math.cos(rad(n * angle)), y: r * Math.sin(rad(n * angle)), r };
};

interface Petal {
  d: string;
  veins: string[];
  light: number;
  fill: number;
}

/** Petals dry and hang: each one bends toward the ground, more if it is long. */
function petals(count: number, offset: number, length: number, seed: number): Petal[] {
  const next = sequence(seed);
  return Array.from({ length: count }, (_, i) => {
    const a = rad(offset + (360 * i) / count + (next() - 0.5) * 13);
    const long = length * (0.72 + next() * 0.5);
    const wide = long * (0.15 + next() * 0.09);
    const [ux, uy, vx, vy] = [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a)];
    const drop = long * (0.1 + next() * 0.28);
    const twist = (next() - 0.5) * long * 0.5;
    // t runs along the petal, s across it.
    const at = (t: number, s: number) => {
      const along = HEAD * 0.82 + long * t;
      const side = s * wide + twist * t * t;
      return `${n1(ux * along + vx * side)} ${n1(uy * along + vy * side + drop * t * t)}`;
    };
    const curl = 0.1 + next() * 0.5;
    return {
      d: `M${at(0, -0.4)}C${at(0.25, -1.25)} ${at(0.7, -1.2)} ${at(1, curl)}C${at(0.82, 1.3)} ${at(0.35, 1.3)} ${at(0, 0.4)}Z`,
      veins: [-0.55, -0.2, 0.15, 0.5].map((s) => `M${at(0.04, s * 0.5)}C${at(0.35, s * 1.1)} ${at(0.65, s)} ${at(0.92, curl * 0.9 + s * 0.12)}`),
      light: 0.5 + 0.5 * Math.cos(a + rad(48)), // the light comes from the upper right
      fill: Math.floor(next() * 3),
    };
  });
}

const BACK = petals(19, 9, 128, 11);
const FRONT = petals(17, 0, 112, 29);

/** Drawn by code from the golden angle. `angle` moves the seeds only. */
const Sunflower: React.FC<{ angle?: number; className?: string; label?: string; stem?: boolean }> = ({ angle = GOLDEN_ANGLE, className = "", label, stem = true }) => {
  const id = useId().replace(/:/g, "");
  const seeds = useMemo(
    () =>
      Array.from({ length: SEEDS }, (_, i) => {
        const { x, y, r } = seedAt(i + 1, angle);
        const edge = r / HEAD;
        const lit = (x - y) / HEAD; // the same light as on the petals
        return <circle key={i} cx={n1(x)} cy={n1(y)} r={n1(1.7 + 1.5 * edge)} fill={`hsl(${n1(27 + 12 * edge)} ${n1(58 + 14 * edge)}% ${n1(Math.max(11, 17 + 18 * edge + 11 * lit))}%)`} />;
      }),
    [angle]
  );
  const layer = (list: Petal[], shade: number) =>
    list.map((petal, i) => (
      <g key={i}>
        <path d={petal.d} fill={`url(#${id}p${petal.fill})`} />
        <path d={petal.d} fill="#1A0F02" opacity={n1(Math.max(0, shade + 0.62 * (1 - petal.light)))} />
        {petal.veins.map((vein, v) => (
          <path key={v} d={vein} fill="none" stroke={v % 2 ? "#7A4208" : "#FBEB8A"} strokeOpacity={v % 2 ? 0.5 : 0.42 * petal.light + 0.08} strokeWidth="1.3" />
        ))}
      </g>
    ));

  return (
    <svg viewBox="-250 -235 500 560" className={`h-auto w-full ${className}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        {[
          ["#F6DE52", "#DDA419", "#8A4A0B"],
          ["#F1CF3A", "#C98B12", "#6E380A"],
          ["#FAE877", "#E2B026", "#A5600F"],
        ].map((stops, i) => (
          <radialGradient key={i} id={`${id}p${i}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="225">
            <stop offset="0.36" stopColor={stops[1]} />
            <stop offset="0.6" stopColor={stops[0]} />
            <stop offset="0.82" stopColor={stops[1]} />
            <stop offset="1" stopColor={stops[2]} />
          </radialGradient>
        ))}
        <linearGradient id={`${id}s`} x1="0" x2="1">
          <stop offset="0" stopColor="#151805" />
          <stop offset="0.7" stopColor="#59602F" />
          <stop offset="1" stopColor="#2B2F14" />
        </linearGradient>
        <linearGradient id={`${id}l`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#12160B" />
          <stop offset="0.6" stopColor="#444C30" />
          <stop offset="1" stopColor="#7C8461" />
        </linearGradient>
        {/* Breaks the clean edges, as a dry brush would. */}
        <filter id={`${id}b`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.05" numOctaves="3" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="13" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id={`${id}h`} x="-20%" y="-20%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>

      {/* The shadow on the wall, down and to the left. */}
      <ellipse cx="-28" cy="34" rx="168" ry="158" fill="#050401" opacity="0.5" filter={`url(#${id}h)`} />
      <g filter={`url(#${id}b)`}>
        {stem && (
          <>
            <path d="M-40 40C-92 110-120 190-128 330L-104 330C-98 200-70 130-14 62Z" fill={`url(#${id}s)`} />
            <path d="M-112 232C-70 176 22 170 62 214C52 284-18 322-70 306C-98 296-112 268-112 232Z" fill={`url(#${id}l)`} />
            <path d="M-112 232C-56 232-2 244 44 226M-62 234C-56 262-50 280-36 296M-22 238C-12 256-4 268 8 276M-58 232C-44 212-30 200-14 190" fill="none" stroke="#A3AB83" strokeOpacity="0.45" strokeWidth="1.6" />
          </>
        )}
        {layer(BACK, 0.2)}
        {layer(FRONT, 0)}
      </g>
      <circle r={HEAD + 5} fill="#1D0F04" />
      {seeds}
    </svg>
  );
};

export default Sunflower;
