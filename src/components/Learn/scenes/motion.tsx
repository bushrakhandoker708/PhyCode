import React, { useState } from "react";
import { show } from "@/learn/expr";
import { Arrow, CORAL, FORCE, GOLD, GREEN, INK, MUTED, niceStep, Of, snap, useDrag, W, type SceneProps } from "./kit";

type Moving = SceneProps & { time: number };
const round = (x: number, digits = 3) => show(Number(x.toPrecision(digits)));

/** The ground with metre marks that move past, so the object can stay in the picture. */
const Ground: React.FC<{ y: number; left: number; pixels: number; step: number }> = ({ y, left, pixels, step }) => {
  const first = Math.ceil(left / step) * step;
  const marks = Array.from({ length: Math.ceil(W / (step * pixels)) + 1 }, (_, i) => first + i * step);
  return (
    <g>
      <defs>
        <linearGradient id="evening" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#16160B" />
          <stop offset="1" stopColor="#464A32" />
        </linearGradient>
      </defs>
      <rect width={W} height={y} fill="url(#evening)" />
      <circle cx="690" cy={y - 60} r="46" fill="#E2B943" opacity="0.16" />
      <path d={`M0 ${y}V${y - 70}q120 -60 250 -20t260 -10t240 10t210 -30V${y}z`} fill="#353620" opacity="0.75" />
      <path d={`M0 ${y}V${y - 26}q160 -40 330 -6t330 -8t300 -4V${y}z`} fill="#252514" opacity="0.8" />
      <rect x="0" y={y} width={W} height="120" fill="#353620" />
      <line x1="0" x2={W} y1={y} y2={y} stroke="#ADA783" strokeWidth="3" />
      {marks.map((m) => (
        <g key={m} transform={`translate(${(m - left) * pixels} ${y})`}>
          <line y2={14} stroke={MUTED} strokeWidth="3" />
          <text y="42" textAnchor="middle" fill={MUTED}>{show(Number(m.toPrecision(6)))} m</text>
        </g>
      ))}
    </g>
  );
};

/** A crate of the size of its mass, on wheels. The wheels turn with the distance that was really covered. */
const Crate: React.FC<{ x: number; y: number; size: number; turn: number; label?: string }> = ({ x, y, size, turn, label }) => (
  <g>
    <defs>
      <linearGradient id="crate" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#D3DCA8" />
        <stop offset="1" stopColor="#7C8557" />
      </linearGradient>
    </defs>
    <ellipse cx={x} cy={y + 2} rx={size * 0.66} ry="7" fill="#000" opacity="0.4" />
    <rect x={x - size / 2} y={y - size - 14} width={size} height={size} rx="6" fill="url(#crate)" stroke="#1E1E10" strokeWidth="2" />
    <path d={`M${x - size / 2 + 8} ${y - size - 6}h${size - 16}M${x - size / 2 + 8} ${y - 24}h${size - 16}`} stroke="#EFE4BF" opacity="0.5" strokeWidth="3" />
    {[-0.3, 0.3].map((part) => (
      <g key={part} transform={`translate(${x + part * size} ${y - 12}) rotate(${turn})`}>
        <circle r="12" fill="#1E1E10" stroke={MUTED} strokeWidth="3" />
        <path d="M-8 0h16M0 -8v16" stroke={MUTED} strokeWidth="2" />
      </g>
    ))}
    {label && <text x={x} y={y - size - 26} textAnchor="middle" fill={INK} className="font-semibold">{label}</text>}
  </g>
);

