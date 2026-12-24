import React, { useEffect, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";

export const GOLD = "#f2c84b";
export const BLUE = "#9cc9e4";
export const RED = "#d9684a";
export const GREEN = "#9dbb63";
export const LINE = "rgb(var(--line))";
export interface ExplainerProps {
  onDone?: () => void;
}

/** A few small steps: one or two sentences, and one thing to move. Every step can be passed without touching it. */
const Frame: React.FC<ExplainerProps & { id: string; steps: { say: React.ReactNode; view: React.ReactNode }[] }> = ({ id, steps, onDone }) => {
  const [at, setAt] = useState(0);
  const words = useRef<HTMLParagraphElement>(null);
  const go = (to: number) => {
    setAt(to);
    requestAnimationFrame(() => words.current?.focus({ preventScroll: true }));
  };
  const last = at === steps.length - 1;
  return (
    <div className="space-y-4" data-testid={`explainer-${id}`} data-step={at + 1}>
      <p ref={words} tabIndex={-1} className="min-h-[3.5rem] max-w-2xl text-xl outline-none">{steps[at].say}</p>
      <div key={at} className="max-w-2xl rounded-lg bg-paper/80 p-3 sm:p-4">{steps[at].view}</div>
      <div className="flex max-w-2xl flex-wrap items-center gap-3">
        {at > 0 && <button type="button" className={secondaryAction} onClick={() => go(at - 1)} data-testid="explainer-back">Back</button>}
        {!last && <button type="button" className={primaryAction} onClick={() => go(at + 1)} data-testid="explainer-next">Next</button>}
        {last && onDone && <button type="button" className={primaryAction} onClick={onDone} data-testid="explainer-done">Got it</button>}
        <span className="text-base text-muted">{at + 1} of {steps.length}</span>
      </div>
    </div>
  );
};
export default Frame;

/** A slider with a big handle, its name and its value. */
export const Slide: React.FC<{ label: string; value: number; show: string; min: number; max: number; step?: number; onChange: (x: number) => void; id: string }> = ({ label, value, show, min, max, step = 1, onChange, id }) => (
  <label className="mt-3 block text-lg">
    <span className="flex justify-between"><span>{label}</span><strong className="tabular-nums">{show}</strong></span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-valuetext={show} className="h-11 w-full cursor-pointer accent-[#d8b04a]" data-testid={`explain-${id}`} />
  </label>
);
/** Two to four answers to try. A wrong one can be followed by another. */
export const Guess: React.FC<{ options: string[]; right: number; yes: string; no: string; onRight?: () => void }> = ({ options, right, yes, no, onRight }) => {
  const [mine, setMine] = useState<number | null>(null);
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {options.map((o, i) => (
          <button key={o} type="button" aria-pressed={mine === i} disabled={mine === right} onClick={() => (setMine(i), i === right && onRight?.())} data-testid={`explain-guess-${i}`} className={`min-h-[52px] rounded border-2 px-5 text-lg ${mine === i ? (i === right ? "border-success bg-success/15" : "border-action") : "border-line enabled:hover:border-action"}`}>
            {o}
          </button>
        ))}
      </div>
      {mine !== null && <p className="mt-3 text-lg" role="status">{mine === right ? yes : no}</p>}
    </div>
  );
};

/** Text in a drawing that stays readable when the drawing shrinks to a phone. */
export const Text: React.FC<{ x: number; y: number; anchor?: "start" | "middle" | "end"; color?: string; children: React.ReactNode }> = ({ x, y, anchor = "start", color = "rgb(var(--ink))", children }) => (
  <text x={x} y={y} textAnchor={anchor} fill={color} className="text-[17px] max-sm:text-[27px]">{children}</text>
);

/** Follows a number softly. With less motion wanted, it jumps. */
export function useSoft(target: number, speed = 9) {
  const [x, setX] = useState(target);
  const now = useRef(target);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      now.current = target;
      return setX(target);
    }
    let id = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
      last = t;
      const left = target - now.current;
      now.current = Math.abs(left) < 0.002 ? target : now.current + left * (1 - Math.exp(-speed * dt));
      setX(now.current);
      if (now.current !== target) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [target, speed]);
  return x;
}
/** Seconds since `play` was called, up to `length`. Starts at the end, so a still picture shows the result. */
export function useClip(length: number) {
  const [t, setT] = useState(length);
  const [run, setRun] = useState(0);
  const size = useRef(length);
  size.current = length;
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setT(Infinity);
    let id = 0;
    const from = performance.now();
    const tick = (now: number) => {
      const s = Math.max(0, now - from) / 1000;
      setT(s >= size.current ? Infinity : s);
      if (s < size.current) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [run]);
  return { t: Math.min(t, length), playing: t < length, play: () => setRun((n) => n + 1), end: () => (setRun(0), setT(Infinity)) };
}
