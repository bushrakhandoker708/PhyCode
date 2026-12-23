import Link from "next/link";
import dynamic from "next/dynamic";
import React, { useEffect, useMemo, useState } from "react";
import { python } from "@codemirror/lang-python";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import { usePhiContext } from "@/components/Phi/PhiProvider";
import { MissionFeedbackForm } from "@/components/Pilot/Feedback";
import { editorTheme } from "@/components/Workspace/Playground/editorTheme";
import { runMission } from "@/mission/run";
import { CASES, FN, judgeFluid, STARTER, type FluidRun } from "@/pilot/fluid";
import { POST, PRE, type Question } from "@/pilot/questions";
import { consents, downloadMyAnswers, forgetParticipant, NO_CONSENT, saveConsents, sendStage, track, type Consents } from "@/pilot/store";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), { ssr: false, loading: () => <div className="h-64 rounded bg-surface" /> });
const EXTENSIONS = [python()];
const KEY = "phycode-pilot-v1";

interface Progress {
  joined: boolean;
  /** Only the fluid problem, outside the challenge: nothing is sent. */
  solo?: boolean;
  pre?: Record<string, number>;
  preMs?: number;
  post?: Record<string, number>;
  code: string;
  tries: number;
  solved: boolean;
  efficient: boolean;
  started: number;
}
const START: Progress = { joined: false, code: STARTER, tries: 0, solved: false, efficient: false, started: 0 };

const CONSENT_TEXT: [keyof Consents, string][] = [
  ["analytics", "Count anonymous steps, such as \"mission started\" or \"code run\", to see where people get stuck."],
  ["evaluation", "Store my answers to the short tests before and after, and whether I solved the last problem, for the evaluation."],
  ["shareText", "My written feedback may be read for research about learning."],
  ["training", "My written feedback may be used to train PhyCode's model for choosing teaching steps."],
  ["quote", "A short sentence of my feedback may be quoted, without any name."],
];

