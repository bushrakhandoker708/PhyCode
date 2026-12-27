import dynamic from "next/dynamic";
import { codeLine } from "@/phi/lines";
import { PhiSays } from "@/components/Phi/Voice";
import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import * as E from "@/investigate/energy";
import { runMission } from "@/mission/run";
import Fold from "./Fold";
import Answers from "./Answers";
import { OPTION, QUIET } from "./frame";

/** What each guess about the way at 20 and at 30 m/s gets right, and what it leaves out. */
const SQUARES: Record<string, Record<number, string>> = {
  two: { 2: "That would be so if the speed counted once. Look at how far the plate went.", 4: "2 · 2 = 4: the speed counts twice.", 8: "That is 2 · 2 · 2. The speed counts twice, not three times." },
  three: { 6: "That is 2 · 3. But both sides of the square are three times as long now.", 8: "That is twice the 4 m from before. But this speed is three times the first one: how large is its square?", 9: "3 · 3 = 9: the speed counts twice." },
};
import Universes from "@/components/Labs/Universes";
import { askLaw, type Code } from "@/investigate/askCode";
import type { Clock } from "@/labs/clock";
import type { PushRun } from "@/labs/push";
import { energyPair, type Pair, type Sample } from "@/labs/universe";
import type { Push, Scene } from "./TwoCars";

const Editor = dynamic(() => import("./editor"), { ssr: false, loading: () => <p className="py-10 text-muted">Opening the editor…</p> });
const H = "text-3xl leading-tight sm:text-4xl";
const SAY = "text-lg leading-relaxed";
interface Outs {
  results?: E.Out[];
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
const useShow = (when: unknown, block: ScrollLogicalPosition = "nearest") => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (when) box.current?.scrollIntoView({ block });
  }, [when, block]);
  return box;
};
const Knob: React.FC<{ name: string; unit: string; value: number; min: number; max: number; step: number; set: (x: number) => void; id: string }> = ({ name, unit, value, min, max, step, set, id }) => (
  <label className="block text-lg">{name}: <output className="font-mono text-link">{value.toLocaleString("en")} {unit}</output>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} className="mc-range w-full" style={{ ["--fill" as string]: `${((value - min) / (max - min)) * 100}%` }} aria-valuetext={`${value} ${unit}`} data-testid={`knob-${id}`} />
  </label>
);
const one = (c: E.Car) => ({ car: c, name: `${c.m.toLocaleString("en")} kg, ${c.v} m/s` });

