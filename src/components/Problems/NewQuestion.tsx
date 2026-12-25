import { useState } from "react";
import Answers from "@/components/Investigate/Answers";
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
      <Answers
        row
        list={q.options.map((option, i) => ({ id: String(i), text: option, right: i === q.right, says: i === q.right ? q.yes : q.no }))}
        picked={picked === null ? null : String(picked)}
        pick={(id) => {
          setPicked(Number(id));
          setTries(tries + 1);
          if (Number(id) === q.right) onDone({ at: Date.now(), first: tries === 0, text: q.text, said: q.options[Number(id)] });
        }}
        label="Your answer"
        testId={() => "new-question-option"}
        saysId="new-question-said"
        disabled={right}
      />
    </div>
  );
}
