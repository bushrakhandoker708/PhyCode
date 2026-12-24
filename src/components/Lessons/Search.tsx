import React, { useEffect, useMemo, useState } from "react";
import { SPEEDS, WORLDS, boxes, firstOn, halving, kmsAt, lessonById, mixed } from "@/learn/lessons";
import { BLUE, GOLD, GREEN, Picture, RED, Slider, StoryBar, T, clamp, ease, num, part, useClip, useStory } from "./kit";
import type { OpenProps, PlayProps, StoryProps } from "./types";

const lesson = lessonById("binary-search")!;
const EARTH = firstOn(0);
const NO = "#a06a55";
const OPEN = "#6b6a4c";
const OUT = "#2a2a1e";

/** A small rocket. It falls back on its tail when it was too slow, or leaves the picture. `p` is 0 at the start and 1 at the end. */
const Rocket: React.FC<{ x: number; ground: number; high: number; escapes: boolean; p: number; k?: number }> = ({ x, ground, high, escapes, p, k = 1 }) => {
  const y = escapes ? ground - (high + 60) * p * p * 1.05 : ground - high * 0.62 * 4 * p * (1 - p);
  const up = escapes || p < 0.5;
  if (y < -40) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      {(escapes || p < 0.25) && p > 0 && <path d="M -5 0 Q 0 26 5 0 Z" fill="#ffb347" />}
      <path d="M 0 -40 C 9 -30 9 -14 7 0 H -7 C -9 -14 -9 -30 0 -40 Z" fill="#efe9d2" />
      <path d="M -7 -10 L -14 3 L -6 0 Z M 7 -10 L 14 3 L 6 0 Z" fill={up ? GOLD : RED} /><circle cy={-24} r={3.4} fill="#40616f" />
    </g>
  );
};

/** All 1,024 speeds as small squares, drawn as four shapes so that it stays fast. */
const Grid: React.FC<{ x: number; y: number; cols: number; size: number; state: (i: number) => 0 | 1 | 2 | 3; mark?: number }> = ({ x, y, cols, size, state, mark }) => {
  const d = ["", "", "", ""];
  for (let i = 0; i < SPEEDS; i++) d[state(i)] += `M${x + (i % cols) * size} ${y + Math.floor(i / cols) * size}h${size - 2}v${size - 2}h${2 - size}z`;
  return (
    <g>
      <path d={d[0]} fill={OPEN} /><path d={d[1]} fill={NO} /><path d={d[2]} fill={GREEN} /><path d={d[3]} fill={OUT} />
      {mark !== undefined && mark >= 0 && <rect x={x + (mark % cols) * size - 3} y={y + Math.floor(mark / cols) * size - 3} width={size + 4} height={size + 4} fill="none" stroke={GOLD} strokeWidth={4} />}
    </g>
  );
};
/** What is known after some launches: not tried, fell back, escaped, not needed. */
const linear = (list: number[], launches: number) => (i: number) => (i >= launches ? 0 : list[i] ? 2 : 1);
const half = (steps: ReturnType<typeof halving>["steps"], launches: number) => {
  const last = steps[launches - 1];
  const [low, high] = last ? [last.low, last.high] : [0, SPEEDS - 1];
  const tried = new Map(steps.slice(0, launches).map((s) => [s.middle, s.escapes]));
  return (i: number) => (tried.has(i) ? (tried.get(i) ? 2 : 1) : i < low || i > high ? 3 : 0);
};

export const SearchOpen: React.FC<OpenProps> = ({ reveal }) => {
  const list = useMemo(() => boxes(SPEEDS, EARTH), []);
  const { steps, found } = useMemo(() => halving(list), [list]);
  const slow = useClip(7, !reveal);
  const fast = useClip(steps.length * 0.8 + 0.6, reveal);
  // One by one: the first launches can be followed, then it runs faster.
  const f = slow.t / 7;
  const one = Math.round(f * f * (EARTH + 1));
  const at = Math.min(steps.length - 1, Math.floor(fast.t / 0.8));
  const p = clamp((fast.t - at * 0.8) / 0.8);
  const launches = fast.done ? steps.length : at + (p > 0.7 ? 1 : 0);
  const now = steps[at];
  const place = reveal ? now.middle : Math.max(0, one - 1);
  const cols = 64;
  const [gx, gy, size] = [32, 208, 14];
  const count = reveal ? launches : one;
  return (
    <div ref={(reveal ? fast : slow).box} className="space-y-3">
      <Picture label={reveal ? `Always the middle: found after ${steps.length} launches` : `One after another: ${EARTH + 1} launches`}>
        <path d="M -600 212 Q 480 150 1560 212 V 640 H -600 Z" fill="#1f2a22" />
        <Rocket x={gx + (place % cols) * size + 6} ground={186} high={186} escapes={list[place] === 1} p={reveal ? (fast.done ? 1 : p) : slow.done ? 1 : (slow.t * 1.6) % 1} k={1.2} />
        <T x={32} y={46} big fill={GOLD}>{num(count)} {count === 1 ? "launch" : "launches"}</T>
        <T x={32} y={82}>{(reveal ? fast.done : slow.done) ? `found: ${num(kmsAt(reveal ? found : EARTH), 2)} km/s` : `${num(kmsAt(place), 2)} km/s`}</T>
        <Grid x={gx} y={gy} cols={cols} size={size} state={reveal ? half(steps, launches) : linear(list, one)} mark={place} />
      </Picture>
      <p className="flex flex-wrap items-center gap-x-6 gap-y-1 text-base text-muted">
        <button type="button" onClick={(reveal ? fast : slow).play} className="min-h-[44px] text-lg text-link underline underline-offset-4" data-testid="open-again">Watch again</button>
        <Key /><span>Heights are not to scale.</span>
      </p>
    </div>
  );
};
const Key = () => (
  <>
    {[[OPEN, "not launched"], [NO, "fell back"], [GREEN, "escaped"], [OUT, "not needed"]].map(([c, name]) => (
      <span key={name} className="inline-flex items-center gap-2"><span className="inline-block h-4 w-4 rounded-sm border border-line" style={{ background: c }} />{name}</span>
    ))}
  </>
);

