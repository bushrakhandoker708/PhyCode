import React, { useEffect, useState } from "react";
import { BARRIER, lessonById, roadAfter, roadNeeded, roadParts, speedAt } from "@/learn/lessons";
import { BLUE, Car, GOLD, GREEN, LINE, MUTED, Over, Picture, Piece, RED, Slider, StoryBar, Strip, T, clamp, num, useClip, useStory } from "./kit";
import type { OpenProps, PlayProps, StoryProps } from "./types";

const lesson = lessonById("braking")!;
const COLORS = [BLUE, GOLD, RED];
const NAMES = ["waiting", "reacting", "braking"];
const X0 = 150;
const PX = 12.4;
const X = (m: number) => X0 + m * PX;

/** Where the nose is, and what the driver does, s seconds after the start. The car never goes through the barrier. */
const moment = ([v, w, t, a]: number[], s: number) => {
  const x = roadAfter(v, w + t, a, s);
  const hit = x >= BARRIER - 1e-9 && roadNeeded(v, w, t, a) > BARRIER + 1e-6;
  return { x: Math.min(x, BARRIER), phase: s < w ? 0 : s < w + t ? 1 : 2, speed: Math.max(0, v - a * Math.max(0, s - w - t)), hit };
};
const secondsOf = ([v, w, t, a]: number[]) => {
  const all = w + t + v / a;
  if (roadNeeded(v, w, t, a) <= BARRIER + 1e-6) return all;
  let [low, high] = [0, all];
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    if (roadAfter(v, w + t, a, mid) < BARRIER) low = mid;
    else high = mid;
  }
  return high;
};

const Barrier: React.FC<{ y: number; hit?: boolean }> = ({ y, hit }) => (
  <g transform={`translate(${X(BARRIER)} ${y})`}>
    <rect x={2} y={-92} width={18} height={92} fill="#e9e2c8" />
    {[0, 1, 2].map((i) => <path key={i} d={`M 2 ${-10 - i * 30} l 18 -16 v 14 l -18 16 Z`} fill={RED} />)}
    <circle cx={11} cy={-101} r={9} fill={hit ? "#ff4b2b" : "#c98a2c"} />{hit && <circle cx={11} cy={-101} r={20} fill="#ff4b2b" opacity={0.35} />}
  </g>
);
/** The road that is behind the nose, in the colours of what the driver did there. */
const Road: React.FC<{ knobs: number[]; upTo: number; y: number; labels?: boolean }> = ({ knobs, upTo, y, labels }) => {
  let from = 0;
  return (
    <g>
      <rect x={-600} y={y} width={2160} height={18} fill="#2b2b1f" />
      {roadParts(knobs[0], knobs[1], knobs[2], knobs[3]).map((long, i) => {
        const [a, b] = [Math.min(from, upTo), Math.min(from + long, upTo)];
        from += long;
        return b - a > 0.01 && (
          <g key={i}>
            <rect x={X(a)} y={y} width={(b - a) * PX} height={18} fill={COLORS[i]} />
            {labels && (b - a) * PX > 96 && <T x={(X(a) + X(b)) / 2} y={y + 46} mid fill={COLORS[i]}>{num(b - a)} m</T>}
          </g>
        );
      })}
    </g>
  );
};
const Drive: React.FC<{ knobs: number[]; s: number; y: number; done: boolean; color?: string }> = ({ knobs, s, y, done, color = "#b9c3a4" }) => {
  const now = moment(knobs, s);
  return (
    <g>
      <Road knobs={knobs} upTo={now.x} y={y} labels={done} />
      <Barrier y={y} hit={done && now.hit} />
      <Car x={X(now.x)} y={y + 1} s={33} color={color} rolled={now.x} lit={now.phase === 2} dive={now.phase === 2 && !(done && !now.hit) ? 1.3 : 0} />
    </g>
  );
};
const verdict = (knobs: number[]) => {
  const over = roadNeeded(knobs[0], knobs[1], knobs[2], knobs[3]) - BARRIER;
  if (over > 1e-6) return { text: `It hits the barrier at ${num(speedAt(knobs[0], knobs[1] + knobs[2], knobs[3], BARRIER) * 3.6, 0)} km/h`, color: RED };
  return { text: over > -1e-6 ? "It stops exactly at the barrier" : `It stops ${num(-over)} m before the barrier`, color: GREEN };
};

