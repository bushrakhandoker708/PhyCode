import React, { useEffect, useState } from "react";
import { BLOCK, crushAfter, crushOf, energyOf, lessonById } from "@/learn/lessons";
import { BLUE, Car, GOLD, GREEN, INK, LINE, MUTED, Over, Picture, Piece, Slider, StoryBar, Strip, T, calm, clamp, num, part, useClip, useFrames, useStory } from "./kit";
import type { OpenProps, PlayProps, StoryProps } from "./types";

const lesson = lessonById("kinetic-energy")!;
const MASS = 1000;
const APPROACH = 0.6;
const PX = 35;
const WALL = 900;
const BLOCKS = 5;

/** Two cars and two equal rows of blocks. `s` is the time after the touch, in real seconds. */
const Lane: React.FC<{ y: number; v: number; s: number; color: string; count: boolean }> = ({ y, v, s, color, count }) => {
  const flat = s > 0 ? crushAfter(MASS, v, s) : 0;
  const blocks = Array.from({ length: BLOCKS }, (_, i) => clamp(flat - i));
  const wide = blocks.map((f) => 40 - PX * f);
  const left = WALL - wide.reduce((a, b) => a + b, 0);
  const nose = s <= 0 ? left + s * v * PX : left;
  let x = left;
  const done = Math.round(flat * 1e6) / 1e6;
  return (
    <g>
      <rect x={-600} y={y} width={W2 + 1200} height={10} fill="#2b2b1f" />
      <rect x={WALL} y={y - 92} width={660} height={92} fill="#3a392b" />
      <path d={`M ${WALL} ${y - 92} V ${y}`} stroke={LINE} strokeWidth={3} />
      {wide.map((w, i) => {
        const at = x;
        x += w;
        const f = blocks[i];
        return (
          <g key={i}>
            <rect x={at + 1} y={y - 74} width={w - 2} height={74} rx={2} fill={f > 0 ? GOLD : "#6d6646"} stroke="#17170f" strokeWidth={1} />
            {[18, 37, 56].map((h) => <path key={h} d={`M ${at + 1} ${y - h} L ${at + w / 2} ${y - h - 7} L ${at + w - 1} ${y - h}`} fill="none" stroke="#17170f" strokeOpacity={0.55} strokeWidth={2} />)}
          </g>
        );
      })}
      <Car x={nose - 1} y={y} s={PX} color={color} rolled={(nose - left) / PX} />
      <T x={24} y={y - 112} fill={color}>{num(v)} m/s</T>
      {count && <T x={W2 - 16} y={y - 112} end fill={GOLD}>{num(Math.floor(done))} {Math.floor(done) === 1 ? "block" : "blocks"} flat{done >= crushOf(MASS, v) ? `: ${num(energyOf(MASS, v))} J` : ""}</T>}
    </g>
  );
};
const W2 = 960;
export const EnergyOpen: React.FC<OpenProps> = ({ reveal }) => {
  // The approach is shown five times slower, the crash ten times slower.
  const near = useClip(3, !reveal);
  const hit = useClip(4.4, reveal);
  const s = reveal ? hit.t / 10 : -APPROACH * (1 - near.t / 3);
  return (
    <div ref={(reveal ? hit : near).box} className="space-y-3">
      <Picture label={reveal ? "The slow car presses 1 block flat, the fast car presses 4 blocks flat" : "Two cars drive towards equal rows of blocks, the gold one twice as fast"}>
        <Lane y={196} v={10} s={s} color={BLUE} count={reveal} />
        <Lane y={412} v={20} s={s} color="#d8a93a" count={reveal} />
      </Picture>
      <p className="flex flex-wrap items-center gap-x-6 text-base text-muted">
        <button type="button" onClick={(reveal ? hit : near).play} className="min-h-[44px] text-lg text-link underline underline-offset-4" data-testid="open-again">Watch again</button>
        <span>{reveal ? "Shown 10 times slower. In a real crash the car bends too." : "Shown 5 times slower."}</span>
      </p>
    </div>
  );
};

