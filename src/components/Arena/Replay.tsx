import React, { useEffect, useMemo, useState } from "react";
import TerrainCanvas from "@/components/Mission/TerrainCanvas";
import { SATELLITES, cellsOf, flyBall, hold, launches, roads, roverMaps, sky, targets, visitsOf, type DuelId } from "@/arena/duels";
import { brakeRun } from "@/labs/brake";
import { PLANETS, escapes } from "@/mission/escape";
import type { Cell } from "@/mission/rover";

/** One solution in the picture. Gold and solid is yours, blue and dashed is the other one. */
export interface Side {
  name: string;
  packed: unknown;
}
export const MINE = "#f2c84b";
export const GHOST = "#9cc9e4";
const colors = [MINE, GHOST];
const FAINT = "rgb(var(--muted))";
const LINE = "rgb(var(--line))";

/** What a drawing gets: the solutions, whose packed form was already checked, the round, and the moment from 0 to 1. */
interface Scene {
  seed: number;
  round: number;
  sides: (Side | null)[];
  t: number;
}
const Words: React.FC<{ x: number; y: number; children: React.ReactNode; anchor?: "start" | "middle" | "end"; color?: string }> = ({ x, y, children, anchor = "start", color = FAINT }) => (
  <text x={x} y={y} textAnchor={anchor} fill={color} className="text-[13px] max-sm:text-[22px]">
    {children}
  </text>
);

/** What each side has reached, as ordinary text, so that it stays readable on a phone. */
const Status: React.FC<{ sides: (Side | null)[]; text: (i: number) => string }> = ({ sides, text }) => (
  <p className="mb-2 flex flex-wrap gap-x-8 text-base tabular-nums">
    {sides.map((s, i) => s && <span key={i} style={{ color: colors[i] }}><strong>{s.name}</strong>: {text(i)}</span>)}
  </p>
);

