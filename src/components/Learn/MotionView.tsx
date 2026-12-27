import React from "react";
import type { Motion, Quantity, Track } from "@/learn/calculus";
import { show } from "@/learn/expr";
import { Arrow, CORAL, GOLD, GREEN, INK, MUTED, niceStep, useDrag } from "./scenes/kit";

export const LOOK: Record<Quantity, { name: string; unit: string; color: string }> = {
  position: { name: "Position", unit: "m", color: GREEN },
  velocity: { name: "Velocity", unit: "m/s", color: GOLD },
  acceleration: { name: "Acceleration", unit: "m/s²", color: CORAL },
};
export const ORDER: Quantity[] = ["position", "velocity", "acceleration"];
const real = (list: (number | null)[]) => list.filter((v): v is number => v !== null);
const short = (x: number) => show(Number(x.toPrecision(3)));

/** Room for a few values far away would make everything else flat, as 1/t does near 0. The graph then shows the middle 96 %. */
function range(list: (number | null)[]): [number, number] {
  const sorted = real(list).sort((a, b) => a - b);
  if (!sorted.length) return [0, 1];
  const cut = Math.floor(sorted.length * 0.02);
  const [inLow, inHigh] = [sorted[cut], sorted[sorted.length - 1 - cut]];
  const wild = sorted[sorted.length - 1] - sorted[0] > 12 * (inHigh - inLow || 1);
  let [low, high] = wild ? [inLow, inHigh] : [sorted[0], sorted[sorted.length - 1]];
  low = Math.min(0, low);
  high = Math.max(0, high);
  if (high - low < 1e-9) high = low + 1;
  return [low, high];
}

const W = 900;
const LEFT = 96;
const RIGHT = 24;
const TALL = 190;

/** Three graphs over one time line. The line through the first curve is as steep as the value in the second. */
export const MotionGraphs: React.FC<{ track: Track; index: number; onMove: (index: number) => void; letter: string }> = ({ track, index, onMove, letter }) => {
  const last = track.t.length - 1;
  const until = track.t[last];
  const px = (t: number) => LEFT + (t / until) * (W - LEFT - RIGHT);
  const drag = useDrag((x) => onMove(Math.round(Math.min(1, Math.max(0, (x - LEFT) / (W - LEFT - RIGHT))) * last)));
  const now = track.t[index];
  return (
    <svg viewBox={`0 0 ${W} ${3 * TALL + 60}`} role="img" aria-label={`Position, velocity and acceleration from 0 to ${short(until)} s. At ${short(now)} s: ${ORDER.map((id) => `${LOOK[id].name.toLowerCase()} ${track[id][index] === null ? "has no value" : `${short(track[id][index]!)} ${LOOK[id].unit}`}`).join(", ")}.`} className="night w-full select-none rounded-lg bg-paper font-sans text-[18px] max-sm:text-[26px]" data-testid="motion-graphs">
      {ORDER.map((id, row) => {
        const { name, unit, color } = LOOK[id];
        const values = track[id];
        const [low, high] = range(values);
        const top = row * TALL + 44;
        const bottom = (row + 1) * TALL;
        const py = (y: number) => bottom - ((y - low) / (high - low)) * (bottom - top);
        let pen = false;
        const path = values
          .map((y, i) => {
            if (y === null || y < low - (high - low) || y > high + (high - low)) return (pen = false), "";
            const point = `${pen ? "L" : "M"}${px(track.t[i]).toFixed(1)} ${Math.min(bottom + 6, Math.max(top - 6, py(y))).toFixed(1)}`;
            pen = true;
            return point;
          })
          .join("");
        const value = values[index];
        const slope = row < 2 ? track[ORDER[row + 1]][index] : null;
        const reach = until / 9;
        return (
          <g key={id}>
            <text x={LEFT} y={top - 16} fill={color} className="font-semibold">
              {name} {id === "position" ? letter : id === "velocity" ? "v" : "a"} ({unit})
            </text>
            <text x={W - RIGHT} y={top - 16} textAnchor="end" fill={color} className="font-mono">{value === null ? "no value here" : `${short(value)} ${unit}`}</text>
            <line x1={LEFT} x2={W - RIGHT} y1={py(0)} y2={py(0)} stroke={MUTED} opacity="0.6" />
            {[low, high].filter((y) => Math.abs(y) > (high - low) * 0.05).map((y) => <text key={y} x={LEFT - 12} y={py(y) + 6} textAnchor="end" fill={MUTED}>{short(y)}</text>)}
            <text x={LEFT - 12} y={py(0) + 6} textAnchor="end" fill={MUTED}>0</text>
            {id === "velocity" && value !== null && (
              <path d={`M${px(0)} ${py(0)}${values.slice(0, index + 1).map((y, i) => (y === null ? "" : `L${px(track.t[i]).toFixed(1)} ${Math.min(bottom, Math.max(top, py(y))).toFixed(1)}`)).join("")}L${px(now)} ${py(0)}Z`} fill={color} opacity="0.14" />
            )}
            <path d={path} fill="none" stroke={color} strokeWidth="4" strokeLinejoin="round" />
            {value !== null && slope !== null && (
              <line x1={px(now - reach)} x2={px(now + reach)} y1={py(value - slope * reach)} y2={py(value + slope * reach)} stroke={INK} strokeWidth="2" strokeDasharray="8 6" clipPath={`url(#row${row})`} />
            )}
            <clipPath id={`row${row}`}><rect x={LEFT} y={top - 8} width={W - LEFT - RIGHT} height={bottom - top + 16} /></clipPath>
            {value !== null && <circle cx={px(now)} cy={Math.min(bottom, Math.max(top, py(value)))} r="8" fill={color} stroke="rgb(var(--paper))" strokeWidth="3" />}
          </g>
        );
      })}
      {[0, 0.25, 0.5, 0.75, 1].map((part) => <text key={part} x={px(until * part)} y={3 * TALL + 44} textAnchor={part === 1 ? "end" : "middle"} fill={MUTED}>{short(until * part)} s</text>)}
      <g {...drag} data-testid="time-line">
        <line x1={px(now)} x2={px(now)} y1="30" y2={3 * TALL + 14} stroke={GOLD} strokeWidth="3" />
        <path d={`M${px(now) - 11} 14h22l-11 16z`} fill={GOLD} />
        <rect x={LEFT - 20} y="0" width={W - LEFT - RIGHT + 40} height={3 * TALL + 20} fill="transparent" />
      </g>
    </svg>
  );
};