/** The answers of the prediction, as metres before the barrier. */
const CHOICES = [25, 45, 55];
export const BrakingOpen: React.FC<OpenProps> = ({ reveal, chosen = 1 }) => {
  const [shown, setShown] = useState(chosen);
  useEffect(() => setShown(chosen), [chosen]);
  const knobs = [20, (BARRIER - CHOICES[reveal ? shown : 1]) / 20, 1, 8];
  const near = useClip(2.6, !reveal);
  const run = useClip(secondsOf(knobs) * 1.4, reveal);
  // Up to the question the car drives for one second, slower than in life.
  const s = reveal ? run.t / 1.4 : (near.t / 2.6) * 0.7;
  const { play } = run;
  useEffect(() => {
    if (reveal) play();
  }, [shown, reveal, play]);
  const now = moment(knobs, s);
  const end = verdict(knobs);
  return (
    <div ref={(reveal ? run : near).box} className="space-y-3">
      <Picture h={330} label={reveal ? `The driver decides ${CHOICES[shown]} metres before the barrier. ${end.text}` : "A car drives towards a barrier 60 metres away"}>
        <T x={24} y={44} fill={reveal && run.done ? end.color : reveal ? COLORS[now.phase] : undefined}>{reveal ? (run.done ? end.text : `${NAMES[now.phase]}, ${num(now.speed * 3.6, 0)} km/h`) : "72 km/h"}</T>
        {reveal && <g><path d={`M ${X(BARRIER - CHOICES[shown])} 112 V 236`} stroke={GOLD} strokeWidth={3} strokeDasharray="8 7" /><T x={X(BARRIER - CHOICES[shown])} y={98} mid fill={GOLD}>decides here</T></g>}
        {reveal ? <Drive knobs={knobs} s={s} y={236} done={run.done} /> : <><rect x={-600} y={236} width={2160} height={18} fill="#2b2b1f" /><Barrier y={236} /><Car x={X(now.x)} y={237} s={33} color="#b9c3a4" rolled={now.x} /></>}
        {!reveal && <g><path d={`M ${X(now.x)} 280 H ${X(BARRIER)}`} stroke={MUTED} strokeWidth={2} /><T x={(X(now.x) + X(BARRIER)) / 2} y={312} mid>{num(BARRIER - now.x, 0)} m to the barrier</T></g>}
      </Picture>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-base text-muted">
        <button type="button" onClick={(reveal ? run : near).play} className="min-h-[44px] text-lg text-link underline underline-offset-4" data-testid="open-again">Watch again</button>
        {reveal && CHOICES.map((c, i) => <button key={c} type="button" aria-pressed={shown === i} onClick={() => setShown(i)} className={`min-h-[44px] rounded border px-4 text-lg text-ink ${shown === i ? "border-action bg-elevated" : "border-line"}`}>{c} m</button>)}
        <span>The car is drawn larger than the road.</span>
      </div>
    </div>
  );
};

