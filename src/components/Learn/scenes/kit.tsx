import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Equation } from "@/learn/equations";
import type { Env } from "@/learn/expr";

/** Shared parts of the moving drawings. Gold is speed and the law, coral acceleration and gravity, green the object, pale gold a force. Speed and acceleration start at the centre of mass. */
export const GOLD = "rgb(var(--link))";
export const GREEN = "rgb(var(--accent))";
export const CORAL = "#F4A684";
export const FORCE = "#F6E6A2";
export const INK = "rgb(var(--ink))";
export const MUTED = "rgb(var(--muted))";
export const W = 960;
export const H = 460;

export interface SceneProps {
  equation: Equation;
  values: Env;
  result: number;
  /** Missing where the drawing only shows something, as in Phi's panel. */
  set?: (id: string, value: number) => void;
}

export const Arrow: React.FC<{ x: number; y: number; dx: number; dy: number; color: string; label?: string; width?: number; dashed?: boolean; /** A dot at the point where it starts. */ dot?: boolean; /** The letter above the head, for an arrow on one line with another. */ above?: boolean }> = ({ x, y, dx, dy, color, label, width = 5, dashed, dot, above }) => {
  const size = Math.hypot(dx, dy);
  if (size < 3) return null;
  // A short arrow gets thinner as a whole. It is never made longer than its number.
  width = Math.min(width, size / 5);
  const [ux, uy] = [dx / size, dy / size];
  const [tx, ty] = [x + dx, y + dy];
  const head = Math.min(8 + width * 1.6, size * 0.6);
  return (
    <g stroke={color} fill={color} strokeWidth={width} strokeLinecap="round">
      {dot && <circle cx={x} cy={y} r={width + 1} stroke="#14140c" strokeWidth={2} />}
      <line x1={x} y1={y} x2={tx - ux * head * 0.8} y2={ty - uy * head * 0.8} strokeDasharray={dashed ? "2 10" : undefined} />
      <path d={`M${tx} ${ty}l${-ux * head - uy * head * 0.5} ${-uy * head + ux * head * 0.5}l${uy * head} ${-ux * head}z`} stroke="none" />
      {label && (
        <text x={above ? tx - ux * 8 : tx + ux * 14 + (Math.abs(ux) < 0.4 ? 14 : 0)} y={above ? ty - 15 : ty + uy * 16 + 7} textAnchor={above ? "middle" : ux < -0.4 ? "end" : "start"} stroke="none" className="font-semibold">
          {label}
        </text>
      )}
    </g>
  );
};

/** The part of a drawing that stands for one symbol of the equation, or for several. `Ring` finds it by this name. */
export const Of: React.FC<{ is: string; children: React.ReactNode }> = ({ is, children }) => <g data-var={is}>{children}</g>;

/** Marks the part of the drawing that belongs to the selected symbol. Measured after every change, so it follows a moving object. */
export const Ring: React.FC<{ is: string | null }> = ({ is }) => {
  const mark = useRef<SVGGElement>(null);
  const [box, setBox] = useState("");
  useLayoutEffect(() => {
    const parts = is ? Array.from(mark.current?.ownerSVGElement?.querySelectorAll<SVGGElement>(`[data-var~="${is}"]`) ?? []).map((part) => part.getBBox()) : [];
    const seen = parts.filter((b) => b.width + b.height > 0);
    if (!seen.length) return setBox("");
    const [x0, y0] = [Math.max(6, Math.min(...seen.map((b) => b.x)) - 12), Math.max(6, Math.min(...seen.map((b) => b.y)) - 12)];
    const [x1, y1] = [Math.min(W - 6, Math.max(...seen.map((b) => b.x + b.width)) + 12), Math.min(H - 6, Math.max(...seen.map((b) => b.y + b.height)) + 12)];
    setBox([x0, y0, x1 - x0, y1 - y0].map((n) => n.toFixed(0)).join(" "));
  });
  const [x, y, w, h] = box.split(" ").map(Number);
  return (
    <g ref={mark} pointerEvents="none" data-testid={box ? "ring" : undefined}>
      {box && <rect x={x} y={y} width={w} height={h} rx="14" fill={GOLD} fillOpacity="0.1" stroke={GOLD} strokeWidth="5" />}
    </g>
  );
};

