import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";

/** One colour for one meaning, in the picture, the equation, the numbers and the Python. Words always say it too. */
export const INK = "rgb(var(--ink))";
export const MUTED = "rgb(var(--muted))";
export const LINE = "rgb(var(--line))";
export const GOLD = "#f2c84b";
export const BLUE = "#9cc9e4";
export const RED = "#ef8468";
export const GREEN = "#a9c96e";
export const DIM = "#4b4a35";
export const W = 960;
export const H = 440;

export const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** Starts and ends softly. */
export const ease = (x: number) => ((x) => x * x * (3 - 2 * x))(clamp(x));
/** The part of a moment between two fractions of it, softly. */
export const part = (p: number, from: number, to: number) => ease((p - from) / (to - from));
export const num = (x: number, digits = 1) => Number(x.toFixed(digits)).toLocaleString("en-US");

/** Calls `tick` with the seconds since the last frame, only while `on`, on the screen and in a visible tab. */
export function useFrames(on: boolean, tick: (dt: number) => void) {
  const box = useRef<HTMLDivElement>(null);
  const last = useRef(tick);
  last.current = tick;
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    if (!box.current) return;
    const watch = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!on || !seen) return;
    let id = 0;
    let before = performance.now();
    const step = (now: number) => {
      last.current(clamp((now - before) / 1000, 0, 0.05));
      before = now;
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [on, seen]);
  return box;
}

/** A clip of some seconds. With less motion wanted, it jumps to its end. */
export function useClip(length: number, auto = false) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const box = useFrames(playing, (dt) => {
    const next = Math.min(length, t + dt);
    setT(next);
    if (next >= length) setPlaying(false);
  });
  const play = useCallback(() => {
    if (calm()) return setT(Infinity);
    setT(0);
    setPlaying(true);
  }, []);
  useEffect(() => {
    if (auto) play();
  }, [auto, play]);
  return { t: Math.min(t, length), done: t >= length, playing, play, box, reset: () => (setPlaying(false), setT(0)), end: () => (setPlaying(false), setT(Infinity)) };
}

export type StoryClock = ReturnType<typeof useStory>;
/** The moments of a story, one after another. */
export function useStory(lengths: number[]) {
  const total = lengths.reduce((a, b) => a + b, 0);
  const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0));
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const box = useFrames(playing, (dt) => {
    const next = Math.min(total, time + dt * (slow ? 0.5 : 1));
    setTime(next);
    if (next >= total) setPlaying(false);
  });
  const step = Math.max(0, starts.filter((s) => time >= s - 1e-6).length - 1);
  const ended = time >= total;
  const seek = (to: number) => (setPlaying(false), setTime(clamp(to, 0, total)));
  return {
    time, total, step, p: clamp((time - starts[step]) / lengths[step]), playing, slow, ended, box, starts,
    setSlow, seek,
    toggle: () => {
      if (playing) return setPlaying(false);
      if (ended) setTime(0);
      setPlaying(true);
      // The sentence, the picture and the controls belong together, so all of them come onto the screen.
      const at = box.current?.getBoundingClientRect();
      if (at && (at.top < 0 || at.bottom > window.innerHeight)) box.current?.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
    },
    restart: () => (setTime(0), setPlaying(!calm())),
    /** The still picture at the end of the next moment. */
    next: () => seek(time < starts[step] + lengths[step] - 0.02 ? starts[step] + lengths[step] - 0.01 : step + 1 < lengths.length ? starts[step + 1] + lengths[step + 1] - (step + 2 < lengths.length ? 0.01 : 0) : total),
    skip: () => seek(total),
  };
}