export const SearchPlay: React.FC<PlayProps> = ({ knobs: [world, mix, done], set }) => {
  const first = firstOn(world);
  const list = useMemo(() => (mix ? mixed(SPEEDS, first) : boxes(SPEEDS, first)), [mix, first]);
  const { steps, found } = useMemo(() => halving(list), [list]);
  const truth = list.indexOf(1);
  // The first ten launches run side by side. Then the left team is shown faster.
  const REST = truth + 1 > 10 ? 4 : 0;
  const race = useClip(5 + REST);
  const left = race.done ? truth + 1 : Math.min(truth + 1, race.t <= 5 ? Math.floor(race.t * 2) : 10 + Math.floor(((race.t - 5) / REST) * (truth - 9)));
  const right = race.done ? steps.length : Math.min(steps.length, Math.floor(race.t * 2));
  const finished = race.done;
  useEffect(() => {
    if (finished && !done) set([world, mix, 1]);
  }, [finished, done, world, mix, set]);
  const change = (w: number, m: number) => (race.reset(), set([w, m, 0]));
  const button = (on: boolean) => `min-h-[46px] rounded border px-4 text-lg ${on ? "border-action bg-elevated font-semibold" : "border-line hover:border-action"}`;
  return (
    <div ref={race.box} className="space-y-4">
      <Picture label={`One after another: ${left} launches. Always the middle: ${right} launches.`}>
        <T x={40} y={40}>One after another</T><T x={510} y={40}>Always the middle</T>
        <T x={40} y={82} big fill={GOLD}>{num(left)} {left === 1 ? "launch" : "launches"}</T><T x={510} y={82} big fill={GOLD}>{num(right)} {right === 1 ? "launch" : "launches"}</T>
        <Grid x={40} y={100} cols={32} size={9.9 + 2.6} state={linear(list, left)} mark={left - 1} />
        <Grid x={510} y={100} cols={32} size={9.9 + 2.6} state={half(steps, right)} mark={right ? steps[right - 1].middle : undefined} />
      </Picture>
      <p className="min-h-[1.75rem] text-lg" role="status" data-testid="race-told">
        {finished ? (found === truth ? (mix ? `Both say ${num(kmsAt(found), 2)} km/s. In a mixture that was only luck. Try another planet.` : `Both found ${num(kmsAt(found), 2)} km/s: ${num(truth + 1)} launches against ${steps.length}.`) : `They do not agree. The first square that escapes is number ${truth + 1}, but the middle team says number ${found + 1}. In a mixture it threw away the wrong half.`) : race.playing && race.t > 5 ? "The left team is now shown faster." : "Each square is one launch speed."}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={race.play} disabled={race.playing} className={`${button(false)} border-action font-semibold disabled:opacity-60`} data-testid="race">{finished ? "Race again" : "Start the race"}</button>
        {WORLDS.map((w, i) => <button key={w.id} type="button" aria-pressed={world === i} onClick={() => change(i, mix)} className={button(world === i)} data-testid={`world-${w.id}`}>{w.name}</button>)}
        <button type="button" aria-pressed={mix === 1} onClick={() => change(world, 1 - mix)} className={button(mix === 1)} data-testid="mix">Mix the speeds</button>
      </div>
      <p className="flex flex-wrap gap-x-6 gap-y-1 text-base text-muted"><Key /></p>
    </div>
  );
};

