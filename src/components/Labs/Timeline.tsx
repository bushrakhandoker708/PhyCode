import React from "react";
import { place, type Mark } from "@/labs/marks";

/** The thumb of a range field does not reach its ends, so the marks keep the same distance. */
const EDGE = 8;

/** The moments of both cars above the slider. A press goes there. */
const Timeline: React.FC<{ rows: Mark[][]; from: number; to: number; time: number; width: number; whose: Record<Mark["whose"], string>; onPick: (t: number) => void }> = ({ rows, from, to, time, width, whose, onPick }) => {
  const room = Math.max(60, width - 2 * EDGE);
  const tone = { mine: "text-ink", right: "text-link" };
  const line = { mine: "bg-ink", right: "bg-link" };
  return (
    <div className="relative" style={{ height: rows.length * 30 + 6 }} role="group" aria-label="Moments of the run" data-testid="case-marks">
      {rows.map((row, r) =>
        place(row, from, to, room).map((m) => (
          <React.Fragment key={m.id}>
            <span className={`absolute w-0.5 ${line[m.whose]}`} style={{ left: m.x + EDGE - 1, bottom: 0, height: 7 }} aria-hidden="true" />
            <button
              type="button"
              className={`absolute flex h-[28px] items-center justify-center whitespace-nowrap rounded text-xs hover:bg-surface ${tone[m.whose]} ${time >= m.t - 1e-6 ? "font-semibold" : "opacity-75"}`}
              style={{ left: m.left + EDGE, top: r * 30, width: m.wide || 28 }}
              title={`${whose[m.whose]} ${m.what} at ${m.t.toFixed(2)} s`}
              aria-label={`${whose[m.whose]} ${m.what} at ${m.t.toFixed(2)} seconds`}
              onClick={() => onPick(m.t)}
              data-testid={`mark-${m.id}`}
            >
              {m.wide ? <>{m.what}&nbsp;<span className="font-mono">{m.t.toFixed(2)} s</span></> : <span className={`h-2.5 w-2.5 rounded-full ${line[m.whose]}`} />}
            </button>
          </React.Fragment>
        )),
      )}
    </div>
  );
};
export default Timeline;
