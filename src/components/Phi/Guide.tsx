import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/Auth/AuthProvider";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import { GUIDE, GUIDE_EVENT, guideNow, setGuide, stepFor, type GuideStep } from "@/phi/guide";
import PhiAvatar from "./PhiAvatar";
import { useQuill } from "./PhiProvider";

/** The step somebody is at. Null on the server, in the first drawing, and while the guide is off. */
function useGuide() {
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const load = () => setAt(guideNow());
    load();
    window.addEventListener(GUIDE_EVENT, load);
    return () => window.removeEventListener(GUIDE_EVENT, load);
  }, []);
  return at;
}

const hrefOf = (step: GuideStep, own: boolean) => (own && step.own ? step.own.href : step.href);

/** Starts Phi's guide, or carries on with it. */
export const GuideStart: React.FC<{ className?: string; children?: React.ReactNode }> = ({ className = `${primaryAction} text-lg`, children = "Start with Phi" }) => {
  const router = useRouter();
  const { user } = useAuth();
  const at = useGuide();
  const go = () => {
    const to = at ?? 0;
    setGuide(to);
    router.push(hrefOf(GUIDE[to], Boolean(user)));
  };
  return (
    <button type="button" className={className} onClick={go} data-testid="guide-start">
      {at === null ? children : "Carry on with Phi"}
    </button>
  );
};

/**
 * One strip above the menu, with a place of its own: the menu and the page move down by its height, so it lies on nothing.
 * It shows only on the pages of the guide, and never beside an unanswered test question.
 */
export const PhiGuide: React.FC = () => {
  const { asPath } = useRouter();
  const { user } = useAuth();
  const quill = useQuill();
  const at = useGuide();
  const box = useRef<HTMLElement>(null);
  const here = at === null || quill.testing ? null : stepFor(asPath, at);
  // The page says which step it is, however somebody came to it.
  useEffect(() => {
    if (here !== null && here !== at) setGuide(here);
  }, [here, at]);
  const shown = here !== null;
  useEffect(() => {
    const root = document.documentElement;
    const strip = box.current;
    if (!shown || !strip) return;
    const tell = () => {
      root.style.setProperty("--guide", `${strip.offsetHeight}px`);
      root.style.scrollPaddingTop = `${strip.offsetHeight + 96}px`;
    };
    tell();
    const watch = new ResizeObserver(tell);
    watch.observe(strip);
    return () => {
      watch.disconnect();
      root.style.removeProperty("--guide");
      root.style.scrollPaddingTop = "";
    };
  }, [shown]);
  if (here === null) return null;
  const step = GUIDE[here];
  const next = GUIDE[here + 1];
  const small = "inline-flex min-h-[44px] items-center px-2 font-semibold underline decoration-line underline-offset-4 hover:text-link";
  return (
    <aside ref={box} aria-label="Phi's guide" className="sticky top-0 z-[51] flex flex-wrap items-center gap-x-4 border-b border-line bg-surface px-4 pt-2 text-ink sm:px-8 lg:pb-2 lg:flex-nowrap" data-testid="phi-guide" data-step={step.id}>
      <div className="flex min-w-0 flex-1 basis-80 items-center gap-3" role="status">
        {!quill.hidden && <PhiAvatar pose={step.pose} place="mark" size={48} reducedMotion={quill.quiet} />}
        <p className="text-[17px] leading-tight">
          <strong className="text-link">Phi, {here + 1} of {GUIDE.length}:</strong> {step.own && asPath.startsWith(step.own.href) ? step.own.text : step.text}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2 max-lg:w-full max-lg:justify-end">
        <button type="button" className={`${small} text-muted`} onClick={() => setGuide(null)} aria-label={next ? "Stop the guide" : "Finish the guide"} data-testid="guide-stop">{next ? <>Stop<span className="max-sm:hidden">&nbsp;the guide</span></> : "Finish"}</button>
        {next && <Link href={hrefOf(next, Boolean(user))} className={`${small} text-link`} data-testid="guide-next">Next: {next.name} →</Link>}
      </div>
    </aside>
  );
};
export default PhiGuide;
