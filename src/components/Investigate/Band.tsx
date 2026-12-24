import React, { useMemo } from "react";
import { COUNT, sizeOf, speedOf, type Open } from "@/investigate/escape";

export interface Seen {
  at: number;
  ok: boolean;
}
/** The part of all speeds that the band shows. It moves closer when only a few are left. */
export function shownOf(open: Open): Open {
  const size = sizeOf(open);
  if (size > 300) return [0, COUNT - 1];
  const more = Math.max(3, Math.round(size * 0.6));
  const wide = Math.min(COUNT, size + 2 * more);
  const low = Math.min(COUNT - wide, Math.max(0, open[0] - more));
  return [low, low + wide - 1];
}

/** All launch speeds in a row, from slow to fast. What was crossed out is dark, and the slider lies on what is left. */
const Band: React.FC<{ open: Open; seen: Seen[]; value?: number; onChange?: (at: number) => void; disabled?: boolean; ends?: { low: number; mid: number; high: number } | null; testId?: string; flash?: boolean }> = ({ open, seen, value, onChange, disabled, ends, testId = "seek-range", flash }) => {
  const size = sizeOf(open);
  const [from, to] = useMemo(() => shownOf(size ? open : [Math.max(0, open[1]), Math.max(0, open[1])]), [open, size]);
  const count = to - from + 1;
  // Every place is one cell of the band, and a launch stands in the middle of its cell.
  const x = (place: number) => ((place - from) / count) * 100;
  const mid = (place: number) => x(place + 0.5);
  const SOFT = "transition-all duration-700 motion-reduce:transition-none";
  const inside = seen.filter(({ at }) => at >= from && at <= to);
  return (
    <div data-testid={testId} data-low={open[0]} data-high={open[1]} className={`w-full rounded ${flash ? "outline outline-2 outline-offset-4 outline-action" : ""}`}>
      <div className="relative h-14 overflow-hidden rounded bg-[#0d1015]/90">
        <div className={`absolute inset-y-0 left-0 bg-[repeating-linear-gradient(135deg,rgb(239_132_104/0.20)_0_2px,transparent_2px_8px)] ${SOFT}`} style={{ width: `${Math.min(100, Math.max(0, x(open[0])))}%` }} />
        <div className={`absolute inset-y-0 right-0 bg-[repeating-linear-gradient(45deg,rgb(156_201_228/0.20)_0_2px,transparent_2px_8px)] ${SOFT}`} style={{ width: `${Math.min(100, Math.max(0, 100 - x(open[1] + 1)))}%` }} />
        {size > 0 && <div className={`absolute inset-y-0 border-x border-action bg-gradient-to-b from-action/45 to-action/20 ${SOFT}`} style={{ left: `${x(open[0])}%`, width: `${(size / count) * 100}%` }} />}
        {count <= 64 && <div className="absolute inset-0" style={{ backgroundImage: "linear-gradient(to right, rgb(4 6 10 / 0.8) 1px, transparent 1px)", backgroundSize: `${100 / count}% 100%` }} />}
        {inside.map(({ at, ok }, i) => (
          <span key={`${at}-${i}`} aria-hidden="true" className={`absolute inset-y-0 flex w-0 justify-center ${ok ? "items-start text-[#9cc9e4]" : "items-end text-[#ef8468]"} ${SOFT}`} style={{ left: `${mid(at)}%` }}>
            <i className="absolute inset-y-0 w-px bg-current opacity-70" />
            <b className="relative rounded-sm bg-[#0d1015] px-0.5 text-sm leading-5">{ok ? "↑" : "↩"}</b>
          </span>
        ))}
        {ends && ([["low", ends.low], ["high", ends.high], ["mid", ends.mid]] as const).map(([name, place]) => place >= from && place <= to && <i key={name} className={`absolute inset-y-0 w-0.5 ${name === "mid" ? "bg-white" : "bg-action"} ${SOFT}`} style={{ left: `${mid(place)}%` }} />)}
      </div>
      {onChange && value !== undefined && size > 0 && (
        // The slider is as long as the open part. Its handle reaches exactly from the middle of the first cell to the middle of the last one.
        <div className="relative -mt-14 h-14">
          <input type="range" min={open[0]} max={open[1]} step={1} value={value} disabled={disabled || size === 1} onChange={(e) => onChange(Number(e.target.value))} aria-label="Launch speed" aria-valuetext={`${speedOf(value).toFixed(2)} kilometres per second`} data-testid="seek-speed" className={`seek absolute inset-y-0 h-14 ${SOFT}`} style={{ left: `calc(${mid(open[0])}% - 12px)`, width: `calc(${((size - 1) / count) * 100}% + 24px)` }} />
        </div>
      )}
      {ends ? (
        <div className="relative h-12 font-mono text-sm" aria-hidden="true">
          {([["low", ends.low, 0], ["high", ends.high, 0], ["mid", ends.mid, 1]] as const).map(([name, place, row]) => <span key={name} className={`absolute -translate-x-1/2 whitespace-nowrap ${name === "mid" ? "text-white" : "text-link"} ${SOFT}`} style={{ left: `clamp(1.2rem, ${mid(place)}%, calc(100% - 1.2rem))`, top: name === "high" && ends.high - ends.low < count * 0.12 ? "2.1rem" : `${row * 1.1}rem` }}>{name}</span>)}
        </div>
      ) : (
        <div className="mt-0.5 flex justify-between font-mono text-sm text-muted" aria-hidden="true"><span>{speedOf(from).toFixed(2)} km/s</span><span>{speedOf(to).toFixed(2)} km/s</span></div>
      )}
    </div>
  );
};
export default Band;
