import Link from "next/link";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import PhiAvatar from "@/components/Phi/PhiAvatar";
import { useQuill } from "@/components/Phi/PhiProvider";
import { missionMap, routeEnergy, search, type Cell, type SearchName } from "@/mission/rover";

const S = 20;
const STEP_MS = 160;
const LOOK: Record<"bfs" | "dijkstra", { name: string; long: string; colour: string }> = {
  bfs: { name: "BFS", long: "Fewest moves (BFS)", colour: "#7fb3cc" },
  dijkstra: { name: "Dijkstra", long: "Least energy (Dijkstra)", colour: "#f2c94c" },
};
type Route = { path: Cell[]; moves: number; energy: number; spent: number[] };

/** A small rover seen from above: body, mast and four wheels. Decorative; the route says where it is. */
const Rover: React.FC<{ at: Cell; colour: string }> = ({ at, colour }) => (
  <g transform={`translate(${at[1] * S + S / 2} ${at[0] * S + S / 2})`} aria-hidden="true">
    {[[-7, -6], [5, -6], [-7, 4], [5, 4]].map(([x, y], i) => <rect key={i} x={x} y={y} width="3" height="3" rx="0.8" fill="#1b1c18" />)}
    <rect x="-6" y="-5" width="12" height="9" rx="2" fill={colour} stroke="#0c0d0a" strokeWidth="1.2" />
    <rect x="-1" y="-9" width="2" height="5" fill="#d9d4c3" />
    <circle cx="0" cy="-9.5" r="2" fill="#d9d4c3" />
  </g>
);