const small = "min-h-[44px] rounded px-3 text-lg text-link underline underline-offset-4 hover:bg-elevated";
export const StoryBar: React.FC<{ clock: StoryClock; names?: string }> = ({ clock, names = "Moment" }) => (
  <div className="space-y-1">
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <button type="button" className={`${primaryAction} min-w-[8rem]`} onClick={clock.toggle} data-testid="story-play">{clock.playing ? "Pause" : clock.ended ? "Play again" : clock.time > 0 ? "Go on" : "Play"}</button>
      <button type="button" className={secondaryAction} onClick={clock.next} disabled={clock.ended} data-testid="story-next">Next moment</button>
      <button type="button" className={small} onClick={clock.restart}>Restart</button>
      <button type="button" className={small} aria-pressed={clock.slow} onClick={() => clock.setSlow(!clock.slow)}>{clock.slow ? "Normal speed" : "Half speed"}</button>
      {!clock.ended && <button type="button" className={small} onClick={clock.skip} data-testid="story-skip">Skip</button>}
    </div>
    <label className="flex items-center gap-3 text-muted">
      <span className="shrink-0 tabular-nums">{names} {clock.step + 1} of {clock.starts.length}</span>
      <input type="range" min={0} max={clock.total} step={0.05} value={clock.time} onChange={(e) => clock.seek(Number(e.target.value))} aria-label="Place in the story" className="h-11 w-full cursor-pointer accent-[#d8b04a]" data-testid="story-scrub" />
    </label>
  </div>
);

export const Slider: React.FC<{ name: string; unit: string; min: number; max: number; step: number; value: number; color?: string; onChange: (x: number) => void; id: string; show?: string }> = ({ name, unit, min, max, step, value, color, onChange, id, show }) => (
  <label className="block min-w-[12rem] flex-1 text-lg">
    <span className="flex justify-between gap-3"><span>{name}</span><strong className="whitespace-nowrap tabular-nums" style={color ? { color } : undefined}>{show ?? `${num(value, 2)} ${unit}`}</strong></span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-valuetext={show ?? `${value} ${unit}`} className="h-11 w-full cursor-pointer accent-[#d8b04a]" data-testid={`knob-${id}`} />
  </label>
);

export const Picture: React.FC<{ label: string; h?: number; children: React.ReactNode }> = ({ label, h = H, children }) => (
  <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={label} className="night block max-h-[max(16rem,calc(100vh-20.5rem))] w-full select-none rounded-lg bg-[#17170f] font-sans text-[21px] max-sm:-mx-5 max-sm:w-[calc(100%+2.5rem)] max-sm:max-w-none max-sm:rounded-none max-sm:text-[36px]">{children}</svg>
);
export const T: React.FC<{ x: number; y: number; fill?: string; mid?: boolean; end?: boolean; big?: boolean; opacity?: number; children: React.ReactNode }> = ({ x, y, fill = INK, mid, end, big, opacity, children }) => (
  <text x={x} y={y} fill={fill} opacity={opacity} textAnchor={mid ? "middle" : end ? "end" : "start"} className={big ? "text-[30px] font-semibold max-sm:text-[46px]" : undefined}>{children}</text>
);

/** One piece of an equation. It arrives when its part of the picture is there. */
export const Piece: React.FC<{ on: boolean; color?: string; strong?: boolean; children: React.ReactNode }> = ({ on, color, strong, children }) => (
  <span aria-hidden={!on} style={{ color }} className={`inline-flex items-center rounded px-1 transition-all duration-500 motion-reduce:transition-none ${on ? "opacity-100" : "translate-y-1 opacity-0"} ${strong ? "bg-white/10" : ""}`}>{children}</span>
);
export const Over: React.FC<{ top: React.ReactNode; low: React.ReactNode }> = ({ top, low }) => (
  <span className="inline-flex flex-col items-center px-1 text-[0.8em] leading-tight"><span className="border-b-2 border-current px-1">{top}</span><span className="sr-only"> divided by </span><span>{low}</span></span>
);
/** The equation, the numbers and the Python line of this moment, always in the same place. */
export const Strip: React.FC<{ equation: React.ReactNode; numbers: React.ReactNode; python?: React.ReactNode }> = ({ equation, numbers, python }) => (
  <div className="grid gap-x-8 gap-y-2 rounded-lg bg-surface/85 px-5 py-4 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center" data-testid="strip">
    <div className="flex min-h-[4rem] flex-wrap items-center font-serif text-3xl italic">{equation}</div>
    <div className="min-w-0 space-y-1 lg:border-l lg:border-line lg:pl-8">
      <p className="min-h-[1.75rem] text-xl tabular-nums" data-testid="strip-numbers">{numbers}</p>
      <p className="min-h-[1.75rem] break-words font-mono text-lg text-muted" data-testid="strip-python"><span className="sr-only">Python: </span>{python}</p>
    </div>
  </div>
);

