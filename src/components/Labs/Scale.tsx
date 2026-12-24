import React from "react";
import { niceStep } from "@/components/Learn/scenes/kit";
import { TASKS } from "@/labs/tasks";
import type { Look } from "@/labs/three/world";
import { show } from "@/learn/expr";

/** One short scale for results that have no place in the world: the value now, the goal, the guess and earlier tries. */
const Scale: React.FC<{ look: Look; time: number; unit: string; name: string }> = ({ look, time, unit, name }) => {
  const { run, goal, guess, before, within, open } = look;
  const now = TASKS[run.id].gauge!(run, time);
  const known = [goal ?? 0, guess ?? 0, now, ...before.map((r) => r.result), ...(open ? [run.result] : [])];
  const [least, most] = [Math.min(0, ...known), Math.max(0, ...known)];
  const step = niceStep((most - least) * 1.1 || 1, 4);
  const [low, high] = [Math.floor((least * 1.05) / step) * step, Math.ceil((most * 1.05) / step) * step || step];
  const at = (x: number) => `${((x - low) / (high - low)) * 100}%`;
  return (
    <div className="w-full font-mono text-xs sm:w-56" role="img" aria-label={`${name} now ${show(Number(now.toPrecision(3)))} ${unit}`}>
      <div className="relative h-4 rounded-sm bg-ink/15">
        {goal !== null && <span className="absolute -bottom-1 -top-1 bg-danger/90" style={{ left: at(goal - within), width: `max(3px, ${(2 * within * 100) / (high - low)}%)` }} />}
        <span className="absolute inset-y-1 bg-accent" style={{ left: at(Math.min(0, now)), width: `${(Math.abs(now) / (high - low)) * 100}%` }} />
        {before.map((r, i) => <span key={i} className="absolute inset-y-0 w-px bg-ink" style={{ left: at(r.result), opacity: 0.8 - i * 0.25 }} />)}
        {guess !== null && <span className="absolute -top-2 h-0 w-0 -translate-x-1/2 border-x-[6px] border-t-[9px] border-x-transparent border-t-link" style={{ left: at(guess) }} />}
      </div>
      <div className="mt-1 flex justify-between text-muted">
        <span>{show(Number(low.toPrecision(3)))}</span>
        <span>{show(Number(high.toPrecision(3)))} {unit}</span>
      </div>
    </div>
  );
};
export default Scale;
