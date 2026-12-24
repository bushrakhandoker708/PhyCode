import dynamic from "next/dynamic";
import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import * as S from "@/investigate/stop";
import { runMission } from "@/mission/run";
import { Lines } from "./editor";
import { OPTION, QUIET } from "./frame";
import RoadGraph from "./RoadGraph";
import type { Drive } from "./StopCar";

const Editor = dynamic(() => import("./editor"), { ssr: false, loading: () => <p className="py-10 text-muted">Opening the editor…</p> });
const H = "text-3xl leading-tight sm:text-4xl";
const SAY = "text-lg leading-relaxed";
interface Outs {
  results?: S.Out[];
  error?: string;
  line?: number;
}
const useLive = () => {
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => void (live.current = false);
  }, []);
  return live;
};
/** Bring what the page says into view, because it stands below the code. */
const useShow = (when: unknown) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (when) box.current?.scrollIntoView({ block: "nearest" });
  }, [when]);
  return box;
};
const Knob: React.FC<{ name: string; unit: string; value: number; min: number; max: number; step?: number; set: (x: number) => void; id: string }> = ({ name, unit, value, min, max, step = 1, set, id }) => (
  <label className="block text-lg">{name}: <output className="font-mono text-link">{value} {unit}</output>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} className="mc-range w-full" style={{ ["--fill" as string]: `${((value - min) / (max - min)) * 100}%` }} aria-valuetext={`${value} ${unit}`} data-testid={`knob-${id}`} />
  </label>
);

/**
 * The braking triangle and the rectangle of the same area. The upper half turns around the middle of the slope,
 * as one stiff piece, so nothing is added and nothing gets lost.
 */
const Fold: React.FC = () => {
  const [turn, setTurn] = useState(0);
  const frame = useRef(0);
  const goal = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const go = () => {
    cancelAnimationFrame(frame.current);
    goal.current = goal.current ? 0 : 1;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setTurn(goal.current);
    const [from, to, start] = [turn, goal.current, performance.now()];
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - start) / 1100));
      setTurn(from + (to - from) * k * k * (3 - 2 * k));
      if (k < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };
  const [L, T, W, HH] = [48, 26, 360, 160];
  const x = (t: number) => L + (t / 2.5) * W;
  const y = (v: number) => T + (1 - v / 20) * HH;
  const folded = turn > 0.999;
  return (
    <section className="space-y-3" aria-label="Why 25 metres" data-testid="fold" data-folded={folded}>
      <h2 className={H}>Why do the brakes need 25 m?</h2>
      <p className={SAY}>The car loses 8 m/s every second, so it stands after 2.5 s. The area under its speed is the road it needs. Can you turn the triangle into a rectangle?</p>
      <svg viewBox="0 0 430 226" className="w-full max-w-[34rem]" role="img" aria-label={folded ? "A rectangle: 2.5 seconds times 10 metres per second is 25 metres" : "A triangle: the speed falls from 20 metres per second to zero in 2.5 seconds"}>
        <path d={`M${x(0)} ${y(0)}V${y(10)}H${x(1.25)}L${x(2.5)} ${y(0)}Z`} fill="#ef8468" fillOpacity="0.55" stroke="#ef8468" strokeWidth="2" />
        <g transform={`rotate(${-180 * turn} ${x(1.25)} ${y(10)})`} onClick={go} className="cursor-pointer"><path d={`M${x(0)} ${y(20)}V${y(10)}H${x(1.25)}Z`} fill="#ef8468" fillOpacity="0.85" stroke="#fff" strokeOpacity="0.7" strokeWidth="2" /></g>
        <path d={`M${x(0)} ${T - 8}V${y(0)}H${L + W + 14}`} fill="none" stroke="#ADA783" strokeWidth="2" />
        {[20, 10].map((v) => <text key={v} x={L - 8} y={y(v) + 6} textAnchor="end" fontSize="17" fill="#ede6cf">{v}</text>)}
        <text x={L} y="13" textAnchor="middle" fontSize="16" fill="#ADA783">m/s</text>
        {[0, 1, 2].map((t) => <text key={t} x={x(t)} y={y(0) + 22} textAnchor="middle" fontSize="17" fill="#ADA783">{t}</text>)}
        <text x={x(2.5)} y={y(0) + 22} textAnchor="middle" fontSize="17" fill="#ede6cf">2.5 s</text>
        {folded && <text x={x(1.25)} y={y(5) + 8} textAnchor="middle" fontSize="24" fontWeight="700" fill="#fff">25 m</text>}
      </svg>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><button type="button" className={turn ? secondaryAction : primaryAction} onClick={go} data-testid="fold-go">{folded ? "Unfold it" : "Fold the graph"}</button>
        {folded && <p className="text-lg" role="status">Same area. 2.5 s at an average of 10 m/s: <strong className="text-link">25 m</strong>.</p>}</div>
    </section>
  );
};