const Sliders: React.FC<{ knobs: number[]; set: (k: number[]) => void }> = ({ knobs, set }) => (
  <div className="grid gap-x-8 sm:grid-cols-2 xl:grid-cols-4">
    {lesson.knobs.map((k, i) => <Slider key={k.id} {...k} value={knobs[i]} color={[undefined, BLUE, GOLD, RED][i]} onChange={(x) => set(knobs.map((old, j) => (j === i ? x : old)))} />)}
  </div>
);
export const BrakingPlay: React.FC<PlayProps> = ({ knobs, set }) => {
  const run = useClip(secondsOf(knobs));
  const s = run.playing ? run.t : secondsOf(knobs);
  const parts = roadParts(knobs[0], knobs[1], knobs[2], knobs[3]);
  const end = verdict(knobs);
  const now = moment(knobs, s);
  const need = roadNeeded(knobs[0], knobs[1], knobs[2], knobs[3]);
  const fit = Math.min(12.4, 780 / Math.max(need, 1));
  return (
    <div ref={run.box} className="space-y-4">
      <Picture h={420} label={`${NAMES.map((n, i) => `${n} ${num(parts[i])} metres`).join(", ")}. ${end.text}`}>
        <T x={24} y={42} fill={run.playing ? COLORS[now.phase] : end.color}>{run.playing ? `${NAMES[now.phase]}, ${num(now.speed)} m/s` : end.text}</T>
        <Drive knobs={knobs} s={s} y={190} done={!run.playing} />
        {(() => {
          let at = X0;
          return parts.map((long, i) => {
            const x = at;
            at += long * fit;
            return <rect key={i} x={x} y={290} width={Math.max(0, long * fit - 1)} height={34} rx={3} fill={COLORS[i]} />;
          });
        })()}
        <T x={24} y={315}>needs</T>
        <text x={24} y={384} fill={MUTED} className="max-sm:text-[31px]">{NAMES.map((name, i) => <tspan key={name} fill={COLORS[i]}>{i ? "  +  " : ""}{name} {num(parts[i])} m</tspan>)}<tspan fill="rgb(var(--ink))">  =  {num(need)} m</tspan></text>
      </Picture>
      <button type="button" onClick={run.play} disabled={run.playing} className="min-h-[46px] rounded border border-action px-5 text-lg font-semibold disabled:opacity-60" data-testid="drive">Drive</button>
      <Sliders knobs={knobs} set={(k) => (run.end(), set(k))} />
    </div>
  );
};

