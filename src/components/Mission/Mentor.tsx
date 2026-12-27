import React, { useEffect, useRef, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import PhiAvatar from "@/components/Phi/PhiAvatar";
import WatchNext from "@/components/Phi/Video";
import { KIND_NAMES, type Finding } from "@/mission/escape";
import { waysFor, type Ways } from "@/mission/practice";
import { loadModel } from "@/mission/diagnoseModel";
import { ACTIONS, allowedFor, REASONS, type ActionId, type TeachId } from "@/mission/mentor";

const SENSE: [keyof Ways | "visual" | "practice", string][] = [
  ["simple", "Too complicated"],
  ["deeper", "Too basic"],
  ["visual", "Show me visually"],
  ["code", "I get the physics, not the code"],
  ["physics", "I get the code, not the physics"],
  ["other", "This diagnosis is wrong"],
  ["practice", "I want more practice"],
];

/**
 * Phi beside a failed run. It starts with what the run showed and one question, and gives more only when asked.
 * Each option is a real action: a hint, a smaller example, the replay, or nothing at all.
 */
export interface MentorReply {
  action: string;
  text: string;
  mode: "model" | "chosen" | "written";
  /** Who chose the step: Phi Diagnose in this browser, the language model, word matching on the server, or nobody (the run's own hint). */
  chosenBy?: "diagnose" | "model" | "words" | "none" | "short" | "student";
  model?: string;
  ms?: number;
  diagnosis?: { step: string; unsure: boolean; reason?: string; two?: string[]; gap: number; ms: number; version: number };
}

/** The visual step that goes with each teaching step. */
const VISUAL: Record<ActionId, string> = {
  energy: "Compare two launches",
  objective: "Watch which speeds my code tried",
  interval: "Watch low and high move",
  stopping: "Watch where my loop stopped",
  cost: "Count my launches",
  clarify: "Answer Phi's question",
};

/** Why Phi asked, in plain words. */
const ASKED: Record<string, string> = {
  unknown: "Phi didn't know any of these words yet",
  weak: "nothing in your words pointed clearly to one reason",
  close: "two reasons fitted your words almost equally well",
  mixed: "your words held two different ideas",
};

const Mentor: React.FC<{
  finding: Finding;
  onHint: () => void;
  onSmaller: () => void;
  onReplay: () => void;
  onExplain: (text: string) => Promise<MentorReply | null>;
  hintShown: boolean;
  /** The student chose the reason: Phi had asked, or had read their words wrongly. `was` is Phi's own choice. */
  onReason?: (step: TeachId, text: string, was: string) => void;
  /** "Did this make sense?" answers, so the page can count them and save practice. */
  onSense?: (choice: string) => void;
  /** Opens the two-rocket experiment, the visual step for a physics idea. */
  onExperiment?: () => void;
  /** Guided demo only: example reasons that fill the box. The student still sends them, and Phi Diagnose reads them like any words. */
  examples?: { label: string; text: string }[];
}> = ({ finding, onHint, onSmaller, onReplay, onExplain, onReason, hintShown, onSense, onExperiment, examples }) => {
  const [ready, setReady] = useState<boolean | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    let live = true;
    loadModel().then((model) => live && setReady(Boolean(model)));
    return () => {
      live = false;
    };
  }, []);
  const [sense, setSense] = useState<string | null>(null);
  const [alone, setAlone] = useState(false);
  const [text, setText] = useState("");
  const [reply, setReply] = useState<MentorReply | null>(null);
  const [busy, setBusy] = useState(false);
  /** The words this reply answers: the box may have changed since. */
  const [said, setSaid] = useState("");
  const [wrong, setWrong] = useState(false);
  const [video, setVideo] = useState(false);
  const teaching = allowedFor(finding.id).filter((id): id is TeachId => id !== "clarify");
  const asks = reply?.action === "clarify" && reply.chosenBy !== "student";
  // Phi's two best guesses when it asks; every other reason that this run allows when the student says it was wrong.
  const offered = !reply ? [] : wrong ? teaching.filter((id) => id !== reply.action) : asks ? ((reply.diagnosis?.two as TeachId[] | undefined) ?? []) : [];
  const choose = (step: TeachId) => {
    onReason?.(step, said, reply!.action);
    setReply({ ...reply!, action: step, text: ACTIONS[step].written, mode: "written", chosenBy: "student" });
    setWrong(false);
  };
  if (alone)
    return (
      <p className="text-lg text-muted">
        Phi is waiting. Run your code again when you are ready.{" "}
        <button type="button" className="font-semibold text-link underline" onClick={() => setAlone(false)}>
          Show Phi again
        </button>
      </p>
    );
  return (
    <aside className="rounded-lg bg-elevated/90 p-6 sm:p-8" aria-label="Phi about this run" data-testid="mentor">
      <div className="flex items-start gap-4">
        <PhiAvatar className="h-14 w-14 shrink-0" />
        <div className="space-y-3">
          <h3 className="text-2xl font-semibold">
            {finding.title} <span className="ml-2 align-middle text-sm font-normal text-muted" data-testid="mentor-kind">{KIND_NAMES[finding.kind]}</span>
          </h3>
          <p className="text-lg leading-relaxed">{finding.evidence}</p>
          {hintShown && (
            <div className="space-y-2 rounded bg-paper p-4 text-lg" data-testid="mentor-hint">
              <p className="font-semibold">{finding.question}</p>
              <p>Hint: {finding.hint}</p>
            </div>
          )}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        {!hintShown && (
          <button type="button" className={secondaryAction} onClick={onHint}>
            Give me a hint
          </button>
        )}
        <button type="button" className={secondaryAction} onClick={onReplay}>
          Watch my run
        </button>
      </div>
      <form
        className="mt-6 space-y-3" data-testid="explain"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!text.trim() || busy) return;
          setBusy(true);
          setWrong(false);
          setSaid(text.trim());
          setReply(await onExplain(text.trim()));
          setBusy(false);
        }}
      >
        <label htmlFor="explain" className="block text-lg font-semibold">
          Why did your code return this speed? Tell Phi in English, Bengali or Banglish.
        </label>
        <p className="text-sm text-muted" data-testid="diagnose-status">
          {ready === null ? "Loading Phi Diagnose…" : ready ? "Phi Diagnose · a small AI model we trained, running in your browser · experimental, and used only in this mission" : "Phi Diagnose could not load. Phi gives written guidance instead of a diagnosis."}
        </p>
        {examples && (
          <div className="flex flex-wrap items-center gap-2 text-sm" data-testid="example-reasons">
            <span className="text-muted">Example reasons:</span>
            {examples.map((example) => (
              <button key={example.label} type="button" className="min-h-[40px] rounded-full border border-line px-3 hover:border-action" onClick={() => setText(example.text)}>
                {example.label}
              </button>
            ))}
          </div>
        )}
        <textarea ref={field} id="explain" value={text} onChange={(e) => setText(e.target.value)} maxLength={400} rows={2} className="w-full rounded bg-paper p-3 text-lg" placeholder="I returned mid because…" />
        <button type="submit" className={secondaryAction} disabled={busy || !text.trim()}>
          {busy ? "Phi is reading…" : "Send to Phi"}
        </button>
      </form>
      {reply && (
        <div className="mt-4 space-y-3 rounded bg-paper p-4" data-testid="mentor-reply">
          {reply.chosenBy === "student" && (
            <p className="text-sm" data-testid="student-reason">
              <span className="font-semibold text-link">You said:</span> {REASONS[reply.action as TeachId]}.
            </p>
          )}
          {reply.diagnosis && reply.chosenBy !== "student" && (
            <p className="text-sm" data-testid="diagnosis">
              <span className="font-semibold text-link">Phi Diagnose</span>{" "}
              {reply.diagnosis.unsure
                ? reply.diagnosis.reason === "mixed"
                  ? "found two different ideas in your words, so it asks which one first."
                  : "was not sure what your words show, so it asks a question first."
                : `chose: ${ACTIONS[reply.diagnosis.step as ActionId]?.name ?? reply.diagnosis.step}.`}{" "}
            </p>
          )}
          <p className="text-lg leading-relaxed">{reply.text}</p>
          {offered.length > 0 && (
            <div className="space-y-2" data-testid="reasons">
              <p className="font-semibold">{wrong ? "Sorry. Which is closer to what you meant?" : "Which is closer to what you were thinking?"}</p>
              {offered.map((id) => (
                <button key={id} type="button" className="block min-h-[44px] w-full rounded border border-line px-4 py-2 text-left text-lg hover:border-action" onClick={() => choose(id)} data-testid={`reason-${id}`}>
                  {REASONS[id]}
                </button>
              ))}
              <button type="button" className="min-h-[44px] text-link underline" onClick={() => field.current?.focus()}>
                Something else: I&apos;ll say it another way
              </button>
            </div>
          )}
          {!asks && !wrong && teaching.length > 1 && reply.action in ACTIONS && (
            <button type="button" className="min-h-[44px] text-link underline" onClick={() => setWrong(true)} data-testid="not-meant">
              That&apos;s not what I meant
            </button>
          )}
          <details className="text-sm text-muted" data-testid="how-this-works">
            <summary className="min-h-[44px] cursor-pointer py-2 text-link">Phi&apos;s investigation</summary>
            <dl className="mb-3 grid gap-x-4 gap-y-2 text-base sm:grid-cols-[10rem_1fr]" data-testid="investigation">
              <dt className="font-semibold">Your run showed</dt>
              <dd>{finding.evidence}</dd>
              <dt className="font-semibold">Likely reason</dt>
              <dd>
                {reply.chosenBy === "student" ? `${REASONS[reply.action as TeachId]}. You chose this yourself.`
                  : reply.diagnosis && !reply.diagnosis.unsure ? `${REASONS[reply.diagnosis.step as TeachId]}. Read from your words, so it can be wrong.`
                    : reply.diagnosis ? `Not decided: ${ASKED[reply.diagnosis.reason ?? ""] ?? "your words didn't say enough to choose"}.` : "Not decided."}
              </dd>
              {reply.action in ACTIONS && (
                <>
                  <dt className="font-semibold">Next</dt>
                  <dd>{reply.action === "clarify" ? "One question, before any teaching." : `${VISUAL[reply.action as ActionId]}, then run your code again.`}</dd>
                </>
              )}
            </dl>
            {reply.diagnosis && (
              <p className="mb-2">
                Phi Diagnose is a small trained text classifier (model v{reply.diagnosis.version}), not a chat model. It read your words in this browser in {reply.diagnosis.ms < 1 ? "under 1" : Math.round(reply.diagnosis.ms)} ms and chose among the steps your run allows. It is experimental: it was tested on written examples, not yet on real students, so it can be wrong. Press “That’s not what I meant” if it is.
              </p>
            )}
          <p data-testid="reply-source">
            {reply.mode === "model"
              ? `${reply.chosenBy === "diagnose" ? "These words were written" : "This step was chosen and these words written"} by ${reply.model}, a language model on the owner's computer${reply.ms ? `, in ${(reply.ms / 1000).toFixed(1)} s` : ""}. The numbers come from your run, not from a model.`
              : reply.chosenBy === "student"
                ? "You chose the reason. The words are Phi's written guidance for it. Phi doesn't learn from this choice."
              : reply.mode === "chosen"
                ? `The words are Phi's written guidance for this step, because ${reply.model}'s own reply broke a rule.`
                : reply.chosenBy === "diagnose"
                  ? "The words are Phi's written guidance for this step."
                  : reply.chosenBy === "short"
                    ? "Too short to read, so Phi Diagnose was not run. Phi asks for a fuller explanation first."
                    : reply.chosenBy === "words"
                    ? "Phi's written guidance, chosen by matching your words. No trained model answered."
                    : "Phi's written hint for this run. No trained model answered."}
          </p>
          </details>
          {(ACTIONS as Record<string, unknown>)[reply.action] !== undefined && (
            <button
              type="button"
              className={secondaryAction}
              data-testid="visual-step"
              onClick={() => (reply.action === "energy" && onExperiment ? onExperiment() : reply.action === "clarify" ? field.current?.focus() : onReplay())}
            >
              {VISUAL[reply.action as ActionId]}
            </button>
          )}
          {reply.action in REASONS && !wrong && (
            <div>
              <button type="button" className="min-h-[44px] text-link underline" aria-expanded={video} onClick={() => setVideo((on) => !on)} data-testid="find-video">
                {video ? "Hide the video" : "Find a video on this"}
              </button>
              {video && (
                <WatchNext
                  topic={`step:${reply.action}`}
                  because={reply.chosenBy === "student" ? `You chose this reason: “${REASONS[reply.action as TeachId]}”.` : reply.diagnosis ? `Phi read this in your words, and it can be wrong: “${REASONS[reply.action as TeachId]}”.` : undefined}
                />
              )}
            </div>
          )}
        </div>
      )}
      <details className="mt-4" data-testid="mentor-more">
        <summary className="min-h-[44px] cursor-pointer py-2 text-lg text-link">More help</summary>
      <fieldset className="mt-3" data-testid="sense">
        <legend className="text-lg font-semibold">Did this make sense?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SENSE.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={sense === id}
              className={`min-h-[44px] rounded border px-3 text-base ${sense === id ? "border-action bg-action text-onAction" : "border-line bg-paper/60 hover:bg-paper"}`}
              onClick={() => {
                setSense(id);
                onSense?.(id);
                if (id === "visual") onReplay();
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {sense && sense !== "visual" && (
          <p className="mt-3 rounded bg-paper p-4 text-lg leading-relaxed" role="status" data-testid="sense-reply">
            {sense === "practice"
              ? "A practice card for this mistake is in your review list. It comes back tomorrow, then later each time you know it, and sooner when you forget."
              : sense === "other"
                ? `Thank you, that is counted. Another reading of your run: ${waysFor(finding.id).other} You can also tell Phi below what you meant.`
                : waysFor(finding.id)[sense as keyof Ways]}
          </p>
        )}
      </fieldset>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" className={secondaryAction} onClick={onSmaller}>
          Show me a smaller example
        </button>
        <button type="button" className={secondaryAction} onClick={() => setAlone(true)}>
          Let me try alone
        </button>
      </div>
      </details>
    </aside>
  );
};

export default Mentor;
