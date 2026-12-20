import React, { useEffect, useState } from "react";
import { valueOf, type Equation, type Variable } from "@/learn/equations";
import { show, type Env } from "@/learn/expr";
import { CORAL, snap, useDrag } from "./scenes/kit";

const W = 640;
const H = 400;
const BOX = { left: 92, right: 22, top: 24, bottom: 66 };
const short = (x: number) => show(Number(x.toPrecision(3)));

/**
 * The result against one input, while the others keep their values. Point A is where the sliders are now, and it can be dragged.
 * Point B is for measuring: the two give the change, the ratio and the steepness between them.
 */
const Graph: React.FC<{ equation: Equation; variable: Variable; values: Env; onChange?: (values: Env) => void }> = ({ equation, variable, values, onChange }) => {
  const { id, symbol, unit, min, max, step } = variable;
  const [second, setSecond] = useState<number | null>(null);
  useEffect(() => setSecond(null), [equation, id]);
  const at = (x: number) => valueOf(equation, { ...values, [id]: x });
  const line = Array.from({ length: 161 }, (_, i) => min + ((max - min) * i) / 160).map((x) => [x, at(x)]);
  const ys = line.map(([, y]) => y);
  const low = Math.min(0, ...ys);
  const high = Math.max(0, ...ys) || 1;
  const px = (x: number) => BOX.left + ((x - min) / (max - min)) * (W - BOX.left - BOX.right);
  const py = (y: number) => H - BOX.bottom - ((y - low) / (high - low)) * (H - BOX.top - BOX.bottom);
  const back = (x: number) => snap(equation, id, min + ((x - BOX.left) / (W - BOX.left - BOX.right)) * (max - min));
  const dragA = useDrag(onChange && ((x) => back(x) !== values[id] && onChange({ ...values, [id]: back(x) })));
  const dragB = useDrag((x) => setSecond(back(x)));
  const now = values[id];
  const label = `${equation.result} against ${variable.name.toLowerCase()}. At ${symbol} = ${show(now)} it is ${show(at(now))} ${equation.unit}.`;
  const path = line.map(([x, y], i) => `${i ? "L" : "M"}${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join("");
  const point = (x: number, name: string, color: string, drag: object) => (
    <g {...drag} data-testid={`point-${name}`}>
      <path d={`M${px(x)} ${py(at(x))}V${py(low)}M${px(x)} ${py(at(x))}H${BOX.left}`} fill="none" stroke={color} strokeDasharray="3 6" opacity="0.7" />
      <circle cx={px(x)} cy={py(at(x))} r="30" fill="transparent" />
      <circle cx={px(x)} cy={py(at(x))} r="11" fill={color} stroke="rgb(var(--paper))" strokeWidth="3" />
      <text x={px(x) + (px(x) > W - 70 ? -18 : 18)} y={py(at(x)) - 14 < 20 ? py(at(x)) + 30 : py(at(x)) - 14} textAnchor={px(x) > W - 70 ? "end" : "start"} fill={color} className="font-semibold">{name}</text>
    </g>
  );
  const measured = second === null || second === now ? null : { dx: second - now, dy: at(second) - at(now), times: at(now) === 0 ? null : at(second) / at(now) };
  return (
    <figure data-testid="graph">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="night w-full select-none rounded-lg bg-paper font-sans text-[17px] max-sm:text-[24px]">
        {[0, 0.25, 0.5, 0.75, 1].map((part) => {
          const y = low + (high - low) * part;
          return (
            <g key={part}>
              <line x1={BOX.left} x2={W - BOX.right} y1={py(y)} y2={py(y)} stroke="rgb(var(--line))" opacity={part ? 0.55 : 1} />
              {part % 0.5 === 0 && <text x={BOX.left - 12} y={py(y) + 6} textAnchor="end" fill="rgb(var(--muted))">{short(y)}</text>}
            </g>
          );
        })}
        {low < 0 && <line x1={BOX.left} x2={W - BOX.right} y1={py(0)} y2={py(0)} stroke="rgb(var(--muted))" strokeWidth="2" />}
        {[min, (min + max) / 2, max].map((x, i) => (
          <text key={x} x={px(x)} y={H - BOX.bottom + 26} textAnchor={i === 0 ? "start" : i === 2 ? "end" : "middle"} fill="rgb(var(--muted))">{short(x)}</text>
        ))}
        <text x={(BOX.left + W - BOX.right) / 2} y={H - 12} textAnchor="middle" fill="rgb(var(--ink))">
          {variable.name} {unit && `(${unit})`}
        </text>
        <path d={`${path}L${px(max)} ${py(0)}L${px(min)} ${py(0)}Z`} fill="rgb(var(--link))" opacity="0.09" />
        <path d={path} fill="none" stroke="rgb(var(--link))" strokeWidth="4" strokeLinejoin="round" />
        {second !== null && <line x1={px(now)} y1={py(at(now))} x2={px(second)} y2={py(at(second))} stroke="rgb(var(--ink))" strokeWidth="2" strokeDasharray="8 6" />}
        {second !== null && point(second, "B", CORAL, dragB)}
        {point(now, "A", "rgb(var(--ink))", dragA)}
      </svg>
      {onChange && (
        <figcaption className="mt-3">
          {second === null ? (
            <button type="button" onClick={() => setSecond(snap(equation, id, now + (max - min) / 4 > max ? now - (max - min) / 4 : now + (max - min) / 4))} className="min-h-[44px] font-semibold text-link underline underline-offset-4">
              Measure between two points
            </button>
          ) : (
            <>
              <label className="flex items-center gap-3">
                <span style={{ color: CORAL }} className="font-semibold">B</span>
                <input type="range" aria-label="Point B" min={min} max={max} step={step} value={second} onChange={(event) => setSecond(Number(event.target.value))} className="h-11 w-full cursor-pointer" style={{ accentColor: CORAL }} />
                <button type="button" onClick={() => setSecond(null)} className="min-h-[44px] px-2 text-link underline underline-offset-4">Remove</button>
              </label>
              <p role="status" className="mt-1 text-lg" data-testid="measured">
                {measured
                  ? `From A to B, ${symbol} changes by ${short(measured.dx)}${unit ? ` ${unit}` : ""} and the result by ${short(measured.dy)} ${equation.unit}. ${measured.times === null ? "" : `B is ${short(measured.times)} times A. `}Steepness between them: ${short(measured.dy / measured.dx)}.`
                  : "Both points are at the same place. Drag one of them."}
              </p>
            </>
          )}
        </figcaption>
      )}
    </figure>
  );
};

export default Graph;