const COUNT = 16;
const ANSWER = 9;
const LIST = boxes(COUNT, ANSWER);
const { steps: STEPS } = halving(LIST);
const CODE = lesson.task.solution.trimEnd().split("\n");
export const SearchStory: React.FC<StoryProps> = ({ onEnd }) => {
  const clock = useStory(lesson.lines.map((l) => l.secs));
  const { step, p, ended } = clock;
  const [power, setPower] = useState(10);
  useEffect(() => {
    if (ended) onEnd?.();
  }, [ended, onEnd]);
  const k = ended || step === 5 ? 4 : step;
  const now = step >= 1 && step <= 4 && !ended ? STEPS[step - 1] : null;
  const range = (i: number) => (i ? [STEPS[i - 1].low, STEPS[i - 1].high] : [0, COUNT - 1]);
  const [low0, high0] = range(now ? step - 1 : k);
  const [low1, high1] = range(k);
  const known = now ? p > 0.5 : true;
  const m = now ? part(p, 0.55, 0.8) : 1;
  const [low, high] = [low0 + (low1 - low0) * m, high0 + (high1 - high0) * m];
  const X = (i: number) => 40 + i * 55.5;
  const tried = new Map(STEPS.slice(0, now ? step - 1 : k).map((s) => [s.middle, s.escapes]));
  if (now && known) tried.set(now.middle, now.escapes);
  const [knownLow, knownHigh] = known ? [low1, high1] : [low0, high0];
  const lines = ended ? [10] : now && p < 0.5 ? [5, 6] : (lesson.lines[step].python ?? "").split(",").map(Number);
  const left = [16, 8, 4, 2, 1].slice(0, k + 1);
  if (now && !known) left.pop();
  const n = 2 ** power;
  const pointer = (at: number, name: string, color: string, y: number) => (
    <g transform={`translate(${X(at) + 25} ${y})`}><path d="M 0 -14 l 9 14 h -18 Z" fill={color} /><T x={0} y={27} mid fill={color}>{name}</T></g>
  );
  return (
    <div className="space-y-4">
      <div ref={clock.box} className="space-y-4" data-testid="story" data-step={step + 1}>
        <p className="min-h-[7.5rem] max-w-4xl text-xl sm:min-h-[3.75rem]" aria-live="polite">{ended ? "The marked line is where Python is now. It did the same steps. In the next stage you write them yourself." : lesson.lines[step].say}</p>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_23rem]">
          <div className="min-w-0 space-y-3">
          <Picture label={`16 speeds. ${left[left.length - 1]} left after ${tried.size} launches.`}>
            <path d="M -600 230 Q 480 168 1560 230 V 640 H -600 Z" fill="#1f2a22" />
            {now && <Rocket x={X(now.middle) + 25} ground={202} high={202} escapes={now.escapes} p={ease(p / 0.5)} k={1.6} />}
            <T x={40} y={44} fill={GOLD}>{tried.size} {tried.size === 1 ? "launch" : "launches"}</T>
            <T x={920} y={44} end>possible: {left.join(" → ")}</T>
            {LIST.map((_, i) => {
              const out = i < knownLow || i > knownHigh;
              const seen = tried.get(i);
              const found = knownLow === knownHigh && i === knownLow;
              return (
                <g key={i} opacity={out && seen === undefined ? 0.35 : 1}>
                  <rect x={X(i)} y={220} width={50} height={64} rx={5} fill={found ? GOLD : seen === undefined ? (out ? OUT : OPEN) : seen ? GREEN : NO} stroke={now?.middle === i ? GOLD : "none"} strokeWidth={4} />
                  <text x={X(i) + 25} y={248} textAnchor="middle" fontSize={22} fontWeight={600} fill={found || seen ? "#17170f" : "#f3ecd2"}>{i}</text>
                  <text x={X(i) + 25} y={275} textAnchor="middle" fontSize={22} fill={found || seen ? "#17170f" : "#f3ecd2"}>{seen === undefined ? (found ? "✓" : "") : seen ? "↑" : "↩"}</text>
                </g>
              );
            })}
            {pointer(low, "low", BLUE, 306)}{pointer(high, "high", BLUE, 353)}
            {now && pointer(now.middle, "middle", GOLD, 402)}
          </Picture>
            <p className="text-base text-muted">↩ fell back. ↑ escaped. Dark ones are out. Python counts places from 0.</p>
            <StoryBar clock={clock} />
          </div>
          <pre className="night overflow-x-auto rounded-lg bg-[#17170f] p-3 font-mono text-[0.95rem] leading-7" aria-label="The same steps in Python">
            {CODE.map((text, i) => <span key={i} className={`block rounded px-2 ${lines.includes(i + 1) ? "bg-action/30 text-ink" : "text-muted"}`} data-on={lines.includes(i + 1) || undefined}>{text}</span>)}
          </pre>
        </div>
      </div>
      <section className="rounded-lg bg-surface/85 p-5 sm:p-6" aria-label="How the work grows">
        <h3 className="text-2xl">Twice as many speeds: one launch more</h3>
        <Slider id="power" name="Speeds" unit="" min={1} max={20} step={1} value={power} show={num(n)} onChange={setPower} />
        <dl className="mt-2 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-lg">One after another, at most</dt><dd className="text-3xl tabular-nums">{num(n - 1)}</dd><dd className="text-muted">grows with n: O(n)</dd></div>
          <div><dt className="text-lg">Always the middle</dt><dd className="text-3xl tabular-nums text-link" data-testid="log-launches">{power}</dd><dd className="text-muted">2 multiplied by itself {power} {power === 1 ? "time" : "times"} is {num(n)}: O(log n)</dd></div>
        </dl>
        <p className="mt-3 text-base text-muted">Nobody has to launch the fastest speed, because we know that it escapes. Without that, both teams could need one more launch.</p>
      </section>
    </div>
  );
};
