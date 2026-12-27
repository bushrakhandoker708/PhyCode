import React, { useEffect, useMemo, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import { PANEL } from "@/components/Learn/LearnFrame";
import { diagnose, loadModel, type DiagnoseModel, type Diagnosis } from "@/mission/diagnoseModel";
import { ACTIONS, lexical, REASONS, type ActionId, type TeachId } from "@/mission/mentor";
import { CASES, escapes, escapeSpeed, FN, judge, PLANETS, type CaseResult, type Finding } from "@/mission/escape";
import { runMission } from "@/mission/run";

/**
 * Two students, the same wrong code, different words. Everything shown is computed on this page:
 * the code really runs in the browser worker, the checker's fixed rules name what the run showed,
 * and Phi Diagnose (a small trained classifier, not a chat model) reads each explanation.
 * The two explanations are examples written by the PhyCode team, not words of real students.
 */
export const SAME_CODE = `def ${FN}(low, high, epsilon):
    while high - low > epsilon:
        mid = (low + high) / 2
        if escapes(mid):
            high = mid
        else:
            low = mid
    return low
`;

export const STUDENTS = [
  { id: "a", label: "Student A", text: "I thought heavier rockets always needed a higher escape velocity." },
  { id: "b", label: "Student B", text: "I don't understand why we need to update the lower boundary." },
];

const EARTH = PLANETS.earth;
const km = (v: number) => `${Number(v.toFixed(3))} km/s`;

type Run = { finding: Finding; traced?: CaseResult };

/** A question the student answers alone after the step, checked against the physics model, never against the classifier. */
function question(step: ActionId): { ask: string; options: [string, string][]; right: string; why: string } | null {
  const edge = escapeSpeed(EARTH);
  if (step === "energy") {
    const v = Number((Math.ceil(edge * 10) / 10 + 0.1).toFixed(1));
    const both = escapes(EARTH, v);
    return {
      ask: `Rocket A weighs 1,000 kg and rocket B 2,000 kg. Both leave Earth at ${v} km/s, with no air and no engine after launch. Which escape?`,
      options: [["a", "Only the lighter rocket A"], ["b", "Only the heavier rocket B"], ["both", "Both"], ["none", "Neither"]],
      right: both ? "both" : "none",
      why: `Escape speed is √(2GM/R) = ${km(edge)} for Earth: the rocket's own mass is not in it, so both rockets behave the same at ${v} km/s.`,
    };
  }
  if (step === "interval") {
    return {
      ask: "The gap is low = 10, high = 12, and escapes(11) is True. What is the gap after this step?",
      options: [["10-11", "low = 10, high = 11"], ["11-12", "low = 11, high = 12"], ["10-12", "low = 10, high = 12"]],
      right: "10-11",
      why: "A speed that escapes is an upper end: the slowest escape is 11 or below, so high moves to 11 and low stays at 10.",
    };
  }
  if (step === "stopping" || step === "objective") {
    const low = Number((edge - 0.006).toFixed(3));
    const high = Number((edge + 0.004).toFixed(3));
    return {
      ask: `The loop has stopped with low = ${low} and high = ${high} km/s. Which one should the function return?`,
      options: [["low", `low, ${low}`], ["high", `high, ${high}`], ["mid", "The middle of the two"]],
      right: escapes(EARTH, high) && !escapes(EARTH, low) ? "high" : "low",
      why: `escapes(${high}) is ${escapes(EARTH, high) ? "True" : "False"} and escapes(${low}) is ${escapes(EARTH, low) ? "True" : "False"}: only high is a speed that escapes, so high is the answer within epsilon.`,
    };
  }
  if (step === "cost") {
    return {
      ask: "10 km/s fails and 12 km/s escapes. Which single test removes half of the speeds that are left?",
      options: [["10.01", "escapes(10.01)"], ["11", "escapes(11)"], ["11.99", "escapes(11.99)"]],
      right: "11",
      why: "Testing the middle, 11, rules out half of the gap whatever the answer is.",
    };
  }
  return null;
}

/** The low and high values the student's own loop held at each simulation, read from the real trace. */
function Interval({ traced }: { traced?: CaseResult }) {
  if (!traced?.calls?.length || !traced.states) return <p className="text-lg">The trace of this run is not available.</p>;
  const rows = traced.calls.map((call) => ({ mid: call.v, ok: call.ok, vars: traced.states![call.state]?.vars ?? {} }));
  const shown = rows.length > 7 ? [...rows.slice(0, 5), null, ...rows.slice(-1)] : rows;
  return (
    <div className="overflow-x-auto" data-testid="two-interval">
      <table className="w-full text-left font-mono text-base">
        <thead className="text-muted">
          <tr>
            <th className="pr-3 font-normal">low</th>
            <th className="pr-3 font-normal">high</th>
            <th className="pr-3 font-normal">mid</th>
            <th className="font-normal">escapes(mid)</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((row, i) =>
            row ? (
              <tr key={i} className="border-t border-line/30">
                <td className="pr-3">{typeof row.vars.low === "number" ? row.vars.low.toFixed(3) : String(row.vars.low ?? "–")}</td>
                <td className="pr-3">{typeof row.vars.high === "number" ? row.vars.high.toFixed(3) : String(row.vars.high ?? "–")}</td>
                <td className="pr-3">{row.mid.toFixed(3)}</td>
                <td>{row.ok ? "True, so high = mid" : "False, so low = mid"}</td>
              </tr>
            ) : (
              <tr key={i}><td colSpan={4} className="text-muted">… {rows.length - 6} more …</td></tr>
            ),
          )}
        </tbody>
      </table>
      <p className="mt-2 text-base">
        Every True moves high, every False moves low. The loop then returns low, {traced.result !== undefined ? km(traced.result) : "?"}, and escapes(low) is {traced.result !== undefined && escapes(EARTH, traced.result) ? "True" : "False"}.
      </p>
    </div>
  );
}

