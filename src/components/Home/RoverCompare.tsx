import Link from "next/link";
import React, { useMemo, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import TerrainMap from "@/components/Mission/TerrainMap";
import { missionMap, routeEnergy, search, type SearchName } from "@/mission/rover";

const CHOICES: [SearchName, string][] = [["bfs", "Fewest moves (BFS)"], ["dijkstra", "Least energy (Dijkstra)"]];

/** The rover map of the Last Signal mission with the two routes that its searches really find. Every number is calculated here, in the browser. */
export default function RoverCompare({ className = "" }: { className?: string }) {
  const map = useMemo(() => missionMap(), []);
  const routes = useMemo(
    () =>
      Object.fromEntries(
        CHOICES.map(([name]) => {
          const path = search(name, map.grid, map.start, map.goal).path ?? [];
          return [name, { path, moves: Math.max(0, path.length - 1), energy: routeEnergy(map.grid, path) }];
        }),
      ) as Record<SearchName, { path: [number, number][]; moves: number; energy: number }>,
    [map],
  );
  const [shown, setShown] = useState<SearchName>("bfs");
  const bfs = routes.bfs;
  const dij = routes.dijkstra;
  const saved = bfs.energy - dij.energy;
  const share = bfs.energy ? ((saved / bfs.energy) * 100).toFixed(1) : "0";
  return (
    <section className={className} aria-labelledby="rover" data-testid="rover-compare">
      <div className="grid items-center gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <p className="font-semibold text-link">Physics changes the algorithm</p>
          <h2 id="rover" className="mt-1 text-4xl leading-tight sm:text-5xl">The shortest path isn&apos;t always the cheapest.</h2>
          <p className="mt-4 text-lg leading-relaxed">
            A rover on the Moon pays for every slope. Breadth-first search finds the fewest moves; Dijkstra&apos;s algorithm finds the least energy.
          </p>
          <div className="mt-5 flex flex-wrap gap-3" role="group" aria-label="Route on the map">
            {CHOICES.map(([name, label]) => (
              <button key={name} type="button" aria-pressed={shown === name} onClick={() => setShown(name)} className={`${secondaryAction} text-lg aria-pressed:border-link aria-pressed:text-link`} data-testid={`rover-${name}`}>
                {label}
              </button>
            ))}
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4 text-lg" data-testid="rover-numbers">
            <div className="border-t border-line pt-2"><dt className="text-muted">BFS</dt><dd>{bfs.moves} moves, {bfs.energy} energy</dd></div>
            <div className="border-t border-line pt-2"><dt className="text-muted">Dijkstra</dt><dd>{dij.moves} moves, {dij.energy} energy</dd></div>
          </dl>
          <p className="mt-4 text-xl leading-snug text-link" data-testid="rover-saved">
            {dij.moves - bfs.moves} extra moves save {saved} energy ({share}%).
          </p>
          <Link href="/mission/last-signal" className="mt-4 inline-flex min-h-[44px] items-center text-lg underline underline-offset-4 hover:text-link">Write the rover&apos;s search yourself →</Link>
        </div>
        <TerrainMap grid={map.grid} start={map.start} goal={map.goal} route={routes[shown].path} label={`Moon terrain with the ${shown === "bfs" ? "fewest-moves" : "least-energy"} route drawn: ${routes[shown].moves} moves, ${routes[shown].energy} energy.`} />
      </div>
    </section>
  );
}
