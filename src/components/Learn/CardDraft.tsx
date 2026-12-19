import React, { useEffect, useState } from "react";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import { equationById, pythonFor } from "@/learn/equations";
import type { Learn, Mistake } from "@/learn/store";
import { PANEL } from "./LearnFrame";

export const FIELD = "mt-1 w-full rounded border border-[#8D824F] bg-paper px-3 py-2 text-ink";

const draftOf = (mistake: Mistake, repaired: string) => {
  const line = mistake.wrote.replace(/^return\s+/, "");
  const fixed = repaired || pythonFor(equationById(mistake.equation)!).split("return ")[1];
  return { front: `I wrote: ${line}\nWhat is wrong with it, and how do I write it?`, back: `${mistake.what}\nWrite: ${fixed}` };
};

/** A revision card made from the student's own mistake. They read it, may change it, and decide whether to keep it. */
const CardDraft: React.FC<{ learn: Learn; mistake: Mistake; repaired?: string }> = ({ learn, mistake, repaired = "" }) => {
  const [text, setText] = useState(() => draftOf(mistake, repaired));
  useEffect(() => setText(draftOf(mistake, repaired)), [mistake.id, repaired]); // eslint-disable-line react-hooks/exhaustive-deps -- a new count on the same mistake must not undo the student's edits
  const id = `mistake:${mistake.id}`;
  const kept = learn.data?.cards.some((card) => card.id === id);
  return (
    <section className={PANEL} data-testid="card-draft">
      <h3 className="text-2xl">{kept ? "Your revision card is saved" : "Keep a revision card about this mistake"}</h3>
      {kept ? (
        <p className="mt-2">It comes back today, and then after longer and longer breaks while you remember it.</p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="text-sm text-muted">
              Question
              <textarea rows={5} value={text.front} onChange={(e) => setText({ ...text, front: e.target.value })} className={FIELD} />
            </label>
            <label className="text-sm text-muted">
              Answer
              <textarea rows={5} value={text.back} onChange={(e) => setText({ ...text, back: e.target.value })} className={FIELD} />
            </label>
          </div>
          <button
            type="button"
            disabled={!text.front.trim() || !text.back.trim()}
            className={`${primaryAction} mt-4 disabled:opacity-60`}
            onClick={() => learn.addCards([{ id, source: "mistake", concept: mistake.concept, href: `/practice/debug?model=${mistake.equation}`, from: "Your own mistake", front: text.front.trim(), back: text.back.trim() }])}
          >
            Save this card
          </button>
        </>
      )}
    </section>
  );
};

export default CardDraft;
