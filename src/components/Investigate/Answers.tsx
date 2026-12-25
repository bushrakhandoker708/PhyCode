import React, { useEffect, useRef } from "react";
import { tight } from "@/investigate/chat";
import { t, type T } from "@/phi/words";
import { OPTION } from "./frame";

/** One quantity in both runs, drawn as two bars. The numbers come from the engine. */
export interface Bars {
  name: T;
  before: number;
  now: number;
  unit: string;
}
export interface Answer {
  id: string;
  text: React.ReactNode;
  /** Left out, the answer is an opinion or a plan, and nobody judges it. */
  right?: boolean;
  /** Why it fits, or which idea leads astray. The verdict never stands in here: it is drawn from `right` alone. */
  says?: React.ReactNode;
  show?: Bars[];
}
const YES = t("Yes, that fits.", "হ্যাঁ, এটা মেলে।");
const NOT = t("Not this one.", "এটা নয়।");
const AGAIN = t("The other answers are still open. Try once more.", "অন্য উত্তরগুলো এখনো খোলা। আরেকবার চেষ্টা করো।");
const round = (x: number) => String(Number(x.toFixed(2)));

/** The one place where the page says whether something fits, always with the words that it is about. */
export const Verdict: React.FC<{ right: boolean; text: React.ReactNode; lang: "en" | "bn" }> = ({ right, text, lang }) => (
  <p className="text-lg leading-snug" data-testid="verdict" data-right={right}><strong className={right ? "text-success" : "text-[#ff9b80]"}><span aria-hidden="true">{right ? "✓ " : "✗ "}</span>{(right ? YES : NOT)[lang]}</strong> <span className="text-muted">{t("You said", "তুমি বলেছ")[lang]}: “{text}”</span></p>
);
const Difference: React.FC<{ show: Bars[]; names: [string, string]; lang: "en" | "bn" }> = ({ show, names, lang }) => (
  <dl className="space-y-2" data-testid="answer-difference">
    {show.map((b) => {
      const same = Math.abs(b.before - b.now) < 1e-6;
      const top = Math.max(b.before, b.now, 1e-9);
      return (
        <div key={b.name.en}>
          <dt className="text-base">{b.name[lang]}: <strong className={same ? "text-muted" : "text-link"}>{same ? t("the same", "একই")[lang] : t(`${round(b.now / Math.max(b.before, 1e-9))} times`, `${round(b.now / Math.max(b.before, 1e-9))} গুণ`)[lang]}</strong></dt>
          {([[names[0], b.before, "#f2c84b"], [names[1], b.now, "#ef8468"]] as const).map(([name, x, colour]) => <dd key={name} className="flex items-center gap-2 text-base"><span className="h-2.5 shrink-0" style={{ width: `${(x / top) * 45}%`, background: colour }} /><span><span className="font-mono">{round(x)} {b.unit}</span> <span className="text-muted">{name}</span></span></dd>)}
        </div>
      );
    })}
  </dl>
);

/**
 * All answers of one question. What the page says about an answer hangs on that answer: it stands directly below it when the answers are
 * sentences, and it always repeats the words that it judges. So no verdict can seem to belong to a neighbour, however far the page has scrolled.
 */
const Answers: React.FC<{
  list: Answer[]; picked: string | null | undefined; pick: (id: string) => void; label: string; testId: (id: string) => string; saysId?: string;
  /** Short answers stand in one row, with the verdict below the row. */
  row?: boolean; lang?: "en" | "bn"; names?: [string, string];
  /** The answer is chosen, but the experiment has not shown the result yet. */
  waiting?: boolean; disabled?: boolean;
  /** The run is over, so there is nothing to try again. */
  last?: boolean;
}> = ({ list, picked, pick, label, testId, saysId, row = false, lang = "en", names = ["", ""], waiting = false, disabled = false, last = false }) => {
  const here = useRef<HTMLDivElement>(null);
  const chosen = useRef(false);
  // Only after a choice of the learner, never when a saved page opens.
  useEffect(() => {
    if (!chosen.current || waiting) return;
    chosen.current = false;
    here.current?.scrollIntoView({ block: "nearest" });
  }, [picked, waiting]);
  const verdict = (a: Answer) => !waiting && (a.right !== undefined || a.says) && (
    <div className={`space-y-2 border-l-4 pl-3 ${a.right === undefined ? "border-line" : a.right ? "border-success" : "border-danger"}`} data-testid={saysId} data-for={a.id} data-right={a.right}>
      {a.right === undefined ? <p className="text-lg text-muted">{t("You said", "তুমি বলেছ")[lang]}: “{a.text}”</p> : <Verdict right={a.right} text={a.text} lang={lang} />}
      {a.says && <div className="text-lg leading-snug">{typeof a.says === "string" ? tight(a.says) : a.says}</div>}
      {a.show && <Difference show={a.show} names={names} lang={lang} />}
      {a.right === false && !last && <p className="text-base text-muted">{AGAIN[lang]}</p>}
    </div>
  );
  const button = (a: Answer) => {
    const on = picked === a.id;
    const judged = on && !waiting && a.right !== undefined;
    return (
      <button key={a.id} type="button" disabled={disabled} aria-pressed={on} onClick={() => ((chosen.current = true), pick(a.id))} className={`${OPTION} ${row ? "" : "block w-full"} ${on ? (judged ? (a.right ? "!border-success" : "!border-danger") : "!border-link text-link") : ""} ${on ? "!opacity-100" : ""}`} data-testid={testId(a.id)}>
        {judged && <span aria-hidden="true">{a.right ? "✓ " : "✗ "}</span>}{a.text}
      </button>
    );
  };
  const mine = list.find((a) => a.id === picked);
  if (row) return (
    <div ref={here} className="space-y-3 scroll-mb-4 scroll-mt-20" role="group" aria-label={label}>
      <div className="flex flex-wrap gap-2">{list.map(button)}</div>
      <div role="status">{mine && verdict(mine)}</div>
    </div>
  );
  return (
    <div className="space-y-2" role="group" aria-label={label}>
      {list.map((a) => <div key={a.id} ref={a.id === picked ? here : undefined} className="space-y-2 scroll-mb-4 scroll-mt-20">{button(a)}<div role="status">{a.id === picked && verdict(a)}</div></div>)}
    </div>
  );
};
export default Answers;
