import dynamic from "next/dynamic";
import Link from "next/link";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import TerrainCanvas from "@/components/Mission/TerrainCanvas";
import TerrainMap from "@/components/Mission/TerrainMap";
import { usePhi, useQuill } from "@/components/Phi/PhiProvider";
import { useVoice } from "@/components/Phi/Voice";
import { Clock } from "@/labs/clock";
import { trace, type Trace } from "@/labs/search";
import type { Stage } from "@/labs/three/stage";
import { missionMap, SEARCHES, type Cell, type SearchName } from "@/mission/rover";
import type { Pose } from "@/phi/quill";
import { level } from "@/phi/voice";
import type { MoonLook } from "./RoverView";

const RoverView = dynamic(() => import("./RoverView"), { ssr: false });
const TONE: Record<SearchName, string> = { dfs: "#b99af0", bfs: "#f0694f", greedy: "#8fdc8a", dijkstra: "#f2c84b", astar: "#62d3ea" };
const SHORT: Record<SearchName, string> = { dfs: "Depth-first", bfs: "Breadth-first", greedy: "Greedy best-first", dijkstra: "Dijkstra", astar: "A*" };
const RULE: Record<SearchName, string> = {
  dfs: "Always takes the square it saw last. It runs down one way and turns back only at a dead end.",
  bfs: "Always takes the square that has waited longest. It spreads in rings, one move at a time.",
  greedy: "Always takes the square that looks nearest to the base. It never asks what the way there costs.",
  dijkstra: "Always takes the square that was cheapest to reach. It never asks where the base is.",
  astar: "Adds both: the energy used so far, and a guess for the rest. It takes the smallest sum.",
};
const CHIP = "min-h-[44px] rounded border border-line px-3 font-semibold text-muted hover:text-link aria-pressed:border-link aria-pressed:bg-elevated aria-pressed:text-link disabled:opacity-40";
const Dot: React.FC<{ name: SearchName }> = ({ name }) => <span aria-hidden="true" className="mr-2 inline-block h-3 w-3 shrink-0 rounded-full" style={{ background: TONE[name] }} />;
const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
const seconds = (t: Trace) => ({ search: Math.min(6, Math.max(2.5, t.steps.length / 45)), drive: t.path ? Math.min(5, Math.max(2.5, t.path.length / 14)) : 0 });
/** What a moment of the clock shows: how many squares are examined, and which share of the route is driven. */
const moment = (t: Trace, time: number): [number, number] => {
  const { search, drive } = seconds(t);
  return [Math.min(t.steps.length, Math.floor((time / search) * t.steps.length + 1e-6)), drive ? Math.min(1, Math.max(0, (time - search) / drive)) : 0];
};

/** Follows the clock without drawing the whole page again. */
function useMoment(clock: Clock, t: Trace) {
  const [now, setNow] = useState<{ step: number; drive: number; playing: boolean }>({ step: 0, drive: 0, playing: false });
  useEffect(() => {
    const read = () => {
      const [step, share] = moment(t, clock.time), drive = Math.round(share * 100) / 100;
      setNow((old) => (old.step === step && old.drive === drive && old.playing === clock.playing ? old : { step, drive, playing: clock.playing }));
    };
    read();
    return clock.listen(read);
  }, [clock, t]);
  return now;
}

const Flat: React.FC<{ clock: Clock; t: Trace; map: ReturnType<typeof missionMap> }> = ({ clock, t, map }) => {
  const { step } = useMoment(clock, t);
  const cols = map.grid[0].length;
  const waiting: Cell[] = [];
  t.seen.forEach((at, k) => void (at && at <= step && !(t.examined[k] && t.examined[k] <= step) && waiting.push([Math.floor(k / cols), k % cols])));
  return (
    <div className="absolute inset-0 grid place-items-center p-4" data-testid="flat">
      <div className="w-full max-w-5xl">
        <TerrainMap grid={map.grid} start={map.start} goal={map.goal} examined={t.steps.slice(0, step).map((s) => s.cell)} frontier={waiting} route={step >= t.steps.length ? t.path : null} label={`The map from above: ${SHORT[t.name]} has examined ${step} squares`} />
      </div>
    </div>
  );
};

