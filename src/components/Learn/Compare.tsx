import React, { useMemo } from "react";
import { CONSTANTS, starts, valueOf, type Equation } from "@/learn/equations";
import { evaluate, show, type Node } from "@/learn/expr";
import { circleReference, orbit } from "../../../lab/physics.js";
import { PANEL } from "./LearnFrame";

const W = 560;
const H = 260;

/** What the mistake does to the physics: both curves, and for gravity both orbits, from the lab's own engine. */
const Compare: React.FC<{ equation: Equation; wrong: Node }> = ({ equation, wrong }) => {
  const view = useMemo(() => {
    // The input where the two differ most clearly: the first one that changes the gap.
    const mine = (env: Record<string, number>) => {
      try {
        const y = evaluate(wrong, { ...CONSTANTS, ...env });
        return Number.isFinite(y) ? y : null;
      } catch {
        return null;
      }
    };
    const base = starts(equation);
    const variable = equation.vars[equation.vars.length > 1 && equation.id !== "projectile" ? equation.vars.length - 1 : equation.id === "projectile" ? 1 : 0];
    const xs = Array.from({ length: 101 }, (_, i) => variable.min + ((variable.max - variable.min) * i) / 100);
    const law = xs.map((x) => valueOf(equation, { ...base, [variable.id]: x }));
    const yours = xs.map((x) => mine({ ...base, [variable.id]: x }));
    const all = [...law, ...yours.filter((y): y is number => y !== null), 0];
    let orbits = null;
    if (equation.id === "gravity") {
      try {
        orbits = { yours: orbit((r: number) => mine({ r }) ?? NaN, 2), law: circleReference(2) };
      } catch {} // A value that is not finite gives no orbit. The curves are still drawn.
    }
    return { variable, xs, law, yours, low: Math.min(...all), high: Math.max(...all), orbits };
  }, [equation, wrong]);

  const { variable, xs, law, yours, low, high, orbits } = view;
  const px = (x: number) => 64 + ((x - variable.min) / (variable.max - variable.min)) * (W - 84);
  const py = (y: number) => H - 44 - ((y - low) / (high - low || 1)) * (H - 66);
  const line = (ys: (number | null)[]) => ys.map((y, i) => (y === null ? "" : `${i && ys[i - 1] !== null ? "L" : "M"}${px(xs[i]).toFixed(1)} ${py(y).toFixed(1)}`)).join("");
  const track = (path: number[][]) => path.map(([x, y], i) => `${i ? "L" : "M"}${(130 + x * 42).toFixed(1)} ${(130 - y * 42).toFixed(1)}`).join("");

  return (
    <section className={PANEL} data-testid="compare">
      <h3 className="text-2xl">What the mistake does to the physics</h3>
      <p className="mt-2 flex flex-wrap gap-x-6 text-sm">
        <span className="text-danger">- - - your code</span>
        <span className="text-success">—— the equation</span>
      </p>
      <div className={`mt-4 grid gap-6 ${orbits ? "lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" : ""}`}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${equation.result} against ${variable.name.toLowerCase()}, from your code and from the equation.`} className="w-full font-sans text-[14px] max-sm:text-[24px]">
          <line x1="64" x2={W - 20} y1={py(0)} y2={py(0)} stroke="rgb(var(--line))" />
          <line x1="64" x2="64" y1="16" y2={H - 44} stroke="rgb(var(--line))" />
          <text x="56" y={py(high) + 5} textAnchor="end" fill="rgb(var(--muted))">{show(Number(high.toPrecision(2)))}</text>
          <text x="56" y={py(low) + 5} textAnchor="end" fill="rgb(var(--muted))">{show(Number(low.toPrecision(2)))}</text>
          <text x="64" y={H - 22} fill="rgb(var(--muted))">{show(variable.min)}</text>
          <text x={W - 20} y={H - 22} textAnchor="end" fill="rgb(var(--muted))">{show(variable.max)}</text>
          <text x={W / 2} y={H - 8} textAnchor="middle" fill="rgb(var(--ink))">{variable.name}</text>
          <path d={line(law)} fill="none" stroke="rgb(var(--success))" strokeWidth="2.5" />
          <path d={line(yours)} fill="none" stroke="rgb(var(--danger))" strokeWidth="2.5" strokeDasharray="7 5" />
        </svg>
        {orbits && (
          <figure>
            <svg viewBox="0 0 260 260" role="img" aria-label="Two orbits from the same start. With the equation the probe stays on a circle. With your code it does not." className="mx-auto w-full max-w-[300px]">
              <circle cx="130" cy="130" r="13" fill="#A96719" />
              <path d={track(orbits.law.path)} fill="none" stroke="rgb(var(--success))" strokeWidth="2.5" />
              <path d={track(orbits.yours.path)} fill="none" stroke="rgb(var(--danger))" strokeWidth="2.5" strokeDasharray="7 5" />
            </svg>
            <figcaption className="text-sm text-muted">
              An orbit from r = 2, with each version of gravity. {orbits.yours.end === "Surface reached" ? "With your code the probe hits the planet." : orbits.yours.end === "Outside tracking range" ? "With your code the probe flies away." : ""}
            </figcaption>
          </figure>
        )}
      </div>
    </section>
  );
};

export default Compare;
