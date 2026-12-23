import React from "react";
import type { Intent } from "@/phi/route";
import PhiAvatar from "./PhiAvatar";
import { usePhi } from "./PhiProvider";

/** Help beside the thing it is about. Each button asks Phi one fixed question. */
const PhiHelp: React.FC<{ asks: { label: string; intent: Intent; arg?: string }[]; className?: string }> = ({ asks, className = "" }) => {
  const { ask } = usePhi();
  return (
    <div role="group" aria-label="Ask Phi" className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${className}`} data-testid="phi-help">
      <PhiAvatar className="h-9 w-9 shrink-0" />
      {asks.map(({ label, intent, arg }) => (
        <button key={label} type="button" onClick={() => ask({ intent, arg }, label)} className="min-h-[44px] px-2 font-medium text-link underline decoration-action/50 underline-offset-4 hover:decoration-2">
          {label}
        </button>
      ))}
    </div>
  );
};

export default PhiHelp;