/** Squares of the speed: twice the side holds four copies. */
const Square: React.FC<{ n: number }> = ({ n }) => {
  const [size, L] = [54, 34];
  const all = Array.from({ length: n * n }, (_, i) => [i % n, Math.floor(i / n)]);
  return (
    <svg viewBox={`0 ${172 - n * 58} 230 ${32 + n * 58}`} className="w-full max-w-[16rem]" role="img" aria-label={`A square whose sides are ${n} times the speed holds ${n * n} squares`} data-testid="square">
      {all.map(([x, y]) => <rect key={`${x}-${y}`} x={L + x * (size + 4)} y={176 - (y + 1) * (size + 4)} width={size} height={size} fill="#e2b943" fillOpacity={x || y ? 0.55 : 0.95} stroke="#f6e6a2" className="square-in" style={{ animationDelay: `${(x + y) * 110}ms` }} />)}
      <text x={L + (n * (size + 4)) / 2} y="198" textAnchor="middle" fontSize="17" fill="#ede6cf">{n === 1 ? "speed" : `${n} × speed`}</text>
      <text x="18" y={176 - (n * (size + 4)) / 2} textAnchor="middle" fontSize="17" fill="#ede6cf" transform={`rotate(-90 18 ${176 - (n * (size + 4)) / 2})`}>{n === 1 ? "speed" : `${n} × speed`}</text>
    </svg>
  );
};
/** Energy over speed, with the points that the learner's cars have reached. */
const Curve: React.FC<{ m: number; v: number; marks: E.Car[] }> = ({ m, v, marks }) => {
  const [W, HH, L, B] = [420, 230, 62, 30];
  const top = 900;
  const x = (u: number) => L + (u / 30) * (W - L - 12);
  const y = (k: number) => 14 + (1 - Math.min(1, k / top)) * (HH - B - 14);
  const line = Array.from({ length: 61 }, (_, i) => i / 2).filter((u) => E.energy(m, u) / 1000 <= top).map((u, i) => `${i ? "L" : "M"}${x(u).toFixed(1)} ${y(E.energy(m, u) / 1000).toFixed(1)}`).join("");
  return (
    <svg viewBox={`0 0 ${W} ${HH}`} className="w-full" role="img" aria-label={`Energy of ${m} kg at ${v} metres per second: ${E.kj(E.energy(m, v))}`} data-testid="energy-graph">
      {[0, 300, 600, 900].map((k) => <g key={k}><line x1={L} x2={W - 12} y1={y(k)} y2={y(k)} stroke="#ede6cf" strokeOpacity="0.15" /><text x={L - 6} y={y(k) + 6} textAnchor="end" fontSize="16" fill="#ADA783">{k}{k ? "" : " kJ"}</text></g>)}
      {[10, 20, 30].map((u) => <text key={u} x={x(u)} y={HH - 6} textAnchor={u === 30 ? "end" : "middle"} fontSize="16" fill="#ADA783">{u}{u === 30 ? " m/s" : ""}</text>)}
      <path d={line} fill="none" stroke="#e2b943" strokeWidth="3" />
      {marks.map((c, i) => <circle key={i} cx={x(c.v)} cy={y(E.energy(c.m, c.v) / 1000)} r="5" fill="none" stroke="#ede6cf" strokeWidth="2" />)}
      <circle cx={x(v)} cy={y(E.energy(m, v) / 1000)} r="7" fill="#f6e6a2" />
    </svg>
  );
};

/* Speed alone */
export const Alone: React.FC<{ push: Push; onDone: () => void; next: () => void }> = ({ push, onDone, next }) => {
  const [two, setTwo] = useState<number | null>(null);
  const [saw, setSaw] = useState(0);
  const [three, setThree] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [car, setCar] = useState<E.Car>({ m: 1000, v: 15 });
  const [tries, setTries] = useState<E.Car[]>([]);
  const live = useLive();
  const said = useShow(saw, "start");
  const go = (c: E.Car, before: E.Car[], then: () => void) => {
    setBusy(true);
    push({ cars: [one(c)], before }, () => {
      if (!live.current) return;
      setBusy(false);
      then();
    });
  };
  const guess = (id: string, list: number[], mine: number | null, choose: (x: number) => void) => (
    <Answers row waiting={busy || (id === "two" ? saw < 1 : saw < 2)} disabled={busy} list={list.map((x) => ({ id: String(x), text: `${x} m`, right: x === (id === "two" ? 4 : 9), says: SQUARES[id][x] }))} picked={mine === null ? null : String(mine)} pick={(x) => (mine === null ? choose(Number(x)) : id === "two" ? setTwo(Number(x)) : setThree(Number(x)))} label="Your prediction" testId={(x) => `${id}-${x}`} saysId={`${id}-says`} />
  );
  return (
    <div className="space-y-5">
      <h2 className={H}>What does the speed do, all alone?</h2>
      <p className={SAY}>This car has 1,000 kg. At 10 m/s it pushes the plate 1 m. How far at 20 m/s?</p>
      {guess("two", [2, 4, 8], two, (x) => (setTwo(x), go({ m: 1000, v: 20 }, [E.BASE], () => setSaw(1))))}
      {saw > 0 && (
        <div className="space-y-4" ref={saw === 1 ? said : undefined}>
          <p className={SAY} role="status" data-testid="two-m">Speed appears twice in the energy. Double both sides of this square, and four copies fit inside.</p>
          <Square n={2} />
          <p className={SAY}>And at 30 m/s?</p>
          {guess("three", [6, 8, 9], three, (x) => (setThree(x), go({ m: 1000, v: 30 }, [E.BASE, { m: 1000, v: 20 }], () => (setSaw(2), onDone()))))}
        </div>
      )}
      {saw > 1 && (
        <div className="space-y-4" ref={said}>
          <p className={SAY} role="status" data-testid="three-m">Three times three copies: 450 kJ in place of 50.</p>
          <Square n={3} />
          <section className="space-y-3 border-t border-line pt-5" aria-label="Your own car">
            <h3 className="text-2xl">Now build your own car</h3>
            <Curve m={car.m} v={car.v} marks={tries} />
            <Knob id="v" name="Speed" unit="m/s" value={car.v} min={0} max={30} step={1} set={(v) => setCar({ ...car, v })} />
            <Knob id="m" name="Mass" unit="kg" value={car.m} min={500} max={2000} step={250} set={(m) => setCar({ ...car, m })} />
            <p className="text-lg">Energy: <strong className="font-mono text-link" data-testid="own-energy">{E.kj(E.energy(car.m, car.v))}</strong></p>
            <div className="flex flex-wrap gap-3"><button type="button" className={secondaryAction} disabled={busy || car.v === 0} onClick={() => go(car, tries.slice(-3), () => setTries((t) => [...t, car].slice(-3)))} data-testid="own-push">Push with this car</button>
              <button type="button" className={primaryAction} onClick={next} data-testid="alone-next">But why ½ m v²?</button></div>
          </section>
        </div>
      )}
    </div>
  );
};

