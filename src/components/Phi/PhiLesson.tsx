import React from "react";
import { canTeach, type Focus } from "@/phi/lesson";
import PhiAvatar from "./PhiAvatar";
import { usePhi } from "./PhiProvider";

/** "I don't understand this": Phi explains exactly this equation, letter or explainer, with the numbers on the screen at this moment. */
const PhiLesson: React.FC<{ focus: Focus; label?: string; className?: string }> = ({ focus, label = "I don't understand this", className = "" }) => {
  const { ask } = usePhi();
  if (!canTeach(focus)) return null;
  return (
    <button type="button" onClick={() => ask({ intent: "lesson", arg: "unclear", focus }, focus.part ? `${label}: ${focus.part}` : label)} className={`inline-flex min-h-[44px] items-center gap-2 px-1 font-medium text-link underline decoration-action/50 underline-offset-4 hover:decoration-2 ${className}`} data-testid="phi-unclear">
      <PhiAvatar className="h-8 w-8 shrink-0" />
      {label}
    </button>
  );
};
export default PhiLesson;
