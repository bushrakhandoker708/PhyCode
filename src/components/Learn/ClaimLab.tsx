import React, { useEffect, useMemo, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import PhiHelp from "@/components/Phi/PhiHelp";
import { usePhiContext } from "@/components/Phi/PhiProvider";
import type { Claim, Trial } from "@/learn/claims";
import { equationById } from "@/learn/equations";
import { show } from "@/learn/expr";
import { questionById } from "@/learn/questions";
import type { Learn } from "@/learn/store";
import Debugger from "./Debugger";
import { PANEL } from "./LearnFrame";
import QuestionCard from "./QuestionCard";

const GUESSES = ["It is true", "It is not always true", "I cannot tell yet"];
const NEEDED = 3;
const VERDICTS: { text: string; holds: boolean | null }[] = [{ text: "The claim holds", holds: true }, { text: "It does not always hold", holds: false }, { text: "This evidence cannot decide it", holds: null }];
const GUESS_HOLDS = [true, false, null];
const SURE = ["Not sure", "Fairly sure", "Very sure"];

/** `right` says whether the chosen option fits, so the chosen button carries a sign and a colour, not colour alone. */
const Choice: React.FC<{ options: string[]; chosen: number | null; onChoose: (i: number) => void; locked?: boolean; right?: boolean }> = ({ options, chosen, onChoose, locked, right }) => (
  <div className="mt-4 flex flex-wrap gap-3">
    {options.map((option, i) => (
      <button key={option} type="button" aria-pressed={chosen === i} disabled={locked} onClick={() => onChoose(i)} className={`${secondaryAction} !min-h-[48px] text-left disabled:cursor-default ${chosen === i ? (right === undefined ? "!border-link !bg-elevated" : right ? "!border-success !bg-elevated" : "!border-danger !bg-elevated") : locked ? "opacity-60" : ""}`}>
        {chosen === i && right !== undefined && <span aria-hidden="true">{right ? "✓ " : "✗ "}</span>}
        {option}
      </button>
    ))}
  </div>
);

const Step: React.FC<{ n: number; title: string; children: React.ReactNode }> = ({ n, title, children }) => (
  <section className={PANEL}>
    <h3 className="flex items-center gap-3 text-2xl">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-action font-sans text-base font-bold text-onAction">{n}</span>
      {title}
    </h3>
    {children}
  </section>
);

/** Predict, test, decide, explain, repair, then something new. Nobody is told the answer before they have evidence. */
const ClaimLab: React.FC<{ claim: Claim; learn: Learn; onFinish?: () => void }> = ({ claim, learn, onFinish }) => {
  const [guess, setGuess] = useState<number | null>(null);
  const [sure, setSure] = useState<number | null>(null);
  const [values, setValues] = useState<Record<string, number>>({});
  const [trials, setTrials] = useState<(Trial & { at: string })[]>([]);
  const [verdict, setVerdict] = useState<number | null>(null);
  const [reason, setReason] = useState<number | null>(null);

  useEffect(() => {
    setGuess(null);
    setSure(null);
    setTrials([]);
    setVerdict(null);
    setReason(null);
    setValues(Object.fromEntries(claim.inputs.map(({ id, start }) => [id, start])));
  }, [claim]);

  const found = trials.some(({ agrees }) => agrees === false);
  const open = trials.some(({ agrees }) => agrees === null);
  const different = new Set(trials.map(({ at }) => at)).size;
  const enough = found || different >= NEEDED;
  const right = verdict !== null && VERDICTS[verdict].holds === claim.holds;
  const measure = () => {
    const at = claim.inputs.map(({ id, symbol, unit, name }) => (id === "air" ? (values.air ? "with air" : "no air") : `${symbol || name} = ${show(values[id])}${unit === "°" ? "°" : unit && unit !== "radii" ? ` ${unit}` : ""}`)).join(", ");
    setTrials([{ ...claim.run(values), at }, ...trials]);
    if (verdict !== null && !right) setVerdict(null);
  };
  const question = questionById(claim.question)!;
  const solved = right && reason === claim.reason;
  const tests = trials.length;
  usePhiContext(useMemo(() => ({ claim: { id: claim.id, tests, done: solved }, concept: claim.concept, unsaved: tests && !solved ? `You have ${tests} ${tests === 1 ? "test" : "tests"} of this claim.` : undefined }), [claim, tests, solved]));

  return (
    <div className="space-y-6" data-testid="claim">
      <blockquote className="border-l-4 border-action bg-surface/70 px-6 py-5">
        <p className="text-sm text-muted">A prepared example of something an AI might say. Not a live answer.</p>
        <p className="mt-2 font-heading text-3xl leading-tight">“{claim.claim}”</p>
        <p className="mt-3 text-muted">Why it sounds right: {claim.sounds}</p>
      </blockquote>

      {!solved && <PhiHelp asks={[{ label: "How do I test this?", intent: "hint" }, { label: "Explain the idea simply", intent: "concept", arg: claim.concept }]} />}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Step n={1} title="What do you think?">
            <Choice options={GUESSES} chosen={guess} onChoose={setGuess} locked={trials.length > 0} />
            {guess !== null && (
              <>
                <p className="mt-5 text-muted" id="sure">How sure are you?</p>
                <div role="group" aria-labelledby="sure">
                  <Choice options={SURE} chosen={sure} onChoose={setSure} locked={trials.length > 0} />
                </div>
              </>
            )}
          </Step>
          {guess !== null && (
            <Step n={2} title="Choose a test">
              <div className="mt-4 space-y-4">
                {claim.inputs.map(({ id, symbol, name, unit, min, max, step }) => (
                  <div key={id}>
                    <label htmlFor={`claim-${id}`} className="flex items-baseline justify-between gap-3">
                      <span>{id === "air" ? "Air" : name}</span>
                      <span className="font-mono">{id === "air" ? (values.air ? "with air" : "no air") : `${symbol} = ${show(values[id])} ${unit}`}</span>
                    </label>
                    <input id={`claim-${id}`} type="range" min={min} max={max} step={step} value={values[id] ?? min} onChange={(event) => setValues({ ...values, [id]: Number(event.target.value) })} className="h-9 w-full cursor-pointer accent-link" />
                  </div>
                ))}
              </div>
              <button type="button" onClick={measure} className={`${primaryAction} mt-4`}>
                Run my experiment
              </button>
              <p className="mt-3 text-sm text-muted">The measurement is calculated from the accepted law. It is not data from a real instrument.</p>
            </Step>
          )}
        </div>

        <div className="space-y-6">
          {guess !== null && (
            <Step n={3} title="Compare with the evidence">
              {trials.length === 0 ? (
                <p className="mt-3 text-muted">Your experiments appear here.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left" data-testid="trials">
                    <thead className="text-sm text-muted">
                      <tr>
                        <th className="pb-2 pr-4 font-medium">Test</th>
                        <th className="pb-2 pr-4 font-medium">The claim says</th>
                        <th className="pb-2 pr-4 font-medium">Measured</th>
                        <th className="pb-2 font-medium">Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trials.map(({ at, claimed, measured, agrees }, i) => (
                        <tr key={trials.length - i} className="border-t border-line">
                          <td className="py-2 pr-4">{at}</td>
                          <td className="py-2 pr-4">{claimed}</td>
                          <td className="py-2 pr-4">{measured}</td>
                          <td className={`py-2 font-medium ${agrees ? "text-success" : agrees === null ? "text-amber" : "text-danger"}`}>{agrees ? "Agrees" : agrees === null ? "Cannot tell" : "Differs"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Step>
          )}
          {trials.length > 0 && (
            <Step n={4} title="Decide">
              {!enough ? (
                <p className="mt-3 text-muted">
                  One agreement is not much evidence. Try very different numbers: {NEEDED - different} more {NEEDED - different === 1 ? "test" : "tests"}, or one that disagrees.
                </p>
              ) : (
                <>
                  <Choice options={VERDICTS.map(({ text }) => text)} chosen={verdict} onChoose={setVerdict} locked={right} right={verdict === null ? undefined : right} />
                  {verdict !== null && !right && (
                    <p className="mt-4" role="status">
                      <strong className="text-danger"><span aria-hidden="true">✗ </span>Not this one.</strong> <span className="text-muted">You said: “{VERDICTS[verdict].text}”.</span> 
                      {claim.holds === null ? (open ? "Your tests came back as “cannot tell”. What can you honestly say then?" : "Read the two ranges in your tests. Can they be told apart?") : claim.holds ? (verdict === 2 ? "You moved the sliders over the whole range and nothing disagreed. Is there also a reason why it must hold?" : "None of your tests disagrees with the claim. Which test would show that it fails?") : found ? "One of your tests disagrees. One real counterexample is enough." : "Your tests so far agree, but they are close together. Move every slider far from its start and test again."}
                    </p>
                  )}
                </>
              )}
            </Step>
          )}
          {right && (
            <Step n={5} title={claim.ask}>
              <Choice options={claim.reasons} chosen={reason} onChoose={setReason} locked={reason === claim.reason} right={reason === null ? undefined : reason === claim.reason} />
              {reason !== null && (
                <p className="mt-4" role="status">
                  {reason === claim.reason ? (
                    <>
                      <strong className="text-success"><span aria-hidden="true">✓ </span>Yes, that fits.</strong> <span className="text-muted">You said: “{claim.reasons[reason]}”.</span> {claim.verdictWhy}
                      {guess !== null && (
                        <span className="mt-3 block text-muted" data-testid="before-after">
                          Before the tests you said “{GUESSES[guess]}”{sure !== null && `, and you were ${SURE[sure].toLowerCase()}`}. {GUESS_HOLDS[guess] === claim.holds ? "The evidence agrees with you." : "The evidence changed your answer. That is what evidence is for."}
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      <strong className="text-danger"><span aria-hidden="true">✗ </span>Not this one.</strong> <span className="text-muted">You said: “{claim.reasons[reason]}”.</span> Compare two of your tests that differ in only one number.
                    </>
                  )}
                </p>
              )}
            </Step>
          )}
        </div>
      </div>

      {solved && (
        <>
          {claim.repair && (
            <section>
              <h3 className="mb-4 text-3xl">Repair the model</h3>
              <Debugger equation={equationById(claim.repair.equation)!} start={claim.repair.code} learn={learn} place={`claim:${claim.id}`} />
            </section>
          )}
          <QuestionCard
            question={question}
            exam
            label="Now something new, on your own"
            onAnswer={(ok) => {
              learn.answer(question, ok);
              learn.finishClaim(claim.id, ok);
              onFinish?.();
            }}
          />
        </>
      )}
    </div>
  );
};

export default ClaimLab;