/** Start and constant acceleration. The shadows stand at equal times. */
export const Car: React.FC<Moving> = ({ values, time }) => {
  const { u, a, t } = values;
  const at = (s: number) => u * s + (a * s * s) / 2;
  const turning = a !== 0 && -u / a > 0 && -u / a < t ? at(-u / a) : 0;
  const ends = [0, at(t), turning];
  const [low, high] = [Math.min(...ends), Math.max(...ends)];
  const pixels = 620 / Math.max(high - low, 10);
  const left = low - 130 / pixels;
  const px = (s: number) => (s - left) * pixels;
  const x = px(at(time));
  const v = u + a * time;
  const long = (v / Math.max(20, Math.abs(u), Math.abs(u + a * t))) * 214;
  return (
    <g>
      <Ground y={340} left={left} pixels={pixels} step={niceStep(W / pixels)} />
      <Of is="t">
        {Array.from({ length: 9 }, (_, i) => (t * i) / 8).filter((s) => s <= time).map((s) => (
          <rect key={s} x={px(at(s)) - 32} y="262" width="64" height="64" rx="6" fill={GREEN} opacity="0.14" />
        ))}
      </Of>
      <Of is="u">
        <line x1={px(0)} x2={px(0)} y1="150" y2="340" stroke={MUTED} strokeDasharray="3 8" strokeWidth="2" />
        <text x={px(0)} y="138" textAnchor="middle" fill={MUTED}>start</text>
      </Of>
      <Of is="s"><line x1={px(0)} x2={x} y1="340" y2="340" stroke={GOLD} strokeWidth="6" /></Of>
      <Crate x={x} y={340} size={64} turn={at(time) * 60} />
      {/* Both start at the centre of mass, on one line. The shorter one is drawn over the longer one. */}
      {(Math.abs(a * 24) < Math.abs(long) ? ["v", "a"] : ["a", "v"]).map((is) => <Of key={is} is={is}><Arrow x={x} y={298} dx={is === "v" ? long : a * 24} dy={0} color={is === "v" ? GOLD : CORAL} label={is} width={6} dot above={is === "a"} /></Of>)}
      <text x="40" y="56" fill={INK} className="font-semibold">{round(at(time))} m from the start, at {round(v)} m/s</text>
    </g>
  );
};

/** Pixels for one m/s², the same for every push and every mass. */
const ACROSS = 5.5;
/** The same push on another mass. */
export const Push: React.FC<Moving> = ({ equation, values, result, set, time }) => {
  const size = 46 + Math.sqrt(values.m) * 11;
  const s = (result * time * time) / 2;
  const pixels = 30;
  const left = s - 340 / pixels;
  const edge = 340 - size / 2;
  const length = values.F * 2.1;
  const drag = useDrag(set && ((x) => set("F", snap(equation, "F", (edge - x) / 2.1))));
  return (
    <g>
      <Ground y={340} left={left} pixels={pixels} step={5} />
      <Of is="m"><Crate x={340} y={340} size={size} turn={s * 70} label={`${show(values.m)} kg`} /></Of>
      <Of is="F"><Arrow x={edge - length} y={340 - size / 2 - 10} dx={length} dy={0} color={GOLD} width={7} /></Of>
      <g {...drag} data-testid="grab">
        <circle cx={edge - length} cy={340 - size / 2 - 10} r="14" fill={GOLD} stroke="#1E1E10" strokeWidth="3" />
        <circle cx={edge - length} cy={340 - size / 2 - 10} r="40" fill="transparent" />
      </g>
      <text x={Math.max(30, edge - length)} y={340 - size / 2 - 44} fill={GOLD} className="font-semibold">F = {show(values.F)} N</text>
      <Of is="a"><Arrow x={340} y={340 - size / 2 - 10} dx={result * ACROSS} dy={0} color={CORAL} label="a" width={6} dot /></Of>
      <text x="500" y="56" fill={INK}>After {time.toFixed(1)} s: {round(result * time)} m/s, {round(s)} m</text>
      {set && <text x={40} y="56" fill={MUTED}>Drag the gold dot ↔</text>}
    </g>
  );
};