/** Squares of energy blocks: one row and column for every 10 m/s, one square for every 1,000 kg. */
const Blocks: React.FC<{ m: number; v: number; x: number; y: number; size: number; color: string; id: string }> = ({ m, v, x, y, size, color, id }) => {
  const side = v / 10;
  const gap = side * size + 14;
  return (
    <g>
      {Array.from({ length: Math.ceil(m / MASS) }, (_, i) => {
        const share = clamp(m / MASS - i);
        return (
          <g key={i}>
            <clipPath id={`${id}${i}`}><rect x={x + i * gap} y={y - side * size} width={side * size * share} height={side * size} /></clipPath>
            <g clipPath={`url(#${id}${i})`}>
              {Array.from({ length: Math.ceil(side) ** 2 }, (_, j) => (
                <rect key={j} x={x + i * gap + (j % Math.ceil(side)) * size + 1} y={y - (Math.floor(j / Math.ceil(side)) + 1) * size + 1} width={size - 2} height={size - 2} rx={3} fill={color} />
              ))}
            </g>
          </g>
        );
      })}
    </g>
  );
};
export const EnergyPlay: React.FC<PlayProps> = ({ knobs: [m, v], set }) => {
  const [road, setRoad] = useState(0);
  const [still, setStill] = useState(false);
  useEffect(() => setStill(calm()), []);
  // The camera drives beside the gold car.
  const box = useFrames(v > 0 && !still, (dt) => setRoad((r) => (r + (v * dt) / 4) % (2240 / 48)));
  const E = energyOf(m, v);
  return (
    <div ref={box} className="space-y-4">
      <Picture label={`${num(m)} kilograms at ${v} metres per second carry ${num(E)} joules, ${num(E / BLOCK, 2)} blocks`}>
        <rect x={-600} y={132} width={2160} height={8} fill="#2b2b1f" />
        {Array.from({ length: 28 }, (_, i) => <rect key={i} x={((((i * 80 - road * 48) % 2240) + 2240) % 2240) - 640} y={135} width={34} height={2.5} fill={MUTED} />)}
        <Car x={330} y={133} s={48} color="#d8a93a" rolled={road} />
        {v > 0 && <g fill={BLUE}><rect x={344} y={92} width={v * 7} height={7} rx={3} /><path d={`M ${344 + v * 7} 84 l 18 11.5 l -18 11.5 Z`} /></g>}
        <T x={380 + v * 7} y={103} fill={BLUE}>{v} m/s</T>
        <T x={24} y={190} fill={BLUE}>10 m/s</T>
        <Blocks m={MASS} v={10} x={24} y={400} size={44} color={BLUE} id="ref" />
        <T x={24} y={428}>50,000 J</T>
        <T x={310} y={190} fill={GOLD}>{num(m)} kg at {v} m/s</T>
        <Blocks m={m} v={v} x={310} y={400} size={44} color={GOLD} id="mine" />
        <T x={310} y={428}>{num(E)} J{E > 0 ? `, ${E === BLOCK ? "just as much" : `${num(E / BLOCK, 2)} times as much`}` : ""}</T>
      </Picture>
      <div className="flex flex-wrap gap-x-8">
        {lesson.knobs.map((k, i) => <Slider key={k.id} {...k} color={i ? BLUE : GREEN} value={[m, v][i]} onChange={(x) => set(i ? [m, x] : [x, v])} />)}
      </div>
    </div>
  );
};

