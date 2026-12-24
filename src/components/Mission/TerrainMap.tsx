import type { Cell, Grid } from "@/mission/rover";

/**
 * The rover's terrain as a grid: brighter gold is steeper, dearer ground; dark circles are craters.
 * Examined cells, the frontier and a route are drawn over it for the step being shown.
 */
export default function TerrainMap({
  grid,
  start,
  goal,
  examined = [],
  frontier = [],
  route,
  label,
}: {
  grid: Grid;
  start: Cell;
  goal: Cell;
  examined?: Cell[];
  frontier?: Cell[];
  route?: Cell[] | null;
  label: string;
}) {
  const rows = grid.length;
  const cols = grid[0].length;
  const S = 20;
  const seen = new Set(examined.map(([r, c]) => r * cols + c));
  const front = new Set(frontier.map(([r, c]) => r * cols + c));
  const last = examined[examined.length - 1];
  return (
    <svg viewBox={`0 0 ${cols * S} ${rows * S}`} className="w-full rounded" role="img" aria-label={label}>
      {grid.map((row, r) =>
        row.map((cost, c) => {
          const k = r * cols + c;
          return (
            <g key={k}>
              <rect x={c * S} y={r * S} width={S} height={S} fill={cost === 0 ? "#141810" : `hsl(46, ${18 + cost * 5}%, ${11 + cost * 3.6}%)`} />
              {cost === 0 && <circle cx={c * S + S / 2} cy={r * S + S / 2} r={S * 0.36} fill="#0a0c08" stroke="#3b3a2a" />}
              {seen.has(k) && <rect x={c * S + 1} y={r * S + 1} width={S - 2} height={S - 2} fill="#7fb3cc" fillOpacity={0.6} />}
              {front.has(k) && <rect x={c * S + 2} y={r * S + 2} width={S - 4} height={S - 4} fill="none" stroke="#9fd28a" strokeWidth={1.6} />}
            </g>
          );
        }),
      )}
      {last && <rect x={last[1] * S} y={last[0] * S} width={S} height={S} fill="none" stroke="#fff" strokeWidth={2} />}
      {route && route.length > 1 && (
        <polyline points={route.map(([r, c]) => `${c * S + S / 2},${r * S + S / 2}`).join(" ")} fill="none" stroke="#f2c84b" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
      )}
      <circle cx={start[1] * S + S / 2} cy={start[0] * S + S / 2} r={S * 0.4} fill="#5E8FA8" stroke="#fff" strokeWidth={1.5} />
      <rect x={goal[1] * S + 3} y={goal[0] * S + 3} width={S - 6} height={S - 6} fill="#c9573a" stroke="#fff" strokeWidth={1.5} />
    </svg>
  );
}
