import React, { useEffect, useRef, useState } from "react";
import { EARTH_G, MOON_G, throwRange, type Scene } from "@/learn/mysteries";

/**
 * The scene for each mystery, drawn from the real numbers. Before the guess it shows the setup, still.
 * After the guess it plays in real time (or jumps to the end with reduced motion).
 */
const GOLD = "rgb(var(--action))";
const INK = "rgb(var(--ink))";
const MUTED = "rgb(var(--muted))";
const LINE = "rgb(var(--line))";
const W = 360;
const H = 240;

/** Seconds of real time each scene needs to finish, from its physics. */
const DURATION: Record<Scene, number> = {
  drop: Math.sqrt((2 * 20) / EARTH_G),
  float: 3,
  throw: (2 * 20 * Math.sin(Math.PI / 3)) / EARTH_G,
  brake: (60 / 3.6) / ((30 / 3.6) ** 2 / 10),
  jump: (2 * Math.sqrt(2 * EARTH_G * 0.5)) / MOON_G,
  pull: 2.5,
  orbit: 4,
};

export function useClock(running: boolean, scene: Scene) {
  const [t, setT] = useState(0);
  const frame = useRef(0);
  useEffect(() => {
    if (!running) return setT(0);
    const end = DURATION[scene];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setT(end);
    const start = performance.now();
    const step = (now: number) => {
      const s = Math.min(end, (now - start) / 1000);
      setT(s);
      if (s < end) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [running, scene]);
  return { t, done: t >= DURATION[scene] };
}

const Label: React.FC<{ x: number; y: number; children: React.ReactNode; anchor?: "start" | "middle" | "end"; color?: string }> = ({ x, y, children, anchor = "middle", color = MUTED }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize="11" fill={color} fontFamily="inherit">
    {children}
  </text>
);
const Ground: React.FC<{ y?: number }> = ({ y = 212 }) => <line x1="10" x2={W - 10} y1={y} y2={y} stroke={LINE} strokeWidth="2" />;

function Drop({ t }: { t: number }) {
  const fall = Math.min(20, 0.5 * EARTH_G * t * t);
  const y = 30 + (fall / 20) * 170;
  return (
    <>
      <Ground />
      <line x1="60" x2="60" y1="30" y2="212" stroke={LINE} strokeDasharray="3 5" />
      <Label x={52} y={34} anchor="end">20 m</Label>
      <circle cx="140" cy={y - 12} r="13" fill="#2b2b2b" stroke={INK} strokeWidth="1.5" />
      <circle cx="132" cy={y - 16} r="2" fill={INK} />
      <circle cx="138" cy={y - 18} r="2" fill={INK} />
      <circle cx="230" cy={y - 7} r="7" fill="#c9d65a" />
      <Label x={140} y={228}>bowling ball</Label>
      <Label x={230} y={228}>tennis ball</Label>
      <Label x={330} y={34} anchor="end" color={INK}>{t.toFixed(2)} s</Label>
    </>
  );
}

function Float({ t }: { t: number }) {
  const k = Math.min(1, t / 3);
  const water = 120;
  const nailY = water - 20 + k * 95;
  // The ship settles with about 600 / 1025 of its height under water.
  const hull = 40;
  const sink = (600 / 1025) * hull;
  const shipY = water - hull + sink * (1 - Math.cos(Math.min(1, k * 1.5) * Math.PI) * (1 - k) * 0.3);
  return (
    <>
      <rect x="10" y={water} width={W - 20} height={H - water - 18} fill="rgb(70 110 140 / 0.45)" />
      <line x1="10" x2={W - 10} y1={water} y2={water} stroke="rgb(140 190 220)" />
      <path d={`M 150 ${shipY} L 310 ${shipY} L 290 ${shipY + hull} L 170 ${shipY + hull} Z`} fill="#6b6f72" stroke={INK} strokeWidth="1.5" />
      <rect x="215" y={shipY - 22} width="30" height="22" fill="#8b8f92" />
      <rect x="60" y={nailY} width="4" height="22" fill="#9aa0a6" />
      <rect x="55" y={nailY} width="14" height="3" fill="#9aa0a6" />
      <Label x={62} y={water - 30}>nail</Label>
      <Label x={230} y={water - 50}>ship</Label>
    </>
  );
}

function Throw({ t }: { t: number }) {
  const R = throwRange(20, 30);
  const sx = 290 / (R * 1.05);
  const path = (deg: number, until: number) => {
    const a = (deg * Math.PI) / 180;
    const pts: string[] = [];
    const end = Math.min(until, (2 * 20 * Math.sin(a)) / EARTH_G);
    for (let s = 0; s <= end + 1e-9; s += end / 40 || 1) {
      const x = 20 * Math.cos(a) * s;
      const y = 20 * Math.sin(a) * s - 0.5 * EARTH_G * s * s;
      pts.push(`${30 + x * sx},${212 - y * sx}`);
    }
    return { d: pts.length > 1 ? `M ${pts.join(" L ")}` : "", last: pts[pts.length - 1]?.split(",").map(Number) ?? [30, 212] };
  };
  const low = path(30, t);
  const high = path(60, t);
  return (
    <>
      <Ground />
      <path d={low.d} fill="none" stroke={MUTED} strokeWidth="2" strokeDasharray="4 4" />
      <path d={high.d} fill="none" stroke={GOLD} strokeWidth="2" />
      <circle cx={low.last[0]} cy={low.last[1]} r="5" fill={MUTED} />
      <circle cx={high.last[0]} cy={high.last[1]} r="5" fill={GOLD} />
      <circle cx="30" cy="212" r="3" fill={INK} />
      <Label x={70} y={200}>30°</Label>
      <Label x={48} y={170} color={GOLD}>60°</Label>
      {t > 0 && <Label x={30 + R * sx} y={230}>{R.toFixed(1)} m</Label>}
    </>
  );
}

function Brake({ t }: { t: number }) {
  const a = (30 / 3.6) ** 2 / 10;
  const dist = (v: number) => {
    const u = v / 3.6;
    const s = Math.min(t, u / a);
    return u * s - 0.5 * a * s * s;
  };
  const sx = 300 / 22;
  const Car: React.FC<{ y: number; x: number; color: string; label: string }> = ({ y, x, color, label }) => (
    <g>
      <rect x={20 + x * sx - 30} y={y - 16} width="30" height="12" rx="3" fill={color} />
      <circle cx={20 + x * sx - 24} cy={y - 3} r="3" fill={INK} />
      <circle cx={20 + x * sx - 6} cy={y - 3} r="3" fill={INK} />
      <Label x={20 + x * sx - 15} y={y - 22}>{label}</Label>
    </g>
  );
  return (
    <>
      <line x1="20" x2="20" y1="60" y2="215" stroke={INK} strokeDasharray="2 3" />
      <Label x={22} y={56} anchor="start">brakes on</Label>
      <Ground y={110} />
      <Ground y={200} />
      <Car y={110} x={dist(30)} color={MUTED} label="30 km/h" />
      <Car y={200} x={dist(60)} color={GOLD} label="60 km/h" />
      {[5, 10, 15, 20].map((m) => (
        <Label key={m} x={20 + m * sx} y={226}>{m} m</Label>
      ))}
    </>
  );
}

function Jump({ t }: { t: number }) {
  const v = Math.sqrt(2 * EARTH_G * 0.5);
  const height = (g: number) => {
    const s = t % ((2 * v) / g);
    return Math.max(0, v * s - 0.5 * g * s * s);
  };
  const earth = t < (2 * v) / EARTH_G ? height(EARTH_G) : 0;
  const moon = Math.max(0, v * t - 0.5 * MOON_G * t * t);
  const sy = 40;
  const Person: React.FC<{ x: number; h: number; color: string }> = ({ x, h, color }) => {
    const y = 212 - h * sy;
    return (
      <g stroke={color} strokeWidth="2.5" strokeLinecap="round" fill="none">
        <circle cx={x} cy={y - 34} r="5" />
        <line x1={x} y1={y - 29} x2={x} y2={y - 12} />
        <line x1={x} y1={y - 12} x2={x - 5} y2={y} />
        <line x1={x} y1={y - 12} x2={x + 5} y2={y} />
        <line x1={x - 7} y1={y - 22} x2={x + 7} y2={y - 22} />
      </g>
    );
  };
  return (
    <>
      <Ground />
      {[1, 2, 3].map((m) => (
        <g key={m}>
          <line x1="20" x2={W - 20} y1={212 - m * sy} y2={212 - m * sy} stroke={LINE} strokeDasharray="2 6" />
          <Label x={30} y={208 - m * sy} anchor="start">{m} m</Label>
        </g>
      ))}
      {t > 0.16 && <line x1="100" x2="160" y1={212 - 0.5 * sy} y2={212 - 0.5 * sy} stroke={MUTED} strokeWidth="2" />}
      {t > v / MOON_G && (
        <>
          <line x1="220" x2="280" y1={212 - ((v * v) / (2 * MOON_G)) * sy} y2={212 - ((v * v) / (2 * MOON_G)) * sy} stroke={GOLD} strokeWidth="2" />
          <Label x={286} y={216 - ((v * v) / (2 * MOON_G)) * sy} anchor="start" color={GOLD}>{((v * v) / (2 * MOON_G)).toFixed(1)} m</Label>
        </>
      )}
      <Person x={130} h={earth} color={MUTED} />
      <Person x={250} h={moon} color={GOLD} />
      <Label x={130} y={230}>Earth</Label>
      <Label x={250} y={230} color={GOLD}>Moon</Label>
    </>
  );
}

function Pull({ t }: { t: number }) {
  const k = Math.min(1, t / 2.5);
  const r = 2 + 2 * k;
  const px = 70; // pixels per Earth radius
  const cx = 20;
  const x = cx + r * px;
  const force = 120 * (4 / (r * r));
  return (
    <>
      <circle cx={cx} cy="120" r={px} fill="rgb(70 120 160)" />
      <Label x={cx + 30} y={124} color={INK}>Earth</Label>
      {[2, 4].map((n) => (
        <g key={n}>
          <line x1={cx + n * px} x2={cx + n * px} y1="60" y2="180" stroke={LINE} strokeDasharray="2 5" />
          <Label x={cx + n * px} y={196}>{n} radii</Label>
        </g>
      ))}
      {k > 0 && <line x1={cx + 2 * px - 8} x2={cx + 2 * px - 128} y1="140" y2="140" stroke={GOLD} strokeOpacity="0.35" strokeWidth="3" markerEnd="url(#tip)" />}
      <rect x={x - 6} y="114" width="12" height="12" fill={INK} />
      <line x1={x - 8} x2={x - 8 - force} y1="120" y2="120" stroke={GOLD} strokeWidth="3" markerEnd="url(#tip)" />
      <Label x={x - 8 - force / 2} y={108} color={GOLD}>pull</Label>
    </>
  );
}

function Orbit({ t }: { t: number }) {
  const angle = (t / 4) * Math.PI * 2 - Math.PI / 2;
  const r = 85;
  const x = 180 + r * Math.cos(angle);
  const y = 122 + r * Math.sin(angle);
  return (
    <>
      <circle cx="180" cy="122" r="38" fill="rgb(70 120 160)" />
      <circle cx="180" cy="122" r={r} fill="none" stroke={LINE} strokeDasharray="3 5" />
      <rect x={x - 16} y={y - 16} width="18" height="18" fill={GOLD} transform={`rotate(${(angle * 180) / Math.PI} ${x} ${y})`} />
      <rect x={x + 6} y={y - 4} width="7" height="7" fill={INK} />
      <Label x={180} y={232}>heavy (gold) and light (white), same height</Label>
    </>
  );
}

const SCENES: Record<Scene, React.FC<{ t: number }>> = { drop: Drop, float: Float, throw: Throw, brake: Brake, jump: Jump, pull: Pull, orbit: Orbit };

const MysteryScene: React.FC<{ scene: Scene; t: number; label: string }> = ({ scene, t, label }) => {
  const Drawn = SCENES[scene];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={label} data-testid="mystery-scene">
      <defs>
        <marker id="tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill={GOLD} />
        </marker>
      </defs>
      <Drawn t={t} />
    </svg>
  );
};

export default MysteryScene;
