import { useEffect, useMemo, useRef, useState } from "react";
import TerrainCanvas from "@/components/Mission/TerrainCanvas";
import { RACERS, SIZES, groundOf, puzzleOf, run, timeOf, type Measured, type Size } from "@/mission/race";
import { SEARCHES, type SearchName } from "@/mission/rover";

const titleOf = (name: SearchName) => ({ bfs: "BFS", dfs: "DFS", dijkstra: "Dijkstra", astar: "A*" })[name as "bfs"] ?? name;
const n = (x: number) => x.toLocaleString("en-US");
const ms = (x: number | undefined) => (x === undefined ? "…" : `${x < 0.1 ? x.toFixed(3) : x < 10 ? x.toFixed(2) : x.toFixed(1)} ms`);
const kb = (bytes: number) => `${n(Number((bytes / 1024).toPrecision(3)))} KB`;
type Row = Measured & { ms?: number };
const MEASURES: { id: string; name: string; show: (r: Row) => string }[] = [
  { id: "visited", name: "Cells examined", show: (r) => n(r.visited) },
  { id: "queue", name: "Longest queue", show: (r) => n(r.queue) },
  { id: "energy", name: "Energy of the route", show: (r) => n(r.energy) },
  { id: "ms", name: "Time on this device", show: (r) => ms(r.ms) },
  { id: "bytes", name: "Memory (estimate)", show: (r) => kb(r.bytes) },
  { id: "comparisons", name: "Comparisons", show: (r) => n(r.comparisons) },
];

