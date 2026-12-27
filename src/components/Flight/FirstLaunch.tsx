import React, { useCallback, useEffect, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import type { Moment } from "@/labs/three/escape";
import { climbOf, groundOf, START } from "@/mission/hunt";
import { runMission } from "@/mission/run";

const FIRST = "8";
const whole = (km: number) => Number(km.toPrecision(3)).toLocaleString("en");

/**
 * The first screen of a visitor: a real Python function with one number to change. Python runs it in the browser, and the rocket
 * beside it flies with the speed that comes back. One launch that falls back plays by itself, as an invitation.
 */
const FirstLaunch: React.FC<{ ready: boolean; flying: number | null; moment: Moment | null; shown: number | null; launch: (v: number) => void; onTry: () => void; skip: () => void; calm: boolean; hunt: () => void }> = ({ ready, flying, moment, shown, launch, onTry, skip, calm, hunt }) => {
  const [text, setText] = useState(FIRST);
  const [busy, setBusy] = useState(false);
  /** Counts the runs, so that the line that gives the speed lights up once for each. */
  const [runs, setRuns] = useState(0);
  const [error, setError] = useState("");
  const touched = useRef(false);
  const card = useRef<HTMLDivElement>(null);
  const go = useRef(launch);
  go.current = launch;
  useEffect(() => {
    if (!ready || !card.current) return;
    // On a phone the mission stands below the words, so the invitation waits until it is seen.
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      if (!touched.current) (touched.current = true), go.current(Number(FIRST));
    }, { threshold: 0.6 });
    const timer = setTimeout(() => card.current && seen.observe(card.current), 250);
    return () => (clearTimeout(timer), seen.disconnect());
  }, [ready]);

  const run = useCallback(async () => {
    touched.current = true;
    onTry();
    setError("");
    setBusy(true);
    setRuns((n) => n + 1);
    const source = `def launch_speed():\n    return ${text.trim() || "None"}\n`;
    const { results, error: failed } = await runMission<{ results?: { result?: unknown; error?: string }[]; error?: string }>(source, "launch_speed", [{ args: [] }]);
    setBusy(false);
    const got = results?.[0]?.result;
    if (typeof got !== "number") return setError(failed || results?.[0]?.error || !text.trim() ? "Python can not read this. Write a number, like 9 or 11.5." : "Write a number.");
    if (got < START.low || got > START.high) return setError(`This rocket takes 0 to ${START.high} km/s.`);
    go.current(Math.round(got * 100) / 100);
  }, [text, onTry]);
  const nudge = (by: number) => {
    touched.current = true;
    const now = Number(text);
    setText(String(Math.min(START.high, Math.max(START.low, Math.round(((Number.isFinite(now) ? now : 8) + by) * 10) / 10))));
  };
  /** A result belongs to one number. When the number changes, the old result goes. */
  const c = shown === null || Number(text) !== shown ? null : climbOf(shown);
  const round = "h-11 w-11 shrink-0 rounded border border-line bg-paper/60 text-xl hover:border-action hover:text-link disabled:opacity-50";
  return (
    <div ref={card} className="max-w-md border-l-2 border-action bg-paper/80 px-4 py-3 backdrop-blur-sm" data-testid="hero-code">
      <form onSubmit={(e) => (e.preventDefault(), void run())}>
        <p className="font-mono text-base"><span className="text-link">def</span> launch_speed():</p>
        <div className="relative mt-1 flex items-center gap-2 pl-4 font-mono text-base sm:pl-8">
          {runs > 0 && <i key={runs} className="line-lit" aria-hidden="true" />}
          <label htmlFor="first-speed"><span className="text-link">return</span><span className="sr-only"> the launch speed in kilometres per second</span></label>
          <input id="first-speed" value={text} onChange={(e) => ((touched.current = true), setText(e.target.value.slice(0, 24)))} onFocus={(e) => e.currentTarget.select()} inputMode="decimal" autoComplete="off" spellCheck={false} className="h-11 w-16 rounded sm:w-20 border-2 border-action bg-elevated px-2 text-center text-2xl text-link" data-testid="first-speed" />
          <span className="text-muted">km/s</span>
          <button type="button" className={round} onClick={() => nudge(-1)} aria-label="1 km/s slower">−</button>
          <button type="button" className={round} onClick={() => nudge(1)} aria-label="1 km/s faster">+</button>
        </div>
        <div className="mt-3 flex items-center gap-3">
          {flying === null ? (
            // Two keys, or the browser would send the form with the button that has just become "Run".
            <button key="run" type="submit" className={`${calm ? secondaryAction : primaryAction} text-lg`} disabled={busy || !ready} data-testid="first-run">{busy ? "Running…" : "▶ Run"}</button>
          ) : (
            <button key="skip" type="button" className={secondaryAction} onClick={skip} data-testid="first-skip">Skip</button>
          )}
          <p className="min-h-[3.25rem] flex-1 leading-snug" role="status" data-testid="first-outcome">
            {error ? error : flying !== null ? `Launched at ${flying} km/s…` : !c ? (shown === null ? "" : "Now press Run.") : shown === 0 ? "It stays on the ground." : c.bound ? <>It reached <strong>{whole(c.top)} km</strong> and landed {whole(groundOf(c.landTurn))} km away. Try a faster number.</> : <><strong className="text-link">It escaped!</strong> <button type="button" className="text-left underline decoration-action underline-offset-4 hover:text-link" onClick={hunt} data-testid="observatory-main">Can you find the slowest speed that does?</button></>}
            {flying !== null && moment && <span className="block font-mono text-sm text-muted" aria-hidden="true">{Math.round(moment.h).toLocaleString("en")} km, {Math.abs(moment.u).toFixed(1)} km/s {moment.u < 0 ? "down" : "up"}</span>}
          </p>
        </div>
      </form>
    </div>
  );
};
export default FirstLaunch;
