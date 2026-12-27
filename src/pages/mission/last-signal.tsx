import Head from "next/head";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { python } from "@codemirror/lang-python";
import LearnFrame from "@/components/Learn/LearnFrame";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import { editorTheme } from "@/components/Workspace/Playground/editorTheme";
import Seeds from "@/components/Problems/Seeds";
import SearchRace from "@/components/Mission/SearchRace";
import TerrainMap from "@/components/Mission/TerrainMap";
import { useAuth } from "@/components/Auth/AuthProvider";
import { runMission } from "@/mission/run";
import { show } from "@/problems/catalog";
import { ROVER_EXAMPLES, ROVER_STARTER, ROVER_TESTS, SEARCHES, leastEnergy, missionMap, search, type Cell, type RoverCase, type SearchName } from "@/mission/rover";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), { ssr: false, loading: () => <div className="h-72 bg-paper" /> });
const EXTENSIONS = [python()];
const MAX_VISITS = 20000;

type Run = { results?: { result?: number | null; error?: string; line?: number; calls?: { v: number[] }[] }[]; error?: string; line?: number; status?: string };

/** Plays a number from 0 to `end`, a few steps a frame. */
function usePlayer(end: number) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    const per = Math.max(1, Math.round(end / 240));
    const tick = () => {
      setStep((s) => {
        if (s + per >= end) {
          setPlaying(false);
          return end;
        }
        return s + per;
      });
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, end]);
  return { step: Math.min(step, end), setStep, playing, setPlaying };
}

function Player({ end, player, label }: { end: number; player: ReturnType<typeof usePlayer>; label: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        className="min-h-[44px] rounded border border-action px-4 font-semibold"
        onClick={() => {
          if (player.step >= end) player.setStep(0);
          player.setPlaying((p) => !p);
        }}
      >
        {player.playing ? "Pause" : "Play"}
      </button>
      <input
        type="range"
        min={0}
        max={end}
        value={player.step}
        onChange={(e) => {
          player.setPlaying(false);
          player.setStep(Number(e.target.value));
        }}
        className="flex-1 accent-[#d8b04a]"
        aria-label={label}
      />
      <span className="w-40 text-base tabular-nums">
        {player.step} of {end} cells
      </span>
    </div>
  );
}

const callOf = (t: RoverCase) => `rover_energy(${t.args.map((a) => (Array.isArray(a) && Array.isArray(a[0]) && (a as number[][]).length > 6 ? `<${(a as number[][]).length}×${(a as number[][])[0].length} map>` : show(a as number[] | number))).join(", ")})`;