/** A moving object, with what its motion carries: energy grows with v², momentum with v and its direction. */
export const Roll: React.FC<Moving> = ({ equation, values, result, set, time }) => {
  const { m, v } = values;
  const energy = equation.id === "kinetic-energy";
  const size = 46 + Math.sqrt(m) * 11;
  const s = v * time;
  const from = energy ? 300 : 480;
  const factor = energy ? 18 : 12;
  const left = s - from / 24;
  // The speed starts at the centre of mass.
  const edge = from;
  const y = 340 - size / 2 - 10;
  const drag = useDrag(set && ((x) => set("v", snap(equation, "v", energy ? Math.max(0, (x - from) / factor) : (x - from) / factor))));
  // The gauge changes its full mark, so that a small result can still be seen.
  const full = energy ? ([100, 1000, 10000].find((most) => result <= most) ?? 10000) : ([100, 1000].find((most) => Math.abs(result) <= most) ?? 1000);
  const share = result / full;
  return (
    <g>
      <Ground y={340} left={left} pixels={24} step={5} />
      {Math.abs(v) > 1 && [0, 1, 2].map((i) => <line key={i} x1={(v < 0 ? from + size / 2 : from - size / 2) - Math.sign(v) * 14} x2={(v < 0 ? from + size / 2 : from - size / 2) - Math.sign(v) * (14 + Math.abs(v) * (4 + i))} y1={y - 20 + i * 20} y2={y - 20 + i * 20} stroke="#EFE4BF" strokeWidth="3" strokeLinecap="round" opacity="0.3" />)}
      <Of is="m"><Crate x={from} y={340} size={size} turn={s * 70} label={`${show(m)} kg`} /></Of>
      <Of is="v"><Arrow x={edge} y={y} dx={v * factor} dy={0} color={GOLD} width={7} dot /></Of>
      <g {...drag} data-testid="grab">
        <circle cx={edge + v * factor} cy={y} r="12" fill={GOLD} stroke="#1E1E10" strokeWidth="3" />
        <circle cx={edge + v * factor} cy={y} r="40" fill="transparent" />
      </g>
      <text x={edge + v * factor + (v < 0 ? -20 : 20)} y={y - 20} textAnchor={v < 0 ? "end" : "start"} fill={GOLD} className="font-semibold">v = {show(v)} m/s</text>
      {set && <text x="40" y="440" fill={MUTED}>Drag the gold dot ↔</text>}
      {energy ? (
        <g>
          <Of is="E"><path d="M800 60v230h90v-230" fill="none" stroke={MUTED} strokeWidth="4" />
          <rect x="804" y={290 - Math.max(share * 226, result ? 2 : 0)} width="82" height={Math.max(share * 226, result ? 2 : 0)} fill={GOLD} /></Of>
          {[0.25, 0.5, 0.75, 1].map((part) => <text key={part} x="790" y={296 - part * 226} textAnchor="end" fill={MUTED}>{show(part * full)} J</text>)}
          <text x="845" y="42" textAnchor="middle" fill={GOLD} className="font-semibold">{round(result, 4)} J</text>
          {v > 0 && [1, 2].map((times) => <text key={times} x="40" y={20 + times * 34} fill={times === 1 ? INK : MUTED}>{times === 1 ? `At ${show(v)} m/s: ${round(result, 4)} J` : `At ${show(v * 2)} m/s it would be ${round(result * 4, 4)} J`}</text>)}
        </g>
      ) : (
        <g>
          <text x="480" y="46" textAnchor="middle" fill={GOLD} className="font-semibold">p = {round(result, 4)} kg·m/s</text>
          <line x1="80" x2="880" y1="86" y2="86" stroke={MUTED} opacity="0.5" />
          <line x1="480" x2="480" y1="66" y2="106" stroke={MUTED} strokeWidth="3" />
          <text x="80" y="128" fill={MUTED}>−{full}</text>
          <text x="880" y="128" textAnchor="end" fill={MUTED}>{full}</text>
          <Of is="p"><Arrow x={480} y={86} dx={share * 400} dy={0} color={GOLD} width={12} /></Of>
        </g>
      )}
    </g>
  );
};

