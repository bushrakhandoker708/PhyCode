import dynamic from "next/dynamic";
import { codeLine } from "@/phi/lines";
import { PhiSays } from "@/components/Phi/Voice";
import Link from "next/link";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import * as E from "@/investigate/escape";
import { runMission } from "@/mission/run";
import { climbOf, span } from "@/mission/hunt";
import type { Seen } from "./Band";
import { Lines } from "./editor";
import Answers from "./Answers";
import { OPTION, QUIET } from "./frame";

const Editor = dynamic(() => import("./editor"), { ssr: false, loading: () => <p className="py-10 text-muted">Opening the editor…</p> });

/** What the experiment beside the words shows. */
export interface Show {
  flown: number[];
  band?: { open: E.Open; seen: Seen[]; ends: { low: number; mid: number; high: number } | null };
  run?: { result: number | null; calls: number; right: boolean };
}
export interface Drive {
  fly: (v: number, then: () => void, quick?: boolean | number) => void;
  stand: (v: number | null) => void;
}
type Out = { results?: E.Run[]; error?: string; line?: number };
const H = "text-3xl leading-tight sm:text-4xl";
const SAY = "text-lg leading-relaxed";

/* A million speeds */
const COUNTS = [2, 16, 128, 1024, 8192, 65536, 262144, 1000000];
export const Million: React.FC<{ guess: number | null; setGuess: (n: number) => void; onDone: () => void; next: () => void }> = ({ guess, setGuess, onDone, next }) => {
  const [step, setStep] = useState(3);
  const count = COUNTS[step];
  const best = E.needs(count);
  const time = (days: number) => (days < 60 ? `${days} days` : days < 700 ? `${Math.round(days / 30)} months` : `${Math.round(days / 365).toLocaleString("en")} years`);
  return (
    <div className="space-y-5">
      <h2 className={H}>What if there were one million speeds?</h2>
      <p className={SAY}>1,024 speeds took ten launches at most, when each one cut the rest in half. Now the list is almost a thousand times longer. How many launches do you need?</p>
      <Answers row list={[
        { id: "20", text: "20", right: true, says: "Ten halvings turn a million into about a thousand. Ten more leave one." },
        { id: "1000", text: "1,000", right: false, says: "The list is a thousand times longer, so that seems fair. But one launch still removes half of everything. How often can you halve a million?" },
        { id: "500000", text: "500,000", right: false, says: "That is how many you need when every launch removes only a few speeds. Yours can remove half of all that are left." },
      ]} picked={guess === null ? null : String(guess)} pick={(n) => (setGuess(Number(n)), onDone())} label="Your prediction" testId={(n) => `million-${n}`} saysId="million-says" />
      {guess !== null && (
        <div className="space-y-5" role="status" data-testid="million-answer">
          <p className={SAY}>In powers of two: 2¹⁹ &lt; 1,000,000 ≤ 2²⁰. A list twice as long costs one launch more, not twice as many.</p>
          <label className="block text-lg">Speeds on the list: <output className="font-mono text-xl text-link">{count.toLocaleString("en")}</output>
            <input type="range" min={0} max={COUNTS.length - 1} step={1} value={step} onChange={(e) => setStep(Number(e.target.value))} className="mc-range w-full" style={{ ["--fill" as string]: `${(step / (COUNTS.length - 1)) * 100}%` }} aria-valuetext={`${count.toLocaleString("en")} speeds`} data-testid="million-count" />
          </label>
          <dl className="space-y-3 text-lg">
            {([["Always the middle", best, "bg-action"], ["One after another, at worst", count - 1, "bg-[#ef8468]"]] as const).map(([name, n, colour]) => (
              <div key={name}>
                <dt className="flex justify-between gap-4"><span>{name}</span><span className="font-mono">{n.toLocaleString("en")}</span></dt>
                <dd><div className={`mt-1 h-3 rounded-sm ${colour} transition-all duration-500 motion-reduce:transition-none`} style={{ width: `max(3px, ${(n / Math.max(best, count - 1)) * 100}%)` }} /><span className="text-base text-muted">With one launch a day: {time(n)}</span></dd>
              </div>
            ))}
          </dl>
          <p className="text-base text-muted">Programmers write O(log n) for the first way and O(n) for the second. It says how the work grows with the length of the list.</p>
          <button type="button" className={primaryAction} onClick={next} data-testid="million-next">Teach the computer your method</button>
        </div>
      )}
    </div>
  );
};

