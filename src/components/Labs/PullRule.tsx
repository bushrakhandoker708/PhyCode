import React, { useState } from "react";
import type { Try } from "@/labs/session";

const three = (x: number) => String(Number(x.toPrecision(3)));
/** Three ways to put the two numbers of a try together. Only one gives the same number every time, and the student sees which. */
const WAYS = [
  { id: "add", name: "Mass + acceleration", of: (m: number, a: number) => m + a },
  { id: "times", name: "Mass × acceleration", of: (m: number, a: number) => m * a },
  { id: "share", name: "Acceleration ÷ mass", of: (m: number, a: number) => a / m },
];

/** The end of a pull: the tries side by side, the rule that the student finds in them, and one use of it. */
const PullRule: React.FC<{ box: React.RefObject<HTMLDivElement>; tries: Try[]; goal: number; next: number; won: boolean; found: boolean; onFound: () => void }> = ({ box, tries, goal, next, won, found, onFound }) => {
  const [way, setWay] = useState<string | null>(found ? "times" : null);
  const last = tries[tries.length - 1];
  const pull = last.values.F;
  // The newest pull of each load, at most three, from light to heavy.
  const rows = [...tries].reverse().filter((t, i, all) => t.values.F === pull && all.findIndex((o) => o.values.m === t.values.m && o.values.F === pull) === i).slice(0, 3).sort((a, b) => a.values.m - b.values.m);
  const picked = WAYS.find((w) => w.id === way);
  const right = way === "times";
  const aim = won ? next : goal;
  return (
    <div ref={box} className="pop pointer-events-auto mb-3 overflow-y-auto rounded-lg bg-surface/95 p-4 text-lg shadow-xl max-sm:-mr-28 max-sm:max-h-[46svh] max-sm:text-base sm:absolute sm:bottom-full sm:left-6 sm:mb-0 sm:max-h-[calc(100svh-20rem)] sm:w-[27rem]" role="status" data-testid="result">
      <strong className={`block font-heading text-2xl font-normal leading-tight sm:text-3xl ${won ? "text-success" : ""}`}>{won ? "On target." : last.result > goal ? "Too quick." : "Too slow."}</strong>
      <table className="mt-2 w-full" data-testid="pulls">
        <thead><tr className="text-left text-sm text-muted"><th className="font-normal">Mass</th><th className="font-normal">Acceleration</th>{picked && <th className="font-normal">{picked.name}</th>}</tr></thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.values.m} className={`border-t border-line font-mono ${t === last ? "text-ink" : "text-muted"}`}>
              <td className="py-1.5">{three(t.values.m)} kg</td>
              <td>{three(t.result)} m/s²</td>
              {picked && <td className={right ? "font-semibold text-link" : ""} data-testid="same">{three(picked.of(t.values.m, t.result))}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length < 2 ? (
        <p className="mt-3" data-testid="ask-rule"><strong className="text-link">Phi:</strong> One pull shows no rule yet. Change the mass and pull again.</p>
      ) : !right ? (
        <div className="mt-3" data-testid="ask-rule">
          <p>{picked ? "These numbers change. Try another way." : <><strong className="text-link">Phi:</strong> Mass and acceleration both changed. What stays the same?</>}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {WAYS.map((w) => <button key={w.id} type="button" aria-pressed={way === w.id} onClick={() => (setWay(w.id), w.id === "times" && onFound())} className="min-h-[44px] rounded bg-elevated px-3 text-base font-semibold hover:text-link aria-pressed:text-link" data-testid={`way-${w.id}`}>{w.name}</button>)}
          </div>
        </div>
      ) : (
        <div className="mt-3" data-testid="rule">
          <p>Always {three(pull)}, and the winch pulls with {three(pull)} N. You found the rule:</p>
          <p className="my-1 font-mono text-2xl text-link">F = m × a</p>
          <p><strong className="text-link">Phi:</strong> Now use it. Which mass gives {three(aim)} m/s²? {won ? "Take the new target." : "Set it and pull."}</p>
        </div>
      )}
      <p className="mt-2 text-sm text-muted">The model has no friction, and the pull never changes.</p>
    </div>
  );
};
export default PullRule;
