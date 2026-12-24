import React, { useEffect, useMemo, useState, type ComponentType } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import { CONCEPTS } from "@/problems/concepts";
import { EXPLAINERS } from "./index";
import type { ExplainerProps } from "./Short";

/** The explainer for a problem's first idea that has one. */
export function explainerFor(problemId: string) {
  const concept = CONCEPTS.find((c) => c.problems.includes(problemId) && EXPLAINERS[c.id]);
  return concept ? { id: concept.id, ...EXPLAINERS[concept.id] } : null;
}

/** "New here?": an optional short explainer, loaded only when asked for, that can be closed at any step. */
const ExplainerSlot: React.FC<{ problemId?: string; concept?: string }> = ({ problemId, concept }) => {
  const found = useMemo(() => (concept ? (EXPLAINERS[concept] ? { id: concept, ...EXPLAINERS[concept] } : null) : problemId ? explainerFor(problemId) : null), [concept, problemId]);
  const [open, setOpen] = useState(false);
  const [View, setView] = useState<ComponentType<ExplainerProps> | null>(null);
  useEffect(() => {
    if (!open || !found || View) return;
    let live = true;
    found.load().then((m) => live && setView(() => m.default));
    return () => {
      live = false;
    };
  }, [open, found, View]);
  if (!found) return null;
  return (
    <div className="my-3 space-y-3" data-testid="explainer-slot">
      <button type="button" className={secondaryAction} aria-expanded={open} onClick={() => setOpen((o) => !o)} data-testid="explainer-open">
        {open ? "Close the explanation" : `New here? ${found.title} (about ${found.minutes} min)`}
      </button>
      {open && <div className="rounded-lg border border-line p-3">{View ? <View onDone={() => setOpen(false)} /> : <p className="text-lg">Loading…</p>}</div>}
    </div>
  );
};
export default ExplainerSlot;
