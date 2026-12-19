import Link from "next/link";
import React, { useEffect, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import PhiAvatar from "@/components/Phi/PhiAvatar";
import { usePhiState, type Settings } from "@/components/Phi/PhiProvider";
import { conceptById } from "@/learn/concepts";
import { useLearn } from "@/learn/store";
import { lessonById, LESSONS, NAMES, type Criterion } from "@/phi/teach";

const SIZES: { id: Settings["size"]; name: string; about: string }[] = [
  { id: "full", name: "Round button", about: "In the corner of every page" },
  { id: "small", name: "Small tab", about: "A narrow Φ at the edge of the page" },
  { id: "hidden", name: "Hidden", about: "Open Phi with “Ask Phi” at the bottom of a page, or with Alt+Shift+P" },
];
const LANGUAGES: { id: Settings["language"]; name: string }[] = [{ id: "en", name: "English" }, { id: "bn", name: "বাংলা" }, { id: "both", name: "বাংলা, with English below it" }];
const HELP = ["Alone", "One observation", "A guiding question", "The idea explained", "A last hint", "The whole line"];
const ROW = "flex min-h-[44px] cursor-pointer items-start gap-3 py-2";
const BOX = "mt-0.5 h-5 w-5 shrink-0 accent-link";

const Remove: React.FC<{ name: string; onClick: () => void }> = ({ name, onClick }) => (
  <button type="button" onClick={onClick} className="min-h-[44px] shrink-0 px-2 text-sm text-danger underline underline-offset-4" aria-label={`Delete: ${name}`}>
    Delete
  </button>
);

/** What Phi is, what it keeps, and how to change or delete it. */
export default function PhiPage() {
  const { ready, settings, change, talk, forget, ask, open, usage } = usePhiState();
  const { data, forgetMistake, forgetTaught } = useLearn();
  const [sure, setSure] = useState(false);
  useEffect(() => setSure(false), [talk.length]);
  const answers = data?.answers ?? [];
  const firsts = answers.filter(({ first }) => first);
  const helped = answers.filter((answer) => answer.helped);
  const share = (list: typeof answers) => (list.length ? `${list.filter(({ right }) => right).length} of ${list.length} right` : "None yet");

  return (
    <LearnFrame
      title="Phi"
      lead="Learn with AI. Challenge AI. Teach AI. Phi looks at what is on your page: the equation, your code, its test. It helps you find the reason yourself."
      aside={
        <div className="flex items-center gap-5">
          <PhiAvatar mood="explaining" className="h-28 w-28" />
          <button type="button" onClick={open} className={primaryAction}>Talk to Phi</button>
        </div>
      }
    >
      {ready && data && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <div className="space-y-6">
          <section className={PANEL}>
            <h2 className="text-3xl">Teach Phi</h2>
            <p className="mt-2">Phi has some wrong ideas, on purpose. Explain why they are wrong. You see what was clear and what was missing.</p>
            <ul className="mt-3">
              {LESSONS.map(({ id, title }) => {
                const done = data.taught.find(({ lesson }) => lesson === id);
                return (
                  <li key={id} className="flex flex-wrap items-center justify-between gap-x-4 border-t border-line">
                    <button type="button" onClick={() => ask({ intent: "teach", arg: id }, title.en)} className={TEXT_LINK}>{title.en}</button>
                    {done && <span className="text-sm text-muted">{done.clear.length} of {done.clear.length + done.missing.length} points clear</span>}
                  </li>
                );
              })}
            </ul>
          </section>
          <section className={PANEL}>
            <h2 className="text-3xl">Where the answers come from</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>Written lessons, fixed rules and PhyCode’s physics engine. They run in your browser, have no limit, and are not an AI.</li>
              <li>
                {usage?.ready ? `An AI model, only when you press “Ask the AI model”. You have ${usage.left} left today.` : "An AI model can be connected for questions that the lessons do not cover. It is not connected now."}
              </li>
              <li>If the AI and the physics engine disagree, the engine is right, and you are told.</li>
              <li>The AI gets your question, and the equation, code or text you see in the list on top of the panel. It never gets your name, email, notes or history.</li>
            </ul>
            <p className="mt-4">Phi does not submit answers, delete anything or change your account. When it opens a page, you press the button.</p>
          </section>
          </div>
          <div className="space-y-6">
          <section className={PANEL}>
            <h2 className="text-3xl">Settings</h2>
            <fieldset className="mt-4">
              <legend className="font-semibold">Language</legend>
              {LANGUAGES.map(({ id, name }) => (
                <label key={id} className={ROW}>
                  <input type="radio" name="language" className={BOX} checked={settings.language === id} onChange={() => change({ language: id })} />
                  {name}
                </label>
              ))}
              <p className="text-sm text-muted">The বাংলা text was not checked by a teacher yet. Equations, code and units stay the same. Some lesson text exists only in English.</p>
            </fieldset>
            <fieldset className="mt-5">
              <legend className="font-semibold">Where Phi is</legend>
              {SIZES.map(({ id, name, about }) => (
                <label key={id} className={ROW}>
                  <input type="radio" name="size" className={BOX} checked={settings.size === id} onChange={() => change({ size: id })} />
                  <span>
                    {name} <span className="block text-sm text-muted">{about}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <label className={`${ROW} mt-4`}>
              <input type="checkbox" className={BOX} checked={settings.speaksFirst} onChange={() => change({ speaksFirst: !settings.speaksFirst })} />
              <span>
                Phi may speak first <span className="block text-sm text-muted">Only after a failed test of your code, once for each mistake</span>
              </span>
            </label>
            <label className={ROW}>
              <input type="checkbox" className={BOX} checked={settings.personal} onChange={() => change({ personal: !settings.personal })} />
              <span>
                Phi may use my learning record <span className="block text-sm text-muted">For “What should I study?” and to remember what you taught it</span>
              </span>
            </label>
          </section>
          <section className={PANEL} data-private>
            <h2 className="text-3xl">Alone and with help</h2>
            <dl className="mt-3">
              {[
                ["New questions, first try, alone", share(firsts)],
                ["Questions after a hint", share(helped)],
                ["Mistakes repaired", `${data.mistakes.filter(({ repaired }) => repaired).length} of ${data.mistakes.length}`],
              ].map(([name, value]) => (
                <div key={name} className="flex justify-between gap-4 border-t border-line py-2.5">
                  <dt>{name}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-sm text-muted">These are counts, not marks. A few questions do not show how good you are.</p>
          </section>
          </div>
          <section className={`${PANEL} lg:col-span-2`} data-private data-testid="phi-memory">
            <h2 className="text-3xl">What is kept</h2>
            <p className="mt-2">All of this is in this browser only, under your own account. Nobody else sees it, and PhyCode’s server does not have it.</p>
            <div className="mt-4 grid grid-cols-1 gap-8 md:grid-cols-2">
              <div>
                <h3 className="text-2xl">Your mistakes</h3>
                {data.mistakes.length === 0 && <p className="mt-2 text-muted">None yet.</p>}
                <ul className="mt-2">
                  {data.mistakes.slice(0, 8).map(({ id, title, concept, help }) => (
                    <li key={id} className="flex items-center justify-between gap-4 border-t border-line py-1">
                      <span>
                        {title} <span className="block text-sm text-muted">{conceptById(concept).name}. Most help: {HELP[help ?? 0].toLowerCase()}</span>
                      </span>
                      <Remove name={title} onClick={() => forgetMistake(id)} />
                    </li>
                  ))}
                </ul>
                <Link href="/review#mistakes" className={TEXT_LINK}>Correct or repair them in Review</Link>
              </div>
              <div>
                <h3 className="text-2xl">What you taught Phi</h3>
                {data.taught.length === 0 && <p className="mt-2 text-muted">Nothing yet.</p>}
                <ul className="mt-2">
                  {data.taught.map(({ lesson: id, clear, missing, day }) => {
                    const lesson = lessonById(id);
                    if (!lesson) return null;
                    const names = (ids: string[]) => ids.map((item) => NAMES[item as Criterion["id"]]?.en.toLowerCase()).filter(Boolean).join(", ");
                    return (
                      <li key={id} className="flex items-center justify-between gap-4 border-t border-line py-1">
                        <span>
                          {lesson.title.en} <span className="block text-sm text-muted">{day}. Clear: {names(clear) || "nothing yet"}.{missing.length > 0 && ` Missing: ${names(missing)}.`}</span>
                        </span>
                        <Remove name={lesson.title.en} onClick={() => forgetTaught(id)} />
                      </li>
                    );
                  })}
                </ul>
                <h3 className="mt-6 text-2xl">This talk</h3>
                <p className="mt-2 text-muted">{talk.length ? `${talk.length} messages. They go away when you close this tab or log out.` : "Empty."}</p>
                {talk.length > 0 && (
                  <button type="button" className={`${secondaryAction} mt-3`} onClick={() => (sure ? forget() : setSure(true))}>
                    {sure ? "Yes, delete the talk" : "Delete the talk"}
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </LearnFrame>
  );
}
