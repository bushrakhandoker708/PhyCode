import React, { useCallback, useEffect, useRef, useState } from "react";
import type { Equation } from "@/learn/equations";
import type { Env } from "@/learn/expr";

/** Shared parts of the moving drawings. Gold is the law, green the object, coral motion, pale gold a force. */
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

export const Arrow: React.FC<{ x: number; y: number; dx: number; dy: number; color: string; label?: string; width?: number; dashed?: boolean }> = ({ x, y, dx, dy, color, label, width = 5, dashed }) => {
  const size = Math.hypot(dx, dy);
  if (size < 3) return null;
  const [ux, uy] = [dx / size, dy / size];
  const [tx, ty] = [x + dx, y + dy];
  const head = Math.min(18, size * 0.6);
  return (
    <g stroke={color} fill={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x} y1={y} x2={tx - ux * head * 0.8} y2={ty - uy * head * 0.8} strokeDasharray={dashed ? "2 10" : undefined} />
      <path d={`M${tx} ${ty}l${-ux * head - uy * head * 0.5} ${-uy * head + ux * head * 0.5}l${uy * head} ${-ux * head}z`} stroke="none" />
      {label && (
        <text x={tx + ux * 14 + (Math.abs(ux) < 0.4 ? 14 : 0)} y={ty + uy * 16 + 7} textAnchor={ux < -0.4 ? "end" : "start"} stroke="none" className="font-semibold">
          {label}
        </text>
      )}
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
