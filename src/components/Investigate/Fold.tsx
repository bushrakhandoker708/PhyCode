import React, { useEffect, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";

/**
 * The braking triangle and the rectangle of the same area. The upper half turns around the middle of the slope,
 * as one stiff piece, so nothing is added and nothing gets lost.
 */
const Fold: React.FC<{ v: number; takes: number; ticks: number[]; area: string; say: string; label: string; onFold?: () => void; children: React.ReactNode }> = ({ v: top, takes, ticks, area, say, label, onFold, children }) => {
  const [turn, setTurn] = useState(0);
  const frame = useRef(0);
  const goal = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const go = () => {
    cancelAnimationFrame(frame.current);
    goal.current = goal.current ? 0 : 1;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setTurn(goal.current), void (goal.current && onFold?.());
    const [from, to, start] = [turn, goal.current, performance.now()];
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - start) / 1100));
      setTurn(from + (to - from) * k * k * (3 - 2 * k));
      if (k < 1) frame.current = requestAnimationFrame(step);
      else if (to) onFold?.();
    };
    frame.current = requestAnimationFrame(step);
  };
  const [L, T, W, HH] = [48, 26, 360, 160];
  const x = (t: number) => L + (t / takes) * W;
  const y = (v: number) => T + (1 - v / top) * HH;
  const folded = turn > 0.999;
  return (
    <section className="space-y-3" aria-label={label} data-testid="fold" data-folded={folded}>
      {children}
      <svg viewBox="0 0 430 226" className="w-full max-w-[34rem]" role="img" aria-label={folded ? `A rectangle: ${takes} seconds times ${top / 2} metres per second is ${area}` : `A triangle: the speed falls from ${top} metres per second to zero in ${takes} seconds`}>
        <path d={`M${x(0)} ${y(0)}V${y(top / 2)}H${x(takes / 2)}L${x(takes)} ${y(0)}Z`} fill="#ef8468" fillOpacity="0.55" stroke="#ef8468" strokeWidth="2" />
        <g transform={`rotate(${-180 * turn} ${x(takes / 2)} ${y(top / 2)})`} onClick={go} className="cursor-pointer"><path d={`M${x(0)} ${y(top)}V${y(top / 2)}H${x(takes / 2)}Z`} fill="#ef8468" fillOpacity="0.85" stroke="#fff" strokeOpacity="0.7" strokeWidth="2" /></g>
        <path d={`M${x(0)} ${T - 8}V${y(0)}H${L + W + 14}`} fill="none" stroke="#ADA783" strokeWidth="2" />
        {[top, top / 2].map((v) => <text key={v} x={L - 8} y={y(v) + 6} textAnchor="end" fontSize="17" fill="#ede6cf">{v}</text>)}
        <text x={L} y="13" textAnchor="middle" fontSize="16" fill="#ADA783">m/s</text>
        {ticks.map((t) => <text key={t} x={x(t)} y={y(0) + 22} textAnchor="middle" fontSize="17" fill="#ADA783">{t}</text>)}
        <text x={x(takes)} y={y(0) + 22} textAnchor="middle" fontSize="17" fill="#ede6cf">{takes} s</text>
        {folded && <text x={x(takes / 2)} y={y(top / 4) + 8} textAnchor="middle" fontSize="24" fontWeight="700" fill="#fff">{area}</text>}
      </svg>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><button type="button" className={turn ? secondaryAction : primaryAction} onClick={go} data-testid="fold-go">{folded ? "Unfold it" : "Fold the graph"}</button>
        {folded && <p className="text-lg" role="status">{say} <strong className="text-link">{area}</strong>.</p>}</div>
    </section>
  );
};
export default Fold;
