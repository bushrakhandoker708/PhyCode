import React, { useEffect, useId, useMemo, useRef, useState } from "react";

/**
 * A cloud you can change: the ground's temperature and humidity set where rising air reaches its dew point (the cloud base),
 * and a drop's size against the rising air decides whether it falls as rain. A simple model drawn in SVG, not a weather forecast.
 */

/** Dew point in °C from the Magnus formula (constants as in Lawrence, 2005). */
export function dewPoint(t: number, rh: number): number {
  const g = Math.log(rh / 100) + (17.62 * t) / (243.12 + t);
  return (243.12 * g) / (17.62 - g);
}
/** Height of the cloud base above the ground, in metres: about 125 m for each °C between temperature and dew point. */
export const cloudBase = (t: number, rh: number) => Math.max(0, 125 * (t - dewPoint(t, rh)));

/**
 * Fall speed of a water drop in still air, in m/s, for a diameter in mm.
 * Below 0.1 mm Stokes' law; from 0.6 mm the fit of Atlas and others (1973) to Gunn and Kinzer's measurements; a straight line between.
 */
export function fallSpeed(d: number): number {
  const stokes = (x: number) => ((2 / 9) * 1000 * 9.81 * (x / 2000) ** 2) / 1.8e-5;
  const atlas = (x: number) => 9.65 - 10.3 * Math.exp(-0.6 * x);
  if (d <= 0.1) return stokes(d);
  if (d >= 0.6) return atlas(Math.min(d, 5.8));
  return stokes(0.1) + ((d - 0.1) / 0.5) * (atlas(0.6) - stokes(0.1));
}

const SIZES = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 3, 4, 5];
const label = (d: number) => (d < 0.1 ? `${d * 1000} µm` : `${d} mm`);
const what = (d: number) => (d < 0.1 ? "a cloud droplet" : d < 0.5 ? "drizzle" : "a raindrop");