function Rover({ seed, sides, t }: Scene) {
  const { grid, start, goal } = roverMaps(seed)[0];
  const routes = useMemo(() => sides.map((s) => (s ? cellsOf(start, (s.packed as string[][])[0][0]) : [])), [sides, start]);
  const seen = useMemo(() => sides.map((s) => (s ? visitsOf((s.packed as string[])[1]) : [])), [sides]);
  // Both spend energy at the same pace, so the one that needs less arrives first.
  const spent = routes.map((cells) => cells.reduce<number[]>((sum, [r, c], i) => [...sum, i ? sum[i - 1] + grid[r][c] : 0], []));
  const all = Math.max(...spent.map((x) => x[x.length - 1] ?? 0));
  const now = t * all;
  const most = Math.max(...seen.map((x) => x.length));
  return (
    <div className="space-y-4">
      <TerrainCanvas grid={grid} start={start} goal={goal} trails={routes.map((cells, i) => ({ cells: cells.filter((_, k) => spent[i][k] <= now + 1e-9), color: colors[i], dashed: i === 1 })).filter((x) => x.cells.length > 0)} label={sides.map((s, i) => (s ? `${s.name}: ${Math.min(Math.floor(now), spent[i][spent[i].length - 1])} energy used` : "")).join(". ")} />
      <p className="flex flex-wrap gap-x-6 text-base tabular-nums">
        {sides.map((s, i) => s && (
          <span key={i} style={{ color: colors[i] }}>
            {s.name}: {spent[i].filter((x) => x <= now + 1e-9).pop()} energy{now >= spent[i][spent[i].length - 1] ? ", at the base" : ""}
          </span>
        ))}
      </p>
      {most > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {sides.map((s, i) => s && (
            <figure key={i}>
              <figcaption className="mb-1 text-base">
                <strong style={{ color: colors[i] }}>{s.name}</strong> {seen[i].length ? `examined ${Math.min(seen[i].length, Math.round(t * most))} of ${seen[i].length} cells` : "did not call visit(), so the search is not drawn"}
              </figcaption>
              <TerrainCanvas grid={grid} start={start} goal={goal} order={seen[i] as Cell[]} step={Math.round(t * most)} label={`The search of ${s.name}`} />
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

function Escape({ seed, round, sides, t }: Scene) {
  const { planet, low, high } = launches(seed)[round];
  const tests = sides.map((s) => (s ? ((s.packed as [number, number, number[]][])[round][2] ?? []) : []));
  const most = Math.max(1, ...tests.map((x) => x.length));
  const X = (v: number) => 40 + (Math.min(high, Math.max(low, v)) - low) / (high - low) * 560;
  const total = (i: number) => (sides[i]!.packed as [number, number, number[]][])[round][1];
  const drawn = (i: number) => tests[i].slice(0, Math.round(t * most));
  return (
    <>
    <Status sides={sides} text={(i) => `${drawn(i).length} of ${total(i)} launches${total(i) > tests[i].length ? " (drawn: the first ones and the two that decide)" : ""}`} />
    <svg viewBox="0 0 640 200" className="w-full" role="img" aria-label="Every launch of both programs on a line of speeds">
      <Words x={40} y={20}>{low} km/s</Words>
      <Words x={600} y={20} anchor="end">{high} km/s</Words>
      <Words x={320} y={20} anchor="middle">{PLANETS[planet].name.replace("the ", "The ")}</Words>
      {sides.map((s, i) => {
        if (!s) return null;
        const shown = drawn(i);
        let [no, yes] = [low, high];
        for (const v of shown) if (escapes(PLANETS[planet], v)) yes = Math.min(yes, v); else no = Math.max(no, v);
        const y = 48 + i * 85;
        return (
          <g key={i}>
            <line x1={40} x2={600} y1={y + 18} y2={y + 18} stroke={LINE} strokeWidth={8} strokeLinecap="round" />
            <line x1={X(no)} x2={Math.max(X(no) + 2, X(yes))} y1={y + 18} y2={y + 18} stroke={colors[i]} strokeWidth={8} strokeOpacity={0.75} />
            {shown.map((v, k) => (
              <circle key={k} cx={X(v)} cy={escapes(PLANETS[planet], v) ? y + 2 : y + 34} r={k === shown.length - 1 ? 6 : 3.5} fill={colors[i]} />
            ))}
          </g>
        );
      })}
    </svg>
    <p className="text-base text-muted">Dot above the line: it escapes. Below: it falls back. Coloured bar: where the answer can still be.</p>
    </>
  );
}

function Brake({ seed, round, sides, t }: Scene) {
  const { v, D, a } = roads(seed)[round];
  const runs = sides.map((s) => (s ? brakeRun({ v, D, a, wait: (s.packed as number[])[round] }) : null));
  const end = Math.max(...runs.map((r) => r?.length ?? 0));
  const X = (x: number) => 50 + (x / D) * 530;
  const now = t * end;
  const say = (i: number) => {
    const f = runs[i]!.at(now);
    return f.vx > 0 ? `${(f.vx * 3.6).toFixed(0)} km/h` : `stopped, ${Math.max(0, D - f.x).toFixed(2)} m left`;
  };
  return (
    <>
    <Status sides={sides} text={say} />
    <svg viewBox="0 0 640 230" className="w-full" role="img" aria-label="Both cars on the same road">
      <Words x={50} y={20}>{v} m/s, braking {a} m/s²</Words>
      <Words x={590} y={20} anchor="end">{now.toFixed(2)} s</Words>
      <rect x={582} y={34} width={10} height={160} fill="#c9573a" />
      {runs.map((r, i) => {
        if (!r) return null;
        const f = r.at(now);
        const y = 66 + i * 80;
        const braking = now >= r.bite && f.vx > 0;
        return (
          <g key={i}>
            <line x1={50} x2={582} y1={y + 22} y2={y + 22} stroke={LINE} strokeWidth={2} />
            <line x1={X(r.wait * v)} x2={X(r.wait * v)} y1={y + 14} y2={y + 30} stroke={colors[i]} strokeWidth={2} />
            <Words x={Math.min(560, X(r.wait * v))} y={y + 46} anchor={r.wait * v > D * 0.7 ? "end" : "start"} color={colors[i]}>decides at {r.wait.toFixed(2)} s</Words>
            <rect x={X(f.x) - 34} y={y} width={34} height={14} rx={4} fill={colors[i]} />
            <circle cx={X(f.x) - 26} cy={y + 16} r={5} fill="#111" stroke={colors[i]} />
            <circle cx={X(f.x) - 9} cy={y + 16} r={5} fill="#111" stroke={colors[i]} />
            {braking && <rect x={X(f.x) - 37} y={y + 3} width={4} height={6} fill="#e4572e" />}
          </g>
        );
      })}
      <Words x={590} y={214} anchor="end">barrier, {D} m</Words>
    </svg>
    </>
  );
}

function Throw({ seed, round, sides, t }: Scene) {
  const { distance, speed, drag } = targets(seed)[round];
  const flights = useMemo(() => sides.map((s) => (s ? flyBall(speed, (s.packed as number[])[round], drag) : null)), [sides, round, speed, drag]);
  const wide = Math.max(distance, ...flights.map((f) => f?.land ?? 0)) * 1.08;
  const top = Math.max(...flights.flatMap((f) => (f ? f.points.map((p) => p[1]) : [0])));
  const k = Math.min(560 / wide, 230 / Math.max(top, 1));
  const end = Math.max(...flights.map((f) => f?.time ?? 0));
  const now = t * end;
  return (
    <>
    <Status sides={sides} text={(i) => `${(sides[i]!.packed as number[])[round].toFixed(2)}°${now >= flights[i]!.time ? `, missed by ${Math.abs(flights[i]!.land - distance).toFixed(2)} m` : ""}`} />
    <svg viewBox="0 0 640 310" className="w-full" role="img" aria-label="Both throws at the same target">
      <line x1={30} x2={620} y1={270} y2={270} stroke={LINE} strokeWidth={2} />
      <line x1={40 + distance * k} x2={40 + distance * k} y1={250} y2={278} stroke="#c9573a" strokeWidth={4} />
      <Words x={40 + distance * k} y={296} anchor="middle">target, {distance} m</Words>
      {flights.map((f, i) => {
        if (!f) return null;
        const shown = f.points.slice(0, Math.max(1, Math.ceil(Math.min(1, now / f.time) * f.points.length)));
        const [x, y] = shown[shown.length - 1];
        return (
          <g key={i}>
            <polyline points={shown.map(([p, q]) => `${40 + p * k},${270 - q * k}`).join(" ")} fill="none" stroke={colors[i]} strokeWidth={3} strokeDasharray={i ? "7 6" : undefined} />
            <circle cx={40 + x * k} cy={270 - y * k} r={6} fill={colors[i]} />
          </g>
        );
      })}
    </svg>
    </>
  );
}

function Relay({ seed, sides, t }: Scene) {
  const { at, cost } = sky(seed);
  const P = (i: number) => [320 + at[i][0] * 285, 325 - at[i][1] * 285];
  const paths = sides.map((s) => (s ? (s.packed as number[]) : []));
  const spent = paths.map((p) => p.reduce<number[]>((sum, i, k) => [...sum, k ? sum[k - 1] + cost[p[k - 1]][i] : 0], []));
  const now = t * Math.max(...spent.map((x) => x[x.length - 1] ?? 0));
  return (
    <>
    <Status sides={sides} text={(i) => `cost ${Math.min(Math.floor(now), spent[i][spent[i].length - 1])}`} />
    <svg viewBox="0 0 640 380" className="w-full" role="img" aria-label="The way of the message for both programs">
      <path d="M 200 380 A 120 120 0 0 1 440 380 Z" fill="#33526b" />
      {cost.flatMap((row, i) => row.map((c, j) => c > 0 && j > i && <line key={`${i}-${j}`} x1={P(i)[0]} y1={P(i)[1]} x2={P(j)[0]} y2={P(j)[1]} stroke={LINE} strokeWidth={1} />))}
      {paths.map((p, i) =>
        p.slice(1).map((to, k) => {
          const part = Math.min(1, Math.max(0, (now - spent[i][k]) / (spent[i][k + 1] - spent[i][k])));
          if (!part) return null;
          const [[a, b], [c, d]] = [P(p[k]), P(to)];
          const off = i ? 3 : -3;
          return <line key={`${i}-${k}`} x1={a} y1={b + off} x2={a + (c - a) * part} y2={b + off + (d - b) * part} stroke={colors[i]} strokeWidth={4} strokeDasharray={i ? "8 6" : undefined} />;
        }),
      )}
      {at.map((_, i) => (
        <g key={i}>
          <circle cx={P(i)[0]} cy={P(i)[1]} r={13} fill="#1d1d10" stroke={i === 0 || i === SATELLITES - 1 ? "#c9573a" : FAINT} strokeWidth={2} />
          <text x={P(i)[0]} y={P(i)[1] + 5} textAnchor="middle" fontSize={16} fill="rgb(var(--ink))">{i}</text>
        </g>
      ))}
    </svg>
    </>
  );
}

function Cargo({ seed, sides, t }: Scene) {
  const { boxes, maxMass, maxVolume } = hold(seed);
  const loads = sides.map((s) => (s ? (s.packed as number[]) : []));
  const most = Math.max(1, ...loads.map((x) => x.length));
  const bar = (chosen: number[], key: "mass" | "volume", max: number, y: number, color: string) => {
    let x = 90;
    return (
      <g>
        <rect x={90} y={y} width={520} height={30} fill="none" stroke={LINE} strokeWidth={2} />
        {chosen.map((i) => {
          const w = (boxes[i][key] / max) * 520;
          x += w;
          return (
            <g key={i}>
              <rect x={x - w} y={y + 1} width={Math.max(0, w - 1.5)} height={28} fill={color} fillOpacity={0.8} />
              {w > 22 && <text x={x - w / 2} y={y + 21} textAnchor="middle" fontSize={17} fill="#16160B">{i}</text>}
            </g>
          );
        })}
      </g>
    );
  };
  const drawn = (i: number) => loads[i].slice(0, Math.round(t * most));
  const sum = (i: number, key: "mass" | "volume") => drawn(i).reduce((x, k) => x + boxes[k][key], 0);
  return (
    <>
    <Status sides={sides} text={(i) => `${sum(i, "mass")} of ${maxMass} kg, ${sum(i, "volume")} of ${maxVolume} litres`} />
    <svg viewBox="0 0 640 175" className="w-full" role="img" aria-label="Both holds being filled, by mass and by volume">
      {sides.map((s, i) => {
        if (!s) return null;
        const chosen = drawn(i);
        const y = 4 + i * 88;
        return (
          <g key={i}>
            <Words x={82} y={y + 20} anchor="end">mass</Words>
            {bar(chosen, "mass", maxMass, y, colors[i])}
            <Words x={82} y={y + 56} anchor="end">volume</Words>
            {bar(chosen, "volume", maxVolume, y + 36, colors[i])}
          </g>
        );
      })}
    </svg>
    <p className="text-base text-muted">The numbers are the boxes, in the order they were taken.</p>
    </>
  );
}

const SCENES: Record<DuelId, React.FC<Scene>> = { rover: Rover, escape: Escape, brake: Brake, throw: Throw, relay: Relay, cargo: Cargo };
const ROUNDS: Partial<Record<DuelId, { name: string; count: number }>> = { escape: { name: "Planet", count: 4 }, brake: { name: "Road", count: 5 }, throw: { name: "Throw", count: 3 } };

/** Both solutions at the same time, drawn from what the programs gave back. Every side must have been judged as a solution that counts. */
const Replay: React.FC<{ id: DuelId; seed: number; sides: (Side | null)[] }> = ({ id, seed, sides }) => {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [round, setRound] = useState(0);
  // A new solution or another round starts by itself, or stands at its end if the reader wants less motion.
  const key = JSON.stringify([id, seed, round, sides]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const steady = useMemo(() => sides, [key]);
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setT(calm ? 1 : 0);
    setPlaying(!calm);
  }, [key]);
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const step = Math.min(100, Math.max(0, now - last)) / 6000;
      last = now;
      setT((x) => Math.min(1, x + step));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing]);
  useEffect(() => {
    if (t >= 1) setPlaying(false);
  }, [t]);
  const Scene = SCENES[id];
  const rounds = ROUNDS[id];
  return (
    <div className="space-y-3" data-testid="arena-replay" data-t={t.toFixed(2)}>
      {rounds && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Which one to watch">
          {Array.from({ length: rounds.count }, (_, i) => (
            <button key={i} type="button" aria-pressed={round === i} onClick={() => setRound(i)} className={`min-h-[44px] rounded border px-3 ${round === i ? "border-action bg-action/20 font-semibold" : "border-line"}`}>
              {rounds.name} {i + 1}
            </button>
          ))}
        </div>
      )}
      <div className="rounded-lg bg-paper/80 p-3">
        <Scene seed={seed} round={rounds ? Math.min(round, rounds.count - 1) : 0} sides={steady} t={t} />
      </div>
      <div className="flex items-center gap-3">
        <button type="button" className="min-h-[44px] min-w-[7rem] rounded border border-action px-4 font-semibold" onClick={() => (playing ? setPlaying(false) : (t >= 1 && setT(0), setPlaying(true)))} data-testid="arena-play">
          {playing ? "Pause" : t >= 1 ? "Play again" : "Play"}
        </button>
        <input type="range" min={0} max={1} step={0.002} value={t} onChange={(e) => (setPlaying(false), setT(Number(e.target.value)))} className="h-11 min-w-0 flex-1 accent-[#d8b04a]" aria-label="Moment of the replay" />
      </div>
    </div>
  );
};
export default Replay;