/** What Phi does follows only from the run: it wonders, it watches, and at the end it is glad or, without a way, unsure. */
const poseOf = (t: Trace, step: number, playing: boolean): Pose => (playing ? "focused" : step < t.steps.length ? "curious" : t.path ? "ready" : "unsure");

/** The numbers of the square that is examined now, and what the search does with them. */
const Readout: React.FC<{ clock: Clock; t: Trace; least: number | null; known: boolean }> = ({ clock, t, least, known }) => {
  const { step, drive } = useMoment(clock, t);
  const over = step >= t.steps.length;
  const s = t.steps[Math.min(step, t.steps.length) - 1];
  const round = (x: number) => String(Number(x.toFixed(1)));
  const uses = { g: t.name === "dijkstra" || t.name === "astar", h: t.name === "greedy" || t.name === "astar", f: t.name === "astar" };
  const why = !s || !t.name ? "" : { dfs: "It was seen last.", bfs: `It has waited longest. It is ${s.moves} ${s.moves === 1 ? "move" : "moves"} from the start.`, greedy: `No waiting square has a smaller h.`, dijkstra: `No waiting square has a smaller g.`, astar: `No waiting square has a smaller f.` }[t.name];
  return (
    <div data-testid="readout">
      {(uses.g || uses.h) && <dl className="mb-3 flex gap-2">
        {([["g", "energy used so far", s && s.g], ["h", "guess for the rest", s && s.h], ["f", "g + h", s && s.g + s.h]] as const).filter(([letter]) => uses[letter]).map(([letter, words, value]) => (
          <div key={letter} className="flex-1 rounded border border-link bg-elevated px-3 py-2">
            <dt className="leading-tight"><span className="font-mono text-xl font-semibold text-link">{letter}</span> <span className="text-muted">{words}</span></dt>
            <dd className="font-mono text-2xl tabular-nums">{value === undefined ? "–" : round(value)}</dd>
          </div>
        ))}
      </dl>}
      <p className="min-h-[4.2rem] text-lg leading-snug" data-testid="says">
        {!s ? "Press Play and watch which square it takes next." : !over ? (
          <><span className="font-semibold">Square [{s.cell.join(", ")}].</span> {why} <span className="text-muted">{step} examined, {s.waiting} waiting.</span></>
        ) : !t.path ? (
          <><span className="font-semibold text-danger">No way to the base.</span> It examined all {t.steps.length} squares that it can reach.</>
        ) : (
          <><span className="font-semibold text-success">Base found.</span> {t.steps.length} squares examined. The route has {t.moves} moves and {drive < 1 ? "will use" : "used"} <strong>{t.energy} energy</strong>. {known && least !== null ? (t.energy === least ? "No route uses less." : `The best route uses ${least}.`) : "Can another search use less?"}</>
        )}
      </p>
    </div>
  );
};

/** The one main button. */
const PlayButton: React.FC<{ clock: Clock; t: Trace }> = ({ clock, t }) => {
  const { step, drive, playing } = useMoment(clock, t);
  const ended = clock.length > 0 && step >= t.steps.length && (drive >= 1 || !t.path);
  return <button type="button" className={`${primaryAction} min-w-[9rem] text-lg`} onClick={() => (playing ? clock.pause() : clock.play())} data-testid="play">{playing ? "Pause" : ended ? "Again" : step ? "Go on" : "Play"}</button>;
};
const Steps: React.FC<{ clock: Clock; t: Trace }> = ({ clock, t }) => {
  const { step } = useMoment(clock, t);
  const [slow, setSlow] = useState(false);
  const { search } = seconds(t), n = t.steps.length;
  const to = (k: number) => clock.seek(((Math.min(n, Math.max(0, k)) + 0.01) / n) * search);
  return (
    <div>
      <input type="range" min={0} max={n} value={step} onChange={(e) => to(Number(e.target.value))} className="h-11 w-full accent-[#d8b04a]" aria-label="Squares examined" aria-valuetext={`${step} of ${n} squares`} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={CHIP} onClick={() => to(step - 1)} disabled={step === 0}>One square back</button>
        <button type="button" className={CHIP} onClick={() => to(step + 1)} disabled={step >= n} data-testid="one">One square on</button>
        <button type="button" className={CHIP} aria-pressed={slow} onClick={() => (clock.setSlow(!slow), setSlow(!slow))}>Slow</button>
      </div>
    </div>
  );
};

