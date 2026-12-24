import Link from "next/link";
import React, { useEffect, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import { DEMO_EVENT, DEMO_STEPS, type DemoStep } from "@/problems/demo";

/** The 90-second route: seven real steps, each ticked only when the visitor has done it on this page. */
const DemoBar: React.FC<{ did: Partial<Record<DemoStep, boolean>>; onFix: () => void; onWatch: () => void }> = ({ did, onFix, onWatch }) => {
  const [heard, setHeard] = useState<Partial<Record<DemoStep, boolean>>>({});
  const [started] = useState(() => Date.now());
  const [now, setNow] = useState(started);
  useEffect(() => {
    const hear = (e: Event) => setHeard((h) => ({ ...h, [(e as CustomEvent).detail as DemoStep]: true }));
    window.addEventListener(DEMO_EVENT, hear);
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.removeEventListener(DEMO_EVENT, hear);
      clearInterval(timer);
    };
  }, []);
  const done = { ...heard, ...Object.fromEntries(Object.entries(did).filter(([, v]) => v)) } as Partial<Record<DemoStep, boolean>>;
  const at = DEMO_STEPS.findIndex((s) => !done[s.id]);
  const step = at >= 0 ? DEMO_STEPS[at] : null;
  const elapsed = Math.round((now - started) / 1000);
  const help: Record<DemoStep, React.ReactNode> = {
    run: <>The editor holds an example answer that forgets the driver&apos;s reaction time. Press <strong>Submit</strong>.</>,
    watch: (
      <>
        See what that code does to the car.{" "}
        <button type="button" className="font-semibold text-link underline" onClick={onWatch} data-testid="demo-watch">Watch the replay</button>
      </>
    ),
    inspect: <>Under the replay, press <strong>Step forward</strong> to follow the code line by line.</>,
    diagnose: <>Read the result: how late the car braked, how fast it hit, and Phi&apos;s question. Then go on.</>,
    repair: (
      <>
        Subtract the 0.7 s reaction from t and submit again, or{" "}
        <button type="button" className="font-semibold text-link underline" onClick={onFix} data-testid="demo-fix">put the repaired line in for me</button>.
      </>
    ),
    challenge: <>Press <strong>Try to break my solution</strong>: new edge cases, random cases and physics rules.</>,
    rover: (
      <>
        Now a harder world: <Link href="/mission/last-signal" className="font-semibold text-link underline" data-testid="demo-rover">five search methods cross the same lunar ground</Link>.
      </>
    ),
  };
  return (
    <aside className="border-b border-action bg-elevated/90 px-4 py-2" aria-label="The 90-second tour" data-testid="demo-bar">
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-sm">
        {DEMO_STEPS.map((s, i) => (
          <li key={s.id} className="flex items-center gap-1" data-testid={`demo-step-${s.id}`} data-state={done[s.id] ? "done" : i === at ? "now" : "later"} aria-current={i === at ? "step" : undefined}>
            <span className={`rounded px-2 py-0.5 ${i === at ? "bg-action font-semibold text-onAction" : done[s.id] ? "text-link" : "text-muted"}`}>
              {done[s.id] ? "✓ " : ""}
              {s.label}
            </span>
          </li>
        ))}
        <li className="ml-auto text-muted" data-testid="demo-time">{elapsed} s</li>
      </ol>
      <p className="mt-1 text-base" data-testid="demo-now">
        {step ? help[step.id] : <>Done. The same run, replay and checks are what every learner gets. <Link href="/mission/escape-from-earth?demo=1" className="font-semibold text-link underline">See Phi tell two students apart</Link>.</>}
        {step?.id === "diagnose" && (
          <button type="button" className={`${secondaryAction} !min-h-[36px] ml-3 !px-3 !py-1`} onClick={() => window.dispatchEvent(new CustomEvent(DEMO_EVENT, { detail: "diagnose" }))} data-testid="demo-read">
            I have read it
          </button>
        )}
      </p>
      <p className="text-xs text-muted">Only the starting code is an example. Nothing you do on this tour is saved to your record.</p>
    </aside>
  );
};
export default DemoBar;
