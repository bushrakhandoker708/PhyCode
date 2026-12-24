import Head from "next/head";
import dynamic from "next/dynamic";
import React, { useEffect, useRef, useState } from "react";
import { python } from "@codemirror/lang-python";
import Replay, { GHOST, MINE } from "@/components/Arena/Replay";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame from "@/components/Learn/LearnFrame";
import TerrainCanvas from "@/components/Mission/TerrainCanvas";
import { editorTheme } from "@/components/Workspace/Playground/editorTheme";
import { DUELS, compare, duelOf, hold, judge, launches, roads, roverMaps, sky, targets, type Duel, type Outcome, type Played } from "@/arena/duels";
import { LAST_SEED, cleanName, readLink, writeLink, type Challenge } from "@/arena/link";
import { runMission } from "@/mission/run";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), { ssr: false, loading: () => <div className="h-80 bg-paper" /> });
const EXTENSIONS = [python()];
/** Drafts stay in this browser. Nothing on this page is sent anywhere. */
const draftKey = (duel: Duel) => `phycode-arena-v1:${duel.id}`;
const keep = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};
const recall = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const newSeed = () => 1 + Math.floor(Math.random() * LAST_SEED);
type Answer = { results?: Played[]; error?: string; line?: number; status?: string };

/** The conditions in words, the same for both players. */
const Conditions: React.FC<{ duel: Duel; seed: number }> = ({ duel, seed }) => {
  const cell = "border-t border-line py-1.5 pr-4 tabular-nums";
  const table = (head: string[], rows: (string | number)[][]) => (
    <div className="overflow-x-auto">
      <table className="w-full text-base">
        <thead><tr className="text-left text-link">{head.map((h) => <th key={h} scope="col" className="pr-4">{h}</th>)}</tr></thead>
        <tbody>{rows.map((row, i) => <tr key={i}>{row.map((x, k) => <td key={k} className={cell}>{x}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
  if (duel.id === "rover") {
    const { grid, start, goal } = roverMaps(seed)[0];
    return (
      <>
        <TerrainCanvas grid={grid} start={start} goal={goal} label="The ground of this challenge" />
        <p className="text-base text-muted">Blue circle: the rover. Red square: the base. Brighter gold: dearer ground. Black: craters.</p>
      </>
    );
  }
  if (duel.id === "escape") return table(["Planet", "low", "high", "epsilon"], launches(seed).map((x, i) => [i + 1, x.low, x.high, x.epsilon]));
  if (duel.id === "brake") return table(["Road", "v (m/s)", "D (m)", "a (m/s²)"], roads(seed).map((x, i) => [i + 1, x.v, x.D, x.a]));
  if (duel.id === "throw") return table(["Throw", "distance (m)", "speed (m/s)", "drag (1/m)"], targets(seed).map((x, i) => [i + 1, x.distance, x.speed, x.drag]));
  if (duel.id === "cargo") {
    const { boxes, maxMass, maxVolume } = hold(seed);
    return (
      <>
        <p className="text-lg">Limits: {maxMass} kg and {maxVolume} litres.</p>
        {table(["Box", "Mass (kg)", "Volume (litres)"], boxes.map((b, i) => [i, b.mass, b.volume]))}
      </>
    );
  }
  const { at, cost } = sky(seed);
  const P = (i: number) => [320 + at[i][0] * 285, 315 - at[i][1] * 285];
  return (
    <>
      <svg viewBox="0 0 640 340" className="w-full rounded-lg bg-paper/80" role="img" aria-label="The satellites and the links between them">
        {cost.flatMap((row, i) => row.map((c, j) => c > 0 && j > i && <line key={`${i}-${j}`} x1={P(i)[0]} y1={P(i)[1]} x2={P(j)[0]} y2={P(j)[1]} stroke="rgb(var(--muted))" strokeOpacity={0.6} />))}
        {at.map((_, i) => (
          <g key={i}>
            <circle cx={P(i)[0]} cy={P(i)[1]} r={13} fill="#1d1d10" stroke={i === 0 || i === at.length - 1 ? "#c9573a" : "rgb(var(--muted))"} strokeWidth={2} />
            <text x={P(i)[0]} y={P(i)[1] + 4.5} textAnchor="middle" fontSize={16} fill="rgb(var(--ink))">{i}</text>
          </g>
        ))}
      </svg>
      <details className="text-base">
        <summary className="min-h-[44px] cursor-pointer py-2 font-semibold">All links and their costs</summary>
        <p>{cost.flatMap((row, i) => row.flatMap((c, j) => (c && j > i ? [`${i}–${j}: ${c}`] : []))).join(", ")}</p>
      </details>
    </>
  );
};

const Arena: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [duel, setDuel] = useState<Duel>(DUELS[0]);
  const [seed, setSeed] = useState(1);
  const [rival, setRival] = useState<(Challenge & { outcome: Outcome }) | null>(null);
  const [broken, setBroken] = useState(false);
  const [source, setSource] = useState("");
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<{ packed: unknown; outcome: Outcome; error?: string } | null>(null);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [address, setAddress] = useState("");
  const result = useRef<HTMLDivElement>(null);

  const open = (next: Duel, at: number, other: Challenge | null) => {
    setDuel(next);
    setSeed(at);
    setRival(other && { ...other, outcome: judge(next, at, other.packed) });
    setSource(recall(draftKey(next)) ?? next.starter);
    setMine(null);
    setNote("");
    setAddress("");
  };
  useEffect(() => {
    const read = () => {
      const other = readLink(location.hash);
      setBroken(location.hash.length > 1 && !other);
      if (other) open(other.duel, other.seed, other);
      else open(duelOf(new URLSearchParams(location.search).get("play")) ?? DUELS[0], newSeed(), null);
      setReady(true);
    };
    read();
    setName(recall("phycode-arena-name") ?? "");
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  /** Leaves the challenge of the link, so that a reload does not bring it back. */
  const fresh = (next: Duel) => {
    history.replaceState(history.state, "", `/arena?play=${next.id}`);
    setBroken(false);
    open(next, newSeed(), null);
  };
  const edit = (value: string) => {
    setSource(value);
    keep(draftKey(duel), value);
  };

  const run = async () => {
    setBusy(true);
    setNote("");
    setAddress("");
    const answer = await runMission<Answer>(source, duel.fn, duel.cases(seed), 60000);
    setBusy(false);
    if (answer.status === "cancelled") return;
    const played = answer.results ?? [];
    const error = answer.error ?? played.find((p) => p.error)?.error;
    const packed = duel.pack(seed, played);
    setMine({ packed, outcome: answer.error ? { ok: false, why: "The code did not run.", rows: [] } : judge(duel, seed, packed), error });
    requestAnimationFrame(() => result.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  };

  const rivalName = rival?.name || "Your friend";
  const won = mine?.outcome.ok && rival ? compare(mine.outcome.rows[0], rival.outcome.rows[0]) : null;
  const share = async () => {
    if (!mine?.outcome.ok) return;
    keep("phycode-arena-name", cleanName(name));
    const url = `${location.origin}/arena#${writeLink({ duel, seed, name, packed: mine.packed })}`;
    const text = `${cleanName(name) ? `${cleanName(name)}'s` : "My"} ${duel.boast(mine.outcome)}. Can your algorithm do better?`;
    setAddress(url);
    try {
      if (navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setNote("Copied. Paste it to a friend.");
    } catch (error) {
      if ((error as Error)?.name !== "AbortError") setNote("Sharing did not work here. Copy the link below instead.");
    }
  };

  return (
    <LearnFrame title="PhyCode Arena" lead="Two programs, the same conditions. Send your result as a link and see whose algorithm does better. No account needed.">
      <Head>
        <meta property="og:title" content="Can your algorithm do better?" />
        <meta property="og:description" content="The same ground, the same rules, two programs side by side. No account needed." />
      </Head>
      {!ready ? (
        <p className="text-muted">Opening the challenge…</p>
      ) : (
        <div className="space-y-10">
          {broken && <p className="rounded-lg border border-line bg-surface/80 p-4 text-lg" role="alert" data-testid="arena-broken">This challenge link is damaged or not complete, so it cannot be opened. Ask for it again, or start a new challenge here.</p>}
          {rival ? (
            <div className="rounded-lg border-2 border-action bg-action/10 p-5" data-testid="arena-rival">
              <p className="text-2xl font-semibold">{rivalName === "Your friend" ? "Your friend's" : `${rivalName}'s`} {duel.boast(rival.outcome)}.</p>
              <p className="mt-1 text-xl">Can your algorithm do better?</p>
              <p className="mt-2 text-base text-muted">You get exactly the same conditions. The other solution stays hidden until your code has run.</p>
              <button type="button" className="mt-1 min-h-[44px] text-link underline underline-offset-4" onClick={() => fresh(duel)}>Start a challenge of my own instead</button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Kind of challenge">
              {DUELS.map((d) => (
                <button key={d.id} type="button" aria-pressed={d === duel} onClick={() => fresh(d)} className={`min-h-[44px] rounded border px-4 ${d === duel ? "border-action bg-action/20 font-semibold" : "border-line hover:border-action"}`} data-testid={`arena-${d.id}`}>
                  {d.title}
                </button>
              ))}
            </div>
          )}

          <section className="grid gap-8 lg:grid-cols-2" aria-labelledby="duel-title">
            <div className="min-w-0 space-y-4">
              <h2 id="duel-title" className="text-4xl">{duel.title}</h2>
              <p className="text-xl font-semibold text-link" data-testid="arena-aim">{duel.aim}</p>
              {duel.task.map((line) => <p key={line} className="text-lg">{line}</p>)}
              <Conditions duel={duel} seed={seed} />
              {!rival && <button type="button" className="min-h-[44px] text-link underline underline-offset-4" onClick={() => fresh(duel)} data-testid="arena-new">Give me other conditions</button>}
            </div>
            <div className="min-w-0 space-y-3">
              <div className="overflow-hidden rounded border border-line">
                <CodeMirror value={source} onChange={edit} theme={editorTheme} extensions={EXTENSIONS} height="440px" style={{ fontSize: 16 }} aria-label="Python code" basicSetup={{ foldGutter: false, autocompletion: false }} indentWithTab />
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" className={primaryAction} onClick={run} disabled={busy} data-testid="arena-run">{busy ? "Running…" : "Run my code"}</button>
                <button type="button" className={secondaryAction} onClick={() => edit(duel.starter)} disabled={busy || source === duel.starter} data-testid="arena-reset">Back to the first code</button>
              </div>
              <p className="text-base text-muted">The first code already works, so you can run it at once and then improve it. It runs in your browser: numbers, lists, loops, if and def. No imports and no text in quotes, and .append is the only list method.</p>
            </div>
          </section>

          <div ref={result} className="scroll-mt-6">
            {mine && !mine.outcome.ok && (
              <div className="rounded-lg bg-surface/80 p-5 text-lg" role="status" data-testid="arena-fail">
                <p className="font-semibold">Not a solution yet.</p>
                <p className="mt-1">{mine.error ? `Python stopped: ${mine.error}` : mine.outcome.why}</p>
              </div>
            )}
            {mine?.outcome.ok && (
              <section className="space-y-6" aria-labelledby="result-title" data-testid="arena-result">
                <h2 id="result-title" className="text-4xl" role="status">
                  {won === null ? `Your ${duel.boast(mine.outcome).replace(/^your /i, "")}.` : won < 0 ? "Your algorithm does better." : won > 0 ? `${rivalName} still has the better algorithm.` : "Exactly the same score."}
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full max-w-3xl text-lg" data-testid="arena-table">
                    <thead><tr className="text-left"><th scope="col"><span className="sr-only">Measure</span></th><th scope="col" style={{ color: MINE }}>You</th>{rival && <th scope="col" style={{ color: GHOST }}>{rivalName}</th>}</tr></thead>
                    <tbody>
                      {mine.outcome.rows.map((row, i) => {
                        const other = rival?.outcome.rows[i];
                        const c = other ? compare(row, other) : 0;
                        return (
                          <tr key={row.name} className="border-t border-line">
                            <th scope="row" className="py-2 pr-4 text-left font-normal text-muted">{row.name}{i === 0 && " (this decides)"}</th>
                            <td className={`pr-4 tabular-nums ${c < 0 ? "font-semibold" : ""}`}>{row.text}{c < 0 && " ✓"}</td>
                            {other && <td className={`tabular-nums ${c > 0 ? "font-semibold" : ""}`}>{other.text}{c > 0 && " ✓"}</td>}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {duel.best(seed) && (
                  <details className="text-lg"><summary className="min-h-[44px] cursor-pointer py-2 font-semibold">Show the best score that is possible here</summary><p data-testid="arena-best">{duel.best(seed)}</p></details>
                )}
                <div>
                  <h3 className="mb-3 text-2xl">{rival ? "Both solutions at the same time" : "Your solution"}</h3>
                  <Replay id={duel.id} seed={seed} sides={[{ name: "You", packed: mine.packed }, rival && { name: rivalName, packed: rival.packed }]} />
                </div>
                <div className="space-y-3 rounded-lg bg-surface/80 p-5">
                  <h3 className="text-2xl">{rival ? "Send your answer back" : "Challenge a friend"}</h3>
                  <label className="block text-lg">
                    A name for the link, if you like
                    <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} autoComplete="off" className="mt-1 block min-h-[44px] w-full max-w-xs rounded border border-line bg-paper px-3" data-testid="arena-name" />
                  </label>
                  <button type="button" className={primaryAction} onClick={share} data-testid="arena-share">{rival ? "Send my result" : "Make the challenge link"}</button>
                  {note && <p className="text-base" role="status" data-testid="arena-note">{note}</p>}
                  {address && <input readOnly value={address} onFocus={(e) => e.target.select()} aria-label="The challenge link" className="block min-h-[44px] w-full rounded border border-line bg-paper px-3 font-mono text-sm" data-testid="arena-link" />}
                  <p className="text-base text-muted">The link itself carries this name and what your code gave back, not the code. Anyone who has the link can read that. PhyCode does not store it.</p>
                </div>
              </section>
            )}
          </div>
          <p className="text-base text-muted">
            The link holds the solution, and this page works out its score again on the same conditions. {duel.id === "rover" && "Cells explored are counted by visit(), as each program calls it. "}{duel.id === "escape" && "Only the number of launches is taken from the link as it is. "}These are teaching models, not real missions.
          </p>
        </div>
      )}
    </LearnFrame>
  );
};
export default Arena;
