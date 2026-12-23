import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import PhiHelp from "@/components/Phi/PhiHelp";
import { usePhiContext } from "@/components/Phi/PhiProvider";
import { editorTheme } from "@/components/Workspace/Playground/editorTheme";
import { describePoint, diagnose, pointsFor, type Report, type RuleId, type Step } from "@/learn/diagnose";
import type { Equation } from "@/learn/equations";
import { show } from "@/learn/expr";
import { runPython } from "@/learn/python";
import { AFTER, questionById } from "@/learn/questions";
import { wasHelped, type Learn } from "@/learn/store";
import CardDraft from "./CardDraft";
import Compare from "./Compare";
import { PANEL } from "./LearnFrame";
import Maths from "./Maths";
import QuestionCard from "./QuestionCard";

const EXTENSIONS = [python()];
const draftKey = (owner: string, place: string) => `phycode-debug:${owner}:${place}`;

const Steps: React.FC<{ title: string; steps: Step[]; tone: string }> = ({ title, steps, tone }) => (
  <div>
    <h4 className="font-sans text-base font-semibold">{title}</h4>
    <ol className="mt-2 space-y-1 font-mono">
      {steps.map(({ text, value }, i) => (
        <li key={i}>
          {text} = <span className={i === steps.length - 1 ? `font-semibold ${tone}` : ""}>{show(value)}</span>
        </li>
      ))}
    </ol>
  </div>
);

interface DebuggerProps {
  equation: Equation;
  start: string;
  learn: Learn;
  /** Keeps the draft of each place apart. */
  place: string;
  onAgree?: () => void;
}