/** All five on small maps, one square each at a time. */
const Race: React.FC<{ traces: Trace[]; map: ReturnType<typeof missionMap>; done: () => void; run: number }> = ({ traces, map, done, run }) => {
  const longest = Math.max(...traces.map((t) => t.steps.length));
  const [step, setStep] = useState(0);
  const end = useRef(done);
  end.current = done;
  useEffect(() => {
    if (!run) return void setStep(0);
    let id = 0;
    let begun = 0;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = (now: number) => {
      begun ||= now;
      const k = calm ? longest : Math.min(longest, Math.floor(((now - begun) / 7000) * longest));
      setStep(k);
      if (k < longest) id = requestAnimationFrame(tick);
      else end.current();
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [run, longest, traces]);
  const orders = useMemo(() => traces.map((t) => t.steps.map((s) => s.cell)), [traces]);
  return (
    <ul className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-5" data-testid="race">
      {traces.map((t, i) => {
        const here = Math.min(step, t.steps.length), over = run > 0 && here >= t.steps.length;
        return (
          <li key={t.name}>
            <p className="mb-2 flex items-center text-lg font-semibold"><Dot name={t.name} />{SHORT[t.name]}</p>
            <TerrainCanvas grid={map.grid} start={map.start} goal={map.goal} order={orders[i]} step={here} trails={over && t.path ? [{ cells: t.path, color: TONE[t.name] }] : []} label={`${SHORT[t.name]}: ${here} squares examined`} />
            <p className="mt-2 tabular-nums">{here} examined{over && (t.path ? <>. <strong>{t.energy} energy</strong></> : ". No way")}</p>
          </li>
        );
      })}
    </ul>
  );
};

export default function RoverLab() {
  const map = useMemo(() => missionMap(), []);
  const [rocks, setRocks] = useState<Cell[]>([]);
  const [trust, setTrust] = useState(1);
  const [pick, setPick] = useState<SearchName>("bfs");
  const [ran, setRan] = useState<SearchName[]>([]);
  const [prices, setPrices] = useState(true);
  const [view, setView] = useState<"map" | "ride">("map");
  const [flat, setFlat] = useState(false);
  const [broken, setBroken] = useState(false);
  const [race, setRace] = useState(0);
  const [clock] = useState(() => new Clock());
  const hand = useRef<Stage | null>(null);
  const now = useMemo(() => ({ ...map, grid: map.grid.map((row, r) => row.map((x, c) => (rocks.some((k) => same(k, [r, c])) ? 0 : x))) }), [map, rocks]);
  const plain = useMemo(() => SEARCHES.map(({ name }) => trace(name, now.grid, now.start, now.goal)), [now]);
  const t = useMemo(() => (pick === "astar" && trust !== 1 ? trace("astar", now.grid, now.start, now.goal, trust) : plain.find((x) => x.name === pick)!), [pick, trust, now, plain]);
  const least = plain.find((x) => x.name === "dijkstra")!.energy;
  const known = ran.includes("dijkstra") || ran.includes("astar");

  useEffect(() => {
    const { search, drive } = seconds(t);
    clock.set(search + drive);
    // The result counts once the search is over, also when somebody drags the handle there.
    return clock.listen(() => {
      if (trust === 1 && moment(t, clock.time)[0] >= t.steps.length) setRan((old) => (old.includes(t.name) ? old : [...old, t.name]));
    });
  }, [clock, t, trust]);
  useEffect(() => () => clock.stop(), [clock]);

  const at = useCallback(() => moment(t, clock.time), [t, clock]);
  const look: MoonLook = useMemo(() => ({ now: t, others: plain.filter((x) => ran.includes(x.name) && x.name !== pick), rocks, prices, view }), [t, plain, ran, pick, rocks, prices, view]);
  const quill = useQuill();
  const { open: talk } = usePhi();
  const { speaking } = useVoice();
  // Only a new gesture draws the page again, not every square.
  const [pose, setPose] = useState<Pose>("curious");
  useEffect(() => {
    const read = () => setPose(poseOf(t, moment(t, clock.time)[0], clock.playing));
    read();
    return clock.listen(read);
  }, [clock, t]);
  const [thrifty] = useState(() => typeof navigator !== "undefined" && Boolean((navigator as { connection?: { saveData?: boolean } }).connection?.saveData));
  const phi = useMemo(() => (quill.hidden || thrifty ? null : { pose: speaking ? ("explaining" as const) : pose, draws: false, still: quill.quiet, tap: talk, speaks: speaking ? level : null }), [quill.hidden, quill.quiet, thrifty, pose, speaking, talk]);
  const block = useCallback((cell: Cell) => {
    if (same(cell, map.start) || same(cell, map.goal) || !map.grid[cell[0]][cell[1]]) return;
    setRan([]);
    setRace(0);
    setRocks((old) => (old.some((k) => same(k, cell)) ? old.filter((k) => !same(k, cell)) : [...old, cell]));
  }, [map]);
  const fail = useCallback(() => (setBroken(true), setFlat(true)), []);

  return (
    <>
      <section className="night relative flex flex-col bg-[#04060a] text-ink lg:h-[max(640px,calc(100svh-81px-var(--guide,0px)))] lg:flex-row" aria-label="The rover experiment" data-testid="rover-lab">
        {/* On a phone the Moon stays in view while the words and the buttons scroll under it. */}
        <div className="[&_button]:scroll-mt-28 relative h-[42svh] min-h-[270px] max-lg:[@media(min-height:600px)]:sticky max-lg:top-[81px] max-lg:z-10 lg:order-2 lg:h-auto lg:flex-1">
          {flat ? <Flat clock={clock} t={t} map={now} /> : <RoverView map={map} look={look} clock={clock} at={at} press={block} onFail={fail} hand={hand} phi={phi} />}
          <div className="absolute left-3 top-3 flex flex-wrap gap-2 [&>button]:bg-paper/80">
            {!flat && <>
              <button type="button" className={CHIP} aria-pressed={view === "map"} onClick={() => (hand.current?.straighten(), setView("map"))}>Whole map</button>
              <button type="button" className={CHIP} aria-pressed={view === "ride"} onClick={() => (hand.current?.straighten(), setView("ride"))} data-testid="ride">Ride along</button>
            </>}
          </div>
          {broken && <p className="absolute bottom-2 left-3 text-muted">This device cannot show the 3D Moon, so here is the flat map.</p>}
        </div>
        <div className="lg:[&_a]:scroll-mt-28 lg:[&_button]:scroll-mt-28 lg:[&_input]:scroll-mt-28 max-lg:[&_a]:scroll-mt-[calc(42svh+100px)] max-lg:[&_button]:scroll-mt-[calc(42svh+100px)] max-lg:[&_input]:scroll-mt-[calc(42svh+100px)] overflow-y-auto border-line bg-[#0f110b] px-5 pb-6 pt-5 max-lg:border-t lg:order-1 lg:w-[470px] lg:shrink-0 lg:border-r lg:px-6">
          <Link href="/experiment" className="inline-flex min-h-[44px] items-center text-muted hover:text-link">← All experiments</Link>
          <h1 className="text-4xl leading-tight">Which way home?</h1>
          <p className="mt-2 text-lg leading-snug">Bring the rover to its base with the least energy. Bright gold ground is steep and costs more.</p>
          <div role="group" aria-label="Search" className="mt-4 flex flex-wrap gap-2" data-testid="searches">
            {SEARCHES.map(({ name }) => (
              <button key={name} type="button" aria-pressed={pick === name} onClick={() => setPick(name)} className={`${CHIP} inline-flex items-center`}><Dot name={name} />{SHORT[name]}{ran.includes(name) && <span className="ml-1.5 text-success">✓<span className="sr-only"> watched</span></span>}</button>
            ))}
          </div>
          <p className="mt-3 text-lg leading-snug lg:min-h-[3.1rem]">{RULE[pick]}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <PlayButton clock={clock} t={t} />
            {rocks.length > 0 && <button type="button" className={CHIP} onClick={() => (setRocks([]), setRan([]), setRace(0))} data-testid="clear">Remove {rocks.length === 1 ? "the rock" : `${rocks.length} rocks`}</button>}
          </div>
          <div className="mt-4"><Readout clock={clock} t={t} least={least} known={known} /></div>
          <details className="group mt-2 border-t border-line" data-testid="more">
            <summary className="flex min-h-[48px] cursor-pointer items-center gap-2 text-muted hover:text-link"><span aria-hidden="true" className="text-xl leading-none group-open:hidden">+</span><span aria-hidden="true" className="hidden text-xl leading-none group-open:inline">−</span>More controls</summary>
            <div className="space-y-4 pb-4">
              <Steps clock={clock} t={t} />
              {pick === "astar" && (
                <div>
                  <label htmlFor="trust" className="text-lg font-semibold">Multiply the guess h by {trust}</label>
                  <input id="trust" type="range" min={0} max={6} step={0.5} value={trust} onChange={(e) => setTrust(Number(e.target.value))} className="h-8 w-full accent-[#d8b04a]" data-testid="trust" />
                  <p className="leading-snug" data-testid="trust-says">{trust === 0 ? "Without a guess, A* is Dijkstra." : trust < 1 ? "A low guess is safe, but it examines more squares." : trust === 1 ? "This guess is never too high, so the route is the cheapest." : `Now the guess can be too high. ${t.steps.length} squares examined, ${t.energy === null ? "no route" : t.energy === least ? "and it still found the cheapest route, by luck" : "but the route is not the cheapest"}.`}</p>
                </div>
              )}
              <div>
                <p className="leading-snug">{flat ? "Put a rock in the way, and search again." : "Press a square to put a rock on it, or drag to look around."}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className={CHIP} disabled={!t.path || t.path.length < 5} onClick={() => t.path && block(t.path[Math.floor(t.path.length / 2)])} data-testid="rock">Block this route</button>
                  {!flat && <button type="button" className={CHIP} aria-pressed={prices} onClick={() => setPrices(!prices)}>Show costs</button>}
                  {!broken && <button type="button" className={CHIP} aria-pressed={flat} onClick={() => setFlat(!flat)} data-testid="flat-button">Flat map</button>}
                </div>
              </div>
            </div>
          </details>
        </div>
      </section>

      <div className="px-5 pb-20 pt-12 sm:px-10 xl:px-14">
        <section aria-labelledby="five">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="five" className="text-4xl">Five searches, one map</h2>
            <button type="button" className={secondaryAction} onClick={() => setRace((n) => n + 1)} data-testid="race-all">{race ? "Run all five again" : "Run all five together"}</button>
          </div>
          <Race traces={plain} map={now} run={race} done={() => setRan(SEARCHES.map((s) => s.name))} />
          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-lg" data-testid="results">
              <thead className="text-muted"><tr>{["Search", "Squares examined", "Moves", "Energy", "What it promises"].map((x) => <th key={x} scope="col" className="border-b border-line py-2 pr-4 font-semibold">{x}</th>)}</tr></thead>
              <tbody>
                {plain.map((x) => {
                  const shown = ran.includes(x.name);
                  return (
                    <tr key={x.name}>
                      <th scope="row" className="border-b border-line py-3 pr-4 font-semibold"><Dot name={x.name} />{SHORT[x.name]}</th>
                      {shown ? <><td className="border-b border-line pr-4 font-mono tabular-nums">{x.steps.length}</td><td className="border-b border-line pr-4 font-mono tabular-nums">{x.moves ?? "no way"}</td><td className="border-b border-line pr-4 font-mono tabular-nums">{x.energy ?? "–"}{x.energy !== null && x.energy === least && <span className="font-sans text-success"> least</span>}</td></> : <td colSpan={3} className="border-b border-line pr-4 text-muted">Watch it first</td>}
                      <td className="border-b border-line">{{ dfs: "A way, if there is one", bfs: "The fewest moves", greedy: "A way, if there is one", dijkstra: "The least energy", astar: "The least energy, if h is never too high" }[x.name]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <div className="mt-16 grid gap-x-14 gap-y-14 text-lg leading-relaxed lg:grid-cols-2">
          <section aria-labelledby="maths" className="min-w-0 max-w-prose">
            <h2 id="maths" className="text-4xl">The mathematics</h2>
            <p className="mt-4">All five are the same program. Only one line is different: which waiting square comes next.</p>
            <pre className="mt-4 overflow-x-auto rounded bg-paper p-4 font-mono text-base leading-relaxed">{`waiting = [start]
while waiting:
    square = take_next(waiting)   # this line
    if square == base:
        break
    waiting += new_neighbours(square)`}</pre>
            <dl className="mt-5 space-y-2">
              <div><dt className="inline font-mono font-semibold text-link">g</dt> <dd className="inline">is the energy used from the start to this square. It is measured.</dd></div>
              <div><dt className="inline font-mono font-semibold text-link">h</dt> <dd className="inline">is a guess for the rest: rows plus columns to the base, times 1, the least that a square can cost.</dd></div>
              <div><dt className="inline font-mono font-semibold text-link">f = g + h</dt> <dd className="inline">is a guess for the whole trip through this square.</dd></div>
            </dl>
            <h3 className="mt-7 text-2xl">Why is A* right?</h3>
            <p className="mt-2">The rover needs at least h more moves, and each one costs at least 1. So h is never higher than the real rest. When A* takes the base, every waiting square already has an f that is as high or higher. No way through them can be cheaper.</p>
            <p className="mt-3">Make h larger with the handle under “More controls”. It examines fewer squares, but the promise is gone. On the map without rocks, 4 times h gives a route with 107 energy, and the least is 93.</p>
          </section>
          <section aria-labelledby="physics" className="min-w-0 max-w-prose">
            <h2 id="physics" className="text-4xl">The physics</h2>
            <p className="mt-4">A rover pays for two things: rolling through the dust, and lifting its own weight uphill.</p>
            <p className="mt-4 rounded bg-paper p-4 font-mono text-base sm:text-lg">E = c · m · g<sub>Moon</sub> · d + m · g<sub>Moon</sub> · Δh</p>
            <p className="mt-3 text-muted">c: rolling resistance, m: mass, d: distance on fairly flat ground, Δh: height gained, g<sub>Moon</sub> = 1.62 m/s². This g is gravity, not the g of the search.</p>
            <p className="mt-4">Lifting 1 kg by 1 m takes 1.62 J on the Moon and 9.81 J on the Earth. That is why a longer way around a hill can be cheaper than the short way over it.</p>
            <h3 className="mt-7 text-2xl">What is simplified here</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-6">
              <li>Each square costs 1 for rolling, plus more where the ground beside it is steep, up to 9. These are units, not joules.</li>
              <li>A steep square costs the same up and down. A real rover uses less energy downhill, and it may have to brake.</li>
              <li>The rover moves in four directions. Turning, wheel slip and sunlight are left out.</li>
              <li>The hills are made up, not measured on the Moon. The picture shows them lower than the map has them.</li>
            </ul>
          </section>
        </div>
        <section className="mt-16 rounded-lg bg-surface/85 p-6 sm:p-8" aria-labelledby="code">
          <h2 id="code" className="text-3xl">Now write it yourself</h2>
          <p className="mt-2 max-w-prose text-lg">Write the search in Python and send your own rover over this map.</p>
          <Link href="/mission/last-signal" className={`${primaryAction} mt-5 inline-flex items-center`}>Write the rover&apos;s search →</Link>
        </section>
      </div>
    </>
  );
}