/* Where is the half? */
const LINES = [
  { line: "distance = (v / 2) · (v / a)", say: "The average speed, times the seconds until the car stands." },
  { line: "energy = force · distance = m · a · (v / 2) · (v / a)", say: "The plate pushes with the force m · a, all along the way." },
  { line: "energy = ½ · m · v²", say: "The a cancels out. So it does not matter how hard the plate pushes: the energy is the same." },
];
export const Half: React.FC<{ onDone: () => void; next: () => void }> = ({ onDone, next }) => {
  const [folded, setFolded] = useState(false);
  const [lines, setLines] = useState(0);
  const [mine, setMine] = useState<number | null>(null);
  const said = useShow(lines + (mine ?? 0));
  return (
    <div className="space-y-5">
      <Fold v={10} takes={0.2} ticks={[0, 0.1]} area="1 m" say="0.2 s at an average of 5 m/s:" label="Where the half comes from" onFold={() => setFolded(true)}>
        <h2 className={H}>Where does the ½ come from?</h2>
        <p className={SAY}>1,000 kg at 10 m/s stand after 0.2 s. While the car slows evenly, its speed is not 10 all the time. Fold the triangle to find the average.</p>
      </Fold>
      {folded && (
        <div className="space-y-4" ref={said}>
          <p className={SAY}>The average is half of the starting speed. That is the ½. For any car:</p>
          <ol className="space-y-3">{LINES.slice(0, lines + 1).map((l) => <li key={l.line}><p className="rounded bg-[#17170f] px-4 py-2 font-mono text-lg">{l.line}</p><p className="mt-1 text-lg leading-snug">{l.say}</p></li>)}</ol>
          {lines < 2 ? <button type="button" className={primaryAction} onClick={() => setLines(lines + 1)} data-testid="half-line">{lines ? "And what cancels?" : "Now the force"}</button> : (
            <div className="space-y-3 border-t border-line pt-4">
              <p className={SAY}>A ball of 4 kg rolls at 2 m/s. How much energy does it have?</p>
              <Answers row list={[
                { id: "4", text: "4 J", right: false, says: "Square only the speed: 2² = 4. Then multiply by the mass, and then take the half." },
                { id: "8", text: "8 J", right: true, says: "½ · 4 · 2² = 8 J." },
                { id: "16", text: "16 J", right: false, says: "16 is 4 · 2², the mass times the square of the speed. What is still missing?" },
              ]} picked={mine === null ? null : String(mine)} pick={(x) => (setMine(Number(x)), x === "8" && onDone())} label="Your answer" testId={(x) => `half-${x}`} saysId="half-says" />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* Repair the code */
interface Two {
  pair: Pair;
  names: [string, string];
  scene: Scene;
  code?: Code;
}
const two = (car: E.Car, pair: Pair, names: [string, string], code?: Two["code"]): Two => ({ pair, names, code, scene: { cars: [pair.mine, pair.right].map((w, i) => ({ car, name: names[i], run: w.run as PushRun })) } });
export const Repair: React.FC<{ text: string; setText: (text: string) => void; push: Push; hold: (scene: Scene) => void; clock: Clock; onRan: (run: { args: [number, number]; result: number | null; right: boolean }) => void; onHint: (whole: boolean) => void; onWrong: (what: string, code: string) => void; onRight: (code: string) => void; next: () => void }> = ({ text, setText, push, hold, clock, onRan, onHint, onWrong, onRight, next }) => {
  const [busy, setBusy] = useState(false);
  const [hints, setHints] = useState(0);
  const [out, setOut] = useState<{ verdict: E.Verdict; says: (number | null)[]; worlds: Two | null; none?: string } | null>(null);
  /** The last wrong program, by what it says for every speed of one car. */
  const old = useRef<{ car: E.Car; samples: Sample[] } | null>(null);
  const live = useLive();
  const said = useShow(out);
  const run = async () => {
    setBusy(true);
    setOut(null);
    const got = await runMission<Outs>(text, E.FN, E.TESTS.map(({ m, v }) => ({ args: [m, v] })));
    if (!live.current) return;
    const verdict = E.judge(got.results ?? [], got.error, got.line);
    const says = E.TESTS.map((_, i) => { const r = got.results?.[i]?.result; return typeof r === "number" ? r : null; });
    let worlds: Two | null = null;
    let none: string | undefined;
    const tell = () => {
      if (!live.current) return;
      setBusy(false);
      setOut({ verdict, says, worlds, none });
      const at = verdict.kind === "wrong" ? verdict.test : 0;
      onRan({ args: [E.TESTS[at].m, E.TESTS[at].v], result: says[at], right: verdict.kind === "right" });
      if (verdict.kind === "right") onRight(text);
      else onWrong(verdict.text, text);
    };
    // The car shows its real energy, and a blue line shows what the program expected.
    const i = verdict.kind === "wrong" ? verdict.test : 0;
    const car = E.TESTS[i];
    if (verdict.kind === "error" || verdict.kind === "none" || car.m < 500 || car.v < 1) tell();
    else if (verdict.kind === "right" && old.current) {
      const was = energyPair(old.current.car, old.current.samples, "repaired");
      if (typeof was === "string") return push({ cars: [one(old.current.car)] }, tell);
      worlds = two(old.current.car, was, ["The old code", "Your repaired code"]);
      push(worlds.scene, tell);
    } else if (verdict.kind === "wrong") {
      const { pair, samples, code } = await askLaw(text, E.FN, car);
      if (!live.current) return;
      if (typeof pair === "string") {
        none = pair;
        push({ cars: [one(car)], guess: verdict.got, whose: "Your code" }, tell);
      } else {
        old.current = { car, samples };
        worlds = two(car, pair, ["Your formula", "The real car"], code);
        push(worlds.scene, tell);
      }
    } else push({ cars: [one(car)], guess: says[i] ?? undefined, whose: "Your code" }, tell);
  };
  const v = out?.verdict;
  const good = v?.kind === "right";
  /** The page has shown the whole program. */
  const gave = useRef(false);
  const phi = v && codeLine({ right: good, result: v.kind === "wrong", shown: gave.current });
  return (
    <div className="space-y-4">
      <h2 className={H}>This function expects too much</h2>
      <p className={SAY}>It shall return the energy in joules, for a mass in kg and a speed in m/s. Your formula becomes the law of its own world, and a car drives there beside the real one.</p>
      <div data-testid="seek-code"><Editor value={text} onChange={setText} /></div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={primaryAction} disabled={busy} onClick={() => void run()} data-testid="code-run">{busy ? "The car pushes…" : "Test it with a car"}</button>
        {hints < E.HINTS.length && <button type="button" className={QUIET} onClick={() => (setHints(hints + 1), onHint(false))} data-testid="code-hint">{hints ? "Another hint" : "Give me a hint"}</button>}
        {hints >= E.HINTS.length && !good && <button type="button" className={QUIET} onClick={() => (gave.current = true, setText(E.SOLUTION), onHint(true))} data-testid="code-solution">Show the whole program</button>}
      </div>
      {hints > 0 && <ol className="list-decimal space-y-1 pl-6 text-lg">{E.HINTS.slice(0, hints).map((h) => <li key={h}>{h}</li>)}</ol>}
      <div ref={said} role="status" data-testid="code-verdict" data-kind={v?.kind}>
        {v && out && (
          <div className={`space-y-3 border-l-4 pl-4 ${good ? "border-success" : "border-[#d9684a]"}`}>
            {phi && <PhiSays line={phi} first={good} />}
            <p className="text-xl leading-snug">{v.kind === "error" && v.line ? `Line ${v.line}: ` : ""}{v.text}</p>
            {out.says.slice(0, 3).every((x) => x !== null) && (
              <table className="w-full text-left text-lg" data-testid="code-table"><thead><tr className="text-muted"><th className="py-1 font-normal">1,000 kg at</th><th className="py-1 text-right font-normal">Your code</th><th className="py-1 text-right font-normal">The car</th></tr></thead>
                <tbody className="font-mono">{E.TESTS.slice(0, 3).map((t, i) => { const same = Math.abs(out.says[i]! - E.energy(t.m, t.v)) < 1e-3; return <tr key={i} className="border-t border-line"><td className="py-1">{t.v} m/s</td><td className={`py-1 text-right ${same ? "" : "text-[#ff9b80]"}`}>{E.kj(out.says[i]!)}</td><td className="py-1 text-right">{E.kj(E.energy(t.m, t.v))}</td></tr>; })}</tbody></table>
            )}
            {out.none && <p className="text-lg leading-snug" data-testid="universe-none">{out.none} The blue line on the ruler is what your code says.</p>}
            {out.worlds && <Universes pair={out.worlds.pair} clock={clock} names={out.worlds.names} code={out.worlds.code} ready={() => hold(out.worlds!.scene)} />}
            {v.kind === "wrong" && v.clue && <p className="text-lg leading-snug" data-testid="code-clue">{v.clue}</p>}
            {good && <button type="button" className={primaryAction} onClick={next} data-testid="code-next">One last surprise</button>}
          </div>
        )}
      </div>
    </div>
  );
};

/* Backwards, and into space */
export const Beyond: React.FC<{ push: Push; onHint: () => void; onDone: (alone: boolean) => void }> = ({ push, onHint, onDone }) => {
  const [back, setBack] = useState<string | null>(null);
  const [backed, setBacked] = useState(false);
  const [more, setMore] = useState<number | null>(null);
  const [text, setText] = useState(E.MORE_STARTER);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState(false);
  const [result, setResult] = useState<{ good: boolean; text: string } | null>(null);
  const live = useLive();
  const said = useShow(result);
  const run = async () => {
    setBusy(true);
    const got = await runMission<Outs>(text, E.MORE_FN, E.MORES.map((args) => ({ args })));
    if (!live.current) return;
    setBusy(false);
    const bad = E.MORES.findIndex((a, i) => !E.judgeMore(got.results?.[i]?.result, a));
    const error = got.error ?? got.results?.[Math.max(0, bad)]?.error;
    if (error) return setResult({ good: false, text: /time limit|TimeLimit/i.test(error) ? "Your program never stops." : error });
    if (bad >= 0) return setResult({ good: false, text: `${bad ? `${bad} right. Then ` : ""}${E.MORES[bad][0]} kg from ${E.MORES[bad][1].toLocaleString("en")} to ${E.MORES[bad][2].toLocaleString("en")} m/s: ${E.moreClue(got.results?.[bad]?.result, E.MORES[bad])}` });
    setResult({ good: true, text: `Right for all ${E.MORES.length} spacecraft.` });
    onDone(!hint);
  };
  return (
    <div className="space-y-6">
      <section className="space-y-3" aria-label="Backwards">
        <h2 className={H}>What if it drives backwards?</h2>
        <p className={SAY}>1,000 kg at 10 m/s have 50 kJ. The same car drives backwards, just as fast, so its velocity is −10 m/s. And its energy?</p>
        <Answers row waiting={!backed} disabled={Boolean(back) && !backed} list={[
          { id: "minus", text: "−50 kJ", right: false, says: "The speed is −10, but it is multiplied by itself: (−10) · (−10). Which sign does that have?" },
          { id: "zero", text: "0", right: false, says: "Then the plate would not have moved. Compare the way it went with the white line." },
          { id: "same", text: "50 kJ", right: true, says: "(−10) · (−10) is +100. A square has no direction, and neither has energy. The plate went just as far." },
        ]} picked={back} pick={(id) => (setBack(id), setBacked(false), push({ cars: [one({ m: 1000, v: -10 })], before: [E.BASE] }, () => live.current && setBacked(true)))} label="Your prediction" testId={(id) => `back-${id}`} saysId="back-says" />
        {back && !backed && <p className={SAY} role="status">Watch the car. The white line is the way it pushed forwards.</p>}

      </section>
      <section className="space-y-3 border-t border-line pt-5" aria-label="A spacecraft">
        <h2 className="text-3xl">A spacecraft doubles its speed</h2>
        <p className={SAY}>500 kg fly at 3,000 m/s and shall fly at 6,000. How much energy has to be added, compared with what it has now?</p>
        <Answers row list={[
          { id: "1", text: "The same again", right: false, says: "The same again would be one more part. How many parts does the square of the double speed have, and how many were there before?" },
          { id: "2", text: "2 times as much", right: false, says: "Twice the speed is not twice the energy: the speed counts twice. Count the parts of the square." },
          { id: "3", text: "3 times as much", right: true, says: "Afterwards it has four parts, and one of them was there before." },
          { id: "4", text: "4 times as much", right: false, says: "4 is all that it has afterwards. How much of that was there before?" },
        ]} picked={more === null ? null : String(more)} pick={(x) => setMore(Number(x))} label="Your prediction" testId={(x) => `more-${x}`} saysId="more-verdict" />
        {more !== null && (
          <div className="space-y-4" data-testid="more-says">

            <div className="flex h-10 gap-1" role="img" aria-label="Four equal parts: one before, three added">{[0, 1, 2, 3].map((i) => <span key={i} className={`flex flex-1 items-center justify-center rounded-sm text-base font-semibold ${i ? "bg-action text-onAction" : "bg-[#9cc9e4] text-[#10222b]"}`}>{i ? "added" : "before"}</span>)}</div>
            <h3 className="text-2xl">Now for any spacecraft</h3>
            <p className={SAY}>Write the function yourself. Nobody shows you the way.</p>
            <div data-testid="seek-code"><Editor value={text} onChange={setText} /></div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className={primaryAction} disabled={busy} onClick={() => void run()} data-testid="more-run">{busy ? "Testing…" : "Test my code"}</button>
              {!hint && !result?.good && <button type="button" className={QUIET} onClick={() => (setHint(true), onHint())} data-testid="more-hint">Give me a hint</button>}
            </div>
            {hint && <p className={SAY}>Work out the energy at v2 and the energy at v1. What was there before does not have to be added.</p>}
            <div ref={said}><p role="status" className={`text-xl leading-snug ${result?.good ? "text-success" : ""}`} data-testid="more-result" data-good={result?.good}>{result?.text}</p></div>
          </div>
        )}
      </section>
      {result?.good && (
        <section className="space-y-3 border-t border-line pt-5" aria-label="Your discovery" data-testid="discovery">
          <h3 className="text-2xl">Your discovery</h3>
          <p className={SAY}>Twice the mass is twice the energy. Twice the speed is four times the energy. That is why the lighter car won. Your progress is saved on this device.</p>
          <p className="flex flex-wrap gap-x-6"><Link href="/review" className={QUIET} data-testid="to-journal">See it in your Journal</Link><Link href="/investigate/stop-the-car" className={QUIET}>Next: can you stop before the barrier?</Link><Link href="/learn/lesson/kinetic-energy" className={QUIET}>Go deeper: every step of kinetic energy</Link></p>
        </section>
      )}
    </div>
  );
};