const [GX, GY, GW, GH] = [110, 236, 800, 180];
export const BrakingStory: React.FC<StoryProps> = ({ onEnd }) => {
  const clock = useStory(lesson.lines.map((l) => l.secs));
  const { step, p, ended } = clock;
  const [free, setFree] = useState(lesson.knobs.map((k) => k.start));
  useEffect(() => {
    if (ended) onEnd?.();
  }, [ended, onEnd]);
  const knobs = ended ? free : lesson.knobs.map((k) => k.start);
  const [v, w, t, a] = knobs;
  const ends = [w, w + t, w + t + v / a];
  // Each of the three moments of the story shows its own part of the drive.
  const go = clamp(p / 0.8);
  const s = ended || step === 4 ? ends[2] : step === 0 ? 0 : (ends[step - 2] ?? 0) + (ends[step - 1] - (ends[step - 2] ?? 0)) * go;
  const wide = GW / Math.max(4, ends[2]);
  const high = GH / Math.max(20, v);
  const px = (time: number) => GX + time * wide;
  const speed = v - a * Math.max(0, s - ends[1]);
  const parts = roadParts(v, w, t, a);
  // A term arrives when its area is almost complete.
  const on = (i: number) => ended || step > i || (step === i && p > 0.6);
  const now = roadAfter(v, w + t, a, s);
  const scale = Math.min(PX, 760 / Math.max(roadNeeded(v, w, t, a), 1));
  let from = 0;
  return (
    <div ref={clock.box} className="space-y-4" data-testid="story" data-step={step + 1}>
      <p className="min-h-[7.5rem] max-w-4xl text-xl sm:min-h-[3.75rem]" aria-live="polite">{ended ? "Change the numbers. Every area, every piece of road and every term changes with them." : lesson.lines[step].say}</p>
      <Picture label={`Speed and time. ${NAMES.map((n, i) => `${n} ${num(parts[i])} metres`).join(", ")}`}>
        <path d={`M ${GX} 40 V ${GY} H ${GX + GW + 10}`} fill="none" stroke={MUTED} strokeWidth={2} />
        <T x={GX - 12} y={GY - v * high + 8} end>{v}</T><T x={GX - 12} y={GY + 6} end>0</T>
        <T x={GX + GW + 10} y={GY + 30} end fill={MUTED}>time</T><T x={GX + 14} y={32} fill={MUTED}>speed in m/s</T>
        <path d={`M ${px(0)} ${GY} V ${GY - v * high} H ${px(Math.min(s, ends[0]))} V ${GY} Z`} fill={BLUE} />
        {s > ends[0] && <path d={`M ${px(ends[0])} ${GY} V ${GY - v * high} H ${px(Math.min(s, ends[1]))} V ${GY} Z`} fill={GOLD} />}
        {s > ends[1] && (
          <>
            {step >= 3 && <rect x={px(ends[1])} y={GY - v * high} width={(v / a) * wide} height={v * high} fill="none" stroke={RED} strokeOpacity={0.7} strokeWidth={2} strokeDasharray="7 7" />}
            <path d={`M ${px(ends[1])} ${GY} V ${GY - v * high} L ${px(s)} ${GY - speed * high} V ${GY} Z`} fill={RED} />
          </>
        )}
        {step === 0 && !ended && <path d={`M ${GX} ${GY - v * high} H ${GX + 260 * go}`} stroke="rgb(var(--ink))" strokeWidth={4} />}
        {[0, 1, 2].map((i) => {
          const left = i ? ends[i - 1] : 0;
          const width = (ends[i] - left) * wide;
          return on(i + 1) && width > 70 && <text key={i} x={px(left) + width / (i === 2 ? 3 : 2)} y={GY - 22} textAnchor="middle" fill="#17170f" fontWeight={700}>{num(parts[i])} m</text>;
        })}
        {[["t_wait", 0], ["t_react", 1], ["v / a", 2]].map(([name, i]) => on(Number(i) + 1) && (ends[Number(i)] - (Number(i) ? ends[Number(i) - 1] : 0)) * wide > 60 && <T key={name} x={(px(Number(i) ? ends[Number(i) - 1] : 0) + px(ends[Number(i)])) / 2} y={GY + 30} mid fill={COLORS[Number(i)]}>{name}</T>)}
        <rect x={-600} y={394} width={2160} height={18} fill="#2b2b1f" />
        {parts.map((long, i) => {
          const [b, e] = [Math.min(from, now), Math.min(from + long, now)];
          from += long;
          return e - b > 0.01 && <rect key={i} x={X0 + b * scale} y={394} width={(e - b) * scale} height={18} fill={COLORS[i]} />;
        })}
        <Car x={X0 + now * scale} y={395} s={30} color="#b9c3a4" rolled={now} lit={s > ends[1]} dive={s > ends[1] && s < ends[2] ? 1.3 : 0} />
        <path d={`M ${X0} 388 v 30`} stroke={LINE} strokeWidth={2} />
      </Picture>
      <Strip
        equation={<><Piece on>D&nbsp;={!on(1) && <>&nbsp;?</>}</Piece><Piece on={on(1)} color={BLUE} strong={step === 1 && !ended}>v t<sub className="text-[0.5em]">wait</sub></Piece><Piece on={on(2)}>+</Piece><Piece on={on(2)} color={GOLD} strong={step === 2 && !ended}>v t<sub className="text-[0.5em]">react</sub></Piece><Piece on={on(3)}>+</Piece><Piece on={on(3)} color={RED} strong={step === 3 && !ended}><Over top={<>v<sup>2</sup></>} low="2a" /></Piece></>}
        numbers={ended || step === 4 ? <><span style={{ color: BLUE }}>{num(parts[0])}</span> + <span style={{ color: GOLD }}>{num(parts[1])}</span> + <span style={{ color: RED }}>{num(parts[2])}</span> = <strong>{num(roadNeeded(v, w, t, a))} m</strong></> : step === 1 ? <span style={{ color: BLUE }}>{v} m/s × {w} s = {num(parts[0])} m</span> : step === 2 ? <span style={{ color: GOLD }}>{v} m/s × {t} s = {num(parts[1])} m</span> : step === 3 ? <span style={{ color: RED }}>½ × {v} m/s × {num(v / a, 2)} s = {num(parts[2])} m</span> : `v = ${v} m/s`}
        python={ended ? lesson.lines[4].python : lesson.lines[step].python}
      />
      <StoryBar clock={clock} />
      {ended && <Sliders knobs={free} set={setFree} />}
    </div>
  );
};
