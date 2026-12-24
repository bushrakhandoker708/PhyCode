import React from "react";
import { G } from "@/learn/equations";
import { show } from "@/learn/expr";
import { Arrow, CORAL, FORCE, GOLD, GREEN, INK, MUTED, Of, snap, useDrag, type SceneProps } from "./kit";

const STARS = Array.from({ length: 70 }, (_, i) => ({ x: (i * 137.5) % 960, y: (i * 89.3) % 460, r: 0.6 + ((i * 7) % 10) / 9 }));
const Sky = () => (
  <g fill="#EFE4BF">
    {STARS.map(({ x, y, r }) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} opacity={0.15 + r * 0.2} />)}
  </g>
);
const Ball: React.FC<{ id: string; x: number; y: number; r: number; light: string; dark: string; bands?: boolean }> = ({ id, x, y, r, light, dark, bands }) => (
  <g>
    <defs>
      <radialGradient id={id} cx="0.34" cy="0.3" r="0.85">
        <stop offset="0" stopColor={light} />
        <stop offset="0.65" stopColor={dark} />
        <stop offset="1" stopColor="#120E05" />
      </radialGradient>
    </defs>
    <circle cx={x} cy={y} r={r * 1.22} fill={light} opacity="0.07" />
    <circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
    {bands && [-0.45, -0.1, 0.28].map((b) => <ellipse key={b} cx={x} cy={y + b * r} rx={r * Math.sqrt(1 - b * b) * 0.96} ry={r * 0.07} fill="#3A2408" opacity="0.25" />)}
  </g>
);

/** One probe near a planet. Its arrow has the true length, beside the length at r = 1. */
export const Pull: React.FC<SceneProps> = ({ equation, values, result, set }) => {
  const unit = 170;
  const x = 150 + values.r * unit;
  const drag = useDrag(set && ((at) => set("r", snap(equation, "r", (at - 150) / unit))));
  return (
    <g>
      <Sky />
      {[1, 2, 3, 4].map((r) => (
        <g key={r}>
          <path d={`M${150 + r * unit * Math.cos(0.62)} ${230 - Math.min(225, r * unit * Math.sin(0.62))}A${r * unit} ${r * unit} 0 0 1 ${150 + r * unit * Math.cos(0.62)} ${230 + Math.min(225, r * unit * Math.sin(0.62))}`} fill="none" stroke={GOLD} strokeDasharray="3 10" opacity={Math.abs(r - values.r) < 0.13 ? 0.9 : 0.35} strokeWidth="2" />
          <text x={150 + r * unit} y="438" textAnchor="middle" fill={MUTED}>r = {r}</text>
        </g>
      ))}
      <Ball id="world" x={150} y={230} r={98} light="#F1D875" dark="#A96719" bands />
      <Of is="r"><line x1="150" y1="230" x2={x} y2="230" stroke={INK} strokeWidth="2" strokeDasharray="2 8" /></Of>
      <g {...drag} data-testid="grab">
        <circle cx={x} cy="230" r="44" fill="transparent" />
        <path d={`M${x - 40} 222h22v16h-22zM${x + 18} 222h22v16h-22z`} fill="#66694B" stroke="#EFE4BF" strokeWidth="1.5" />
        <rect x={x - 16} y="212" width="32" height="36" rx="4" fill={GREEN} />
        <circle cx={x} cy="230" r="7" fill="#1E1E10" />
      </g>
      <Of is="g"><Arrow x={x - 44} y={230} dx={-Math.max(150 * result, 8)} dy={0} color={CORAL} width={9} /></Of>
      <text x={x} y="186" textAnchor={x > 780 ? "end" : "middle"} fill={INK} className="font-semibold">pull {show(result)}</text>
      {set && <text x={x} y="290" textAnchor="middle" fill={MUTED}>Drag ↔</text>}
      <g transform="translate(40 40)">
        <line x1="0" x2="150" y1="0" y2="0" stroke={MUTED} strokeWidth="5" opacity="0.5" />
        <line x1="0" x2={150 * result} y1="18" y2="18" stroke={CORAL} strokeWidth="8" />
        <text x="162" y="6" fill={MUTED}>at r = 1</text>
        <text x="162" y="28" fill={CORAL}>here</text>
      </g>
    </g>
  );
};