/* Find the rule */
export const Rule: React.FC<{ drive: Drive; onDone: () => void; next: () => void }> = ({ drive, onDone, next }) => {
  const [guess, setGuess] = useState<number | null>(null);
  const [v, setV] = useState(40);
  const [mine, setMine] = useState<Record<string, string>>({});
  const [after, setAfter] = useState<{ wrong: ReturnType<typeof S.firstWrong>; t: S.Try; wait: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [times, setTimes] = useState(0);
  const live = useLive();
  const number = (id: string) => {
    const x = Number((mine[id] ?? "").replace(",", ".").trim());
    return (mine[id] ?? "").trim() && Number.isFinite(x) ? x : undefined;
  };
  const wait = number("wait");
  const road = S.NEXT;
  const go = () => {
    if (wait === undefined) return;
    setBusy(true);
    setAfter(null);
    const real = Math.min(road.D / road.v, Math.max(0, wait));
    const wrong = S.firstWrong(road, Object.fromEntries(S.STEPS.map(({ id }) => [id, number(id)])));
    drive(road, real, () => {
      if (!live.current) return;
      setBusy(false);
      setTimes((n) => n + 1);
      setAfter({ wrong, t: S.drive(road, real), wait });
      if (S.found(S.drive(road, real))) onDone();
    });
  };
  const ok = after && S.found(after.t);
  const said = useShow(after);
  const parts = S.stretches({ ...S.ROAD, v }, 0);
  return (
    <div className="space-y-5">
      <Fold />
      <h3 className="border-t border-line pt-5 text-2xl">What if you drove twice as fast?</h3>
      <p className={SAY}>At 20 m/s your car needs 39 m, even if you decide at once: 14 m to react and 25 m to brake. How many at 40 m/s?</p>
      <div className="flex flex-wrap gap-3" role="group" aria-label="Your prediction">{[78, 128, 156].map((x) => <button key={x} type="button" className={`${OPTION} ${guess === x ? "!border-link text-link" : ""}`} aria-pressed={guess === x} onClick={() => setGuess(x)} data-testid={`double-${x}`}>{x} m</button>)}</div>
      {guess !== null && (
        <div className="space-y-3" data-testid="double-answer">
          <p className={SAY} role="status"><strong className="text-link">128 m.</strong> {guess === 128 ? "" : `You said ${guess}. `}The yellow box is only twice as high: 28 m. The red triangle is twice as high and also twice as wide: four times 25 m. Move the speed and watch both.</p>
          <RoadGraph road={{ ...S.ROAD, v }} wait={0} span={6.4} top={40} far={135} high={120} testId="double-graph" />
          <Knob id="speed" name="Speed" unit="m/s" value={v} min={5} max={40} set={setV} />
          <p className="text-lg">Reacting {parts.react.toFixed(1)} m, braking {parts.brake.toFixed(1)} m.</p>
        </div>
      )}
      <section className="space-y-3 border-t border-line pt-5" aria-label="A new road">
        <h3 className="text-2xl">A new road, and you may not test first</h3>
        <p className={SAY}>25 m/s, a wall after 100 m, and brakes that slow by 5 m/s every second. Work out the last moment. The car will do what you say.</p>
        <ol className="space-y-2">
          {S.STEPS.map((s, i) => (
            <li key={s.id}>
              <label className="flex items-center justify-between gap-3 text-lg"><span>{i + 1}. {s.ask}</span>
                <span className="flex shrink-0 items-center gap-2"><input inputMode="decimal" value={mine[s.id] ?? ""} onChange={(e) => setMine({ ...mine, [s.id]: e.target.value })} className={`min-h-[48px] w-24 rounded border-2 bg-paper px-3 text-right font-mono text-lg text-ink ${after?.wrong === s.id ? "border-[#ef8468]" : "border-[#8D824F]"}`} aria-invalid={after?.wrong === s.id} data-testid={`step-${s.id}`} /><span className="w-5 text-muted">{s.unit}</span></span>
              </label>
              {after?.wrong === s.id && <p className="mt-1 border-l-4 border-[#ef8468] pl-3 text-lg leading-snug" data-testid="step-help">{s.help}</p>}
            </li>
          ))}
        </ol>
        <button type="button" className={primaryAction} disabled={busy || wait === undefined} onClick={go} data-testid="rule-drive">{busy ? "Driving…" : wait === undefined ? "Drive with my number" : `Drive, and decide after ${wait} s`}</button>
        <div ref={said} role="status" className="space-y-3 text-xl leading-snug" data-testid="rule-says" data-good={Boolean(ok)}>
          {after && !busy && (after.wait < 0 ? <p>{after.wait} s is before the drive begins, so the driver decided at once and stopped {(-after.t.over).toFixed(1)} m too early.</p>
            : after.t.hit !== null ? <p><strong className="text-[#ef8468]">It hit the wall at {S.kmh(after.t.hit).toFixed(1)} km/h.</strong> {after.wrong ? "One of your steps is off." : ""}</p>
            : ok ? <p><strong className="text-[#a9c96e]">Stopped {after.t.over > -0.05 ? "right at the line" : `${(-after.t.over).toFixed(1)} m before the wall`}{times === 1 ? ", with your first number" : ""}.</strong></p>
            : <p>It stopped {(-after.t.over).toFixed(1)} m before the wall. That is safe, but not the last moment.</p>)}
          {ok && (
            <>
              <p className="text-lg">Your four steps are one formula:</p>
              <p className="rounded bg-[#17170f] px-4 py-3 font-mono text-lg" data-testid="rule-formula">wait = (D − <span className="text-[#ef8468]">v² / (2a)</span>) / v − <span className="text-[#f2c84b]">0.7</span></p>
              <button type="button" className={primaryAction} onClick={next} data-testid="rule-next">Teach it to the computer</button>
            </>
          )}
        </div>
      </section>
    </div>
  );
};

/** The road of one test as a graph, with the decision that the program returned. */
const Picture: React.FC<{ road: S.Road; wait: number }> = ({ road, wait }) => {
  const w = Math.max(0, Math.min(wait, road.D / road.v));
  const span = Math.max(w + 0.7 + road.v / road.a, 3) + 0.4;
  return <RoadGraph road={road} wait={w} span={span} top={road.v} far={Math.max(road.D, road.v * (w + 0.7) + S.braking(road)) * 1.08} high={90} testId="case-graph" />;
};

/* Teach the computer */
export const Program: React.FC<{ text: string; setText: (text: string) => void; drive: Drive; onHint: (whole: boolean) => void; onWrong: (what: string, code: string) => void; onRight: (code: string) => void; onRun: (run: { args: [number, number, number]; result: number | null; right: boolean }) => void; next: () => void }> = ({ text, setText, drive, onHint, onWrong, onRight, onRun, next }) => {
  const [busy, setBusy] = useState(false);
  const [hints, setHints] = useState(0);
  const [verdict, setVerdict] = useState<S.Verdict | null>(null);
  const live = useLive();
  const said = useShow(verdict);
  const run = async () => {
    setBusy(true);
    setVerdict(null);
    const got = await runMission<Outs>(text, S.FN, S.ROADS.map(({ v, D, a }) => ({ args: [v, D, a] })));
    if (!live.current) return;
    const v = S.judge(got.results ?? [], got.error, got.line);
    const tell = () => {
      if (!live.current) return;
      setBusy(false);
      setVerdict(v);
      const at = "test" in v ? v.test : 0;
      const [road, result] = [S.ROADS[at], got.results?.[at]?.result];
      onRun({ args: [road.v, road.D, road.a], result: typeof result === "number" ? result : null, right: v.kind === "right" });
      if (v.kind === "right") onRight(text);
      else onWrong(v.text, text);
    };
    // The car does what the program says, on the first road where it is wrong.
    if (v.kind === "right") drive(S.ROAD, S.answer(S.ROAD), tell, { wait: S.NAIVE, name: "Before" });
    else if ("got" in v) {
      const road = S.ROADS[v.test];
      const right = S.answer(road);
      drive(road, Math.min(road.D / road.v, Math.max(0, v.got)), tell, right >= 0 ? { wait: right, name: "Last moment" } : undefined);
    } else tell();
  };
  const good = verdict?.kind === "right";
  const shown = verdict && "got" in verdict ? verdict : null;
  return (
    <div className="space-y-4">
      <h2 className={H}>Which clock does this function return?</h2>
      <p className={SAY}>This is the code that crashed. Repair it, so that it returns the last moment to <strong>decide</strong>, for any road. The driver needs 0.7 s to react. When deciding at once is already too late, return -1. The car does what your code says.</p>
      <div data-testid="seek-code"><Editor value={text} onChange={setText} /></div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={primaryAction} disabled={busy} onClick={() => void run()} data-testid="code-run">{busy ? "Your code is driving…" : "Drive with my code"}</button>
        {hints < S.HINTS.length && <button type="button" className={QUIET} onClick={() => (setHints(hints + 1), onHint(false))} data-testid="code-hint">{hints ? "Another hint" : "Give me a hint"}</button>}
        {hints >= S.HINTS.length && !good && <button type="button" className={QUIET} onClick={() => (setText(S.SOLUTION), onHint(true))} data-testid="code-solution">Show the whole program</button>}
      </div>
      {hints > 0 && <ol className="list-decimal space-y-1 pl-6 text-lg">{S.HINTS.slice(0, hints).map((h) => <li key={h}>{h}</li>)}</ol>}
      <div ref={said} role="status" data-testid="code-verdict" data-kind={verdict?.kind}>
        {verdict && (
          <div className={`space-y-3 border-l-4 pl-4 ${good ? "border-success" : "border-[#d9684a]"}`}>
            <p className="text-xl leading-snug first-letter:uppercase">{verdict.kind === "error" && verdict.line ? `Line ${verdict.line}: ` : ""}{verdict.text}</p>
            {shown?.clue && <p className="text-lg leading-snug" data-testid="code-clue">{shown.clue}</p>}
            {shown && <Picture road={S.ROADS[shown.test]} wait={shown.got} />}
            {good && <p className="text-lg">Same car, same brakes, 0.7 s earlier. The golden car is the old code: 54 km/h at the wall. Yours: 0 at the line.</p>}
            {good && <button type="button" className={primaryAction} onClick={next} data-testid="code-next">Now break one</button>}
          </div>
        )}
      </div>
    </div>
  );
};

/* Break it */
export const Broken: React.FC<{ drive: Drive; onDone: () => void; next: () => void }> = ({ drive, onDone, next }) => {
  const [at, setAt] = useState(0);
  const [road, setRoad] = useState<S.Road>(S.BUGS[0].start);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{ road: S.Road; got: number } | null>(null);
  const [caught, setCaught] = useState<string[]>([]);
  const [mine, setMine] = useState<number | null>(null);
  const live = useLive();
  const bug = S.BUGS[at];
  const broke = caught.includes(bug.id);
  const solved = mine === bug.right;
  const said = useShow(out);
  const choose = (i: number) => (setAt(i), setRoad(S.BUGS[i].start), setOut(null), setMine(null));
  const run = async () => {
    setBusy(true);
    setOut(null);
    const { results } = await runMission<Outs>(bug.code, S.FN, [{ args: [road.v, road.D, road.a] }]);
    const got = results?.[0]?.result;
    if (!live.current) return;
    if (typeof got !== "number") return setBusy(false);
    const right = S.answer(road);
    drive(road, Math.min(road.D / road.v, Math.max(0, got)), () => {
      if (!live.current) return;
      setBusy(false);
      setOut({ road, got });
      if (!S.holds(road, got)) setCaught((c) => (c.includes(bug.id) ? c : [...c, bug.id]));
    }, !S.holds(road, got) && right >= 0 ? { wait: right, name: "Last moment" } : undefined);
  };
  const t = out && S.drive(out.road, Math.min(out.road.D / out.road.v, Math.max(0, out.got)));
  const right = out && S.holds(out.road, out.got);
  return (
    <div className="space-y-4">
      <h2 className={H}>Find a road that breaks it</h2>
      <p className={SAY}>Each program has one mistake, and some roads hide it. Choose a road, let the program decide, and watch the car.</p>
      <div className="flex gap-2" role="group" aria-label="Programs">{S.BUGS.map((b, i) => <button key={b.id} type="button" disabled={busy} aria-pressed={i === at} className={`${OPTION} ${i === at ? "!border-link text-link" : ""}`} onClick={() => choose(i)} data-testid={`bug-${b.id}`}>Program {b.name}{caught.includes(b.id) ? " ✓" : ""}</button>)}</div>
      <Lines text={bug.code} bad={solved ? bug.bad : undefined} />
      <Knob id="v" name="Speed v" unit="m/s" value={road.v} min={5} max={40} set={(v) => setRoad({ ...road, v })} />
      <Knob id="D" name="Road D" unit="m" value={road.D} min={20} max={150} step={5} set={(D) => setRoad({ ...road, D })} />
      <Knob id="a" name="Slowing a" unit="m/s²" value={road.a} min={1} max={10} set={(a) => setRoad({ ...road, a })} />
      <button type="button" className={broke ? secondaryAction : primaryAction} disabled={busy} onClick={() => void run()} data-testid="break-run">{busy ? "Driving…" : "Let it drive this road"}</button>
      <div ref={said} role="status" className="text-lg leading-snug" data-testid="break-says" data-broke={Boolean(out && !right)}>
        {out && t && (right ? <p>It says {out.got === -1 ? "-1: too late" : `${out.got.toFixed(2)} s`}, and that is right. One good road proves nothing. Try another one.</p>
          : <p><strong className="text-[#ef8468]">You broke it.</strong> It says {out.got.toFixed(2)} s. {out.got < 0 && out.got !== -1 ? "That moment is over before the drive begins" : t.hit !== null ? `The car hits the wall at ${S.kmh(t.hit).toFixed(1)} km/h` : `The car stops ${(-t.over).toFixed(1)} m too early`}. {S.answer(out.road) === -1 ? "The right answer is -1: too late." : `The last moment is ${S.answer(out.road).toFixed(2)} s.`}</p>)}
      </div>
      {broke && (
        <div className="space-y-3" data-testid="break-why">
          <p className="text-xl">What is its mistake?</p>
          {bug.reasons.map((r, i) => <button key={r} type="button" aria-pressed={mine === i} className={`${OPTION} block w-full ${mine === i ? (i === bug.right ? "!border-success" : "!border-danger") : ""}`} onClick={() => (setMine(i), i === bug.right && onDone())} data-testid={`why-${i}`}>{r}</button>)}
          {mine !== null && <p className={SAY} role="status">{solved ? bug.why : "Look at the road where it failed. Does the program use all three stretches, and does it check the end?"}</p>}
          {solved && <div className="flex flex-wrap gap-3"><button type="button" className={primaryAction} onClick={next} data-testid="break-next">Two new roads</button>{at < S.BUGS.length - 1 && <button type="button" className={secondaryAction} onClick={() => choose(at + 1)}>Break another one</button>}</div>}
        </div>
      )}
    </div>
  );
};

/* The wet road */
const GUESSES = [{ id: "half", text: "0.53 s, half as long" }, { id: "less", text: "0.70 s" }, { id: "none", text: "There is none" }];
export const Wet: React.FC<{ drive: Drive; first: S.Try | null; onHint: () => void; onDone: (alone: boolean) => void }> = ({ drive, first, onHint, onDone }) => {
  const [guess, setGuess] = useState<string | null>(null);
  const [seen, setSeen] = useState(false);
  const [text, setText] = useState(S.TOP_STARTER);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState(false);
  const [result, setResult] = useState<{ good: boolean; text: string } | null>(null);
  const live = useLive();
  const said = useShow(result);
  const run = async () => {
    setBusy(true);
    setResult(null);
    const got = await runMission<Outs>(text, S.TOP_FN, S.TOPS.map((args) => ({ args })));
    if (!live.current) return;
    const bad = S.TOPS.findIndex((w, i) => !S.judgeTop(got.results?.[i]?.result, w));
    const i = Math.max(0, bad);
    const [D, a] = S.TOPS[i];
    const error = got.error ?? got.results?.[i]?.error;
    const v = got.results?.[i]?.result;
    const tell = (good: boolean, words: string) => () => {
      if (!live.current) return;
      setBusy(false);
      setResult({ good, text: words });
      if (good) onDone(!hint);
    };
    if (error) return tell(false, /time limit|TimeLimit/i.test(error) ? "Your program never stops." : error)();
    if (typeof v !== "number") return tell(false, "Your function gave no number back.")();
    if (v < 0.5) return tell(false, `At ${v.toFixed(1)} m/s the car hardly moves. It can go faster and still stop.`)();
    const before = bad > 0 ? `${bad} ${bad === 1 ? "road is" : "roads are"} right. Then: ` : "";
    const fast = Math.min(v, 60);
    const t = S.drive({ v: fast, D, a }, 0);
    drive({ v: fast, D, a }, 0, bad < 0 ? tell(true, `${S.kmh(v).toFixed(0)} km/h is the edge on the wet road, and your code is right on ${S.TOPS.length} roads.`)
      : tell(false, before + (t.hit !== null ? `at ${v.toFixed(2)} m/s the car hits the wall with ${S.kmh(t.hit).toFixed(1)} km/h.` : `at ${v.toFixed(2)} m/s it stops ${(-t.over).toFixed(1)} m before the wall. It could go faster.`)));
  };
  const [more, setMore] = useState<string | null>(null);
  const [told, setTold] = useState(false);
  return (
    <div className="space-y-5">
      <section className="space-y-3" aria-label="Faster, with a longer road" data-testid="longer">
        <h2 className={H}>More time or less?</h2>
        <p className="font-mono text-3xl text-link sm:text-4xl">30 m/s · 100 m</p>
        <p className={SAY}>Same brakes, 8 m/s². Same delay, 0.7 s. On the first road you had 1.05 s to decide. And now?</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Your prediction">{[["more", "More"], ["less", "Less"], ["same", "Exactly the same"]].map(([id, name]) => <button key={id} type="button" className={`${OPTION} ${more === id ? "!border-link text-link" : ""}`} aria-pressed={more === id} disabled={told} onClick={() => setMore(id)} data-testid={`longer-${id}`}>{name}</button>)}</div>
        {!told && <button type="button" className={primaryAction} disabled={!more} onClick={() => drive(S.LONGER, S.answer(S.LONGER), () => live.current && setTold(true))} data-testid="longer-test">Test my prediction</button>}
        {told && <div className="space-y-3" role="status" data-testid="longer-says"><p className={SAY}><strong className="text-link">Less: 0.76 s.</strong> {more === "less" ? "As you said. " : ""}You gained 1.75 metres of waiting room, and yet you lost almost three tenths of a second. You cover that room faster.</p><RoadGraph road={S.LONGER} wait={S.lastWait(S.LONGER)} span={6} top={30} far={108} high={100} testId="longer-graph" /></div>}
      </section>
      <h2 className={`${H} border-t border-line pt-5`}>Now it rains</h2>
      <p className={SAY}>Same speed, same 60 m. But on the wet road the car slows by only 4 m/s every second, half as much. On the dry road you had 1.05 s, 21 m before the reaction. What is the last moment now?</p>
      <div className="flex flex-wrap gap-3" role="group" aria-label="Your prediction">
        {GUESSES.map((g) => <button key={g.id} type="button" className={`${OPTION} ${guess === g.id ? "!border-link text-link" : ""}`} aria-pressed={guess === g.id} disabled={guess !== null && !seen} onClick={() => { if (guess) return; setGuess(g.id); drive(S.WET, 0, () => live.current && setSeen(true)); }} data-testid={`wet-${g.id}`}>{g.text}</button>)}
      </div>
      {guess !== null && !seen && <p className="text-lg text-muted">This driver decides at once…</p>}
      {seen && (
        <div className="space-y-4" data-testid="wet-answer">
          <p className={SAY} role="status"><strong className="text-[#ef8468]">There is none.</strong> Even a driver who decides at once hits the wall at {S.kmh(S.drive(S.WET, 0).hit ?? 0).toFixed(0)} km/h. Half of the slowing doubles the red stretch from 25 to 50 m, and 14 + 50 is more than 60.</p>
          <RoadGraph road={S.WET} wait={0} span={6.4} top={20} far={102} high={100} testId="wet-graph" />
          <section className="space-y-3 border-t border-line pt-5" aria-label="Your own problem">
            <h3 className="text-2xl">So how fast may you drive?</h3>
            <p className={SAY}>Write the code that finds the fastest speed that still stops within D metres, right to {S.TOP_CLOSE} m/s. Nobody shows you the way. You may know a search that helps.</p>
            <div data-testid="seek-code"><Editor value={text} onChange={setText} /></div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className={primaryAction} disabled={busy} onClick={() => void run()} data-testid="top-run">{busy ? "Driving…" : "Drive with my code"}</button>
              {!hint && !result?.good && <button type="button" className={QUIET} onClick={() => (setHint(true), onHint())} data-testid="top-hint">Give me a hint</button>}
            </div>
            {hint && <p className={SAY}>A faster car always needs more road. So try a speed in the middle: if it stops in time, every slower one does too. Keep halving until low and high are closer than 0.001.</p>}
            <p ref={said as React.RefObject<HTMLParagraphElement>} role="status" className={`text-xl leading-snug ${result?.good ? "text-success" : ""}`} data-testid="top-says" data-good={result?.good}>{result?.text}</p>
          </section>
        </div>
      )}
      {result?.good && (
        <section className="space-y-3 border-t border-line pt-5" aria-label="Your discovery" data-testid="discovery">
          <h3 className="text-2xl">Your discovery</h3>
          <p className={SAY}>{first ? `Your first decision came after ${first.wait.toFixed(2)} s, and the last safe one is 1.05 s. ` : ""}The road for braking grows with the square of the speed, and the reaction takes road too. What is left is your time to decide. Your progress is saved on this device.</p>
          <p className="flex flex-wrap gap-x-6"><Link href="/review" className={QUIET} data-testid="to-journal">See it in your Journal</Link><Link href="/investigate/escape-earth" className={QUIET}>Next: escape Earth in 10 launches</Link><Link href="/learn/lesson/braking" className={QUIET}>Go deeper: every step of the braking road</Link></p>
        </section>
      )}
    </div>
  );
};
