import React, { useEffect, useMemo, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import { usePhiContext } from "@/components/Phi/PhiProvider";
import type { Question } from "@/learn/questions";

/** One question. The first answer is final for the record; afterwards the reason is shown. */
const QuestionCard: React.FC<{ question: Question; label?: string; onAnswer?: (right: boolean) => void; next?: { text: string; go: () => void }; /** Phi stays silent until this is answered. */ exam?: boolean; /** Somebody else tells Phi about this question. */ quiet?: boolean }> = ({ question, label = "New question, without hints", onAnswer, next, exam = false, quiet }) => {
  const [chosen, setChosen] = useState<number | null>(null);
  useEffect(() => setChosen(null), [question.id]);
  const answered = chosen !== null;
  usePhiContext(useMemo(() => (quiet ? null : { question: { id: question.id, exam, answered } }), [question.id, exam, answered, quiet]));
  const right = chosen === question.right;
  return (
    <section className="border border-line bg-surface/70 p-5 sm:p-6" data-testid="question" aria-label={label}>
      <p className="text-sm font-medium text-link">{label}</p>
      <p className="mt-2 text-lg leading-relaxed">{question.text}</p>
      {question.code && <pre className="night mt-3 overflow-x-auto rounded bg-paper p-4 font-mono">{question.code}</pre>}
      <div className="mt-4 grid gap-2">
        {question.options.map((option, i) => {
          const mark = chosen === null ? "" : i === question.right ? "border-success" : i === chosen ? "border-danger" : "opacity-60";
          return (
            <button
              key={option}
              type="button"
              disabled={chosen !== null}
              onClick={() => {
                setChosen(i);
                onAnswer?.(i === question.right);
              }}
              className={`flex min-h-[48px] items-center justify-between gap-4 rounded border border-[#8D824F] px-4 py-2 text-left enabled:hover:border-link enabled:hover:bg-elevated ${mark}`}
            >
              <span className={/[*/^=()]/.test(option) ? "font-mono" : ""}>{option}</span>
              {chosen !== null && i === question.right && <span className="text-sm text-success">Right</span>}
              {chosen === i && !right && <span className="text-sm text-danger">Your answer</span>}
            </button>
          );
        })}
      </div>
      <div role="status">
        {chosen !== null && (
          <p className="mt-4">
            <strong className={right ? "text-success" : "text-danger"}>{right ? "Right. " : "Not yet. "}</strong>
            {question.why}
          </p>
        )}
      </div>
      {chosen !== null && next && (
        <button type="button" onClick={next.go} className={`${secondaryAction} mt-4`}>
          {next.text}
        </button>
      )}
    </section>
  );
};

export default QuestionCard;