/** Two masses. The two forces are always equally large, and each points at the other mass. */
export const Pair: React.FC<SceneProps> = ({ equation, values, result, set }) => {
  const { m1, m2, r } = values;
  const left = 170;
  const x = left + (r / 8e8) * 660;
  const radius = (m: number) => 18 + Math.cbrt(m / 1e25) * 72;
  const drag = useDrag(set && ((at) => set("r", snap(equation, "r", ((at - left) / 660) * 8e8))));
  const size = Math.min((x - left) * 0.46, 26 + Math.max(0, Math.log10(result / 1e18)) * 34);
  return (
    <g>
      <Sky />
      <line x1={left} x2={x} y1="230" y2="230" stroke={MUTED} strokeWidth="2" strokeDasharray="2 8" />
      <Of is="m1"><Ball id="m1" x={left} y={230} r={radius(m1)} light="#F1D875" dark="#A96719" bands /></Of>
      <g {...drag} data-testid="grab">
        <Of is="m2"><Ball id="m2" x={x} y={230} r={radius(m2)} light="#E6EBCB" dark="#66694B" /></Of>
        <circle cx={x} cy="230" r={Math.max(44, radius(m2))} fill="transparent" />
      </g>
      <g pointerEvents="none">
        <Of is="F">
          <Arrow x={left} y={230} dx={size} dy={0} color={CORAL} width={8} />
          <Arrow x={x} y={230} dx={-size} dy={0} color={CORAL} width={8} />
        </Of>
      </g>
      <text x={left} y={230 + radius(m1) + 38} textAnchor="middle" fill={INK}>m₁ = {show(m1)} kg</text>
      <text x={Math.min(x, 860)} y={230 + radius(m2) + 38} textAnchor="middle" fill={INK}>m₂ = {show(m2)} kg</text>
      <Of is="r"><path d={`M${left} 70v-14h${x - left}v14`} fill="none" stroke={GOLD} strokeWidth="2" /></Of>
      <text x={(left + x) / 2} y="42" textAnchor="middle" fill={GOLD} className="font-semibold">r = {show(r / 1000)} km</text>
      <text x="480" y="424" textAnchor="middle" fill={MUTED}>Both forces are {show(result)} N. An arrow gets one step longer when the force is ten times larger.</text>
    </g>
  );
};

/** A satellite on a circle, with the sideways speed and the pull that bends its path. */
export const Orbit: React.FC<SceneProps & { time: number; length: number }> = ({ equation, values, result, set, time, length }) => {
  const reach = 92 + (values.r / 4.3e7) * 118;
  const turn = (time / length) * 2 * Math.PI;
  const [cx, cy] = [330, 230];
  const [x, y] = [cx + reach * Math.cos(turn), cy - reach * Math.sin(turn)];
  const drag = useDrag(set && ((ax, ay) => set("r", snap(equation, "r", ((Math.hypot(ax - cx, ay - cy) - 92) / 118) * 4.3e7))));
  const fast = 34 + (result / 10200) * 80;
  const pull = (G * values.M) / values.r ** 2;
  const bar = 20 + Math.min(1, pull / 10) * 60;
  return (
    <g>
      <Sky />
      <circle cx={cx} cy={cy} r={reach} fill="none" stroke={GOLD} strokeWidth="2" strokeDasharray="3 9" />
      <path d={`M${cx + reach} ${cy}A${reach} ${reach} 0 ${turn > Math.PI ? 1 : 0} 0 ${x} ${y}`} fill="none" stroke={GREEN} strokeWidth="4" opacity="0.8" />
      <Of is="M"><Ball id="planet" x={cx} y={cy} r={44 + (values.M / 1e25) * 26} light="#F1D875" dark="#A96719" bands /></Of>
      <Of is="r"><line x1={cx} y1={cy} x2={x} y2={y} stroke={INK} strokeWidth="2" strokeDasharray="2 8" /></Of>
      <Of is="v"><Arrow x={x} y={y} dx={-Math.sin(turn) * fast} dy={-Math.cos(turn) * fast} color={CORAL} label="v" width={6} /></Of>
      <Arrow x={x} y={y} dx={-Math.cos(turn) * bar} dy={Math.sin(turn) * bar} color={FORCE} width={5} />
      <g {...drag} data-testid="grab">
        <circle cx={x} cy={y} r="40" fill="transparent" />
        <circle cx={x} cy={y} r="13" fill={GREEN} stroke="#1E1E10" strokeWidth="3" />
      </g>
      <g transform="translate(640 120)" fill={INK}>
        <text fill={CORAL} className="font-semibold">v = {show(Number(result.toPrecision(4)))} m/s</text>
        <text y="38" fill={FORCE}>pull = {show(Number(pull.toPrecision(3)))} m/s²</text>
        <text y="92">One round takes</text>
        <text y="122" className="font-semibold">{show(Number((length / 3600).toPrecision(3)))} hours</text>
        <text y="176" fill={MUTED}>Sizes are not to scale.</text>
      </g>
    </g>
  );
};