/** Which lines ran for one launch, and what the two ends were before and after it. */
function look(run: E.Run, k: number) {
  const calls = run.calls ?? [];
  const states = run.states ?? [];
  const call = calls[k];
  const near = states[call.state];
  const number = (x: unknown) => (typeof x === "number" ? x : null);
  const later = states[calls[k + 1]?.state ?? -1]?.vars ?? states[states.length - 1]?.vars ?? {};
  const [low, high] = [number(near?.vars.low), number(near?.vars.high)];
  return { call, low, high, next: { low: number(later.low), high: number(later.high) }, lines: Array.from(new Set(states.slice(call.state, call.state + 2).map((s) => s.line))) };
}

/* Teach the computer */
export const Code: React.FC<{
  text: string; setText: (text: string) => void; drive: Drive; show: (s: Show | null) => void; mine: number | null;
  onHint: (whole: boolean) => void; onWrong: (what: string, code: string) => void; onRight: (code: string) => void; next: () => void;
}> = ({ text, setText, drive, show, mine, onHint, onWrong, onRight, next }) => {
  const [busy, setBusy] = useState(false);
  const [hints, setHints] = useState(0);
  const [verdict, setVerdict] = useState<E.Verdict | null>(null);
  /** The page has shown the whole program. */
  const gave = useRef(false);
  const phi = verdict && codeLine({ right: verdict.kind === "right", result: "v" in verdict && verdict.kind !== "slow", shown: gave.current });
  const [out, setOut] = useState<{ run: E.Run; code: string } | null>(null);
  /** The launch of the program that is looked at. Null: the editor is open. */
  const [k, setK] = useState<number | null>(null);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => void (live.current = false);
  }, []);
  const calls = out?.run.calls ?? [];
  const lost = out && verdict && (verdict.kind === "falls" || verdict.kind === "wasteful") ? E.lostIn(out.run) : null;

  const view = (n: number, run = out?.run) => {
    if (!run?.calls?.[n]) return;
    const { call, low, high } = look(run, n);
    setK(n);
    drive.stand(call.v);
    const ends = low !== null && high !== null ? { low, high, mid: E.placeOf(call.v) } : null;
    show({ flown: run.calls.slice(Math.max(0, n - 3), n + 1).map((c) => c.v), band: { open: ends ? [low!, high!] : [0, E.COUNT - 1], seen: run.calls.slice(Math.max(0, n - 40), n + 1).map((c) => ({ at: E.placeOf(c.v), ok: c.ok })), ends } });
  };
  const run = async () => {
    setBusy(true);
    setVerdict(null);
    setK(null);
    const got = await runMission<Out>(text, E.FN, E.args(), E.MOST);
    if (!live.current) return;
    const said = E.judge(got.results ?? [], got.error, got.line);
    const first = got.results?.[0] ?? {};
    setOut({ run: first, code: text });
    const tell = () => {
      if (!live.current) return;
      setBusy(false);
      setVerdict(said);
      const place = typeof first.result === "number" ? E.placeOf(first.result) : null;
      show({ flown: typeof first.result === "number" ? [first.result] : [], run: { result: place, calls: first.calls?.length ?? (said.kind === "endless" ? E.MOST : 0), right: said.kind === "right" } });
      if (said.kind === "right") onRight(text);
      else onWrong(said.text, text);
    };
    // The speed that the program chose is really launched, before the page says a word about it.
    if ("v" in said && said.v > 0 && said.v < 40) drive.fly(said.v, tell, 1.7);
    else tell();
  };
  const now = k !== null && out ? look(out.run, k) : null;
  // What the page says stands below the code, so it comes into view by itself.
  const words = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (verdict || k !== null) words.current?.scrollIntoView({ block: "nearest" });
  }, [verdict, k]);
  const good = verdict?.kind === "right";
  return (
    <div className="space-y-4">
      <h2 className={H}>Can you teach the computer to do it?</h2>
      <p className={SAY}>{mine ? `You found the speed with ${mine} launches. ` : ""}<code className="text-link">escapes(speed)</code> launches one spacecraft and answers True or False. Two lines are missing: what happens to <code className="text-link">low</code> and <code className="text-link">high</code> after each launch?</p>
      {k !== null && out ? <Lines text={out.code} at={now?.lines} /> : <div data-testid="seek-code"><Editor value={text} onChange={setText} /></div>}
      {k === null && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={primaryAction} disabled={busy} onClick={() => void run()} data-testid="code-run">{busy ? "Your code is launching…" : "Launch my code"}</button>
          {hints < E.HINTS.length && <button type="button" className={QUIET} onClick={() => (setHints(hints + 1), onHint(false))} data-testid="code-hint">{hints ? "Another hint" : "Give me a hint"}</button>}
          {hints >= E.HINTS.length && !good && <button type="button" className={QUIET} onClick={() => (gave.current = true, setText(E.SOLUTION), onHint(true))} data-testid="code-solution">Show the whole program</button>}
        </div>
      )}
      {hints > 0 && k === null && <ol className="list-decimal space-y-1 pl-6 text-lg">{E.HINTS.slice(0, hints).map((h) => <li key={h}>{h}</li>)}</ol>}
      <div ref={words} className="space-y-3 pb-2">
      <div role="status" data-testid="code-verdict" data-kind={verdict?.kind}>
        {verdict && k === null && (
          <div className={`space-y-3 border-l-4 pl-4 ${good ? "border-success" : "border-[#d9684a]"}`}>
            {phi && <PhiSays line={phi} first={good} />}
            <p className="text-xl leading-snug">{verdict.kind === "error" && verdict.line ? `Line ${verdict.line}: ` : ""}{verdict.text}{verdict.kind === "falls" && verdict.v > 0 ? ` It is back after ${span(climbOf(verdict.v).backTime)}.` : ""}</p>
            {good && <p className="text-lg">You kept every speed that escaped among the candidates. That is what stops the program from skipping the slowest one.</p>}
            {lost && lost.call >= 0 && <button type="button" className={primaryAction} onClick={() => view(lost.call)} data-testid="code-rewind">Rewind to the launch where it went wrong</button>}
            {!lost && calls.length > 0 && <button type="button" className={good ? secondaryAction : primaryAction} onClick={() => view(0)} data-testid="code-replay">Watch its launches one by one</button>}
            {good && <button type="button" className={`${primaryAction} sm:ml-3`} onClick={next} data-testid="code-next">Now break it</button>}
          </div>
        )}
      </div>
      {now && k !== null && (
        <div className="space-y-3" data-testid="code-step">
          <p className="text-lg leading-snug" aria-live="polite">Launch {k + 1}: <strong className={now.call.ok ? "text-[#9cc9e4]" : "text-[#ef8468]"}>{now.call.v.toFixed(2)} km/s {now.call.ok ? "escapes" : "falls back"}.</strong>{" "}
            {now.low !== null && now.high !== null && now.next.low !== null && now.next.high !== null && (now.next.low !== now.low ? <>low moves from {now.low} to <b className="text-link">{now.next.low}</b>.</> : now.next.high !== now.high ? <>high moves from {now.high} to <b className="text-link">{now.next.high}</b>.</> : "low and high stay where they are.")}
          </p>
          {lost?.call === k && <p className="border-l-4 border-[#d9684a] pl-4 text-lg leading-snug" data-testid="code-lost">Here the answer left the list. {now.call.ok ? "This speed escaped, and it was the slowest one that does. Your line threw it away." : "This speed fell back, and your line kept the wrong side."} Which line did that?</p>}
          <input type="range" min={0} max={calls.length - 1} step={1} value={k} onChange={(e) => view(Number(e.target.value))} className="mc-range w-full" style={{ ["--fill" as string]: `${(k / Math.max(1, calls.length - 1)) * 100}%` }} aria-label="Launch of your program" data-testid="code-scrub" />
          <div className="flex flex-wrap gap-3">
            <button type="button" className={secondaryAction} disabled={k === 0} onClick={() => view(k - 1)} data-testid="code-back">Back</button>
            <button type="button" className={secondaryAction} disabled={k >= calls.length - 1} onClick={() => view(k + 1)} data-testid="code-forward">Next launch</button>
            <button type="button" className={primaryAction} onClick={() => setK(null)} data-testid="code-edit">{good ? "Back to my code" : "Rewrite the line"}</button>
          </div>
        </div>
      )}
      </div>
      <p className="text-base text-muted">It only works because the speeds are in order, and at least one of them escapes.</p>
    </div>
  );
};