/** Puts a dragged number on the steps of its slider. */
export const snap = ({ vars }: Equation, id: string, value: number) => {
  const { min, max, step } = vars.find((v) => v.id === id)!;
  return Number(Math.min(max, Math.max(min, min + Math.round((value - min) / step) * step)).toPrecision(8));
};

/** Follows the finger or the mouse in the units of the drawing. The sliders beside the drawing do the same for the keyboard. */
export function useDrag(move: ((x: number, y: number) => void) | undefined) {
  const last = useRef(move);
  last.current = move;
  const onPointerDown = useCallback((event: React.PointerEvent<SVGElement>) => {
    const svg = event.currentTarget.ownerSVGElement;
    if (!svg || !last.current) return;
    event.preventDefault();
    const at = (e: { clientX: number; clientY: number }) => {
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
      last.current?.(point.x, point.y);
    };
    const follow = (e: PointerEvent) => at(e);
    const end = () => {
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    at(event);
    window.addEventListener("pointermove", follow);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }, []);
  return move ? { onPointerDown, style: { cursor: "grab", touchAction: "none" as const } } : {};
}

/** The moment that is shown, in seconds of the story. It only runs after a press. */
export function useClock(length: number, key: string, start = length) {
  const [time, setTime] = useState(start);
  const [playing, setPlaying] = useState(false);
  const frame = useRef(0);
  useEffect(() => {
    cancelAnimationFrame(frame.current);
    setPlaying(false);
    setTime(start);
    return () => cancelAnimationFrame(frame.current);
  }, [key, start]);
  const stop = () => {
    cancelAnimationFrame(frame.current);
    setPlaying(false);
  };
  const play = () => {
    if (playing) return stop();
    const from = time >= length ? 0 : time;
    // Long stories run faster, short ones slower, so that every motion can be seen.
    const speed = length / Math.min(6, Math.max(2.5, length));
    const began = performance.now();
    setPlaying(true);
    const step = (now: number) => {
      const next = Math.min(length, from + ((now - began) / 1000) * speed);
      setTime(next);
      if (next < length) frame.current = requestAnimationFrame(step);
      else setPlaying(false);
    };
    frame.current = requestAnimationFrame(step);
  };
  return { time: Math.min(time, length), playing, play, scrub: (value: number) => (stop(), setTime(value)) };
}

export const Player: React.FC<{ clock: ReturnType<typeof useClock>; length: number; name?: string }> = ({ clock, length, name = "Time" }) => (
  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
    <button type="button" onClick={clock.play} disabled={length <= 0} className="min-h-[48px] rounded bg-action px-5 font-semibold text-onAction hover:bg-actionHover disabled:opacity-50">
      {clock.playing ? "Pause" : clock.time >= length || clock.time === 0 ? "Play the motion" : "Go on"}
    </button>
    <label className="flex min-w-[12rem] flex-1 items-center gap-3">
      <span className="text-muted">{name}</span>
      <input type="range" min={0} max={length || 1} step={(length || 1) / 200} value={clock.time} onChange={(event) => clock.scrub(Number(event.target.value))} className="h-11 w-full cursor-pointer accent-link" />
      <span className="w-20 text-right font-mono">{clock.time.toFixed(2)} s</span>
    </label>
  </div>
);

/** A small line of measurements under a drawing. */
export const Readout: React.FC<{ items: [string, string, string?][] }> = ({ items }) => (
  <dl className="flex flex-wrap gap-x-8 gap-y-2" data-testid="readout">
    {items.map(([name, value, color]) => (
      <div key={name}>
        <dt className="text-sm text-muted">{name}</dt>
        <dd className="font-mono text-lg" style={color ? { color } : undefined}>{value}</dd>
      </div>
    ))}
  </dl>
);

/** A grid of steps that are easy to read: 1, 2 or 5 times a power of ten. */
export const niceStep = (span: number, parts = 6) => {
  const rough = span / parts;
  const ten = 10 ** Math.floor(Math.log10(rough));
  return ([1, 2, 5, 10].find((n) => n * ten >= rough) ?? 10) * ten;
};
