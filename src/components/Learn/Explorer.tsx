import React, { useState } from "react";
import { valueOf, type Equation } from "@/learn/equations";
import { show, type Env } from "@/learn/expr";
import Graph from "./Graph";
import { PANEL } from "./LearnFrame";
import LiveEquation from "./LiveEquation";
import SceneView from "./SceneView";

/** The experiment first and large, its numbers beside it, and the graph under it. All of them use the same values. */
const Explorer: React.FC<{ equation: Equation; values: Env; onChange: (values: Env) => void; children?: React.ReactNode }> = ({ equation, values, onChange, children }) => {
  const [chosen, setChosen] = useState(equation.vars[0].id);
  const [focus, setFocus] = useState<string | null>(null);
  /** A selected letter is marked everywhere: in the drawing, on its slider and as the axis of the graph. */
  const choose = (id: string | null) => {
    setFocus(id);
    if (equation.vars.some((v) => v.id === id)) setChosen(id!);
  };
  const axis = equation.vars.find(({ id }) => id === chosen) ?? equation.vars[0];
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.9fr)_minmax(19rem,1fr)] xl:gap-12" data-testid="explorer">
      <div className="min-w-0">
        <SceneView equation={equation} values={values} onChange={onChange} focus={focus} />
      </div>
      <section className={`${PANEL} self-start`} aria-label="Change the numbers">
        <LiveEquation equation={equation} values={values} chosen={focus} onChoose={choose} />
        <p className="mt-6">
          <span className="block text-muted">{equation.result}</span>
          <output className="font-mono text-4xl text-link" data-testid="value">{show(valueOf(equation, values))}</output> <span className="text-lg text-muted">{equation.unit}</span>
        </p>
        <div className="mt-8 space-y-5">
          {equation.vars.map(({ id, symbol, name, unit, min, max, step }) => (
            <div key={id} className={focus === id ? "-mx-3 rounded bg-action/15 px-3" : ""}>
              <label htmlFor={`slide-${id}`} className="flex items-baseline justify-between gap-3 text-lg">
                <span>
                  <span className="font-semibold">{symbol}</span> {name}
                </span>
                <span className="whitespace-nowrap font-mono">
                  {show(values[id])} <span className="text-base text-muted">{unit}</span>
                </span>
              </label>
              <input id={`slide-${id}`} type="range" min={min} max={max} step={step} value={values[id]} onChange={(event) => onChange({ ...values, [id]: Number(event.target.value) })} className="h-11 w-full cursor-pointer accent-link" />
            </div>
          ))}
        </div>
      </section>
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6">
          <h3 className="text-3xl">The graph</h3>
          {equation.vars.length > 1 && (
            <label className="flex items-center gap-3 text-muted">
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
        <Graph equation={equation} variable={axis} values={values} onChange={onChange} />
      </div>
      {children && <div className="text-lg leading-relaxed lg:pt-14">{children}</div>}
    </div>
  );
};

export default Explorer;