/* Break it */
interface Shot {
  first: number;
  got: number;
  seen: Seen[];
}
export const Break: React.FC<{ drive: Drive; show: (s: Show | null) => void; onDone: () => void; next: () => void }> = ({ drive, show, onDone, next }) => {
  const [first, setFirst] = useState(6);
  const [shots, setShots] = useState<Shot[]>([]);
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<number | null>(null);
  const last = shots[0]?.first === first ? shots[0] : null;
  const caught = shots.some((s) => s.got !== s.first);
  const row = useMemo(() => E.rowFor(first), [first]);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => void (live.current = false);
  }, []);
  const run = async () => {
    setBusy(true);
    const { results } = await runMission<Out>(E.BROKEN, E.FN, [{ planet: "earth", args: [row] }], 60);
    const r = results?.[0];
    if (!live.current) return;
    if (typeof r?.result !== "number") return setBusy(false);
    const place = (v: number) => row.findIndex((x) => Math.abs(x - v) < 1e-9);
    const shot = { first, got: place(r.result), seen: (r.calls ?? []).map((c) => ({ at: place(c.v), ok: c.ok })) };
    drive.fly(r.result, () => {
      if (!live.current) return;
      setBusy(false);
      setShots((old) => [shot, ...old.filter((s) => s.first !== first)]);
      show({ flown: [r.result as number] });
    }, 2.6);
  };
  return (
    <div className="space-y-5">
      <h2 className={H}>This program has worked every time. So far.</h2>
      <p className={SAY}>One line is not yours. Choose where the first escaping speed stands, and find a list on which the program picks the wrong one.</p>
      <Lines text={E.BROKEN} bad={mine !== null && E.REASONS[mine].right ? 9 : undefined} />
      <div>
        <p className="mb-2 text-lg" id="row-label">The slowest speed that escapes is number <strong className="font-mono text-link">{first + 1}</strong> of 8.</p>
        <div className="grid grid-cols-8 gap-1" role="group" aria-labelledby="row-label">
          {row.map((v, i) => {
            const hit = last?.seen.find((s) => s.at === i);
            return (
              <button key={i} type="button" disabled={busy} aria-pressed={i === first} onClick={() => (setFirst(i), drive.stand(null))} aria-label={`Number ${i + 1}, ${v.toFixed(2)} kilometres per second`} data-testid={`row-${i}`} className={`flex min-h-[64px] flex-col items-center justify-center rounded border-2 font-mono text-sm sm:text-base ${i === first ? "border-link" : "border-line"} ${last?.got === i ? (i === first ? "bg-success/35" : "bg-[#d9684a]/40") : i >= first ? "bg-[#9cc9e4]/15" : "bg-surface/60 text-muted"}`}>
                {v.toFixed(2)}<span aria-hidden="true" className={hit?.ok ? "text-[#9cc9e4]" : "text-[#ef8468]"}>{hit ? (hit.ok ? "↑" : "↩") : " "}</span>
              </button>
            );
          })}
        </div>
      </div>
      <button type="button" className={caught ? secondaryAction : primaryAction} disabled={busy} onClick={() => void run()} data-testid="break-run">{busy ? "Launching its answer…" : "Let it search this list"}</button>
      <div role="status" className="min-h-[3.5rem] text-lg leading-snug" data-testid="break-says">
        {last && !busy && (last.got === last.first ? <p>It picked {row[last.got].toFixed(2)} km/s, and that is right. One right answer does not prove a program. Try another place.</p> : <p><strong className="text-[#ef8468]">It picked {row[last.got].toFixed(2)} km/s, and that spacecraft {last.got < last.first ? "falls back" : "is not the slowest that escapes"}.</strong> You broke it. {shots.length > 1 && `${shots.filter((s) => s.got === s.first).length} of your ${shots.length} lists did not show the mistake.`}</p>)}
      </div>
      {caught && (
        <div className="space-y-3" data-testid="break-why">
          <p className="text-xl">What is wrong with it?</p>
          <Answers list={E.REASONS.map((r, i) => ({ id: String(i), text: r.text, right: r.right, says: r.why }))} picked={mine === null ? null : String(mine)} pick={(i) => (setMine(Number(i)), E.REASONS[Number(i)].right && onDone())} label="Its mistake" testId={(i) => `why-${i}`} saysId="why-says" />
          {mine !== null && E.REASONS[mine].right && <button type="button" className={primaryAction} onClick={next} data-testid="break-next">Use the idea somewhere else</button>}
        </div>
      )}
    </div>
  );
};