function Quiz({ questions, onDone, label }: { questions: Question[]; onDone: (answers: Record<string, number>) => void; label: string }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const complete = questions.every((q) => answers[q.id] !== undefined);
  return (
    <div className="space-y-6">
      {questions.map((q, n) => (
        <fieldset key={q.id} className={PANEL}>
          <legend className="text-lg font-semibold">
            {n + 1}. {q.ask}
          </legend>
          <div className="mt-3 space-y-2">
            {q.options.map((option, i) => (
              <label key={i} className="flex min-h-[44px] cursor-pointer items-start gap-3 text-lg">
                <input type="radio" className="mt-1.5 h-5 w-5" name={q.id} checked={answers[q.id] === i} onChange={() => setAnswers((a) => ({ ...a, [q.id]: i }))} />
                <span>{option}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <button type="button" className={primaryAction} disabled={!complete} onClick={() => onDone(answers)} data-testid={`${label}-done`}>
        Save my answers
      </button>
      <p className="text-muted">You see no score now, so the next part is not influenced by it.</p>
    </div>
  );
}

function Fluid({ progress, save }: { progress: Progress; save: (p: Partial<Progress>) => void }) {
  const [source, setSource] = useState(progress.code);
  const [running, setRunning] = useState(false);
  const [verdict, setVerdict] = useState<ReturnType<typeof judgeFluid> | null>(null);
  // Phi gives no help on this problem: it is the test of what you can do alone.
  usePhiContext(useMemo(() => ({ question: { id: "pilot-fluid", exam: true, answered: progress.solved } }), [progress.solved]));
  const submit = async () => {
    setRunning(true);
    const started = progress.started || Date.now();
    const run = await runMission<FluidRun>(source, FN, CASES.map(({ args, object }) => ({ args, object }) as never));
    const result = judgeFluid(run);
    setVerdict(result);
    setRunning(false);
    const tries = progress.tries + 1;
    save({ code: source, tries, started, solved: progress.solved || result.correct, efficient: progress.efficient || result.efficient });
    if (result.correct && !progress.solved) {
      track("transfer_completed", "fluid");
      track("assessment_completed", "fluid");
      if (!progress.solo && consents().evaluation) void sendStage("transfer", { correct: true, efficient: result.efficient, help: false, calls: result.rows.reduce((s, r) => s + r.calls, 0), ms: Math.min(Date.now() - started, 999999) });
    }
  };
  return (
    <div className="space-y-5">
      <div className={PANEL}>
        <p className="text-lg leading-relaxed">
          A sealed object is held under the surface of different fluids. It stays up, floating or hanging still, when the buoyant force is at least its weight:
        </p>
        <p className="my-3 font-mono text-lg">ρ_fluid · g · V ≥ ρ_object · g · V, so ρ_fluid ≥ ρ_object</p>
        <p className="text-lg leading-relaxed">
          You get a list of fluid densities in kg/m³, sorted from small to large. <code>floats(rho)</code> runs the force check for one fluid. Write <code>{FN}(densities)</code>: return the lightest fluid in the list that holds the object up, or <code>None</code> if none does. Equal densities count as holding it up. Use as few calls of <code>floats</code> as you can.
        </p>
        <p className="mt-3 text-muted">Simplified: a rigid object fully under water, still fluids that do not mix, no surface tension. Phi is quiet in this part, and no hints are shown.</p>
      </div>
      <CodeMirror value={source} onChange={setSource} theme={editorTheme} extensions={EXTENSIONS} minHeight="240px" style={{ fontSize: 17 }} aria-label="Python code for the fluid problem" basicSetup={{ foldGutter: false, autocompletion: false }} />
      <button type="button" className={primaryAction} onClick={submit} disabled={running} data-testid="run-fluid">
        {running ? "Testing…" : "Test my function"}
      </button>
      {verdict && (
        <div className={PANEL} aria-live="polite">
          <p className="text-xl font-semibold" data-testid="fluid-verdict">{verdict.message}</p>
          {verdict.rows.length > 0 && (
            <ul className="mt-3 space-y-1 text-lg">
              {verdict.rows.map((r) => (
                <li key={r.name}>
                  {r.ok ? "Right" : "Not right"}: {r.name}, {r.calls} {r.calls === 1 ? "call" : "calls"} of floats
                  {verdict.correct ? ` (halving needs about ${r.budget})` : ""}.
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <fieldset className={PANEL}>
        <legend className="text-lg font-semibold">If the densities were not sorted, could you still search them by halving?</legend>
        <p className="mt-2 text-lg">Think about it, then open the answer.</p>
        <details className="mt-2 text-lg">
          <summary className="cursor-pointer text-link">Show the answer</summary>
          No. One test in the middle tells you nothing about the fluids on either side, so you would have to test every fluid, or sort the list first.
        </details>
      </fieldset>
    </div>
  );
}

export default function Pilot() {
  const [progress, setProgress] = useState<Progress>(START);
  const [given, setGiven] = useState<Consents>(NO_CONSENT);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let saved = START;
    try {
      saved = { ...START, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
    } catch {}
    // A link straight to the problem opens it without joining the challenge.
    setProgress(!saved.joined && window.location.hash === "#fluid" ? { ...saved, joined: true, solo: true, pre: {}, post: {} } : saved);
    setGiven(consents());
    setReady(true);
  }, []);
  const save = (patch: Partial<Progress>) =>
    setProgress((p) => {
      const next = { ...p, ...patch };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  const join = () => {
    saveConsents(given);
    track("assessment_started", "pilot");
    if (given.evaluation) void sendStage("consent", { consents: { ...given } });
    save({ joined: true, started: Date.now() });
  };
  const leave = () => {
    if (!confirm("Leave the challenge? Your answers in this browser are removed, and you get a new random id, so nothing sent before can be linked to you again.")) return;
    forgetParticipant();
    localStorage.removeItem(KEY);
    setGiven(NO_CONSENT);
    setProgress(START);
  };

  return (
    <LearnFrame title="Learning challenge" lead="Can execution-grounded help teach you an algorithm well enough to use it in a different physics problem? Try it and help us find out." path={[{ name: "Missions", href: "/practice" }]}>
      {!ready ? (
        <p className="text-xl text-muted">Loading…</p>
      ) : !progress.joined ? (
        <section className="max-w-3xl space-y-5" aria-labelledby="join">
          <h2 id="join" className="text-4xl">What you will do</h2>
          <ol className="list-decimal space-y-2 pl-6 text-lg">
            <li>Answer four short questions (about 3 minutes).</li>
            <li>Play Escape from Earth (about 30 to 45 minutes, an estimate).</li>
            <li>Answer four new questions on the same ideas (about 3 minutes).</li>
            <li>Solve one new physics problem alone, without hints (about 10 minutes).</li>
            <li>Tell us how it went, if you like.</li>
          </ol>
          <p className="text-lg">You need no account, and we never ask for your name, email or school. You get a random id that is kept in this browser. Taking part is optional: everything on PhyCode works the same if you say no to all of this, and you can stop at any time.</p>
          <p className="text-lg">This is a small volunteer pilot run by the PhyCode developer. It is not a university study and has no ethics approval. It is for adults (18 or over) only.</p>
          <fieldset className={PANEL}>
            <legend className="text-lg font-semibold">Your choices (all start switched off)</legend>
            <label className="mt-3 flex min-h-[44px] items-start gap-3 text-lg">
              <input type="checkbox" className="mt-1.5 h-5 w-5" checked={given.adult} onChange={(e) => setGiven({ ...given, adult: e.target.checked })} data-testid="consent-adult" />
              <span>I am 18 or older.</span>
            </label>
            {CONSENT_TEXT.map(([key, text]) => (
              <label key={key} className="mt-2 flex min-h-[44px] items-start gap-3 text-lg">
                <input type="checkbox" className="mt-1.5 h-5 w-5" checked={given[key]} onChange={(e) => setGiven({ ...given, [key]: e.target.checked })} data-testid={`consent-${key}`} />
                <span>{text}</span>
              </label>
            ))}
            <p className="mt-3 text-muted">
              What is stored and how to remove it: <Link href="/privacy" className={TEXT_LINK}>Privacy</Link>. Without the evaluation choice your answers stay in this browser only.
            </p>
          </fieldset>
          <button type="button" className={primaryAction} disabled={!given.adult} onClick={join} data-testid="join">
            Start the challenge
          </button>
          {!given.adult && <p className="text-muted">The challenge is for adults. Everything else on PhyCode is open to you without it.</p>}
        </section>
      ) : (
        <div className="space-y-12">
          {progress.solo && <p className="text-lg">You are trying the problem on its own. Nothing is sent, and your code stays in this browser.</p>}
          {!progress.solo && (<>
          <section aria-labelledby="pre">
            <h2 id="pre" className="text-4xl">1. Before the mission</h2>
            {progress.pre ? (
              <p className="mt-3 text-lg">Saved. Thank you.</p>
            ) : (
              <div className="mt-5">
                <Quiz
                  label="pre"
                  questions={PRE}
                  onDone={(pre) => {
                    const ms = Date.now() - (progress.started || Date.now());
                    save({ pre, preMs: ms });
                    if (consents().evaluation) void sendStage("pre", { answers: pre, ms: Math.min(ms, 999999) });
                  }}
                />
              </div>
            )}
          </section>
          {progress.pre && (
            <section aria-labelledby="mission">
              <h2 id="mission" className="text-4xl">2. The mission</h2>
              <p className="mt-3 text-lg">Play Escape from Earth to the end, then come back here. Your answers here are kept.</p>
              <Link href="/mission/escape-from-earth" className={`${primaryAction} mt-4`}>
                Open Escape from Earth
              </Link>
            </section>
          )}
          {progress.pre && (
            <section aria-labelledby="post">
              <h2 id="post" className="text-4xl">3. After the mission</h2>
              {progress.post ? (
                <p className="mt-3 text-lg">Saved. Thank you.</p>
              ) : (
                <div className="mt-5">
                  <p className="mb-4 text-lg text-muted">Answer these when you have finished the mission.</p>
                  <Quiz
                    label="post"
                    questions={POST}
                    onDone={(post) => {
                      save({ post });
                      if (consents().evaluation) void sendStage("post", { answers: post });
                    }}
                  />
                </div>
              )}
            </section>
          )}
          </>)}
          {progress.post && (
            <section aria-labelledby="fluid" id="fluid" className="scroll-mt-8">
              <h2 className="text-4xl" id="fluid-title">4. A new problem, alone</h2>
              <div className="mt-5">
                <Fluid progress={progress} save={save} />
              </div>
            </section>
          )}
          {progress.post && !progress.solo && (
            <section aria-labelledby="fb">
              <h2 id="fb" className="text-4xl">5. How was it?</h2>
              <div className="mt-5 max-w-3xl">
                <MissionFeedbackForm mission="pilot" />
              </div>
            </section>
          )}
          {!progress.solo && (
            <p className="max-w-3xl text-lg">
              Your answers are also kept in this browser.{" "}
              <button type="button" className="font-semibold text-link underline" onClick={downloadMyAnswers} data-testid="download-answers">
                Download my answers
              </button>{" "}
              if the person who invited you asked for the file. It holds a random id, not your name.
            </p>
          )}
          <p>
            <button type="button" className="text-muted underline" onClick={leave}>
              {progress.solo ? "Close the problem and forget my code in this browser" : "Leave the challenge and forget my answers in this browser"}
            </button>
          </p>
        </div>
      )}
      {!progress.joined && ready && (
        <section className="mt-12 max-w-3xl" aria-labelledby="alone">
          <h2 id="alone" className="text-3xl">Only want the physics problem?</h2>
          <p className="mt-2 text-lg">You can do the mission without the challenge: <Link href="/mission/escape-from-earth" className={TEXT_LINK}>Escape from Earth</Link>.</p>
          <button type="button" className={`${secondaryAction} mt-3`} onClick={() => save({ joined: true, solo: true, pre: {}, post: {} })}>
            Try the fluid problem without the challenge
          </button>
        </section>
      )}
    </LearnFrame>
  );
}