/** Test a function against the law, see why it is wrong, repair it, keep a card, and answer something new. */
const Debugger: React.FC<DebuggerProps> = ({ equation, start, learn, place, onAgree }) => {
  const { data, owner, recordMistake, updateMistake, answer } = learn;
  const [source, setSource] = useState(start);
  const [tested, setTested] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [hints, setHints] = useState(0);
  const [solution, setSolution] = useState(false);
  const [record, setRecord] = useState<{ id: string; rule: RuleId } | null>(null);
  const [own, setOwn] = useState<string[]>([]);
  const [asked, setAsked] = useState(0);
  const result = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(draftKey(owner, place));
    } catch {}
    setSource(saved ?? start);
    setReport(null);
    setRecord(null);
    setHints(0);
    setSolution(false);
    setOwn([]);
  }, [owner, place, start]);

  const onChange = useCallback(
    (value: string) => {
      setSource(value);
      try {
        localStorage.setItem(draftKey(owner, place), value);
      } catch {}
    },
    [owner, place]
  );

  const ownPoint = useMemo(() => {
    const numbers = equation.vars.map((_, i) => (own[i]?.trim() ? Number(own[i]) : NaN));
    return numbers.every(Number.isFinite) ? [numbers] : [];
  }, [own, equation]);

  const run = async () => {
    setBusy(true);
    const answerOf = await runPython(source, equation.fn, pointsFor(equation, ownPoint));
    const next = diagnose(equation, source, answerOf, ownPoint);
    setBusy(false);
    setReport(next);
    setTested(source);
    setSolution(false);
    if (next.diagnosis) {
      const id = recordMistake(equation, next.diagnosis, next.counterexample);
      if (id !== record?.id) setHints(0);
      setRecord({ id, rule: next.diagnosis.rule });
    } else {
      if (record) updateMistake(record.id, { repaired: true });
      onAgree?.();
    }
    requestAnimationFrame(() => result.current?.focus({ preventScroll: false }));
  };

  const { diagnosis, counterexample } = report ?? {};
  const mistake = data?.mistakes.find(({ id }) => id === record?.id);
  const repaired = report?.status === "agrees" && mistake;
  const unseen = record ? AFTER[record.rule].map((id) => questionById(id)!) : [];
  const question = unseen[asked % Math.max(1, unseen.length)];
  const askForHelp = () => {
    if (diagnosis && hints < diagnosis.hints.length) setHints(hints + 1);
    else setSolution(true);
    // Level 4 is a last hint and level 5 the whole line. Phi counts in the same way.
    const level = diagnosis && hints < diagnosis.hints.length ? (hints + 1 < diagnosis.hints.length ? 2 : 4) : 5;
    if (record) updateMistake(record.id, { hints: (mistake?.hints ?? 0) + 1, help: Math.max(mistake?.help ?? 0, level) });
  };
  usePhiContext(useMemo(() => ({ equation: equation.id, concept: equation.concept, code: { text: tested || source, report, mistake: report?.diagnosis ? record?.id : undefined } }), [equation, tested, source, report, record]));

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" data-testid="debugger">
      <section className={`${PANEL} xl:sticky xl:top-24`} aria-label="Your code" data-phi="code">
        <h3 className="text-2xl">The equation</h3>
        <p className="mt-3 text-2xl">
          <Maths left={equation.left} right={equation.python} />
        </p>
        <ul className="mt-3 text-muted">
          {equation.vars.map(({ id, symbol, name, unit }) => (
            <li key={id}>
              <span className="font-mono text-ink">{id}</span>
              {id !== symbol && ` (${symbol})`} is the {name.charAt(0).toLowerCase() + name.slice(1)}
              {unit && `, in ${unit}`}
            </li>
          ))}
          {/\bG\b/.test(equation.python) && <li><span className="font-mono text-ink">G</span> is ready to use: 6.674 × 10⁻¹¹</li>}
        </ul>

        <h3 className="mt-7 text-2xl">Your Python</h3>
        <div className="mt-3 overflow-hidden border border-line">
          <CodeMirror value={source} onChange={onChange} theme={editorTheme} extensions={EXTENSIONS} minHeight="120px" style={{ fontSize: 16 }} aria-label="Python code" basicSetup={{ foldGutter: false, autocompletion: false }} />
        </div>
        <details className="mt-3">
          <summary className="min-h-[44px] cursor-pointer py-2.5 font-medium">Also test my own numbers</summary>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {equation.vars.map(({ id, symbol, unit }, i) => (
              <label key={id} className="text-sm text-muted">
                {symbol} {unit && `(${unit})`}
                <input type="number" step="any" value={own[i] ?? ""} onChange={(e) => setOwn(equation.vars.map((_, j) => (j === i ? e.target.value : own[j] ?? "")))} className="mt-1 min-h-[44px] w-full rounded border border-[#8D824F] bg-paper px-3 font-mono text-ink" />
              </label>
            ))}
          </div>
        </details>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={run} disabled={busy} className={`${primaryAction} disabled:opacity-60`}>
            {busy ? "Running Python…" : "Test my code"}
          </button>
          {source !== start && (
            <button type="button" onClick={() => onChange(start)} className={secondaryAction}>
              Start again
            </button>
          )}
        </div>
        <p className="mt-4 text-sm text-muted">Python runs in your browser. The explanations come from fixed rules and measured numbers, not from an AI.</p>
      </section>

      <div ref={result} tabIndex={-1} className="min-w-0 space-y-6 outline-none" data-testid="report" aria-live="polite">
        {!report && (
          <section className={PANEL}>
            <h3 className="text-2xl">What happens when you test</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-lg">
              <li>Your function runs at {pointsFor(equation).length} different inputs.</li>
              <li>Each result is compared with the equation.</li>
              <li>If they differ, you see the simplest input where that happens, and why.</li>
            </ol>
          </section>
        )}

        {diagnosis && report && (
          <>
            <section className={`${PANEL} !border-danger/60`} data-testid="diagnosis">
              <p className="text-sm font-medium text-danger">
                {diagnosis.kind}
                {report.line ? `, line ${report.line}` : ""}
              </p>
              <h3 className="mt-1 text-3xl leading-tight">{diagnosis.title}</h3>
              <p className="mt-3 max-w-prose text-lg leading-relaxed">{report.status === "differs" && "Your code runs, but the physics is not right. "}{diagnosis.what}</p>
              {source !== tested && <p className="mt-3 text-sm text-muted">You have changed your code since this test.</p>}

              <PhiHelp className="mt-4" asks={[{ label: "Show me why", intent: "why" }, { label: "Explain this simply", intent: "simple" }, { label: "Trace my code", intent: "trace" }]} />

              {report.read && (
                <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-4 border-t border-line pt-5 sm:grid-cols-2">
                  <div>
                    <dt className="text-sm text-muted">Your code</dt>
                    <dd className="mt-1 font-mono text-lg">{report.read.text}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted">How Python reads it</dt>
                    <dd className="mt-1 font-mono text-lg text-danger" data-testid="reads">{diagnosis.reads}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted">What that means on paper</dt>
                    <dd className="mt-1 text-2xl">
                      <Maths left={equation.left} right={report.read.value} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted">The equation</dt>
                    <dd className="mt-1 text-2xl text-success">
                      <Maths left={equation.left} right={equation.python} />
                    </dd>
                  </div>
                </dl>
              )}
            </section>

            {counterexample && (
              <section className={PANEL} data-testid="counterexample">
                <h3 className="text-2xl">The test that shows it: {describePoint(equation, counterexample.point)}</h3>
                <table className="mt-4 w-full text-left">
                  <tbody>
                    {[
                      ["Your code gives", show(counterexample.got), "text-danger"],
                      ["The equation gives", show(counterexample.expected), "text-success"],
                      ["Relative error", counterexample.error === null ? "Not defined, because the right answer is 0" : `${show(counterexample.error * 100)}%`, ""],
                    ].map(([name, value, tone]) => (
                      <tr key={name} className="border-t border-line first:border-0">
                        <th scope="row" className="py-2 pr-4 font-normal text-muted">{name}</th>
                        <td className={`py-2 font-mono text-lg ${tone}`}>{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {report.steps.length > 0 && (
                  <div className="mt-5 grid grid-cols-1 gap-6 border-t border-line pt-5 sm:grid-cols-2">
                    <Steps title="What Python did, in order" steps={report.steps} tone="text-danger" />
                    <Steps title="What the equation asks for" steps={report.wantedSteps} tone="text-success" />
                  </div>
                )}
                {counterexample.hides.length > 0 && (
                  <p className="mt-5 border-l-2 border-action pl-4">
                    At {counterexample.hides.map((point) => describePoint(equation, point)).join(" and at ")} your code gives the right number. A test there would not have shown the mistake.
                  </p>
                )}
              </section>
            )}
            {report.read && report.status === "differs" && <Compare equation={equation} wrong={report.read.value} />}

            <section className={PANEL} data-testid="repair">
              <h3 className="text-2xl">Repair it yourself</h3>
              <p className="mt-2">Change your code on this page, then press “Test my code”. The same tests run again.</p>
              {hints > 0 && (
                <ol className="mt-4 list-decimal space-y-2 pl-5">
                  {diagnosis.hints.slice(0, hints).map((hint) => (
                    <li key={hint}>{hint}</li>
                  ))}
                </ol>
              )}
              {solution && diagnosis.repaired && <pre className="night mt-4 overflow-x-auto rounded bg-paper p-4 font-mono">return {diagnosis.repaired}</pre>}
              {(hints < diagnosis.hints.length || (diagnosis.repaired && !solution)) && (
                <button type="button" onClick={askForHelp} className={`${secondaryAction} mt-4`}>
                  {hints < diagnosis.hints.length ? `Give me a hint (${hints + 1} of ${diagnosis.hints.length})` : "Show me a repaired line"}
                </button>
              )}
            </section>
          </>
        )}

        {report?.status === "agrees" && (
          <section className={`${PANEL} !border-success/60`} data-testid="agrees">
            <h3 className="text-3xl leading-tight">{repaired ? "You repaired it." : "No difference found."}</h3>
            <p className="mt-3 max-w-prose text-lg">
              Your code gives the same values as the equation in all {report.tested} tests. Tests cannot prove that code is right everywhere, but these include the inputs where common mistakes show.
            </p>
          </section>
        )}
        {repaired && (
          <>
            <CardDraft learn={learn} mistake={mistake} repaired={readReturn(tested)} />
            {question && (
              <QuestionCard
                question={question}
                label="Now something new, on your own"
                onAnswer={(right) => {
                  answer(question, right);
                  if (!wasHelped(question.id) && (mistake.alone === null || right)) updateMistake(mistake.id, { alone: right ? "right" : "wrong" });
                }}
                next={unseen.length > 1 ? { text: "Try another question", go: () => setAsked(asked + 1) } : undefined}
              />
            )}
            <p className="text-muted">
              This mistake is kept in <Link href="/review" className="font-semibold text-link underline underline-offset-4">your journal</Link>, so you can come back to it.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

const readReturn = (source: string) => /return\s+(.+)/.exec(source.replace(/#.*/g, ""))?.[1].trim() ?? "";

export default Debugger;