/** The verified physics, from the same model the checker uses. */
function Energy() {
  const edge = escapeSpeed(EARTH);
  return (
    <div className="space-y-2 text-lg" data-testid="two-energy">
      <p className="font-mono">v = √(2GM/R) = {km(edge)}</p>
      <p>M is Earth&apos;s mass, R its radius. The rocket&apos;s mass cancels: ½mv² = GMm/R. A launch at {km(edge - 0.1)} falls back for a 1 kg rocket and for a 1,000 tonne rocket; at {km(edge + 0.1)} both escape.</p>
    </div>
  );
}

const SOURCE = {
  checker: "Checker: fixed rules on the real run",
  model: "Phi Diagnose: trained classifier, in this browser",
  written: "Written by PhyCode for this step",
};

const Tag: React.FC<{ kind: keyof typeof SOURCE }> = ({ kind }) => (
  <span className="ml-2 rounded bg-paper px-2 py-0.5 align-middle text-xs font-normal text-muted">{SOURCE[kind]}</span>
);

/** One student's explanation, Phi's reading of it, the step chosen, and whether that step worked. */
function Card({ label, text, finding, traced, model, testId }: { label: string; text: string; finding: Finding; traced?: CaseResult; model: DiagnoseModel; testId: string }) {
  const seen: Diagnosis = useMemo(() => diagnose(model, text, finding.id), [model, text, finding.id]);
  const words = lexical(text, finding.id);
  const ranked = useMemo(
    () => Object.entries(seen.scores).filter(([id]) => (model.allowed[finding.id] ?? []).includes(id) && id !== "clarify").sort((a, b) => b[1] - a[1]),
    [seen, model, finding.id],
  );
  const [tried, setTried] = useState<ActionId[]>([]);
  const [answer, setAnswer] = useState<string | null>(null);
  const first = seen.step as ActionId;
  const step: ActionId = tried.length ? tried[tried.length - 1] : first;
  const q = question(step);
  const right = answer !== null && q !== null && answer === q.right;
  // A wrong answer is evidence that this step did not land: Phi switches to the next step the run allows, never repeats one.
  const next = ranked.map(([id]) => id as ActionId).find((id) => id !== first && !tried.includes(id) && question(id));
  return (
    <article className={`${PANEL} space-y-4`} data-testid={testId}>
      <h4 className="text-2xl">{label}</h4>
      <div>
        <p className="text-sm uppercase tracking-wide text-muted">Explanation</p>
        <p className="text-lg italic">“{text}”</p>
      </div>
      <div data-testid={`${testId}-diagnosis`}>
        <p className="text-sm uppercase tracking-wide text-muted">
          Likely misconception <Tag kind="model" />
        </p>
        {seen.unsure ? (
          <p className="text-lg">Not sure{seen.reason ? ` (${{ short: "too few words", unknown: "no word it knows", weak: "nothing points clearly", mixed: "two ideas at once", close: "two steps too close" }[seen.reason]})` : ""}: Phi asks a question instead of guessing.{seen.two ? ` It would name two: “${REASONS[seen.two[0] as TeachId]}” and “${REASONS[seen.two[1] as TeachId]}”.` : ""}</p>
        ) : (
          <p className="text-lg font-semibold">{ACTIONS[first].name}</p>
        )}
        <ul className="mt-2 space-y-1 font-mono text-sm">
          {ranked.slice(0, 3).map(([id, score]) => (
            <li key={id} className="flex items-center gap-2">
              <span className="w-40 shrink-0 truncate font-sans">{ACTIONS[id as ActionId].name}</span>
              <span className="h-2 rounded bg-action" style={{ width: `${Math.max(4, Math.min(100, (score + 1.5) * 30))}px` }} aria-hidden="true" />
              <span>{score.toFixed(2)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-1 text-sm text-muted">
          Scores are SVM margins, not probabilities. Lead over the next step: {seen.gap.toFixed(2)}{seen.gap < 0.3 ? ", a close call" : ""}. Keyword matching alone would pick “{ACTIONS[words].name}”.
        </p>
      </div>
      <div>
        <p className="text-sm uppercase tracking-wide text-muted">
          {tried.length ? "Another way" : "Selected intervention"} <Tag kind="written" />
        </p>
        <p className="text-lg font-semibold" data-testid={`${testId}-step`}>{ACTIONS[step].name}</p>
        <p className="text-lg">{ACTIONS[step].written}</p>
        {step === "energy" && <Energy />}
        {(step === "interval" || step === "stopping") && <Interval traced={traced} />}
      </div>
      {q ? (
        <fieldset className="space-y-2" data-testid={`${testId}-check`}>
          <legend className="text-sm uppercase tracking-wide text-muted">Did it work? A new question, answered alone</legend>
          <p className="text-lg">{q.ask}</p>
          {q.options.map(([id, words]) => (
            <label key={id} className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded px-3 py-1 text-lg ${answer === id ? "bg-action text-onAction" : "bg-paper/70"}`}>
              <input type="radio" name={`${testId}-${step}`} checked={answer === id} onChange={() => setAnswer(id)} className="h-5 w-5" />
              {words}
            </label>
          ))}
          {answer !== null && (
            <div role="status" className="text-lg" data-testid={`${testId}-verdict`}>
              {right ? (
                <p>Right. {q.why} This is one answer, so it is a sign the step helped, not proof.</p>
              ) : (
                <>
                  <p>Not yet. {q.why}</p>
                  {next ? (
                    <button type="button" className={`${secondaryAction} mt-2`} data-testid={`${testId}-another`} onClick={() => { setTried((t) => [...t, next]); setAnswer(null); }}>
                      Phi tries another way: {ACTIONS[next].name}
                    </button>
                  ) : (
                    <p className="text-muted">Phi has no other step for this run. Ask for a hint or watch the replay of your own code.</p>
                  )}
                </>
              )}
            </div>
          )}
        </fieldset>
      ) : (
        <p className="text-lg">{ACTIONS.clarify.written}</p>
      )}
    </article>
  );
}

const TwoStudents: React.FC<{ open?: boolean }> = ({ open = false }) => {
  const [run, setRun] = useState<Run | null | "error">(null);
  const [model, setModel] = useState<DiagnoseModel | null | "missing">(null);
  const [draft, setDraft] = useState("");
  const [mine, setMine] = useState<string | null>(null);
  const [shown, setShown] = useState(open);
  useEffect(() => {
    if (!shown) return;
    let live = true;
    loadModel().then((m) => live && setModel(m ?? "missing"));
    runMission(SAME_CODE, FN, CASES).then((result) => {
      if (!live) return;
      const verdict = judge(result, CASES);
      const finding = verdict.findings[0];
      setRun(finding ? { finding, traced: "results" in result ? result.results[0] : undefined } : "error");
    });
    return () => {
      live = false;
    };
  }, [shown]);
  return (
    <section aria-labelledby="two-students" className="space-y-5" data-testid="two-students">
      <h3 id="two-students" className="text-3xl">Two students, the same code, different help</h3>
      <p className="max-w-4xl text-lg">
        Both students hand in this search. It returns the wrong end of the gap. They explain it differently, and Phi reads their words to choose different help. The two explanations are examples written by the PhyCode team, not real students. Write your own below.
      </p>
      {!shown ? (
        <button type="button" className={primaryAction} onClick={() => setShown(true)} data-testid="two-open">
          Run the code and compare
        </button>
      ) : (
        <>
          <div className={`${PANEL} grid gap-5 lg:grid-cols-2 [&>*]:min-w-0`}>
            <div>
              <p className="text-sm uppercase tracking-wide text-muted">The same code for both</p>
              <pre className="mt-2 overflow-x-auto rounded bg-paper p-3 font-mono text-base" data-testid="two-code">{SAME_CODE}</pre>
            </div>
            <div data-testid="two-run">
              <p className="text-sm uppercase tracking-wide text-muted">
                What the run showed <Tag kind="checker" />
              </p>
              {run === null ? (
                <p className="text-lg">Running the code on four planets…</p>
              ) : run === "error" ? (
                <p className="text-lg">The run could not be judged in this browser.</p>
              ) : (
                <>
                  <p className="mt-2 text-xl font-semibold">{run.finding.title}</p>
                  <p className="text-lg">{run.finding.evidence}</p>
                </>
              )}
            </div>
          </div>
          {model === "missing" && <p className="text-lg" role="status">Phi Diagnose could not load in this browser, so there is no diagnosis to compare. Phi would give written guidance instead.</p>}
          {run && run !== "error" && model && model !== "missing" && (
            <>
              <div className="grid gap-5 lg:grid-cols-2 [&>*]:min-w-0">
                {STUDENTS.map((s) => (
                  <Card key={s.id} label={s.label} text={s.text} finding={run.finding} traced={run.traced} model={model} testId={`two-${s.id}`} />
                ))}
              </div>
              <form
                className={`${PANEL} space-y-3`}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (draft.trim()) setMine(draft.trim());
                }}
              >
                <label htmlFor="two-mine" className="block text-xl font-semibold">Your explanation: why might this code return the wrong speed?</label>
                <textarea id="two-mine" data-testid="two-mine" value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} maxLength={400} className="w-full rounded bg-paper p-3 text-lg" placeholder="I thought…" />
                <button type="submit" className={secondaryAction} data-testid="two-ask">Ask Phi Diagnose</button>
                <p className="text-sm text-muted">Read in this browser only. Nothing you type here is sent or saved.</p>
              </form>
              {mine && <Card key={mine} label="You" text={mine} finding={run.finding} traced={run.traced} model={model} testId="two-you" />}
              <p className="max-w-4xl text-base text-muted">
                No chat model writes anything in this panel. On 150 test sentences written with AI help, Phi Diagnose taught in 98 cases and chose the right step in 89 of them. In the other 52 it asked a question instead. It has not been tested on real students yet, and it can be wrong.
              </p>
            </>
          )}
        </>
      )}
    </section>
  );
};

export default TwoStudents;
