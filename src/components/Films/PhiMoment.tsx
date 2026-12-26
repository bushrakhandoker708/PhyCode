import React, { useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import { usePhiState, useQuill } from "@/components/Phi/PhiProvider";
import { MOMENTS } from "@/films/moments";
import { clock } from "@/films/player";

const QUIET = "inline-flex min-h-[44px] items-center px-2 text-lg font-semibold text-link underline underline-offset-4";

/**
 * Below a film: from its moment on, Phi has one thing to say about the picture. Asking pauses the film once and keeps the exact second.
 * Only the learner starts the film again. Closing Phi does nothing to it.
 */
const PhiMoment: React.FC<{ film: string; now: number; video: React.RefObject<HTMLVideoElement> }> = ({ film, now, video }) => {
  const { ask, go, settings } = usePhiState();
  const quill = useQuill();
  const [held, setHeld] = useState<number | null>(null);
  const moment = MOMENTS[film];
  if (!moment || quill.testing || settings.size === "hidden" || (now < moment.at && held === null)) return null;
  const word = (x: { en: string; bn: string }) => (settings.language === "bn" ? x.bn : x.en);
  const pause = () => {
    const v = video.current;
    if (!v) return;
    v.pause();
    setHeld(v.currentTime);
  };
  const resume = () => {
    const v = video.current;
    if (!v || held === null) return;
    v.currentTime = held;
    setHeld(null);
    void v.play().catch(() => {});
  };
  return (
    <div className="rounded-lg border border-line bg-surface p-4" data-testid="film-phi">
      <div className="min-w-0 space-y-2">
        <p className="text-lg leading-snug"><strong className="text-link">Phi, {clock(moment.at)}:</strong> {word(moment.say)}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <button type="button" className={secondaryAction} onClick={() => (pause(), ask({ text: word(moment.ask) }, word(moment.ask)))} data-testid="film-phi-ask">Pause and ask Phi</button>
          <button type="button" className={QUIET} onClick={() => (pause(), go(moment.go.href))} data-testid="film-phi-try">{word(moment.go.name)}</button>
          {held !== null && <button type="button" className={QUIET} onClick={resume} data-testid="film-phi-resume">Go on with the film at {clock(held)}</button>}
        </div>
      </div>
    </div>
  );
};
export default PhiMoment;
