import Link from "next/link";
import React from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import PhiAvatar from "@/components/Phi/PhiAvatar";
import { usePhi, useQuill } from "@/components/Phi/PhiProvider";
import VoiceButton, { useVoice } from "@/components/Phi/Voice";
import { callPhi } from "@/phi/alive";
import { useDiscoveries } from "@/learn/discoveries";
import { backLine, LINES } from "@/phi/lines";
import { ANYWHERE } from "@/phi/starters";

/** The other two cases, with their questions. */
const OTHERS: Record<string, string> = { "escape-earth": "Escape Earth in 10 launches", "car-and-truck": "Can a lighter car hit harder than a heavy one?" };

const CHIP = "min-h-[48px] rounded-full border border-[#8D824F]/80 px-5 py-2 text-left text-lg transition-colors hover:border-link hover:bg-action/10 hover:text-link";

/** The clear way to Phi on the home page: the bird itself, three questions that it answers, and a free one. */
export default function TalkToPhi({ className = "" }: { className?: string }) {
  const { ask, open, play } = usePhi();
  const quill = useQuill();
  const { speaking } = useVoice();
  const { get, ready } = useDiscoveries();
  const back = ready ? backLine({ "stop-the-car": get("stop-the-car"), "escape-earth": get("escape-earth"), "car-and-truck": get("car-and-truck") }, Object.keys(OTHERS)) : null;
  const meet = back?.line ?? LINES.meet;
  return (
    <section className={className} aria-labelledby="talk" data-testid="talk-to-phi">
      <div className="flex flex-wrap items-center gap-x-10 gap-y-6">
        {!quill.hidden && (
          // The button beside it does the same, so the picture needs no second stop for the keyboard.
          <button type="button" tabIndex={-1} aria-label="Talk to Phi" onClick={() => callPhi() || open()} className="shrink-0 rounded-full transition-transform hover:-translate-y-1 motion-reduce:transition-none" data-testid="talk-quill">
            <PhiAvatar pose="curious" place="figure" size={168} speaking={speaking} reducedMotion={quill.quiet} />
          </button>
        )}
        <div className="min-w-0 max-w-3xl flex-1 basis-72">
          <h2 id="talk" className="text-4xl leading-tight sm:text-5xl" data-testid="talk-meet">{meet}</h2>
          {back && <Link href={`/investigate/${back.next}`} className="mt-3 inline-flex min-h-[48px] items-center text-xl text-link underline underline-offset-4" data-testid="talk-next">{OTHERS[back.next]}</Link>}
          <p className="mt-2 text-lg leading-relaxed">I explain the physics and the code. If I have nothing checked on your question, I say so.</p>
          <p className="mt-2 text-xl leading-snug text-link">{LINES.rules}</p>
          <VoiceButton lines={[meet]} tongue="en" first className="mt-3" />
          <div className="mt-5 flex flex-wrap gap-3">
            {ANYWHERE.slice(0, 3).map(({ label }) => (
              <button key={label.en} type="button" className={CHIP} onClick={() => ask({ text: label.en }, label.en)} data-testid="talk-question">{label.en}</button>
            ))}
            <button type="button" onClick={open} className={`${secondaryAction} text-lg`} data-testid="talk-open">Ask your own question</button>
            {!quill.hidden && <button type="button" onClick={() => callPhi() || play(true)} className={`${secondaryAction} text-lg`} data-testid="talk-play">Play with Phi</button>}
          </div>
        </div>
      </div>
    </section>
  );
}