/** Four searches on the same ground, at three sizes, with what each of them really cost. */
export default function SearchRace() {
  const root = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [size, setSize] = useState<Size>(10);
  const [measure, setMeasure] = useState("visited");
  const [times, setTimes] = useState<Record<string, number>>({});
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [answer, setAnswer] = useState<number | null>(null);
  // Nothing is worked out before the reader comes close: the largest ground has ten thousand cells.
  useEffect(() => {
    if (!root.current) return;
    const watch = new IntersectionObserver(([entry]) => entry.isIntersecting && (setNear(true), watch.disconnect()), { rootMargin: "300px" });
    watch.observe(root.current);
    return () => watch.disconnect();
  }, []);
  const all = useMemo(() => (near ? Object.fromEntries(SIZES.map((s) => [s, RACERS.map((name) => run(name, s))])) : null) as Record<Size, ReturnType<typeof run>[]> | null, [near]);
  // The clock runs one search at a time, with room in between, so the page stays quick.
  useEffect(() => {
    if (!near) return;
    const jobs = SIZES.flatMap((s) => RACERS.map((name) => ({ s, name })));
    let timer = 0;
    const next = () => {
      const job = jobs.shift();
      if (!job) return;
      const took = timeOf(job.name, job.s);
      setTimes((t) => ({ ...t, [`${job.name}-${job.s}`]: took }));
      timer = window.setTimeout(next, 30);
    };
    timer = window.setTimeout(next, 400);
    return () => clearTimeout(timer);
  }, [near]);
  const here = all?.[size];
  const end = here ? Math.max(...here.map((x) => x.measured.visited)) : 0;
  useEffect(() => (setPlaying(false), setStep(0), setAnswer(null)), [size]);
  useEffect(() => {
    if (!playing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setStep(end), setPlaying(false);
    let id = 0;
    let last = performance.now();
    let at = step >= end ? 0 : step;
    const tick = (now: number) => {
      at = Math.min(end, at + (Math.min(100, now - last) / 7000) * end);
      last = now;
      setStep(Math.floor(at));
      if (at >= end) return setPlaying(false);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
    // The step is only read at the start.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, end]);

  const map = near ? groundOf(size) : null;
  const rowsOf = (s: Size): Row[] => (all ? all[s].map(({ measured }) => ({ ...measured, ms: times[`${measured.name}-${s}`] })) : []);
  const puzzle = here ? puzzleOf(here.map((x) => x.measured)) : null;
  const chosen = MEASURES.find((m) => m.id === measure)!;
  const options = puzzle
    ? [`${titleOf(puzzle.fooled.name)} added up the energy wrongly.`, `${titleOf(puzzle.fooled.name)} stopped at the first route it met and never asked how much energy it takes.`, "Fewer examined cells always means a dearer route."]
    : [];

  return (
    <section ref={root} className="mt-14 space-y-4" aria-labelledby="race-title" data-testid="search-race">
      <h2 id="race-title" className="text-4xl">
        What happens when the ground grows?
      </h2>
      <p className="max-w-3xl text-lg">Four searches start on the same ground. In each frame every one of them has examined the same number of cells, so you see who needs less work.</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Size of the ground">
        {SIZES.map((s) => (
          <button key={s} type="button" aria-pressed={size === s} onClick={() => setSize(s)} className={`min-h-[44px] rounded border px-4 ${size === s ? "border-action bg-action/20 font-semibold" : "border-line"}`} data-testid={`race-${s}`}>
            {s} × {s}
          </button>
        ))}
      </div>
      {!here || !map ? (
        <p className="text-muted">Preparing the ground…</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="min-h-[44px] min-w-[7rem] rounded border border-action px-4 font-semibold" onClick={() => setPlaying((p) => !p)} data-testid="race-play">
              {playing ? "Pause" : step >= end ? "Play again" : "Play"}
            </button>
            <input type="range" min={0} max={end} value={step} onChange={(e) => (setPlaying(false), setStep(Number(e.target.value)))} className="h-11 min-w-0 flex-1 accent-[#d8b04a]" aria-label="Cells examined by each search" />
            <span className="w-32 text-base tabular-nums">{n(step)} cells each</span>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {here.map(({ found, measured }) => {
              const done = step >= measured.visited;
              return (
                <figure key={measured.name} data-testid={`race-map-${measured.name}`} data-done={done}>
                  <figcaption className="mb-1 flex flex-wrap justify-between gap-x-3 text-base">
                    <strong>{titleOf(measured.name)}</strong>
                    <span className="tabular-nums">{done ? `${n(measured.energy)} energy` : `${n(step)} cells`}</span>
                  </figcaption>
                  <TerrainCanvas grid={map.grid} start={map.start} goal={map.goal} order={found.order} step={step} joined={found.joined} trails={done ? [{ cells: found.path!, color: "#f2c84b" }] : []} label={`${titleOf(measured.name)} on ${size} by ${size} ground: ${done ? `arrived after ${measured.visited} cells, energy ${measured.energy}` : `${step} cells examined`}`} />
                </figure>
              );
            })}
          </div>
          <p className="text-base text-muted">Blue: examined. Green: waiting in the queue. Gold line: the route, drawn when the search reaches the base.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-base" data-testid="race-table">
              <caption className="sr-only">What each search cost on {size} by {size} ground</caption>
              <thead>
                <tr className="text-left text-link">
                  <th scope="col" className="py-1 pr-3">{size} × {size}</th>
                  {MEASURES.map((m) => <th key={m.id} scope="col" className="pr-3 font-semibold">{m.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {rowsOf(size).map((r) => (
                  <tr key={r.name} className="border-t border-line">
                    <th scope="row" className="py-1.5 pr-3 text-left">{titleOf(r.name)}</th>
                    {MEASURES.map((m) => <td key={m.id} className="whitespace-nowrap pr-3 tabular-nums">{m.show(r)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {puzzle ? (
            <div className="space-y-3 rounded-lg bg-surface/80 p-5" data-testid="race-question">
              <p className="text-xl font-semibold">
                {titleOf(puzzle.fooled.name)} examined {n(puzzle.fooled.visited)} cells and Dijkstra {n(puzzle.best.visited)}. Why did the search that examined fewer cells find a dearer route ({n(puzzle.fooled.energy)} instead of {n(puzzle.best.energy)})?
              </p>
              <div className="grid gap-2">
                {options.map((text, i) => (
                  <button key={text} type="button" aria-pressed={answer === i} onClick={() => setAnswer(i)} className={`min-h-[44px] rounded border px-4 py-2 text-left text-lg ${answer === i ? (i === 1 ? "border-success bg-success/15" : "border-action bg-action/10") : "border-line hover:border-action"}`} data-testid={`race-option-${i}`}>
                    {text}
                  </button>
                ))}
              </div>
              {answer !== null && (
                <p className="text-lg" role="status" data-testid="race-answer">
                  {answer === 1
                    ? `Yes. ${SEARCHES.find((s) => s.name === puzzle.fooled.name)!.idea} Dijkstra keeps looking until no cheaper route can be left, and those extra cells are the price of being sure.`
                    : answer === 0
                      ? "No. The energy is added up from the cells of the drawn route in the same way for all four. Look at when each search stops."
                      : `No. Look at A*: it examined ${n(here.find((x) => x.measured.name === "astar")!.measured.visited)} cells and its route costs ${n(here.find((x) => x.measured.name === "astar")!.measured.energy)}, the same as Dijkstra. What matters is which cells are examined first, and when the search may stop.`}
                </p>
              )}
            </div>
          ) : null}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-2xl">How the cost grows</h3>
              <label className="flex items-center gap-2 text-base">
                Show
                <select value={measure} onChange={(e) => setMeasure(e.target.value)} className="min-h-[44px] rounded border border-line bg-paper px-3" data-testid="race-measure">
                  {MEASURES.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </label>
            </div>
            <table className="w-full max-w-3xl text-base" data-testid="race-growth">
              <caption className="sr-only">{chosen.name} for each size of ground</caption>
              <thead><tr className="text-left text-link"><th scope="col" className="py-1">Search</th>{SIZES.map((s) => <th key={s} scope="col">{s} × {s}</th>)}</tr></thead>
              <tbody>
                {RACERS.map((name, i) => (
                  <tr key={name} className="border-t border-line"><th scope="row" className="py-1.5 text-left">{titleOf(name)}</th>{SIZES.map((s) => <td key={s} className="tabular-nums">{chosen.show(rowsOf(s)[i])}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <details className="max-w-3xl text-base">
            <summary className="min-h-[44px] cursor-pointer py-2 font-semibold">How these numbers are measured</summary>
            <p>The searches run in your browser on these maps. Cells, queue and comparisons are counted while they run. A comparison is one look at which of two route costs is smaller; BFS and DFS never look at costs, so they have none.</p>
            <p className="mt-2">Time is the middle of five rounds in JavaScript on this device, so it changes a little each time and differs between devices. Memory is an estimate: the numbers each search has to keep, at 8 bytes each. A browser really uses more.</p>
          </details>
        </>
      )}
    </section>
  );
}
