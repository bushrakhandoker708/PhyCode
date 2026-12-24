import React, { useEffect, useMemo, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import { alone, carAt, cleanProgress, cupAt, escapeFrom, experimentsOf, measure, period, READY, readyAfter, shareDaily, solved, squares, stopping, throwOf, type DailyCase as Case, type Progress, type Thing } from "@/learn/daily-cases";

const A = "#f2c84b";
const B = "#9cc9e4";
const LINE = "rgb(var(--line))";
const MUTED = "rgb(var(--muted))";
const Label: React.FC<{ x: number; y: number; anchor?: "start" | "middle" | "end"; color?: string; children: React.ReactNode }> = ({ x, y, anchor = "start", color = MUTED, children }) => (
  <text x={x} y={y} textAnchor={anchor} fill={color} className="text-[15px] max-sm:text-[24px]">{children}</text>
);
type Pair = [Thing, Thing];

// Every scene gets the moment from 0 to 1 and shows only what an onlooker sees, never the hidden numbers.
function Cars({ pair, t, names }: { pair: Pair; t: number; names: string[] }) {
  const end = Math.max(...pair.map((x) => x.hidden[0] + x.known / 3.6 / x.hidden[1]));
  // Both are placed by the room they have left at the barrier, on one scale.
  const wide = Math.max(...pair.map((x) => x.hidden[2])) * 1.02;
  return (
    <>
      <rect x={596} y={36} width={12} height={200} fill="#c9573a" />
      {pair.map((x, i) => {
        const done = carAt(x, t * end);
        const nose = 596 - ((x.hidden[2] - done) / wide) * 520;
        const y = 90 + i * 110;
        const s = stopping(x);
        const still = Math.abs(carAt(x, t * end + 0.05) - done) < 1e-6;
        return (
          <g key={i}>
            <line x1={20} x2={596} y1={y + 24} y2={y + 24} stroke={LINE} strokeWidth={2} />
            <rect x={nose - 46} y={y} width={46} height={18} rx={5} fill={i ? B : A} />
            <circle cx={nose - 35} cy={y + 20} r={6} fill="#111" stroke={i ? B : A} />
            <circle cx={nose - 11} cy={y + 20} r={6} fill="#111" stroke={i ? B : A} />
            <Label x={20} y={y - 14} color={i ? B : A}>{names[i]}, {x.known} km/h{still && t > 0 ? (s.crash ? ": crash" : ": stops in time") : ""}</Label>
          </g>
        );
      })}
    </>
  );
}
function Throws({ pair, t, names }: { pair: Pair; t: number; names: string[] }) {
  const flights = useMemo(() => pair.map(throwOf), [pair]);
  const end = Math.max(...flights.map((f) => f.time));
  const wide = Math.max(...flights.map((f) => f.range)) * 1.1;
  // Only the landings are seen: the flight itself would give the angle and the height away.
  return (
    <>
      <line x1={30} x2={620} y1={190} y2={190} stroke={LINE} strokeWidth={3} />
      <Label x={40} y={222}>thrower</Label>
      <rect x={34} y={120} width={12} height={70} fill={LINE} />
      {flights.map((f, i) => t * end >= f.time - 1e-9 && (
        <g key={i}>
          <circle cx={40 + (f.range / wide) * 570} cy={182} r={8} fill={i ? B : A} />
          <Label x={Math.min(600, 40 + (f.range / wide) * 570)} y={i ? 100 : 150} anchor={i ? "end" : "start"} color={i ? B : A}>{names[i]}: {f.range.toFixed(1)} m</Label>
        </g>
      ))}
      <Label x={40} y={34}>{t * end < Math.min(...flights.map((f) => f.time)) && t > 0 ? "Both balls are in the air…" : "You see only where they land."}</Label>
    </>
  );
}
function Pendulums({ pair, t, names }: { pair: Pair; t: number; names: string[] }) {
  const seconds = t * 60;
  return (
    <>
      {pair.map((x, i) => {
        const T = period(x);
        const count = Math.floor(seconds / T + 1e-9);
        const way = Math.sin((2 * Math.PI * seconds) / T);
        return (
          <g key={i}>
            <rect x={60 + i * 300} y={50} width={220} height={120} rx={8} fill="none" stroke={LINE} strokeWidth={2} />
            <circle cx={170 + i * 300 + way * 80} cy={128} r={i ? 20 : 11} fill={i ? B : A} />
            <Label x={170 + i * 300} y={36} anchor="middle" color={i ? B : A}>{names[i]}</Label>
            <Label x={170 + i * 300} y={204} anchor="middle" color={i ? B : A}>{count} swings</Label>
          </g>
        );
      })}
      <Label x={320} y={236} anchor="middle">{seconds.toFixed(0)} of 60 s. You see only the weights, through a window.</Label>
    </>
  );
}
function Cups({ pair, t, names }: { pair: Pair; t: number; names: string[] }) {
  const end = Math.max(...pair.map(readyAfter)) * 1.03;
  const Y = (c: number) => 210 - ((c - 50) / 45) * 180;
  return (
    <>
      <line x1={60} x2={610} y1={Y(READY)} y2={Y(READY)} stroke="#8fae5a" strokeDasharray="6 6" strokeWidth={2} />
      <Label x={64} y={Y(READY) + 24}>{READY} °C, ready to drink</Label>
      {pair.map((x, i) => {
        const points = Array.from({ length: 61 }, (_, k) => (k / 60) * t * end).map((s) => `${60 + (s / end) * 550},${Y(Math.max(50, cupAt(x, s)))}`);
        const now = cupAt(x, t * end);
        return (
          <g key={i}>
            <polyline points={points.join(" ")} fill="none" stroke={i ? B : A} strokeWidth={3} strokeDasharray={i ? "8 5" : undefined} />
            <Label x={608} y={24 + i * 26} anchor="end" color={i ? B : A}>{names[i]}: {now <= READY + 1e-9 ? `ready after ${(readyAfter(x) / 60).toFixed(1)} min` : `${now.toFixed(0)} °C`}</Label>
          </g>
        );
      })}
      <Label x={60} y={234}>{((t * end) / 60).toFixed(1)} minutes</Label>
    </>
  );
}
function Probes({ pair, t, names }: { pair: Pair; t: number; names: string[] }) {
  // The climb in small steps, from the pull of each planet. Drawn up to the time at which the one that falls is back.
  const paths = useMemo(() => {
    const run = (x: Thing, until: number) => {
      const mu = 398600 * x.hidden[0];
      const start = x.hidden[1] + x.hidden[2];
      let [r, v] = [start, x.known];
      const out = [0];
      for (let s = 5; s <= until; s += 5) {
        const mid = v - (2.5 * mu) / (r * r);
        r += 5 * mid;
        v = mid - (2.5 * mu) / (r * r);
        out.push(r - start);
        if (r <= start) break;
      }
      return out;
    };
    const falls = run(pair[0], 400000);
    return [falls, run(pair[1], falls.length * 5)];
  }, [pair]);
  const top = Math.max(...paths.flat());
  const steps = Math.max(...paths.map((p) => p.length));
  return (
    <>
      <line x1={40} x2={610} y1={214} y2={214} stroke={LINE} strokeWidth={3} />
      {paths.map((p, i) => {
        const at = Math.min(p.length - 1, Math.round(t * (steps - 1)));
        const x = 200 + i * 240;
        const y = 208 - (Math.max(0, p[at]) / top) * 150;
        const best = 208 - (Math.max(...p.slice(0, at + 1)) / top) * 150;
        return (
          <g key={i}>
            <line x1={x} x2={x} y1={208} y2={best} stroke={i ? B : A} strokeDasharray="3 6" />
            <path d={`M ${x} ${y - 14} l 8 20 h -16 Z`} fill={i ? B : A} />
            <Label x={x} y={24} anchor="middle" color={i ? B : A}>{names[i]}</Label>
            {t >= 1 && <Label x={x} y={238} anchor="middle" color={i ? B : A}>{pair[i].known < escapeFrom(pair[i]) ? "back where it began" : "never comes back"}</Label>}
          </g>
        );
      })}
    </>
  );
}
const SCENES = { cars: Cars, throws: Throws, pendulums: Pendulums, cups: Cups, probes: Probes };

/** Progress stays in this browser only. */
const KEY = "phycode-daily-v1";
export const loadDaily = (): Record<string, unknown> => {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return x && typeof x === "object" && !Array.isArray(x) ? x : {};
  } catch {
    return {};
  }
};

