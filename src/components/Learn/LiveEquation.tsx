import React, { useMemo } from "react";
import { parse, show, type Env, type Node } from "@/learn/expr";
import { valueOf, type Equation } from "@/learn/equations";
import { doubling, meaning } from "@/learn/symbols";

const NAMES: Record<string, string> = { rho: "ρ", angle: "θ", pi: "π", m1: "m₁", m2: "m₂" };

/**
 * The equation with letters that can be selected, drawn from the same text that is calculated.
 * Selecting a letter says what it is, its unit, its value now and its name in Python, and marks it in the drawing.
 */
const LiveEquation: React.FC<{ equation: Equation; values: Env; chosen: string | null; onChoose: (id: string | null) => void }> = ({ equation, values, chosen, onChoose }) => {
  const tree = useMemo(() => parse(equation.python), [equation]);
  const letter = (id: string, key?: string) => (
    <button key={key ?? id} type="button" aria-pressed={chosen === id} onClick={() => onChoose(chosen === id ? null : id)} data-testid={`symbol-${id}`} className={`inline-flex min-h-[44px] min-w-[34px] items-center justify-center rounded border-b-4 px-1 font-serif italic transition-colors ${chosen === id ? "border-action bg-action/25 text-link" : "border-line hover:border-action hover:bg-elevated"}`}>
      {NAMES[id] ?? id}
    </button>
  );
  const isSum = (n: Node) => n.k === "bin" && (n.op === "+" || n.op === "-");
  const closed = (n: Node, wrap: boolean): React.ReactNode => (wrap ? <>({draw(n)})</> : draw(n));
  function draw(n: Node): React.ReactNode {
    if (n.k === "num") return <span className="font-serif">{n.text}</span>;
    if (n.k === "name") return letter(n.n);
    if (n.k === "neg") return <>−{closed(n.a, isSum(n.a))}</>;
    if (n.k === "call") {
      if (n.f === "radians") return draw(n.args[0]);
      if (n.f === "sqrt") return <span className="inline-flex items-stretch"><span className="flex items-center text-[1.3em]" aria-hidden="true">√</span><span className="sr-only">square root of </span><span className="border-t-2 border-current px-1 pt-1">{draw(n.args[0])}</span></span>;
      return <span className="inline-flex items-center"><span className="mr-1 font-serif">{n.f}</span>{closed(n.args[0], n.args[0].k !== "name")}</span>;
    }
    if (n.op === "/") {
      const small = n.a.k === "num" && n.b.k === "num";
      return (
        <span className={`inline-flex flex-col items-center align-middle ${small ? "text-[0.7em]" : ""}`}>
          <span className="flex items-center px-1">{draw(n.a)}</span>
          <span className="my-0.5 h-0.5 self-stretch bg-current" aria-hidden="true" />
          <span className="sr-only"> divided by </span>
          <span className="flex items-center px-1 pt-[0.15em]">{draw(n.b)}</span>
        </span>
      );
    }
    if (n.op === "**") return <span className="inline-flex items-start">{closed(n.a, n.a.k === "bin" || n.a.k === "neg")}<sup className="top-0 text-[0.6em]">{draw(n.b)}</sup></span>;
    if (n.op === "*") return <span className="inline-flex items-center gap-1">{closed(n.a, isSum(n.a))}{closed(n.b, isSum(n.b))}</span>;
    return <span className="inline-flex items-center gap-2">{draw(n.a)}<span>{n.op === "-" ? "−" : n.op}</span>{closed(n.b, n.op === "-" && isSum(n.b))}</span>;
  }
  const v = equation.vars.find(({ id }) => id === chosen);
  const isResult = chosen === equation.left && !v;
  const python = equation.python.split(/([A-Za-z_]\w*)/).map((part, i) => (part && part === chosen ? <mark key={i} className="rounded bg-action/40 px-0.5 text-link">{part}</mark> : part));
  const rule = chosen ? doubling(equation, chosen, values) : null;
  return (
    <div data-testid="live-equation" data-phi="equation">
      <div className={`flex flex-wrap items-center gap-2 ${equation.python.length > 20 ? "text-3xl" : "text-4xl"}`} role="group" aria-label={`${equation.title}. Select a letter to see what it means.`}>
        {letter(equation.left, "left")}
        <span>=</span>
        {draw(tree)}
      </div>
      <p className="mt-3 break-words font-mono text-base text-muted" data-testid="live-python">
        <span className="sr-only">In Python: </span>
        {isResult ? <mark className="rounded bg-action/40 px-0.5 text-link">return</mark> : "return"} {python}
      </p>
      <div className="mt-3 min-h-[7.5rem] text-lg" role="status" data-testid="symbol-card">
        {!chosen ? (
          <p className="text-muted">Select a letter to see what it is.</p>
        ) : (
          <>
            <p>
              <strong>{v?.name ?? (isResult ? equation.result : chosen === "G" ? "The constant of gravity" : chosen)}</strong>
              {(v || isResult) && <span className="font-mono text-link"> {show(isResult ? valueOf(equation, values) : values[chosen])} {(v ?? equation).unit}</span>}
            </p>
            <p className="mt-1">{meaning(equation, chosen)}</p>
            {rule && <p className="mt-1 text-link">{rule}</p>}
            <p className="mt-1 text-base text-muted">In Python: {isResult ? <>what the function returns</> : <code className="text-ink">{chosen}</code>}</p>
          </>
        )}
      </div>
    </div>
  );
};
export default LiveEquation;