export default function RainLab({ onChange }: { onChange?: (values: { t: number; rh: number; drop: number; updraft: number; base: number; falls: boolean }) => void }) {
  const [t, setT] = useState(25);
  const [rh, setRh] = useState(60);
  const [size, setSize] = useState(6); // 1 mm
  const [updraft, setUpdraft] = useState(1);
  const id = useId();
  const drop = SIZES[size];
  const td = dewPoint(t, rh);
  const base = cloudBase(t, rh);
  const v = fallSpeed(drop);
  const falls = v > updraft;
  const net = v - updraft;
  useEffect(() => onChange?.({ t, rh, drop, updraft, base, falls }), [t, rh, drop, updraft, base, falls, onChange]);

  // The picture: 0 to 4 km of air above the ground.
  const W = 640;
  const H = 360;
  const ground = H - 40;
  const top = 20;
  const km = (m: number) => ground - (Math.min(m, 4000) / 4000) * (ground - top);
  const cloudY = km(base);
  const still = useReducedMotion();
  const [phase, setPhase] = useState(0);
  const frame = useRef(0);
  useEffect(() => {
    if (still) return;
    let last = performance.now();
    const step = (now: number) => {
      setPhase((p) => (p + (now - last) / 1000) % 1000);
      last = now;
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [still]);
  const drops = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ x: 250 + i * 34, offset: (i * 0.37) % 1 })), []);
  // Drops are drawn moving at their real speed relative to the ground, sped up 40 times; a held-up droplet drifts up slowly.
  const speedPx = Math.max(-40, Math.min(160, net * 40 * ((ground - top) / 4000) * 10));
  const span = ground - cloudY;

  return (
    <figure className="rounded-lg bg-surface/85 p-4 sm:p-6" data-testid="rain-lab">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-labelledby={`${id}-say`}>
        <defs>
          <linearGradient id={`${id}-sky`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#1d2a2f" />
            <stop offset="1" stopColor="#32402f" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width={W} height={ground} fill={`url(#${id}-sky)`} />
        {[0, 1000, 2000, 3000, 4000].map((m) => (
          <g key={m}>
            <line x1="44" x2={W} y1={km(m)} y2={km(m)} stroke="#e8e0c8" strokeOpacity="0.12" />
            <text x="6" y={km(m) + 4} fill="#cfc6a8" fontSize="12">{m / 1000} km</text>
          </g>
        ))}
        {/* The sun warms the ground, water evaporates and the moist air rises. */}
        <circle cx="90" cy="60" r="22" fill="#e9b949" />
        {[0, 1, 2].map((i) => {
          const y = still ? ground - 30 - i * 40 : ground - ((phase * 30 + i * 50) % Math.max(40, span));
          return <path key={i} d={`M ${120 + i * 30} ${y + 18} q 6 -9 0 -18`} stroke="#9fd0d6" strokeWidth="2" fill="none" opacity="0.8" />;
        })}
        <text x="104" y={ground - 8} fill="#9fd0d6" fontSize="12">water evaporates</text>
        {base < 4000 ? (
          <g data-testid="rain-cloud">
            {[0, 1, 2, 3, 4].map((i) => (
              <ellipse key={i} cx={240 + i * 70} cy={cloudY - 12 - (i % 2) * 10} rx="70" ry="26" fill="#e8e0c8" opacity="0.85" />
            ))}
            <line x1="44" x2={W} y1={cloudY} y2={cloudY} stroke="#e9b949" strokeDasharray="6 5" />
            <text x={W - 8} y={cloudY + 16} textAnchor="end" fill="#e9b949" fontSize="13">cloud base ≈ {Math.round(base / 10) * 10} m</text>
          </g>
        ) : (
          <text x={W / 2} y={top + 30} textAnchor="middle" fill="#e9b949" fontSize="14">Too dry: rising air would not reach its dew point below 4 km</text>
        )}
        {base < 4000 &&
          drops.map(({ x, offset }, i) => {
            const along = still ? offset : (((phase * speedPx) / Math.max(span, 1) + offset) % 1 + 1) % 1;
            const y = falls ? cloudY + along * span : cloudY - 6 - along * 30;
            const r = Math.max(1.5, Math.min(6, 1.5 + Math.log10(drop * 100) * 1.8));
            return <ellipse key={i} cx={x} cy={y} rx={r * 0.8} ry={r} fill="#9fd0d6" opacity={falls ? 0.9 : 0.6} />;
          })}
        <rect x="0" y={ground} width={W} height={H - ground} fill="#3d3a22" />
        <text x="6" y={H - 14} fill="#cfc6a8" fontSize="12">ground at {t} °C, humidity {rh}%</text>
      </svg>
      <figcaption id={`${id}-say`} className="mt-4 text-lg" role="status" data-testid="rain-say">
        Dew point {td.toFixed(1)} °C, so rising air turns to cloud at about <strong>{Math.round(base / 10) * 10} m</strong>. {what(drop)[0].toUpperCase() + what(drop).slice(1)} of {label(drop)} falls at {v < 0.1 ? `${(v * 100).toFixed(1)} cm/s` : `${v.toFixed(2)} m/s`} in still air;{" "}
        {falls ? (
          <span data-testid="rain-outcome">the air rises at {updraft} m/s, so it <strong>falls out of the cloud as rain</strong>.</span>
        ) : (
          <span data-testid="rain-outcome">the air rises at {updraft} m/s, so it is <strong>held up in the cloud</strong>.</span>
        )}
      </figcaption>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <Slider id={`${id}-t`} name="Ground temperature" value={t} min={0} max={40} step={1} unit="°C" set={setT} testid="rain-t" />
        <Slider id={`${id}-rh`} name="Humidity" value={rh} min={10} max={100} step={1} unit="%" set={setRh} testid="rain-rh" />
        <Slider id={`${id}-d`} name="Drop size" value={size} min={0} max={SIZES.length - 1} step={1} unit="" shown={label(drop)} set={setSize} testid="rain-drop" />
        <Slider id={`${id}-u`} name="Rising air (updraft)" value={updraft} min={0} max={10} step={0.5} unit="m/s" set={setUpdraft} testid="rain-updraft" />
      </div>
      <p className="mt-4 text-sm text-muted">
        A simple model: the cloud base uses about 125 m per °C between temperature and dew point, for heap clouds made by air rising from the ground. Fall speeds follow
        Stokes&apos; law for the smallest droplets and a fit to measured raindrops (Atlas and others, 1973) from 0.6 mm, with a straight line between. The motion is sped up
        so you can see it. This is a picture of the physics, not a forecast.
      </p>
    </figure>
  );
}

const Slider: React.FC<{ id: string; name: string; value: number; min: number; max: number; step: number; unit: string; shown?: string; set: (v: number) => void; testid: string }> = ({ id, name, value, min, max, step, unit, shown, set, testid }) => (
  <label htmlFor={id} className="block">
    <span className="flex justify-between gap-3">
      <span>{name}</span>
      <span className="font-semibold tabular-nums">{shown ?? `${value} ${unit}`}</span>
    </span>
    <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} className="mt-2 w-full accent-[#e9b949]" data-testid={testid} />
  </label>
);

function useReducedMotion() {
  const [still, setStill] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setStill(query.matches);
    const change = () => setStill(query.matches);
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  return still;
}