/** The rover map of the Last Signal mission, with both routes that its searches really find, driven at the same pace. Every number is calculated here. */
export default function RoverCompare({ className = "" }: { className?: string }) {
  const quill = useQuill();
  const map = useMemo(() => missionMap(), []);
  const routes = useMemo(() => {
    const one = (name: SearchName): Route => {
      const path = search(name, map.grid, map.start, map.goal).path ?? [];
      const spent = path.map((_, i) => routeEnergy(map.grid, path.slice(0, i + 1)));
      return { path, moves: Math.max(0, path.length - 1), energy: routeEnergy(map.grid, path), spent };
    };
    return { bfs: one("bfs"), dijkstra: one("dijkstra") };
  }, [map]);
  const last = Math.max(routes.bfs.moves, routes.dijkstra.moves);
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => void (timer.current && window.clearInterval(timer.current)), []);
  const drive = () => {
    if (timer.current) window.clearInterval(timer.current);
    const still = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (still) return void setStep(last);
    setStep(0);
    setRunning(true);
    timer.current = window.setInterval(() => {
      setStep((s) => {
        if (s + 1 >= last) {
          if (timer.current) window.clearInterval(timer.current);
          setRunning(false);
          return last;
        }
        return s + 1;
      });
    }, STEP_MS);
  };
  const done = step >= last;
  const saved = routes.bfs.energy - routes.dijkstra.energy;
  const extra = routes.dijkstra.moves - routes.bfs.moves;
  const share = routes.bfs.energy ? ((saved / routes.bfs.energy) * 100).toFixed(1) : "0";
  const rows = map.grid.length;
  const cols = map.grid[0].length;
  const at = (r: Route) => r.path[Math.min(step, r.path.length - 1)] ?? map.start;
  /** Both rovers start with the same battery: as much as the dearer route needs. */
  const battery = Math.max(routes.bfs.energy, routes.dijkstra.energy);
  const left = (r: Route) => battery - (r.spent[Math.min(step, r.spent.length - 1)] ?? 0);
  const line = (r: Route) => r.path.slice(0, Math.min(step, r.path.length - 1) + 1).map(([y, x]) => `${x * S + S / 2},${y * S + S / 2}`).join(" ");
  return (
    <section className={className} aria-labelledby="rover" data-testid="rover-compare">
      <div className="grid items-center gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <p className="font-semibold text-link">Physics changes the algorithm</p>
          <h2 id="rover" className="mt-1 text-4xl leading-tight sm:text-5xl">The shortest path isn&apos;t always the cheapest.</h2>
          <p className="mt-4 text-lg leading-relaxed">
            A rover on the Moon pays for every slope. Breadth-first search finds the fewest moves; Dijkstra&apos;s algorithm finds the least energy. Both start with the same battery. Drive them at once.
          </p>
          <button type="button" onClick={drive} disabled={running} className={`${secondaryAction} mt-5 text-lg`} data-testid="rover-drive">
            {step ? "Drive them again" : "Drive both rovers"}
          </button>
          <dl className="mt-5 grid grid-cols-2 gap-4 text-lg" data-testid="rover-numbers">
            {(["bfs", "dijkstra"] as const).map((k) => (
              <div key={k} className="border-t-4 pt-2" style={{ borderColor: LOOK[k].colour }}>
                <dt className="text-muted">{LOOK[k].long}</dt>
                <dd>{routes[k].moves} moves, {routes[k].energy} energy</dd>
                <dd className="font-mono text-base text-muted" data-testid={`rover-left-${k}`} aria-hidden={running}>Battery left: {left(routes[k])} of {battery}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xl leading-snug text-link" data-testid="rover-saved">
            {extra} extra moves save {saved} energy ({share}%).
          </p>
          {done && step > 0 && (
            <div className="mt-4 flex items-center gap-3" data-testid="rover-phi">
              {!quill.hidden && <PhiAvatar pose="curious" place="mark" size={48} reducedMotion={quill.quiet} />}
              <p className="rounded-2xl border border-line bg-surface/80 px-4 py-2 leading-snug">Two more steps and we saved {saved} energy units? Interesting…</p>
            </div>
          )}
          <Link href="/mission/last-signal" className="mt-4 inline-flex min-h-[44px] items-center text-lg underline underline-offset-4 hover:text-link">Write the rover&apos;s search yourself →</Link>
        </div>
        <svg viewBox={`0 0 ${cols * S} ${rows * S}`} className="w-full rounded" role="img" aria-label={`Moon terrain. Blue: the fewest-moves route, ${routes.bfs.moves} moves and ${routes.bfs.energy} energy. Gold: the least-energy route, ${routes.dijkstra.moves} moves and ${routes.dijkstra.energy} energy.`}>
          {map.grid.map((row, r) =>
            row.map((cost, c) => (
              <g key={r * cols + c}>
                <rect x={c * S} y={r * S} width={S} height={S} fill={cost === 0 ? "#2a2a28" : `hsl(48, 6%, ${16 + cost * 4.2}%)`} />
                {cost === 0 && <circle cx={c * S + S / 2} cy={r * S + S / 2} r={S * 0.34} fill="#262624" stroke="#3e3d38" strokeWidth="0.8" />}
              </g>
            )),
          )}
          {(["bfs", "dijkstra"] as const).map((k) => (
            <g key={k}>
              <polyline points={routes[k].path.map(([y, x]) => `${x * S + S / 2},${y * S + S / 2}`).join(" ")} fill="none" stroke={LOOK[k].colour} strokeOpacity={0.25} strokeWidth={3} strokeDasharray="4 4" />
              {step > 0 && <polyline points={line(routes[k])} fill="none" stroke={LOOK[k].colour} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />}
            </g>
          ))}
          <circle cx={map.start[1] * S + S / 2} cy={map.start[0] * S + S / 2} r={S * 0.4} fill="none" stroke="#fff" strokeWidth={1.5} />
          <rect x={map.goal[1] * S + 3} y={map.goal[0] * S + 3} width={S - 6} height={S - 6} fill="#c9573a" stroke="#fff" strokeWidth={1.5} />
          <Rover at={at(routes.bfs)} colour={LOOK.bfs.colour} />
          <Rover at={at(routes.dijkstra)} colour={LOOK.dijkstra.colour} />
        </svg>
      </div>
    </section>
  );
}
