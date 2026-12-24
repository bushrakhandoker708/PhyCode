import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import React, { useEffect, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import { editorTheme } from "@/components/Workspace/Playground/editorTheme";
import { giveOf, matches, type Bug, type Knob, type Lesson, type Task } from "@/learn/lessons";
import { runMission } from "@/mission/run";
import { Slider, num } from "./kit";

const EXTENSIONS = [python()];
interface Out {
  error?: string;
  line?: number;
  results?: { result?: unknown; error?: string; line?: number; states?: { line: number; vars: Record<string, number | string> }[] }[];
}
const said = (x: unknown) => (typeof x === "number" ? num(x, 3) : x === null || x === undefined ? "nothing" : JSON.stringify(x));
const named = (knobs: Knob[], values: number[]) => knobs.map((k, i) => `${k.name.toLowerCase()} ${num(values[i], 3)}${k.unit ? ` ${k.unit}` : ""}`).join(", ");
const unit = (task: Task) => (task.unit ? ` ${task.unit}` : "");
const Code: React.FC<{ text: string; at?: number }> = ({ text, at }) => (
  <pre className="night overflow-x-auto rounded-lg bg-[#17170f] p-3 font-mono text-lg leading-8">
    {text.trimEnd().split("\n").map((line, i) => <span key={i} className={`block rounded px-2 ${at === i + 1 ? "bg-action/30" : at ? "text-muted" : ""}`}>{line || " "}</span>)}
  </pre>
);

/** The real run of the finished function, one line at a time, with the value of every name. */
export const Walk: React.FC<{ lesson: Lesson }> = ({ lesson }) => {
  const { task, walk } = lesson;
  const [run, setRun] = useState<Out | null>(null);
  const [at, setAt] = useState(0);
  useEffect(() => {
    let live = true;
    runMission<Out>(task.solution, task.fn, [{ args: giveOf(task, task.tests[0]), trace: true }]).then((out) => live && setRun(out));
    return () => {
      live = false;
    };
  }, [task]);
  const one = run?.results?.[0];
  const states = one?.states ?? [];
  if (run && !states.length) return <p className="text-lg text-danger">{run.error ?? one?.error ?? "Python did not start. Reload the page and try again."}</p>;
  // Before the first state only the first line is known: what the function is given.
  const state = at > 0 ? states[at - 1] : null;
  const line = state?.line ?? 1;
  const last = at >= states.length;
  return (
    <div className="grid gap-5 lg:grid-cols-2" data-testid="walk">
      <Code text={task.solution} at={line} />
      <div className="space-y-3">
        <p className="min-h-[3.5rem] text-xl" aria-live="polite">{walk[line - 1]}</p>
        <dl className="flex min-h-[3.5rem] flex-wrap gap-x-6 gap-y-1 font-mono text-lg">
          {(state ? Object.entries(state.vars) : task.give ? [] : task.knobs.map((k, i) => [k.id, task.tests[0][i]] as const)).map(([name, value]) => <div key={name}><dt className="inline text-muted">{name} = </dt><dd className="inline text-link">{typeof value === "number" ? num(value, 3) : value}</dd></div>)}
        </dl>
        {last && states.length > 0 && <p className="text-lg">Python returns <strong className="text-link">{said(one?.result)}{unit(task)}</strong>.</p>}
        <div className="flex flex-wrap gap-3">
          <button type="button" className={secondaryAction} disabled={at === 0} onClick={() => setAt(at - 1)}>Back</button>
          <button type="button" className={primaryAction} disabled={!run || last} onClick={() => setAt(at + 1)} data-testid="walk-next">{run ? "Next line" : "Starting Python…"}</button>
          <span className="self-center text-muted">{at + 1} of {states.length + 1 || "…"}</span>
        </div>
      </div>
    </div>
  );
};

/** The learner's own function, tested with numbers that the lesson did not show. */
export const Write: React.FC<{ task: Task; onSolved: () => void; praise: string }> = ({ task, onSolved, praise }) => {
  const [text, setText] = useState(task.starter);
  const [busy, setBusy] = useState(false);
  const [hints, setHints] = useState(0);
  const [note, setNote] = useState<{ good: boolean; text: string } | null>(null);
  const run = async () => {
    setBusy(true);
    setNote(null);
    const out = await runMission<Out>(text, task.fn, task.tests.map((t) => ({ args: giveOf(task, t) })));
    setBusy(false);
    if (out.error) return setNote({ good: false, text: `${out.line ? `Line ${out.line}: ` : ""}${out.error}` });
    const wrong = task.tests.findIndex((t, i) => !matches(task, out.results?.[i]?.result, t));
    if (wrong < 0) {
      setNote({ good: true, text: `Right in all ${task.tests.length} tests. ${praise}` });
      return onSolved();
    }
    const r = out.results?.[wrong];
    setNote({ good: false, text: `${wrong ? `${wrong} ${wrong === 1 ? "test is" : "tests are"} right. Then: ` : ""}${named(task.knobs, task.tests[wrong])}. ${r?.error ? `${r.line ? `Line ${r.line}: ` : ""}${r.error}` : `Your code gives ${said(r?.result)}${unit(task)}, the right answer is ${said(task.law(task.tests[wrong]))}${unit(task)}.`}` });
  };
  return (
    <div className="space-y-3" data-testid={`write-${task.fn}`}>
      <p className="text-xl">{task.say}</p>
      <div className="overflow-hidden rounded text-lg"><CodeMirror value={text} onChange={setText} theme={editorTheme} extensions={EXTENSIONS} basicSetup={{ foldGutter: false, highlightActiveLine: false }} aria-label="Your Python function" minHeight="9rem" /></div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={run} disabled={busy} className={primaryAction} data-testid="write-run">{busy ? "Running…" : "Run my code"}</button>
        {hints < task.hints.length && <button type="button" onClick={() => setHints(hints + 1)} className={secondaryAction}>{hints ? "Another hint" : "Give me a hint"}</button>}
      </div>
      {hints > 0 && <ol className="list-decimal space-y-1 pl-6 text-lg">{task.hints.slice(0, hints).map((h) => <li key={h}>{h}</li>)}</ol>}
      <p role="status" className={`text-lg ${note?.good ? "text-success" : "text-danger"}`} data-testid="write-note">{note?.text}</p>
    </div>
  );
};

/** A program that is right once. The learner looks for a test that shows the mistake, and then names it. */
export const Hunt: React.FC<{ task: Task; bug: Bug; onDone: () => void }> = ({ task, bug, onDone }) => {
  const knobs = bug.knobs ?? task.knobs;
  const [values, setValues] = useState(bug.start);
  const [tests, setTests] = useState<{ values: number[]; got: string; want: string; right: boolean }[]>([]);
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<number | null>(null);
  const caught = tests.some((t) => !t.right);
  const run = async () => {
    setBusy(true);
    const out = await runMission<Out>(bug.code, task.fn, [{ args: giveOf(task, values) }]);
    setBusy(false);
    const r = out.results?.[0];
    const error = out.error ?? r?.error;
    setTests((old) => [{ values, got: error ? (/time limit/i.test(error) ? "never stops" : error) : said(r?.result), want: said(task.law(values)), right: matches(task, r?.result, values) }, ...old].slice(0, 5));
  };
  return (
    <section className="space-y-4" data-testid="bug">
      <h3 className="text-2xl">{bug.title}</h3>
      <div className={`grid gap-6 ${bug.code.split("\n").some((l) => l.length > 48) ? "" : "lg:grid-cols-2"}`}>
        <Code text={bug.code} />
        <div className="space-y-3">
          <div className="flex flex-wrap gap-x-6">{knobs.map((k, i) => <Slider key={k.id} {...k} id={`bug-${k.id}`} value={values[i]} onChange={(x) => setValues(values.map((old, j) => (j === i ? x : old)))} />)}</div>
          <button type="button" className={primaryAction} onClick={run} disabled={busy} data-testid="bug-run">{busy ? "Running…" : "Test these numbers"}</button>
          <ul className="space-y-1 text-lg" role="status">
            {tests.map((t, i) => <li key={tests.length - i} className={t.right ? "" : "text-danger"}>{t.right ? "✓" : "✗"} {named(knobs, t.values)}: it says {t.got}, right is {t.want}</li>)}
          </ul>
        </div>
      </div>
      {!caught ? <p className="text-lg text-muted">Find numbers where the program is wrong.</p> : (
        <div className="space-y-3">
          <p className="text-xl">You caught it. {bug.ask}</p>
          <div className="grid gap-2 lg:grid-cols-3">{bug.reasons.map((r, i) => (
            <button key={r} type="button" aria-pressed={mine === i} disabled={mine === bug.right} onClick={() => (setMine(i), i === bug.right && onDone())} className={`min-h-[52px] rounded border-2 px-4 py-2 text-left text-lg ${mine === i ? (i === bug.right ? "border-success bg-success/15" : "border-danger") : "border-line enabled:hover:border-action"}`} data-testid={`bug-reason-${i}`}>{r}</button>
          ))}</div>
          {mine !== null && <p className="text-lg" role="status">{mine === bug.right ? bug.why : "Not this one. Look at the numbers where it was wrong."}</p>}
        </div>
      )}
    </section>
  );
};