/** The motion itself, on one line. Heights go up, everything else goes to the right. */
export const MotionScene: React.FC<{ motion: Motion; track: Track; index: number }> = ({ motion, track, index }) => {
  const up = /[hyz]/i.test(motion.letter);
  const [low, high] = range(track.position);
  const span = high - low;
  const long = up ? 300 : 740;
  const at = (s: number) => ((s - low) / span) * long;
  const place = (s: number): [number, number] => (up ? [450, 350 - at(s)] : [80 + at(s), 190]);
  const step = niceStep(span, up ? 5 : 8);
  const marks = Array.from({ length: 14 }, (_, i) => Math.ceil(low / step) * step + i * step).filter((m) => m <= high + step * 0.01);
  const s = track.position[index];
  const size = (id: Quantity) => Math.max(...real(track[id]).map(Math.abs), 1e-9);
  const [v, a] = [track.velocity[index], track.acceleration[index]];
  const ghosts = Array.from({ length: 12 }, (_, i) => Math.round((i * (track.t.length - 1)) / 12)).filter((i) => i < index);
  return (
    <svg viewBox={`0 0 ${W} ${up ? 400 : 270}`} role="img" aria-label={`A ball at ${s === null ? "no place that can be calculated" : `${short(s)} m`} after ${short(track.t[index])} s`} className="night w-full select-none rounded-lg bg-paper font-sans text-[18px] max-sm:text-[26px]">
      {up ? <line x1="450" x2="450" y1="30" y2="360" stroke={MUTED} strokeWidth="3" /> : <line x1="40" x2="860" y1="212" y2="212" stroke="#ADA783" strokeWidth="3" />}
      {marks.map((m) => {
        const [x, y] = place(m);
        return (
          <g key={m} stroke={MUTED}>
            {up ? <line x1="436" x2="464" y1={y} y2={y} strokeWidth="2" /> : <line x1={x} x2={x} y1="212" y2="224" strokeWidth="2" />}
            <text x={up ? 424 : x} y={up ? y + 6 : 250} textAnchor={up ? "end" : "middle"} stroke="none" fill={MUTED}>{short(m)} m</text>
          </g>
        );
      })}
      {ghosts.map((i) => track.position[i] !== null && <circle key={i} cx={place(track.position[i]!)[0]} cy={place(track.position[i]!)[1]} r="20" fill={GREEN} opacity="0.13" />)}
      {s !== null && (
        <g>
          <circle cx={place(s)[0]} cy={place(s)[1]} r="22" fill="url(#ball)" />
          <defs>
            <radialGradient id="ball" cx="0.35" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#E6EBCB" />
              <stop offset="1" stopColor="#66694B" />
            </radialGradient>
          </defs>
          {/* Both start at the middle of the ball, on one line. The shorter one is drawn over the longer one. */}
          {[{ id: "v", part: v === null ? 0 : v / size("velocity"), color: GOLD }, { id: "a", part: a === null ? 0 : a / size("acceleration"), color: CORAL }]
            .sort((one, two) => Math.abs(two.part) - Math.abs(one.part))
            .map((q) => <Arrow key={q.id} x={place(s)[0]} y={place(s)[1]} dx={up ? 0 : q.part * 130} dy={up ? -q.part * 100 : 0} color={q.color} label={q.id} dot above={!up && q.id === "a"} />)}
        </g>
      )}
    </svg>
  );
};