const DailyCase: React.FC<{ case: Case; onChange?: () => void }> = ({ case: c, onChange }) => {
  const [progress, setProgress] = useState<Progress>({ steps: [], hint: false });
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [note, setNote] = useState("");
  useEffect(() => {
    setProgress(cleanProgress(loadDaily()[String(c.day)]));
    setNote("");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setT(calm ? 1 : 0);
    setPlaying(!calm);
  }, [c.day]);
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const step = Math.min(100, Math.max(0, now - last)) / 5000;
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

  const save = (next: Progress) => {
    setProgress(next);
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...loadDaily(), [String(c.day)]: next }));
    } catch {}
    onChange?.();
  };
  const step = (name: string) => save({ ...progress, steps: [...progress.steps, name] });
  const { family, a, b } = c;
  const over = solved(progress);
  const done = experimentsOf(progress);
  const pair = useMemo<Pair>(() => [a, b], [a, b]);
  const Scene = SCENES[family.id];
  const words = shareDaily(c.number, progress);
  const share = async () => {
    const url = `${location.origin}/mystery?day=${c.day}`;
    try {
      if (navigator.share) return await navigator.share({ text: words, url });
      await navigator.clipboard.writeText(`${words}\n${url}`);
      setNote("Copied. Paste it to a friend.");
    } catch (error) {
      if ((error as Error)?.name !== "AbortError") setNote("Sharing did not work here. Copy the words above instead.");
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-10" data-testid="daily-case" data-kind={family.id}>
      <div>
        <h2 className="max-w-4xl font-heading text-3xl leading-tight sm:text-4xl" data-testid="mystery-question">{family.question}</h2>
        <p className="mt-3 text-lg text-muted">{family.given(a, b)}</p>
      </div>
      <div className="rounded-lg bg-paper/80 p-2 sm:p-4">
        <svg viewBox="0 0 640 250" className="w-full" role="img" aria-label={`${family.names[0]} ${family.tell(a).split(" and has")[0]}. ${family.names[1]} ${family.tell(b).split(" and has")[0]}.`}>
          <Scene pair={pair} t={t} names={family.names} />
        </svg>
        <button type="button" className="mt-2 min-h-[44px] rounded border border-action px-4 font-semibold" onClick={() => (setT(0), setPlaying(true))} disabled={playing}>Watch again</button>
      </div>

      <section aria-labelledby="tests-title">
        <h3 id="tests-title" className="text-3xl">Three experiments</h3>
        <p className="mt-1 text-lg text-muted">Something hidden is different. Not every difference is big enough to be the cause. How few experiments do you need?</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {family.factors.map((f, i) => {
            const m = measure(c, i);
            const open = over || progress.steps.includes(String(i));
            return open ? (
              <div key={f.test} className="rounded-lg border-2 border-action/60 bg-surface/80 p-4" data-testid={`daily-result-${i}`} role="status">
                <p className="text-base text-muted">{m.name}</p>
                <p className="mt-1 text-lg" style={{ color: A }}>{family.names[0]}: <strong className="tabular-nums">{m.a}</strong></p>
                <p className="text-lg" style={{ color: B }}>{family.names[1]}: <strong className="tabular-nums">{m.b}</strong></p>
                {m.same && <p className="mt-1 text-base">The same for both.</p>}
              </div>
            ) : (
              <button key={f.test} type="button" onClick={() => step(String(i))} className="min-h-[88px] rounded-lg border-2 border-line bg-surface/80 p-4 text-left text-lg font-semibold hover:border-action" data-testid={`daily-test-${i}`}>
                {f.test}
              </button>
            );
          })}
        </div>
        {!over && (progress.hint ? <p className="mt-4 text-lg" role="status">{family.hint}</p> : <button type="button" className="mt-3 min-h-[44px] text-link underline underline-offset-4" onClick={() => save({ ...progress, hint: true })} data-testid="daily-hint">Give me a hint</button>)}
      </section>

      <section aria-labelledby="answer-title">
        <h3 id="answer-title" className="text-3xl">What is the cause?</h3>
        {!done && !over && <p className="mt-1 text-lg text-muted">Do at least one experiment first.</p>}
        <div className="mt-4 grid gap-3">
          {family.factors.map((f, i) => {
            const wrong = progress.steps.includes(`w${i}`);
            const right = over && i === c.right;
            return (
              <button key={f.answer} type="button" disabled={over || wrong || !done} onClick={() => step(i === c.right ? "right" : `w${i}`)} data-testid={`daily-answer-${i}`} className={`min-h-[52px] rounded-lg border-2 px-4 py-3 text-left text-lg ${right ? "border-success bg-success/15" : "border-line bg-surface/80 enabled:hover:border-action"} ${wrong || (!done && !over) ? "opacity-60" : ""}`}>
                {f.answer}
                {right && <span className="float-right text-success">✓</span>}
                {wrong && <span className="float-right text-base text-muted">not enough</span>}
              </button>
            );
          })}
        </div>
        {!over && progress.steps[progress.steps.length - 1]?.[0] === "w" && <p className="mt-3 text-lg" role="status">That alone does not explain it. Look at the numbers again, or do another experiment.</p>}
      </section>

      {over && (
        <section className="space-y-6" aria-live="polite" data-testid="daily-solved">
          <div>
            <h3 className="text-4xl">Solved in {done} experiment{done === 1 ? "" : "s"}</h3>
            <p className="mt-2 max-w-3xl text-lg">{family.why}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full max-w-4xl text-lg" data-testid="daily-alone">
              <caption className="pb-2 text-left text-base text-muted">What would happen to the {family.names[0].toLowerCase()} if only one thing were different</caption>
              <tbody>
                {family.factors.map((f, i) => {
                  const x = alone(c, i);
                  return (
                    <tr key={f.name} className="border-t border-line">
                      <th scope="row" className="py-2 pr-4 text-left font-normal text-muted">{f.name}{measure(c, i).same && " (the same for both)"}</th>
                      <td className={`py-2 ${x.enough ? "font-semibold" : ""}`}>It {x.text}{x.enough ? ". This is the cause." : "."}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="rounded-lg bg-surface/80 p-5">
            <pre className="whitespace-pre-wrap font-sans text-xl leading-relaxed" data-testid="daily-words">{words}</pre>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" className={primaryAction} onClick={share} data-testid="mystery-share">Challenge a friend</button>
              <button type="button" className={secondaryAction} onClick={() => (setT(0), setPlaying(true), window.scrollTo({ top: 0 }))}>Watch it again</button>
            </div>
            {note && <p className="mt-2 text-base text-muted" role="status">{note}</p>}
            <p className="mt-3 text-base text-muted">The squares are {squares(progress).includes("🟥") ? "your experiments and wrong answers" : "your experiments"}. They do not give the answer away.</p>
          </div>
          <p className="text-base text-muted">Assumes: {family.assume}</p>
        </section>
      )}
    </div>
  );
};
export default DailyCase;
