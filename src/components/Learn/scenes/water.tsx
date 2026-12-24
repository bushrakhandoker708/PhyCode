import React from "react";
import { show } from "@/learn/expr";
import { Arrow, CORAL, FORCE, GOLD, GREEN, INK, MUTED, Of, snap, useDrag, type SceneProps } from "./kit";

/** Denser fluid looks heavier. Nothing is calculated from the colour. */
const fluid = (rho: number) => `hsl(${168 - (rho - 700) / 12} ${26 + (rho - 700) / 40}% ${44 - (rho - 700) / 40}%)`;
const wave = (x: number, to: number, y: number) => {
  let d = `M${x} ${y}`;
  for (let at = x; at < to; at += 40) d += `q10 -5 20 0t20 0`;
  return d;
};
const Glass: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => (
  <g fill="none" stroke="#EFE4BF">
    <path d={`M${x} ${y}V${y + h}H${x + w}V${y}`} strokeWidth="5" strokeLinejoin="round" opacity="0.75" />
    <path d={`M${x + 14} ${y + 16}V${y + h - 22}`} strokeWidth="4" strokeLinecap="round" opacity="0.25" />
  </g>
);

/** A block of one cubic metre is pushed into a full tank. What runs over is what it moved aside. */
export const Float: React.FC<SceneProps> = ({ equation, values, result, set }) => {
  const { rho, g, V } = values;
  const top = 170;
  const side = 170;
  const bottom = top + V * side;
  const drag = useDrag(set && ((_, y) => set("V", snap(equation, "V", (y - top) / side))));
  const up = Math.min(150, Math.sqrt(result) * 1.5);
  const cup = { x: 670, y: 190, w: 170, h: 210 };
  const level = V * 170;
  const color = fluid(rho);
  return (
    <g>
      <defs>
        <linearGradient id="deep" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.6" />
          <stop offset="1" stopColor={color} stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C98A3A" />
          <stop offset="1" stopColor="#7A4A14" />
        </linearGradient>
      </defs>
      <Of is="rho"><rect x="90" y={top} width="460" height="230" fill="url(#deep)" /></Of>
      <path d="M550 170 l58 16 v10 l-58 -14z" fill={color} opacity="0.85" />
      {V > 0 && <path d={`M606 188 Q ${cup.x + 46} 190 ${cup.x + 50} ${cup.y + cup.h - level}`} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" opacity="0.75" />}
      <g {...drag} data-testid="grab">
        <rect x={320 - side / 2} y={bottom - side} width={side} height={side} rx="4" fill="url(#wood)" stroke={GOLD} strokeWidth="2" />
        {[0.28, 0.55, 0.8].map((part) => <path key={part} d={`M${320 - side / 2 + 8} ${bottom - side + part * side}q40 -10 78 0t76 -2`} fill="none" stroke="#4A2C0A" opacity="0.45" strokeWidth="2" />)}
        <text x="320" y={bottom - side + 30} textAnchor="middle" fill="#FFF3D0">{set ? "Drag me ↕" : "1 m³"}</text>
      </g>
      {V > 0 && <Of is="V"><rect x={320 - side / 2} y={top} width={side} height={bottom - top} fill={color} opacity="0.42" pointerEvents="none" /></Of>}
      <path d={wave(92, 548, top)} fill="none" stroke="#EFE4BF" strokeWidth="2.5" opacity="0.8" pointerEvents="none" />
      <Glass x={90} y={130} w={460} h={270} />
      <path d="M550 170 l58 16" stroke="#EFE4BF" strokeWidth="4" opacity="0.75" />
      <rect x={cup.x} y={cup.y + cup.h - level} width={cup.w} height={level} fill="url(#deep)" />
      <Glass {...cup} />
      {[0.25, 0.5, 0.75, 1].map((m) => (
        <g key={m} stroke={MUTED}>
          <line x1={cup.x + cup.w - 26} x2={cup.x + cup.w - 6} y1={cup.y + cup.h - m * 170} y2={cup.y + cup.h - m * 170} strokeWidth="2" />
          {m % 0.5 === 0 && <text x={cup.x + cup.w + 10} y={cup.y + cup.h - m * 170 + 6} stroke="none" fill={MUTED}>{m} m³</text>}
        </g>
      ))}
      <text x={cup.x + cup.w / 2} y={cup.y - 24} textAnchor="middle" fill={INK}>Water moved aside</text>
      {V > 0 && <Of is="B"><Arrow x={320} y={Math.max(bottom, top + 40) + up * 0.15} dx={0} dy={-up} color={CORAL} label="B" width={8} /></Of>}
      {V > 0 && <Of is="g"><Arrow x={cup.x + cup.w / 2} y={cup.y + cup.h - up * 0.85} dx={0} dy={up} color={FORCE} width={8} /></Of>}
      {V > 0 && <text x={cup.x - 14} y={cup.y + cup.h + 30} textAnchor="end" fill={FORCE}>its weight</text>}
      <text x="112" y="382" fill={INK}>{show(rho)} kg/m³, g = {show(g)} m/s²</text>
    </g>
  );
};

/** A diver in deep water. The gauge and the arrows show the same pressure. */
export const Depth: React.FC<SceneProps> = ({ equation, values, result, set }) => {
  const { rho, h } = values;
  const top = 70;
  const y = top + h * 34;
  const drag = useDrag(set && ((_, at) => set("h", snap(equation, "h", (at - top) / 34))));
  const size = 16 + Math.min(1, result / 325000) * 64;
  const turn = -220 + Math.min(1, result / 325000) * 260;
  const color = fluid(rho);
  return (
    <g>
      <defs>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.7" />
          <stop offset="1" stopColor="#0E120A" />
        </linearGradient>
      </defs>
      <Of is="rho g"><rect x="40" y={top} width="600" height="370" fill="url(#sea)" /></Of>
      {[110, 250, 400, 490].map((x, i) => <path key={x} d={`M${x} ${top}l${-30 + i * 22} 300h${40 + i * 6}L${x + 26} ${top}z`} fill="#F6E6A2" opacity="0.05" />)}
      <path d={wave(40, 640, top)} fill="none" stroke="#EFE4BF" strokeWidth="2.5" opacity="0.8" />
      <path d="M40 440V424q80 -18 160 -4t170 -6t150 8t120 -6V440z" fill="#3A3A20" />
      {Array.from({ length: 11 }, (_, m) => (
        <g key={m} stroke={MUTED} opacity={Math.abs(m - h) < 0.5 ? 1 : 0.55}>
          <line x1="40" x2={m % 5 ? 56 : 68} y1={top + m * 34} y2={top + m * 34} strokeWidth="2" />
          {m % 2 === 0 && <text x="78" y={top + m * 34 + 6} stroke="none" fill={MUTED}>{m} m</text>}
        </g>
      ))}
      <Of is="h"><line x1="200" x2="200" y1={top} y2={y} stroke={GOLD} strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round" /></Of>
      <text x="214" y={(top + y) / 2 + 6} fill={GOLD} className="font-semibold">h = {show(h)} m</text>
      {[[0, -1], [0.87, -0.5], [0.87, 0.5], [0, 1], [-0.87, 0.5], [-0.87, -0.5]].map(([dx, dy]) => (
        <Arrow key={`${dx}${dy}`} x={390 + dx * (34 + size)} y={y + dy * (34 + size)} dx={-dx * size} dy={-dy * size} color={CORAL} />
      ))}
      <g {...drag} data-testid="grab">
        <circle cx="390" cy={y} r="30" fill="#1E1E10" stroke={GOLD} strokeWidth="4" />
        <circle cx="390" cy={y} r="18" fill={GREEN} opacity="0.9" />
        <path d={`M380 ${y - 8}q10 -8 20 0`} stroke="#fff" strokeWidth="3" fill="none" opacity="0.7" />
        <circle cx="390" cy={y} r="44" fill="transparent" />
      </g>
      {set && h < 9 && <text x="390" y={y + 118 > 430 ? y - 100 : y + 58 + size * 2} textAnchor="middle" fill={MUTED}>Drag ↕</text>}
      <g>
        <Of is="P"><circle cx="800" cy="200" r="104" fill="#1E1E10" stroke={MUTED} strokeWidth="5" /></Of>
        {Array.from({ length: 14 }, (_, i) => {
          const a = ((-220 + i * 20) * Math.PI) / 180;
          return <line key={i} x1={800 + 88 * Math.cos(a)} y1={200 + 88 * Math.sin(a)} x2={800 + (i % 2 ? 80 : 72) * Math.cos(a)} y2={200 + (i % 2 ? 80 : 72) * Math.sin(a)} stroke={MUTED} strokeWidth="3" />;
        })}
        <line x1="800" y1="200" x2={800 + 74 * Math.cos((turn * Math.PI) / 180)} y2={200 + 74 * Math.sin((turn * Math.PI) / 180)} stroke={CORAL} strokeWidth="6" strokeLinecap="round" />
        <circle cx="800" cy="200" r="10" fill={GOLD} />
        <text x="800" y="262" textAnchor="middle" fill={INK} className="font-semibold">{show(Number((result / 1000).toPrecision(3)))} kPa</text>
        <text x="800" y="344" textAnchor="middle" fill={MUTED}>Extra pressure</text>
      </g>
    </g>
  );
};