export default function LastSignal() {
  const map = useMemo(() => missionMap(), []);
  const runs = useMemo(() => Object.fromEntries(SEARCHES.map(({ name }) => [name, search(name, map.grid, map.start, map.goal)])) as Record<SearchName, ReturnType<typeof search>>, [map]);
  const best = leastEnergy(map.grid, map.start, map.goal);
  const [pick, setPick] = useState<SearchName>("bfs");
  const chosen = runs[pick];
  const player = usePlayer(chosen.order.length);
  useEffect(() => {
    player.setPlaying(false);
    player.setStep(0);
    // Only when the algorithm changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick]);
  const frontierAt = (s: ReturnType<typeof search>, step: number): Cell[] => {
    const done = new Set(s.order.slice(0, step).map(([r, c]) => r * map.grid[0].length + c));
    const out: Cell[] = [];
    s.joined.forEach((at, k) => {
      if (at <= step && !done.has(k)) out.push([Math.floor(k / map.grid[0].length), k % map.grid[0].length]);
    });
    return out;
  };

  // The learner's code.
  const { user, loading } = useAuth();
  const owner = user?.uid ?? "guest";
  const KEY = `phycode-rover-v1:${owner}`;
  const [source, setSource] = useState(ROVER_STARTER);
  const loaded = useRef(false);
  useEffect(() => {
    if (loading) return;
    loaded.current = false;
    try {
      setSource(localStorage.getItem(KEY) ?? ROVER_STARTER);
    } catch {
      setSource(ROVER_STARTER);
    }
    loaded.current = true;
  }, [KEY, loading]);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(KEY, source);
    } catch {}
  }, [KEY, source]);
  const [busy, setBusy] = useState<"run" | "submit" | null>(null);
  const [mine, setMine] = useState<{ visits: Cell[]; result?: number | null; error?: string } | null>(null);
  const [verdict, setVerdict] = useState<{ cases: { t: RoverCase; got?: number | null; error?: string; want: number; ok: boolean; hidden: boolean }[]; error?: string } | null>(null);
  const mp = usePlayer(mine?.visits.length ?? 0);

  const runOnMap = async () => {
    setBusy("run");
    const res = await runMission<Run>(source, "rover_energy", [{ args: [map.grid, map.start, map.goal], rover: true }], MAX_VISITS);
    setBusy(null);
    if (res.status === "cancelled") return;
    const r = res.results?.[0];
    setMine({ visits: (r?.calls ?? []).map((c) => c.v as Cell), result: r?.result, error: res.error ?? r?.error });
    mp.setStep(0);
    mp.setPlaying(true);
  };
  const submit = async () => {
    setBusy("submit");
    const all = [...ROVER_EXAMPLES.map((t) => ({ t, hidden: false })), ...ROVER_TESTS.map((t) => ({ t, hidden: true }))];
    const res = await runMission<Run>(source, "rover_energy", all.map(({ t }) => ({ args: t.args, rover: true })), MAX_VISITS);
    setBusy(null);
    if (res.status === "cancelled") return;
    setVerdict({
      error: res.error,
      cases: all.map(({ t, hidden }, i) => {
        const r = res.results?.[i];
        const want = leastEnergy(...t.args);
        return { t, hidden, got: r?.result, error: r?.error, want, ok: !r?.error && r?.result === want };
      }),
    });
  };
  const failed = verdict?.cases.find((c) => !c.ok);
  /** When a wrong answer is exactly what another search finds, say so: that is evidence, not a guess. */
  const lookalike = (() => {
    if (!failed || failed.error || typeof failed.got !== "number") return null;
    const [g, s, e] = failed.t.args;
    const hit = (["bfs", "greedy", "dfs"] as SearchName[]).find((n) => search(n, g, s, e).energy === failed.got);
    return hit ? SEARCHES.find((x) => x.name === hit)! : null;
  })();

  return (
    <LearnFrame title="The Last Signal" lead="A lunar rover has lost contact with its base. Find the route that uses the least battery, and watch how different algorithms search for it.">
      <Head>
        <title>The Last Signal · PhyCode</title>
      </Head>
      <section className="space-y-4" aria-labelledby="map-title" data-testid="rover-compare">
        <h2 id="map-title" className="text-4xl">
          Five ways to search the same map
        </h2>
        <p className="max-w-3xl text-lg">
          <Link href="/experiment/rover" className="font-semibold text-link underline underline-offset-4" data-testid="rover-3d">See it in 3D on the Moon</Link>, or compare the searches here.
          The blue circle is the rover, the red square is the base. Each cell costs the energy needed to drive into it, from 1 on flat ground to 9 on steep slopes: brighter gold is dearer. Dark circles are craters. The rover moves up, down, left or right.
        </p>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Search algorithm">
          {SEARCHES.map((s) => (
            <button key={s.name} type="button" role="tab" aria-selected={pick === s.name} onClick={() => setPick(s.name)} className={`min-h-[44px] rounded border px-3 ${pick === s.name ? "border-action bg-action/20 font-semibold" : "border-line"}`} data-testid={`rover-pick-${s.name}`}>
              {s.title}
            </button>
          ))}
        </div>
        <p className="text-lg">{SEARCHES.find((s) => s.name === pick)!.idea}</p>
        <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-2">
            <TerrainMap grid={map.grid} start={map.start} goal={map.goal} examined={chosen.order.slice(0, player.step)} frontier={frontierAt(chosen, player.step)} route={player.step >= chosen.order.length ? chosen.path : null} label={`${pick} exploring the terrain`} />
            <Player end={chosen.order.length} player={player} label="Search step" />
            <p className="text-sm text-muted">Blue cells: examined. Green outline: the frontier, cells found but not yet examined. Gold line: the route, once the search reaches the base.</p>
          </div>
          <table className="h-fit w-full text-base" data-testid="rover-table">
            <thead>
              <tr className="text-left text-link">
                <th className="py-1">Search</th>
                <th>Cells examined</th>
                <th>Moves</th>
                <th>Energy</th>
              </tr>
            </thead>
            <tbody>
              {SEARCHES.map((s) => {
                const r = runs[s.name];
                return (
                  <tr key={s.name} className={pick === s.name ? "font-semibold" : ""}>
                    <td className="py-1">{s.title}</td>
                    <td>{r.order.length}</td>
                    <td>{r.path ? r.path.length - 1 : "-"}</td>
                    <td>
                      {r.energy ?? "-"}
                      {r.energy === best ? " ✓ least" : ""}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <SearchRace />

      <section className="mt-14 space-y-4" aria-labelledby="code-title" data-testid="rover-code">
        <h2 id="code-title" className="text-4xl">
          Program the rover
        </h2>
        <p className="max-w-3xl text-lg">
          Write <code>rover_energy(grid, start, goal)</code>: the least energy from start to goal, or -1 if the base cannot be reached. Call <code>visit(r, c)</code> each time your search examines a cell, and the map draws your own search. <code>heapq</code> is not available here: picking the cheapest unexamined cell with a loop is fast enough for these maps (up to 30 × 30).
        </p>
        <ul className="space-y-2 text-lg">
          {ROVER_EXAMPLES.map((t, i) => (
            <li key={i} className="rounded bg-surface/70 p-3">
              <code>{callOf(t)}</code> → {leastEnergy(...t.args)}. {t.why}
            </li>
          ))}
        </ul>
        <div className="overflow-hidden rounded border border-line">
          <CodeMirror value={source} onChange={setSource} theme={editorTheme} extensions={EXTENSIONS} height="320px" style={{ fontSize: 17 }} aria-label="Python code" basicSetup={{ foldGutter: false, autocompletion: false }} indentWithTab />
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={secondaryAction} onClick={runOnMap} disabled={busy !== null} data-testid="rover-run">
            {busy === "run" ? "Running…" : "Run on the mission map"}
          </button>
          <button type="button" className={primaryAction} onClick={submit} disabled={busy !== null} data-testid="rover-submit">
            {busy === "submit" ? "Checking…" : `Submit (${ROVER_EXAMPLES.length + ROVER_TESTS.length} tests)`}
          </button>
        </div>
        {mine && (
          <div className="space-y-2" data-testid="rover-mine">
            <p className="text-lg">
              {mine.error ? (
                <>Python stopped: {mine.error}</>
              ) : (
                <>
                  Your function returned <strong>{show(mine.result)}</strong> on the mission map. The least energy is {best}. Your search examined {mine.visits.length} {mine.visits.length === 1 ? "cell" : "cells"}
                  {mine.visits.length ? "" : ": call visit(r, c) to see it here"}. Dijkstra examines {runs.dijkstra.order.length} and A* {runs.astar.order.length}.
                </>
              )}
            </p>
            {mine.visits.length > 0 && (
              <div className="grid gap-4 lg:grid-cols-2">
                <div>
                  <p className="text-base font-semibold text-link">Your search</p>
                  <TerrainMap grid={map.grid} start={map.start} goal={map.goal} examined={mine.visits.slice(0, mp.step)} label="Your search exploring the terrain" />
                  <Player end={mine.visits.length} player={mp} label="Your search step" />
                </div>
                <div>
                  <p className="text-base font-semibold text-link">Dijkstra, for comparison</p>
                  <TerrainMap grid={map.grid} start={map.start} goal={map.goal} examined={runs.dijkstra.order.slice(0, Math.round((mp.step / Math.max(1, mine.visits.length)) * runs.dijkstra.order.length))} route={mp.step >= mine.visits.length ? runs.dijkstra.path : null} label="Dijkstra exploring the terrain" />
                </div>
              </div>
            )}
          </div>
        )}
        {verdict && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {!verdict.error && <Seeds lit={verdict.cases.map((c) => c.ok)} fresh={failed ? undefined : verdict.cases.length - 1} size={88} label={`${verdict.cases.filter((c) => c.ok).length} of ${verdict.cases.length} seeds are lit: one for each test that passed`} />}
          <div className="min-w-0 flex-1 basis-80 space-y-2 text-lg" role="status" data-testid="rover-result">
            {verdict.error ? (
              <p>Python stopped: {verdict.error}</p>
            ) : failed ? (
              <>
                <p className="font-semibold">
                  {verdict.cases.filter((c) => c.ok).length} of {verdict.cases.length} tests pass.
                </p>
                <p>
                  {failed.hidden ? "A hidden test" : "An example"} failed: <code>{callOf(failed.t)}</code> {failed.error ? `stopped with: ${failed.error}` : `returned ${show(failed.got)}`}, but the least energy is {failed.want}.
                </p>
                {lookalike && (
                  <p data-testid="rover-lookalike">
                    {show(failed.got)} is exactly what {lookalike.title.toLowerCase()} finds on that map. {lookalike.idea} Watch it in the comparison above, then look for a way to always extend the cheapest route.
                  </p>
                )}
              </>
            ) : (
              <p className="font-semibold" data-testid="rover-win">
                All {verdict.cases.length} tests pass: your rover always finds the least energy, including on a 30 × 30 map.
              </p>
            )}
          </div>
          </div>
        )}
      </section>
      <p className="mt-12 text-base text-muted">
        A teaching model, not real lunar data: energy per cell comes from smooth made-up hills, and the rover moves on a grid. Every number on this page is computed by the searches shown, in your browser.
      </p>
    </LearnFrame>
  );
}