/** The whole flight, its two speeds and a measuring line that the student can move along the path. */
export const Throw: React.FC<Moving & { probe: number; setProbe: (part: number) => void }> = ({ equation, values, result, set, time, probe, setProbe }) => {
  const { v, angle, g } = values;
  const rad = (angle * Math.PI) / 180;
  const total = (2 * v * Math.sin(rad)) / g;
  const top = (v * Math.sin(rad)) ** 2 / (2 * g);
  const scale = Math.min(760 / Math.max(result, 1), 270 / Math.max(top, 1), 40);
  const [ox, oy] = [90, 380];
  const at = (t: number): [number, number] => [ox + v * Math.cos(rad) * t * scale, oy - (v * Math.sin(rad) * t - (g * t * t) / 2) * scale];
  const line = (until: number) => Array.from({ length: 61 }, (_, i) => at((until * i) / 60)).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  const aim = useDrag(set && ((x, y) => set("angle", snap(equation, "angle", (Math.atan2(Math.max(0, oy - y), Math.max(0, x - ox)) * 180) / Math.PI))));
  const across = v * Math.cos(rad) * total * scale;
  const measure = useDrag(total > 0 && across > 20 ? (x) => setProbe(Math.min(1, Math.max(0, (x - ox) / across))) : undefined);
  const [bx, by] = at(time);
  const [mx, my] = at(total * probe);
  const vx = v * Math.cos(rad);
  const vy = v * Math.sin(rad) - g * time;
  const long = 150 / Math.max(v, 1);
  const step = niceStep(820 / scale, 8);
  const [pointed, setPointed] = useState(false);
  return (
    <g>
      {Array.from({ length: 9 }, (_, i) => i * step).filter((m) => ox + m * scale < 940).map((m) => (
        <g key={m}>
          <line x1={ox + m * scale} x2={ox + m * scale} y1="40" y2={oy + 10} stroke={MUTED} opacity="0.14" />
          <text x={ox + m * scale} y={oy + 36} textAnchor="middle" fill={MUTED}>{show(m)} m</text>
        </g>
      ))}
      {Array.from({ length: 8 }, (_, i) => (i + 1) * step).filter((m) => oy - m * scale > 40).map((m) => (
        <g key={m}>
          <line x1={ox} x2="940" y1={oy - m * scale} y2={oy - m * scale} stroke={MUTED} opacity="0.14" />
          <text x={ox - 14} y={oy - m * scale + 7} textAnchor="end" fill={MUTED}>{show(m)}</text>
        </g>
      ))}
      <line x1="30" x2="940" y1={oy} y2={oy} stroke="#ADA783" strokeWidth="3" />
      <Of is="R"><line x1={ox} x2={ox + across} y1={oy} y2={oy} stroke={GOLD} strokeWidth="5" /></Of>
      <Of is="g"><path d={line(total)} fill="none" stroke={GREEN} strokeWidth="3" strokeDasharray="3 9" opacity="0.7" /></Of>
      <path d={line(time)} fill="none" stroke={GREEN} strokeWidth="5" />
      {Array.from({ length: 11 }, (_, i) => (total * i) / 10).filter((t) => t <= time).map((t) => <circle key={t} cx={at(t)[0]} cy={at(t)[1]} r="4" fill={INK} opacity="0.6" />)}
      <g {...measure} data-testid="measure" onPointerEnter={() => setPointed(true)} onPointerLeave={() => setPointed(false)}>
        <line x1={mx} x2={mx} y1={my} y2={oy} stroke={FORCE} strokeWidth="2" strokeDasharray="4 6" />
        <rect x={mx - 24} y={Math.min(my, oy) - 20} width="48" height={oy - my + 34} fill="transparent" />
        <circle cx={mx} cy={my} r={pointed ? 12 : 9} fill="none" stroke={FORCE} strokeWidth="4" />
      </g>
      {time < total && (
        <g>
          <Arrow x={bx} y={by} dx={vx * long} dy={0} color={FORCE} label="vx" />
          <Arrow x={bx} y={by} dx={0} dy={-vy * long} color={GREEN} label="vy" />
          <Arrow x={bx} y={by} dx={vx * long} dy={-vy * long} color={GOLD} label="v" width={4} />
        </g>
      )}
      <circle cx={bx} cy={by} r="12" fill={GOLD} stroke="#1E1E10" strokeWidth="3" />
      <g {...aim} data-testid="grab">
        <Of is="v angle"><line x1={ox} y1={oy} x2={ox + 74 * Math.cos(rad)} y2={oy - 74 * Math.sin(rad)} stroke="#ADA783" strokeWidth="20" strokeLinecap="round" /></Of>
        <line x1={ox} y1={oy} x2={ox + 74 * Math.cos(rad)} y2={oy - 74 * Math.sin(rad)} stroke="#464A32" strokeWidth="12" strokeLinecap="round" />
        <circle cx={ox + 74 * Math.cos(rad)} cy={oy - 74 * Math.sin(rad)} r="26" fill="transparent" />
      </g>
      <circle cx={ox} cy={oy} r="16" fill="#66694B" stroke="#ADA783" strokeWidth="3" />
      {set && <text x="40" y="446" fill={MUTED}>Drag the launcher to aim, and the ring to measure</text>}
    </g>
  );
};
