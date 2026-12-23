import React, { useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import PhiAvatar from "@/components/Phi/PhiAvatar";
import { KIND_NAMES, type Finding } from "@/mission/escape";
import { waysFor, type Ways } from "@/mission/practice";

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
  model?: string;
  ms?: number;
}

const Mentor: React.FC<{
  finding: Finding;
  onHint: () => void;
  onSmaller: () => void;
  onReplay: () => void;
  onExplain: (text: string) => Promise<MentorReply | null>;
  hintShown: boolean;
  /** "Did this make sense?" answers, so the page can count them and save practice. */
  onSense?: (choice: string) => void;
}> = ({ finding, onHint, onSmaller, onReplay, onExplain, hintShown, onSense }) => {
  const [sense, setSense] = useState<string | null>(null);
  const [alone, setAlone] = useState(false);
  const [text, setText] = useState("");
  const [reply, setReply] = useState<MentorReply | null>(null);
  const [busy, setBusy] = useState(false);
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
          <p className="text-lg font-semibold leading-relaxed">{finding.question}</p>
          {hintShown && (
            <p className="rounded bg-paper p-4 text-lg" data-testid="mentor-hint">
              Hint: {finding.hint}
            </p>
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
      <form
        className="mt-6 space-y-3"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!text.trim() || busy) return;
          setBusy(true);
          setReply(await onExplain(text.trim()));
          setBusy(false);
        }}
      >
        <label htmlFor="explain" className="block text-lg font-semibold">
          Or tell Phi what you were thinking, in any language
        </label>
        <textarea id="explain" value={text} onChange={(e) => setText(e.target.value)} maxLength={400} rows={2} className="w-full rounded bg-paper p-3 text-lg" placeholder="I returned mid because…" />
        <button type="submit" className={secondaryAction} disabled={busy || !text.trim()}>
          {busy ? "Phi is reading…" : "Send to Phi"}
        </button>
      </form>
      </details>
      {reply && (
        <div className="mt-4 rounded bg-paper p-4" data-testid="mentor-reply">
          <p className="text-lg leading-relaxed">{reply.text}</p>
          <p className="mt-2 text-sm text-muted">
            {reply.mode === "model" ? `Written by ${reply.model} on this computer${reply.ms ? ` in ${(reply.ms / 1000).toFixed(1)} s` : ""}. The numbers come from your run, not from the model.` : reply.mode === "chosen" ? `${reply.model} chose this step from your words. The words are Phi's written guidance, because the model's own reply broke a rule.` : "Phi's written guidance. No AI model answered."}
          </p>
        </div>
      )}
    </aside>
  );
};

export default Mentor;
