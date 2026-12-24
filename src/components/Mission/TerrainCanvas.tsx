import { useEffect, useMemo, useRef } from "react";
import type { Cell, Grid } from "@/mission/rover";

type Rgb = [number, number, number];
const CRATER: Rgb = [10, 12, 8];
/** Brighter gold is dearer ground, as on the mission map. */
const ground = (cost: number): Rgb => (cost === 0 ? CRATER : [30 + cost * 13, 27 + cost * 11, 14 + cost * 3.4]);
const SEEN: Rgb = [127, 179, 204];
const WAITING: Rgb = [159, 210, 138];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export interface Trail {
  cells: Cell[];
  color: string;
  dashed?: boolean;
}

/** The terrain with one picture point for each cell, so that ten thousand cells stay quick to draw. Routes and marks lie over it as lines. */
export default function TerrainCanvas({ grid, start, goal, order = [], step = order.length, joined, trails = [], label }: { grid: Grid; start: Cell; goal: Cell; order?: Cell[]; step?: number; joined?: Map<number, number>; trails?: Trail[]; label: string }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const canvas = useRef<HTMLCanvasElement>(null);
  const examinedAt = useMemo(() => {
    const at = new Int32Array(rows * cols).fill(-1);
    order.forEach(([r, c], i) => {
      const k = r * cols + c;
      if (k >= 0 && k < at.length && at[k] < 0) at[k] = i;
    });
    return at;
  }, [order, rows, cols]);
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g) return;
    const image = g.createImageData(cols, rows);
    for (let k = 0; k < rows * cols; k++) {
      let color = ground(grid[Math.floor(k / cols)][k % cols]);
      const found = joined?.get(k);
      if (examinedAt[k] >= 0 && examinedAt[k] < step) color = mix(color, SEEN, 0.6);
      else if (found !== undefined && step > 0 && found <= step) color = mix(color, WAITING, 0.7);
      image.data.set([color[0], color[1], color[2], 255], k * 4);
    }
    g.putImageData(image, 0, 0);
  }, [grid, rows, cols, examinedAt, joined, step]);
  const unit = Math.max(rows, cols) / 100;
  return (
    <div className="relative w-full overflow-hidden rounded" style={{ aspectRatio: `${cols} / ${rows}` }} role="img" aria-label={label}>
      <canvas ref={canvas} width={cols} height={rows} className="absolute inset-0 h-full w-full" style={{ imageRendering: "pixelated" }} />
      <svg viewBox={`0 0 ${cols} ${rows}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
        {trails.map(({ cells, color, dashed }, i) => (
          <polyline key={i} points={cells.map(([r, c]) => `${c + 0.5},${r + 0.5}`).join(" ")} fill="none" stroke={color} strokeWidth={1.7 * unit} strokeDasharray={dashed ? `${3 * unit} ${2.4 * unit}` : undefined} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        <circle cx={start[1] + 0.5} cy={start[0] + 0.5} r={2.2 * unit} fill="#5E8FA8" stroke="#fff" strokeWidth={0.6 * unit} />
        <rect x={goal[1] + 0.5 - 2 * unit} y={goal[0] + 0.5 - 2 * unit} width={4 * unit} height={4 * unit} fill="#c9573a" stroke="#fff" strokeWidth={0.6 * unit} />
      </svg>
    </div>
  );
}