/** A small family car from the side, drawn for PhyCode. The nose is at x, the tyres stand on y. `s` is pixels for one metre; the car is 4.2 m long. */
export const Car: React.FC<{ x: number; y: number; s: number; color: string; rolled?: number; lit?: boolean; dive?: number }> = ({ x, y, s, color, rolled = 0, lit, dive = 0 }) => {
  const id = useId().replace(/:/g, "");
  const turn = (rolled / 0.31) * (180 / Math.PI);
  const wheel = (cx: number) => (
    <g transform={`translate(${cx} -31)`}>
      <circle r={31} fill="#14140f" stroke="#2c2c25" strokeWidth={3} />
      <circle r={21} fill="#c9ccc6" stroke="#55574f" strokeWidth={2} />
      <g transform={`rotate(${turn % 360})`}>{[0, 72, 144, 216, 288].map((a) => <path key={a} d="M -3.5 -4 L -5.5 -20 H 5.5 L 3.5 -4 Z" fill="#5d6059" transform={`rotate(${a + 36})`} />)}</g>
      <circle r={5} fill="#e8eae4" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s / 100})`}>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.45" /><stop offset="0.35" stopColor="#fff" stopOpacity="0.05" /><stop offset="1" stopColor="#000" stopOpacity="0.45" /></linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#dfeef2" /><stop offset="0.5" stopColor="#6f8791" /><stop offset="1" stopColor="#33424a" /></linearGradient>
      </defs>
      <ellipse cx={-210} cy={1} rx={222} ry={9} fill="#000" opacity={0.45} />
      <g transform={`rotate(${dive} -75 -31)`}>
        <path d="M -395 -60 H -28 V -20 H -395 Z" fill="#0c0c08" />
        {[["b", color], ["s", `url(#${id}b)`]].map(([k, fill]) => (
          <path key={k} fill={fill} d="M -417 -30 C -424 -50 -422 -80 -412 -90 C -396 -98 -360 -100 -338 -108 C -306 -132 -280 -146 -236 -148 L -200 -148 C -166 -147 -146 -130 -116 -106 C -84 -101 -40 -95 -18 -82 C -4 -73 1 -56 -1 -40 L -4 -26 Q -6 -20 -16 -20 L -36 -20 C -34 -84 -116 -84 -114 -20 L -306 -20 C -304 -84 -386 -84 -384 -20 L -406 -20 Q -415 -20 -417 -30 Z" />
        ))}
        <path d="M -322 -107 C -298 -127 -278 -137 -240 -139 L -236 -105 Z" fill={`url(#${id}g)`} />
        <path d="M -228 -139 L -200 -139 C -176 -138 -156 -124 -132 -104 L -224 -104 Z" fill={`url(#${id}g)`} />
        <circle cx={-203} cy={-120} r={9} fill="#2a2a22" /><path d="M -218 -104 Q -203 -118 -188 -104 Z" fill="#2a2a22" />
        <path d="M -232 -140 L -229 -100 L -232 -26 M -131 -102 C -122 -84 -124 -66 -122 -58 M -322 -104 C -314 -88 -312 -74 -302 -62" fill="none" stroke="#000" strokeOpacity={0.4} strokeWidth={2.5} />
        <path d="M -222 -90 h 18 M -306 -90 h 18" stroke="#000" strokeOpacity={0.5} strokeWidth={5} strokeLinecap="round" />
        <path d="M -400 -34 H -388 M -302 -30 H -118" stroke="#000" strokeOpacity={0.35} strokeWidth={5} />
        <path d="M -34 -84 C -18 -78 -8 -70 -5 -62 L -26 -66 Z" fill="#fff6d6" />
        <path d="M -418 -78 h 12 v 18 h -14 Z" fill={lit ? "#ff4b2b" : "#8e2f20"} />
        {lit && <ellipse cx={-424} cy={-69} rx={26} ry={16} fill="#ff4b2b" opacity={0.35} />}
      </g>
      {wheel(-345)}{wheel(-75)}
    </g>
  );
};
