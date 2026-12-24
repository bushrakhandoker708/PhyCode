import { useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import type { Problem } from "@/problems/catalog";
import type { CodeMistake } from "@/problems/mistakes";
import { newQuestion } from "@/problems/transfer";

/** After a repair Phi asks about the same relationship in a new situation. The first try is what the Journal remembers. */
export default function NewQuestion({ p, m, onDone }: { p: Problem; m: CodeMistake; onDone: (check: NonNullable<CodeMistake["check"]>) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [tries, setTries] = useState(0);
  const q = m.seen ? newQuestion(p, m.seen.arg) : null;
  if (!q) return null;
  const right = picked === q.right;
  return (
    <div className="space-y-2 border-l-2 border-link pl-3" data-testid="new-question">
      <p className="text-sm font-semibold uppercase tracking-wider text-link">Phi checks the idea</p>
      <p className="text-lg">{q.text}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Your answer">
        {q.options.map((option, i) => (
          <button
            key={option}
            type="button"
            className={secondaryAction}
            aria-pressed={picked === i}
            disabled={right}
            onClick={() => {
              setPicked(i);
              setTries(tries + 1);
              if (i === q.right) onDone({ at: Date.now(), first: tries === 0, text: q.text, said: option });
            }}
            data-testid="new-question-option"
          >
            {option}
          </button>
        ))}
      </div>
      {picked !== null && (
        <p role="status" className="text-lg" data-testid="new-question-said">
          {right ? q.yes : q.no}
        </p>
      )}
    </div>
  );
}
