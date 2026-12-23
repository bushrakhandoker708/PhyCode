import React, { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

const CHANGE_MS = 3600;

/** The two endings of the search: one return line sends the rocket away, the other brings it back. */
const ENDS = [
  { line: "return hi", note: "11.19 km/s · escapes", path: "M34 96 C 60 66, 110 34, 162 10", good: true },
  { line: "return lo", note: "11.18 km/s · falls back", path: "M34 96 C 56 52, 96 34, 114 44 C 130 54, 122 84, 96 104", good: false },
];

/**
 * A short loop on the first page: one line of a student's function decides whether the rocket escapes.
 * It is an illustration of the mission, drawn from the mission's own numbers for Earth, not a recording of a run.
 */
const MissionLoop: React.FC = () => {
  const reduced = useReducedMotion();
  const [k, setK] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setK((n) => (n + 1) % ENDS.length), CHANGE_MS);
    return () => clearInterval(id);
  }, [reduced]);
  const end = ENDS[k];
  return (
    <figure className="sheet mt-8 max-w-md border border-line p-4" data-testid="mission-loop">
      <div className="flex items-center gap-3">
        <pre className="min-w-0 flex-1 whitespace-pre font-mono text-[12px] leading-relaxed text-ink sm:text-[13px]" aria-hidden="true">
          {"def escape(lo, hi, eps):\n  while hi - lo > eps:\n    mid = (lo + hi) / 2\n    ...\n  "}
          <span className={`rounded px-1 ${end.good ? "bg-action/25 text-link" : "bg-[rgb(180_80_60/0.3)] text-ink"}`}>{end.line}</span>
        </pre>
        <svg viewBox="0 0 170 120" className="h-24 w-28 shrink-0 text-link sm:h-28 sm:w-36" aria-hidden="true">
          <circle cx="14" cy="124" r="38" className="fill-[rgb(70_110_120/0.55)]" />
          <path d={end.path} fill="none" stroke="currentColor" strokeOpacity="0.35" strokeDasharray="3 4" />
          {reduced ? (
            <circle r="4" className="fill-current" cx={162} cy={10} />
          ) : (
            <circle r="4" className="fill-current" key={k}>
              <animateMotion dur="2.4s" fill="freeze" path={end.path} />
            </circle>
          )}
        </svg>
      </div>
      <figcaption className="mt-2 text-sm text-muted" aria-live="off">
        <span className={end.good ? "text-link" : "text-ink"}>{end.note}.</span> One line of your function decides it. Illustration of the first mission.
      </figcaption>
    </figure>
  );
};

export default MissionLoop;