/* Somewhere else */
/** The throw that the learner's own function chose, against the wall. */
const Wall: React.FC<{ d: number; h: number; v: number | null }> = ({ d, h, v }) => {
  const far = d * 1.5;
  const [W, H0] = [560, 230];
  const k = Math.min((W - 40) / far, (H0 - 40) / Math.max(h * 1.3, d * 0.45, 6));
  const px = (x: number) => 20 + x * k;
  const py = (y: number) => H0 - 20 - y * k;
  const over = v !== null && E.heightAt(v, d) >= h - 1e-6;
  const path = v ? Array.from({ length: 90 }, (_, i) => (i / 89) * (over ? far : d)).map((x) => [x, x - (9.81 * x * x) / (v * v)]).filter(([, y]) => y >= -0.01) : [];
  const line = path.map(([x, y], i) => `${i ? "L" : "M"}${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join("");
  return (
    <svg viewBox={`0 0 ${W} ${H0}`} className="w-full rounded bg-[#0d1015]" role="img" aria-label={v === null ? `A wall ${h} metres high, ${d} metres away` : `Thrown at ${v.toFixed(2)} metres per second, the ball ${over ? "clears" : "does not clear"} the wall`}>
      <line x1="0" x2={W} y1={py(0)} y2={py(0)} stroke="#ADA783" strokeWidth="2" />
      <rect x={px(d)} y={py(h)} width="12" height={Math.max(2, h * k)} fill="#8d8a78" />
      <text x={px(d) + 18} y={py(h) + 5} fontSize="16" fill="#ADA783">{h} m</text>
      <text x={px(d / 2)} y={H0 - 4} fontSize="16" textAnchor="middle" fill="#ADA783">{d} m</text>
      {line && <path key={line} d={line} fill="none" stroke={over ? "#f2c84b" : "#ef8468"} strokeWidth="3" pathLength={1} strokeDasharray="1" className="wall-path" />}
      <circle cx={px(0)} cy={py(0)} r="6" fill="#ede6cf" />
    </svg>
  );
};
export const Apply: React.FC<{ hunt: E.Hunt; onHint: () => void; onDone: (alone: boolean) => void }> = ({ hunt, onHint, onDone }) => {
  const [said, setSaid] = useState<Record<string, boolean>>({});
  const [text, setText] = useState(E.WALL_STARTER);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState(false);
  const [result, setResult] = useState<{ good: boolean; text: string; d: number; h: number; v: number | null } | null>(null);
  const all = E.PLACES.every(({ id }) => id in said);
  const run = async () => {
    setBusy(true);
    const got = await runMission<Out>(text, E.WALL_FN, E.WALLS.map((args) => ({ args })));
    setBusy(false);
    const bad = E.WALLS.findIndex((w, i) => !E.judgeWall(got.results?.[i]?.result, w));
    const error = got.error ?? got.results?.[Math.max(0, bad)]?.error;
    const [d, h] = E.WALLS[bad < 0 ? 0 : bad];
    const v = got.results?.[bad < 0 ? 0 : bad]?.result;
    const number = typeof v === "number" ? v : null;
    if (bad < 0) {
      setResult({ good: true, text: `The ball just clears all ${E.WALLS.length} walls. Nobody showed you this one.`, d, h, v: number });
      return onDone(!hint);
    }
    const what = error ? (/time limit|TimeLimit/i.test(error) ? "Your program never stops." : error) : number === null ? "Your function gave nothing back." : number <= 0 ? "At 0 m/s the ball stays in your hand." : number < E.wallSpeed(d, h) ? `At ${number.toFixed(2)} m/s the ball hits the wall.` : `At ${number.toFixed(2)} m/s it clears the wall, but a slower throw does too.`;
    setResult({ good: false, text: `${bad ? `${bad} ${bad === 1 ? "wall is" : "walls are"} right. Then: ` : ""}${what}`, d, h, v: number && number > 0 ? number : null });
  };
  const guess = hunt.tries[0];
  return (
    <div className="space-y-6">
      <h2 className={H}>Where else can you throw half away?</h2>
      <p className={SAY}>For which of these does one test in the middle decide about half of the answers?</p>
      <ul className="space-y-4">
        {E.PLACES.map((p) => (
          <li key={p.id} className="space-y-2">
            <p className="text-lg font-semibold leading-snug">{p.text}</p>
            <Answers row list={([["yes", "It works", true], ["no", "It does not", false]] as const).map(([id, text, value]) => ({ id, text, right: value === p.works, says: value === p.works ? p.why : `Imagine one test in the middle. ${p.why}` }))} picked={p.id in said ? (said[p.id] ? "yes" : "no") : null} pick={(id) => setSaid({ ...said, [p.id]: id === "yes" })} label={p.text} testId={(id) => `place-${p.id}-${id}`} saysId={`place-${p.id}-says`} />
          </li>
        ))}
      </ul>
      <section className="space-y-3 border-t border-line pt-5" aria-label="Your own problem">
        <h3 className="text-2xl">The ball and the wall</h3>
        <p className={SAY}>You throw a ball at 45°, d metres before a wall that is h metres high. Return the slowest throw that clears it, right to {E.WITHIN} m/s. At the wall the ball is d − 9.81 d² / v² metres high. There is no list this time.</p>
        <Wall d={result?.d ?? E.WALLS[0][0]} h={result?.h ?? E.WALLS[0][1]} v={result?.v ?? null} />
        <Editor value={text} onChange={setText} />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={primaryAction} disabled={busy} onClick={() => void run()} data-testid="wall-run">{busy ? "Throwing…" : "Throw with my code"}</button>
          {!hint && !result?.good && <button type="button" className={QUIET} onClick={() => (setHint(true), onHint())} data-testid="wall-hint">Give me a hint</button>}
        </div>
        {hint && <p className={SAY}>A faster throw is always higher at the wall. So take the middle speed, look whether it clears, and stop when low and high are closer than 0.001. Here / fits better than //.</p>}
        <p role="status" className={`text-xl leading-snug ${result?.good ? "text-success" : ""}`} data-testid="wall-says" data-good={result?.good}>{result?.text}</p>
      </section>
      {result?.good && (
        <section className="space-y-3 border-t border-line pt-5" aria-label="Your discovery" data-testid="discovery">
          <h3 className="text-2xl">Your discovery</h3>
          <p className={SAY}>{guess ? `Your first guess was ${E.speedOf(guess.at).toFixed(2)} km/s. The answer is ${E.speedOf(E.ANSWER).toFixed(2)}. ` : ""}Each test can throw half of the answers away, but only when yes and no stand in order. Your progress is saved on this device.</p>
          <p className="flex flex-wrap gap-x-6"><Link href="/review" className={QUIET} data-testid="to-journal">See it in your Journal</Link><Link href="/learn/lesson/binary-search#understand" className={QUIET}>Go deeper: every step of the search</Link><Link href="/mission/escape-from-earth" className={QUIET} data-testid="to-mission">Next: the full mission, with your own code</Link><Link href="/films#film-one-launch-512-answers" className={QUIET}>The film</Link></p>
        </section>
      )}
      {!result?.good && all && <p className="text-muted">The wall is the last part. After it, your discovery is complete.</p>}
    </div>
  );
};