const SIZE = 64;
/** One square of v by v tiles. `half` draws the line from corner to corner and lets the part above it fade. */
const Square: React.FC<{ v: number; x: number; y: number; rows?: number; half?: number; size?: number; tint?: boolean }> = ({ v, x, y, rows = v, half = 0, size = SIZE, tint }) => (
  <g>
    {Array.from({ length: Math.ceil(rows) }, (_, r) =>
      Array.from({ length: v }, (_, c) => (
        <rect key={`${r}-${c}`} x={x + c * size + 1} y={y - (r + 1) * size + 1} width={size - 2} height={size - 2} rx={3} fill={tint && (r < v / 2) !== (c < v / 2) ? "#6fa3c4" : BLUE} opacity={clamp(rows - r) * (half ? 1 - 0.8 * half : 1)} />
      ))
    )}
    {half > 0 && (
      <g opacity={half}>
        <path d={`M ${x} ${y} H ${x + v * size} V ${y - v * size} Z`} fill={GOLD} />
        <path d={`M ${x} ${y} L ${x + v * size} ${y - v * size}`} stroke="#fff3c4" strokeWidth={3} />
        {Array.from({ length: v - 1 }, (_, i) => <path key={i} d={`M ${x + (i + 1) * size} ${y} v ${-(i + 1) * size} M ${x + (i + 1) * size} ${y - (i + 1) * size} H ${x + v * size}`} stroke="#17170f" strokeOpacity={0.5} strokeWidth={2} />)}
      </g>
    )}
  </g>
);
export const EnergyStory: React.FC<StoryProps> = ({ onEnd }) => {
  const clock = useStory(lesson.lines.map((l) => l.secs));
  const [free, setFree] = useState<[number, number]>([4, 2]);
  const { step, p, ended } = clock;
  useEffect(() => {
    if (ended) onEnd?.();
  }, [ended, onEnd]);
  const [m, v] = ended ? free : [step >= 3 ? 4 : 1, step === 2 ? 4 : 2];
  const rows = step === 0 ? 0 : step === 1 ? 2 * part(p, 0.1, 0.8) : v;
  const grown = step === 2 ? part(p, 0.05, 0.3) : 1;
  const half = ended || step > 4 ? 1 : step === 4 ? part(p, 0.35, 0.75) : 0;
  const shown = step === 3 && !ended ? 1 + Math.floor(3 * part(p, 0.15, 0.8) + 1e-6) : m;
  const size = ended && v > 3 ? (v > 4 ? 40 : 50) : SIZE;
  const gap = v * size + 16;
  const [bx, by] = [80, 380];
  const floor = 340;
  const move = step === 2 ? 4 : v;
  const at = ended ? 0 : ((p * lesson.lines[step].secs * move * 26) % 560) - 40;
  return (
    <div ref={clock.box} className="space-y-4" data-testid="story" data-step={clock.step + 1}>
      <p className="min-h-[5.5rem] max-w-4xl text-xl sm:min-h-[3.75rem]" aria-live="polite">{ended ? "Now change the mass and the speed yourself. The gold half of the tiles is the energy." : lesson.lines[step].say}</p>
      <Picture label={`${m} kilograms at ${v} metres per second: ${m * v * v} tiles${half ? `, the gold half is ${num(energyOf(m, v))} joules` : ""}`}>
        <rect x={40} y={96} width={620} height={3} fill={LINE} />
        <g transform={`translate(${ended ? 120 : 80 + at} ${95 - (15 + m * 4)})`}>
          <circle r={15 + m * 4} fill={GREEN} />
          <path d={`M ${-(11 + m * 4)} 0 H ${11 + m * 4}`} stroke="#4f6330" strokeWidth={4} transform={`rotate(${ended ? 0 : (at / (15 + m * 4)) * 57.3})`} />
          <rect x={19 + m * 4} y={-3} width={move * 26} height={6} fill={BLUE} /><path d={`M ${19 + m * 4 + move * 26} -10 l 16 10 l -16 10 Z`} fill={BLUE} />
        </g>
        <T x={936} y={48} end><tspan fill={GREEN}>{m} kg</tspan>, <tspan fill={BLUE}>{v} m/s</tspan></T>
        {step === 0 && !ended && <g><rect x={bx} y={by - 8} width={2 * SIZE * part(p, 0.15, 0.6)} height={8} rx={4} fill={BLUE} /><T x={bx} y={by + 34} fill={BLUE}>v = 2</T></g>}
        {step === 1 && !ended && <g><Square v={2} rows={rows} x={bx} y={by} /><T x={bx} y={by + 34} fill={BLUE}>2 wide, 2 high</T></g>}
        {step === 2 && !ended && (
          <g>
            <g opacity={grown}><Square v={4} x={bx + 200} y={by} tint /></g>
            <Square v={2} x={bx} y={by} />
            <T x={bx} y={by + 34} fill={BLUE}>4 tiles</T><T x={bx + 200} y={by + 34} fill={BLUE} opacity={grown}>16 tiles</T>
            <g opacity={part(p, 0.4, 0.6)} fontWeight={700}>{[0, 1, 2, 3].map((i) => <text key={i} x={bx + 200 + SIZE * (1 + (i % 2) * 2)} y={by - SIZE * (1 + Math.floor(i / 2) * 2) + 11} textAnchor="middle" fontSize={34} fill="#14202a">{i + 1}</text>)}</g>
          </g>
        )}
        {(step >= 3 || ended) && Array.from({ length: shown }, (_, i) => <Square key={i} v={v} x={bx - 30 + i * gap} y={by} half={half} size={size} />)}
        {(step >= 3 || ended) && <T x={bx - 30} y={by + 36}><tspan fill={BLUE}>{shown * v * v} tiles</tspan>{half > 0.5 && <tspan fill={GOLD}>, the gold half is {num(energyOf(m, v))} J</tspan>}</T>}
        {step === 4 && !ended && p > 0.05 && (
          <g opacity={part(p, 0.05, 0.2)}>
            <path d={`M 680 ${floor} H 900 M 680 ${floor} V 170`} stroke={MUTED} strokeWidth={2} />
            <path d={`M 680 ${floor} L ${680 + 200 * part(p, 0.12, 0.45)} ${floor - 140 * part(p, 0.12, 0.45)}`} stroke={BLUE} strokeWidth={6} strokeLinecap="round" />
            <path d={`M 680 ${floor - 70} H 890`} stroke={GOLD} strokeWidth={3} strokeDasharray="8 8" opacity={part(p, 0.4, 0.5)} />
            <T x={940} y={floor + 36} end fill={MUTED}>while pushed</T>
            <T x={690} y={floor - 82} fill={GOLD} opacity={part(p, 0.4, 0.5)}>half of v</T>
          </g>
        )}
      </Picture>
      <Strip
        equation={<><Piece on={half > 0.5} color={GOLD}>E&nbsp;=</Piece><Piece on={half > 0.5} color={GOLD} strong={step === 4 && !ended}><Over top="1" low="2" /></Piece><Piece on={step >= 3} color={GREEN} strong={step === 3}>m</Piece><Piece on color={BLUE} strong={step < 3}>v{(step >= 1) && <sup className="text-[0.6em] not-italic">2</sup>}</Piece></>}
        numbers={half > 0.5 ? <><span style={{ color: GOLD }}>½</span> × <span style={{ color: GREEN }}>{m} kg</span> × <span style={{ color: BLUE }}>({v} m/s)²</span> = <strong style={{ color: GOLD }}>{num(energyOf(m, v))} J</strong></> : step >= 3 ? <><span style={{ color: GREEN }}>{m} kg</span> × <span style={{ color: BLUE }}>({v} m/s)²</span> = {m * v * v} tiles{shown < m && `, now ${shown * v * v}`}</> : step >= 1 ? <span style={{ color: BLUE }}>{v} × {v} = {v * v} tiles</span> : <span style={{ color: BLUE }}>v = 2 m/s</span>}
        python={ended ? "return 0.5 * m * v ** 2" : step === 4 && half <= 0.5 ? "m * v ** 2" : lesson.lines[step].python}
      />
      <StoryBar clock={clock} />
      {ended && (
        <div className="flex flex-wrap gap-x-8" style={{ color: INK }}>
          <Slider id="tile-m" name="Mass" unit="kg" min={1} max={4} step={1} value={free[0]} color={GREEN} onChange={(x) => setFree([x, free[1]])} />
          <Slider id="tile-v" name="Speed" unit="m/s" min={1} max={5} step={1} value={free[1]} color={BLUE} onChange={(x) => setFree([free[0], x])} />
        </div>
      )}
    </div>
  );
};
