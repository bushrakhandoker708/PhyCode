import React from "react";
import { valueOf, type Equation, type Variable } from "@/learn/equations";
import { show, type Env } from "@/learn/expr";

const W = 560;
const H = 300;
const BOX = { left: 74, right: 18, top: 18, bottom: 52 };

/** The result against one input, while the others keep their values. The dot is where the sliders are now. */
const Graph: React.FC<{ equation: Equation; variable: Variable; values: Env }> = ({ equation, variable, values }) => {
  const at = (x: number) => valueOf(equation, { ...values, [variable.id]: x });
  const { min, max } = variable;
  const line = Array.from({ length: 121 }, (_, i) => min + ((max - min) * i) / 120).map((x) => [x, at(x)]);
  const ys = line.map(([, y]) => y);
  const low = Math.min(0, ...ys);
  const high = Math.max(0, ...ys) || 1;
  const px = (x: number) => BOX.left + ((x - min) / (max - min)) * (W - BOX.left - BOX.right);
  const py = (y: number) => H - BOX.bottom - ((y - low) / (high - low)) * (H - BOX.top - BOX.bottom);
  const now = values[variable.id];
  const label = `${equation.result} against ${variable.name.toLowerCase()}. At ${variable.symbol} = ${show(now)} it is ${show(at(now))} ${equation.unit}.`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="w-full font-sans text-[14px] max-sm:text-[24px]">
      {[0, 0.5, 1].map((part) => {
        const y = low + (high - low) * part;
        return (
          <g key={part}>
            <line x1={BOX.left} x2={W - BOX.right} y1={py(y)} y2={py(y)} stroke="rgb(var(--line))" strokeDasharray={part ? "2 5" : undefined} />
            <text x={BOX.left - 10} y={py(y) + 5} textAnchor="end" fill="rgb(var(--muted))">{show(Number(y.toPrecision(3)))}</text>
          </g>
        );
      })}
      {low < 0 && <line x1={BOX.left} x2={W - BOX.right} y1={py(0)} y2={py(0)} stroke="rgb(var(--muted))" />}
      {[min, (min + max) / 2, max].map((x, i) => (
        <text key={x} x={px(x)} y={H - BOX.bottom + 20} textAnchor={i === 0 ? "start" : i === 2 ? "end" : "middle"} fill="rgb(var(--muted))">{show(Number(x.toPrecision(3)))}</text>
      ))}
      <text x={(BOX.left + W - BOX.right) / 2} y={H - 8} textAnchor="middle" fill="rgb(var(--ink))">
        {variable.name} {variable.unit && `(${variable.unit})`}
      </text>
      <path d={line.map(([x, y], i) => `${i ? "L" : "M"}${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join("")} fill="none" stroke="rgb(var(--link))" strokeWidth="2.5" />
      <line x1={px(now)} x2={px(now)} y1={py(at(now))} y2={py(low)} stroke="rgb(var(--ink))" strokeDasharray="3 4" opacity="0.6" />
      <circle cx={px(now)} cy={py(at(now))} r="6.5" fill="rgb(var(--ink))" stroke="rgb(var(--paper))" strokeWidth="2" />
    </svg>
  );
};

export default Graph;
