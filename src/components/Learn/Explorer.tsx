import React, { useState } from "react";
import { valueOf, type Equation } from "@/learn/equations";
import { show, type Env } from "@/learn/expr";
import Graph from "./Graph";
import { PANEL } from "./LearnFrame";
import Maths from "./Maths";
import SceneView from "./SceneView";

/** Sliders, the number, the picture and the graph of one equation. All four use the same values. */
const Explorer: React.FC<{ equation: Equation; values: Env; onChange: (values: Env) => void; children?: React.ReactNode }> = ({ equation, values, onChange, children }) => {
  const [chosen, setChosen] = useState(equation.vars[0].id);
  const axis = equation.vars.find(({ id }) => id === chosen) ?? equation.vars[0];
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" data-testid="explorer">
      <section className={PANEL} aria-label="Change the numbers">
        <p className="text-3xl">
          <Maths left={equation.left} right={equation.python} />
        </p>
        <p className="mt-5 border-l-2 border-action pl-4">
          <span className="block text-sm text-muted">{equation.result}</span>
          <output className="font-mono text-3xl text-link" data-testid="value">{show(valueOf(equation, values))}</output> <span className="text-muted">{equation.unit}</span>
        </p>
        <div className="mt-6 space-y-5">
          {equation.vars.map(({ id, symbol, name, unit, min, max, step }) => (
            <div key={id}>
              <label htmlFor={`slide-${id}`} className="flex items-baseline justify-between gap-3">
                <span>
                  <span className="font-semibold">{symbol}</span> {name}
                </span>
                <span className="font-mono">
                  {show(values[id])} <span className="text-sm text-muted">{unit}</span>
                </span>
              </label>
              <input id={`slide-${id}`} type="range" min={min} max={max} step={step} value={values[id]} onChange={(event) => onChange({ ...values, [id]: Number(event.target.value) })} className="h-9 w-full cursor-pointer accent-link" />
            </div>
          ))}
        </div>
        {children}
      </section>
      <div className={`${PANEL} grid grid-cols-1 content-start gap-8 xl:grid-cols-2`}>
        <SceneView equation={equation} values={values} />
        <div>
          <Graph equation={equation} variable={axis} values={values} />
          {equation.vars.length > 1 && (
            <label className="mt-2 flex items-center gap-3 text-sm text-muted">
              Draw against
              <select value={axis.id} onChange={(event) => setChosen(event.target.value)} className="min-h-[44px] rounded border border-[#8D824F] bg-surface px-3 text-ink">
                {equation.vars.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>
    </div>
  );
};

export default Explorer;
